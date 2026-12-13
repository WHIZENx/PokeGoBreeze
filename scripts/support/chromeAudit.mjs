import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

export async function withChrome(run, { headed = false } = {}) {
  const chromePath = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const profile = await mkdtemp(join(tmpdir(), 'pokego-audit-chrome-'));
  const chrome = spawn(
    chromePath,
    [
      ...(headed ? [] : ['--headless=new']),
      '--no-first-run',
      '--no-default-browser-check',
      '--remote-debugging-port=0',
      '--user-data-dir=' + profile,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] }
  );
  let socket;
  try {
    const debuggerUrl = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Chrome did not start')), 10000);
      chrome.stderr.on('data', (chunk) => {
        const match = chunk.toString().match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (match) {
          clearTimeout(timer);
          resolve(match[1]);
        }
      });
      chrome.on('error', reject);
    });
    socket = new WebSocket(debuggerUrl);
    await once(socket, 'open');
    let id = 0;
    let pageSessionId;
    let fetchRequestPaused;
    let frameNavigated;
    const pending = new Map();
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (!Number.isSafeInteger(message.id)) {
        if (pageSessionId && message.sessionId === pageSessionId) {
          switch (message.method) {
            case 'Fetch.requestPaused':
              fetchRequestPaused?.(message.params);
              break;
            case 'Page.frameNavigated':
              frameNavigated?.(message.params);
              break;
          }
        }
        return;
      }
      const request = pending.get(message.id);
      if (!request) return;
      pending.delete(message.id);
      request.resolve(message);
    });
    const send = async (method, params, sessionId) => {
      const requestId = ++id;
      const message = await new Promise((resolve) => {
        pending.set(requestId, { resolve });
        socket.send(JSON.stringify({ id: requestId, method, params, sessionId }));
      });
      assert.equal(message.error, undefined, JSON.stringify(message));
      return message.result;
    };
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    pageSessionId = sessionId;
    const sendToPage = (method, params) => send(method, params, sessionId);
    const evaluate = async (expression) => {
      const result = await sendToPage('Runtime.evaluate', { expression, returnByValue: true });
      assert.equal(result.exceptionDetails, undefined, JSON.stringify(result.exceptionDetails));
      return result.result.value;
    };
    const waitFor = async (expression) => {
      for (let attempt = 0; attempt < 100; attempt++) {
        const result = await evaluate(expression);
        if (result) return result;
        await delay(250);
      }
      throw new Error('Timed out: ' + expression + '\n' + (await evaluate('document.body.innerText.slice(-2800)')));
    };
    const click = async (expression) => {
      let previous;
      for (let attempt = 0; attempt < 100; attempt++) {
        const point = await evaluate(`(() => {
          const element = ${expression};
          if (!element || element.disabled) return null;
          element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
          const { x, y, width, height } = element.getBoundingClientRect();
          const point = { x: x + width / 2, y: y + height / 2 };
          return element.contains(document.elementFromPoint(point.x, point.y)) ? point : null;
        })()`);
        // Wait for menus, async results, and scrolling to settle before pressing.
        if (point && previous && Math.hypot(point.x - previous.x, point.y - previous.y) < 1) {
          await sendToPage('Input.dispatchMouseEvent', {
            type: 'mousePressed',
            button: 'left',
            clickCount: 1,
            ...point,
          });
          await sendToPage('Input.dispatchMouseEvent', {
            type: 'mouseReleased',
            button: 'left',
            clickCount: 1,
            ...point,
          });
          return;
        }
        previous = point;
        await delay(250);
      }
      throw new Error('Timed out finding a stable click target: ' + expression);
    };
    await run({
      sendToPage,
      evaluate,
      waitFor,
      click,
      onFetchRequestPaused(handler) {
        fetchRequestPaused = handler;
      },
      onFrameNavigated(handler) {
        frameNavigated = handler;
      },
    });
  } finally {
    socket?.close();
    if (chrome.exitCode === null && chrome.signalCode === null && chrome.pid) {
      const exit = once(chrome, 'exit');
      chrome.kill();
      await exit;
    }
    chrome.stderr.destroy();
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}
