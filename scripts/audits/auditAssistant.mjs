import assert from 'node:assert/strict';
import { withChrome } from '../support/chromeAudit.mjs';

const web = process.env.WEB_BASE_URL ?? 'http://localhost:9000';
const agent = process.env.AGENT_BASE_URL ?? 'http://localhost:3003';
const launcher = 'document.querySelector(\'button[aria-label="Open AI Assistance"]\')';
const launcherClose = 'document.querySelector(\'button[aria-label="Hide AI Assistance launcher"]\')';
const dialog = 'document.querySelector(\'[role="dialog"]\')';
const button = (label, scope = 'document') =>
  `[...${scope}.querySelectorAll('button,a,[role="button"]')].find(el => el.textContent.trim() === ${JSON.stringify(label)} && el.getClientRects().length)`;
const modalSend = `${dialog}.querySelector('button[aria-label="Send"]')`;
const modalExpand = `${dialog}.querySelector('a[aria-label="Open full chat"]')`;
const history = 'document.querySelector(\'[role="log"]\')';
const answer = 'Pikachu is an Electric-type Pokémon.';
const question = 'What type is Pikachu?';

await withChrome(async ({ sendToPage, evaluate, waitFor, click, onFetchRequestPaused }) => {
  let requestCount = 0;
  let requestBody;
  const failures = [];
  const firstResponse = Promise.withResolvers();
  await sendToPage('Fetch.enable', { patterns: [{ urlPattern: agent + '/api/v1/chat' }] });
  onFetchRequestPaused(({ request, requestId }) => {
    const preflight = request.method === 'OPTIONS';
    const rateLimited = !preflight && ++requestCount === 2;
    if (!preflight) requestBody = JSON.parse(request.postData);
    const response = {
      text: answer,
      links: [
        { path: '/type-effective', label: 'Type Effective' },
        { path: '/pvp/rankings/all/1500', label: 'Great League rankings' },
        { path: '//outside.example', label: 'Outside' },
      ],
    };
    const fulfill = () =>
      sendToPage('Fetch.fulfillRequest', {
        requestId,
        responseCode: preflight ? 204 : rateLimited ? 429 : 200,
        responseHeaders: Object.entries({
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': web,
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Expose-Headers': 'Retry-After',
          ...(rateLimited && { 'Retry-After': '12' }),
        }).map(([name, value]) => ({ name, value })),
        ...(preflight ? {} : { body: Buffer.from(JSON.stringify(response)).toString('base64') }),
      }).catch((error) => failures.push(error));
    if (!preflight && requestCount === 1) firstResponse.resolve(fulfill);
    else void fulfill();
  });

  const viewport = (width, height, mobile) =>
    sendToPage('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  await viewport(1280, 900, false);
  await sendToPage('Page.navigate', { url: web });
  await waitFor(launcher + '?.getClientRects().length');
  await click(launcher);
  await waitFor('!!' + dialog + '?.querySelector("textarea")');
  assert.ok(await evaluate(`${dialog}.getBoundingClientRect().right > 1200`));
  assert.ok(await evaluate(`${dialog}.getBoundingClientRect().bottom > 840`));
  await click(`${dialog}.querySelector('textarea')`);
  await sendToPage('Input.insertText', { text: question });
  await click(modalSend);
  await waitFor(
    `${history}?.querySelector('[data-message-role="user"]')?.textContent.includes(${JSON.stringify(question)})`
  );
  assert.equal(await evaluate(`!!${history}.querySelector('[data-message-role="assistant"]')`), false);
  await (
    await firstResponse.promise
  )();
  await waitFor(`${history}?.textContent.includes(${JSON.stringify(answer)})`);
  assert.deepEqual(requestBody.messages, [{ role: 'user', text: question }]);
  assert.equal(requestBody.currentPath, '/');
  assert.ok(await evaluate(`!!${dialog}.querySelector('a[href="/pvp/rankings/all/1500"]')`));
  const bubbleLayout = await evaluate(`(() => {
    const log = ${history};
    const user = log.querySelector('[data-message-role="user"]');
    const assistant = log.querySelector('[data-message-role="assistant"]');
    return {
      split: user.getBoundingClientRect().right > assistant.getBoundingClientRect().right &&
        user.getBoundingClientRect().left > assistant.getBoundingClientRect().left,
      distinct: getComputedStyle(user).backgroundColor !== getComputedStyle(assistant).backgroundColor,
      oneOutgoing: log.querySelectorAll('[data-message-role="user"]').length === 1,
    };
  })()`);
  assert.deepEqual(bubbleLayout, { split: true, distinct: true, oneOutgoing: true });
  assert.equal(await evaluate(`!!(${button('Outside', dialog)})`), false);
  assert.equal(await evaluate(`!!(${button('Hide launcher', dialog)})`), false);
  await click(`${dialog}.querySelector('button[aria-label="Close AI Assistance"]')`);
  await waitFor(`!${dialog} && !!${launcher} && !!${launcherClose}`);
  await click(launcherClose);
  await waitFor(`!${launcher} && !${launcherClose} && !${dialog}`);
  await click(button('AI Assistance'));
  await waitFor(
    `location.pathname === '/ai-assistance' && ${history}?.textContent.includes(${JSON.stringify(answer)})`
  );

  const sessionHistory = `document.querySelector('aside[aria-labelledby="assistant-session-heading"]')`;
  await click(button(question, sessionHistory));
  assert.equal(await evaluate('document.activeElement.id'), 'assistant-turn-0');

  // Read the Blob produced by the export action without leaving a download on disk.
  await evaluate(`(() => {
    const create = URL.createObjectURL.bind(URL);
    URL.createObjectURL = blob => {
      void blob.text().then(text => { window.exported = text; });
      return create(blob);
    };
  })()`);
  await sendToPage('Browser.setDownloadBehavior', { behavior: 'deny' });
  await click(button('Export history'));
  const exported = JSON.parse(await waitFor('window.exported'));
  assert.equal(exported.version, 1);
  assert.equal(exported.messages.length, 2);

  await click('document.querySelector("main textarea")');
  await sendToPage('Input.insertText', { text: 'Follow-up question' });
  await click(button('Send'));
  await waitFor('document.querySelector("[role=alert]")?.textContent.includes("12 seconds")');
  assert.equal(await evaluate('document.querySelector("main textarea").value'), 'Follow-up question');
  assert.equal(requestBody.messages.length, 3);
  assert.equal(requestBody.currentPath, '/ai-assistance');
  assert.equal(await evaluate('document.querySelector("main button[type=submit]").disabled'), true);
  assert.equal(requestCount, 2);

  await click(button('Show launcher'));
  await click(button('Type Effective'));
  await waitFor(`location.pathname === '/type-effective' && !!${launcher}`);

  await viewport(375, 667, true);
  await click(launcherClose);
  await waitFor(`!${launcher} && !${launcherClose}`);
  await viewport(1280, 900, false);
  await click(button('AI Assistance'));
  await waitFor(`location.pathname === '/ai-assistance' && !!document.querySelector("main textarea")`);
  await click(button('Show launcher'));
  await click(button('Type Effective'));
  await waitFor(`location.pathname === '/type-effective' && !!${launcher}`);
  await viewport(375, 667, true);
  await click(launcher);
  await waitFor(dialog + '?.classList.contains("MuiDialog-paperFullScreen")');
  assert.equal(await evaluate(`${dialog}.getBoundingClientRect().width`), 375);
  assert.ok(await evaluate(`${dialog}.querySelector('textarea').getBoundingClientRect().bottom <= innerHeight`));
  assert.ok(
    await evaluate(
      `${history}.getBoundingClientRect().bottom <= ${dialog}.querySelector('form').getBoundingClientRect().top`
    )
  );
  await click(modalExpand);
  await waitFor(`!${dialog} && location.pathname === '/ai-assistance' && !!document.querySelector("main textarea")`);

  assert.ok(
    await evaluate(`${sessionHistory}.getBoundingClientRect().bottom <= ${history}.getBoundingClientRect().top`)
  );
  await evaluate('window.beforeReload = true');
  await sendToPage('Page.reload');
  await waitFor(`!window.beforeReload && !${dialog} && !!document.querySelector("main textarea")`);
  assert.equal(await evaluate(`${history}.textContent`), '');
  await evaluate(`(() => {
    const input = document.querySelector('main input[type=file]');
    const transfer = new DataTransfer();
    transfer.items.add(new File([JSON.stringify(${JSON.stringify(exported)})], 'history.json', { type: 'application/json' }));
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await waitFor(`${history}?.textContent.includes(${JSON.stringify(answer)})`);
  assert.ok(await evaluate(`!!(${button(question, sessionHistory)})`));
  assert.deepEqual(failures, []);
  console.log('AI Assistance desktop/mobile, menu, navigation, quota feedback, and history export/import passed');
});
