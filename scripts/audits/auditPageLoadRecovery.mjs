import assert from 'node:assert/strict';
import { withChrome } from '../support/chromeAudit.mjs';

const baseUrl = process.env.WEB_BASE_URL ?? 'http://localhost:9000';
const pageCount = "Number(sessionStorage.getItem('recovery-audit-navigations'))";
const pokedexReady = '!!document.querySelector(\'.app-theme-root a[href^="/pokemon/"]\')';
const moveSearchReady = "!!document.querySelector('.table-movesets .rdt_TableRow')";
const loadError = "!!document.querySelector('.MuiBackdrop-root [role=alert]')";
const pokedexError = "!!document.querySelector('.MuiAlert-root[role=alert]')";

await withChrome(async ({ sendToPage, evaluate, waitFor, click, onEvent }) => {
  await sendToPage('Page.enable');
  await sendToPage('Network.enable');
  await sendToPage('Network.setCacheDisabled', { cacheDisabled: true });
  await sendToPage('Page.addScriptToEvaluateOnNewDocument', {
    source: `if (window === window.top) sessionStorage.setItem('recovery-audit-navigations', ${pageCount} + 1);`,
  });

  // IndexedDB never resolves its open request. Redux Persist still has to let the app start.
  const { identifier } = await sendToPage('Page.addScriptToEvaluateOnNewDocument', {
    source: 'indexedDB.open = () => (window.recoveryAuditStorageStalled = true, {});',
  });
  const navigate = async (route) => sendToPage('Page.navigate', { url: new URL(route, baseUrl).href });
  await navigate('/');
  await waitFor(pokedexReady);
  assert.equal(await evaluate('window.recoveryAuditStorageStalled'), true);
  await sendToPage('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  console.log('PASS startup completes when IndexedDB stalls');

  let failuresRemaining = 0;
  let failPath = '';
  let failedRequests = 0;
  onEvent('Fetch.requestPaused', async ({ request, requestId }) => {
    if (failuresRemaining > 0 && new URL(request.url).pathname.match(failPath)) {
      failuresRemaining--;
      failedRequests++;
      await sendToPage('Fetch.failRequest', { requestId, errorReason: 'Failed' });
    } else {
      await sendToPage('Fetch.continueRequest', { requestId });
    }
  });
  await sendToPage('Fetch.enable', {
    patterns: [
      { urlPattern: '*/api/v1/meta' },
      { urlPattern: '*/api/v1/pokedex*' },
      { urlPattern: '*/api/v1/section?name=pokemons' },
      { urlPattern: '*/static/js/SearchMoves.*.js' },
    ],
  });

  const failNext = (path, count) => {
    failPath = path;
    failuresRemaining = count;
    failedRequests = 0;
  };

  failNext(/^\/api\/v1\/meta$/, 1);
  await navigate('/');
  await waitFor(pokedexReady);
  assert.equal(failedRequests, 1);
  console.log('PASS a temporary startup failure retries without reloading');

  failNext(/^\/api\/v1\/meta$/, 2);
  await navigate('/');
  await waitFor(loadError);
  const startupPage = await evaluate(pageCount);
  await evaluate("document.dispatchEvent(new Event('visibilitychange'))");
  await waitFor(pokedexReady);
  assert.equal(await evaluate(pageCount), startupPage);
  assert.equal(failedRequests, 2);
  console.log('PASS returning to the tab recovers failed startup');

  failNext(/^\/api\/v1\/pokedex$/, 2);
  await navigate('/');
  await waitFor(pokedexError);
  const homePage = await evaluate(pageCount);
  await evaluate("window.dispatchEvent(new Event('online'))");
  await waitFor(pokedexReady);
  assert.equal(await evaluate(pageCount), homePage);
  assert.equal(failedRequests, 2);
  console.log('PASS reconnecting retries the Pokédex in place');

  failNext(/^\/api\/v1\/section$/, 2);
  await navigate('/stats-ranking');
  await waitFor(loadError);
  const rankingPage = await evaluate(pageCount);
  await click("[...document.querySelectorAll('button')].find(button => button.textContent.trim() === 'Retry Again')");
  await waitFor("!!document.querySelector('[data-testid=stats-ranking-table-section] .rdt_TableRow')");
  assert.equal(await evaluate(pageCount), rankingPage);
  assert.equal(failedRequests, 2);
  console.log('PASS Retry Again reruns a failed route data request without reloading');

  await navigate('/');
  await waitFor(pokedexReady);
  const openPage = await evaluate(pageCount);
  await evaluate(`(() => {
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  })()`);
  assert.equal(await evaluate(pageCount), openPage, 'A healthy tab should not reload on resume');
  failNext(/\/static\/js\/SearchMoves\./, Number.POSITIVE_INFINITY);
  onEvent('Page.frameNavigated', ({ frame }) => {
    if (!frame.parentId && new URL(frame.url).pathname === '/search-moves') {
      failuresRemaining = 0;
    }
  });
  await evaluate(`(() => {
    history.pushState({ ...history.state, key: 'resume-audit' }, '', '/search-moves?audit=asset#results');
    window.dispatchEvent(new PopStateEvent('popstate'));
  })()`);
  await waitFor(moveSearchReady);
  assert.equal(await evaluate(pageCount), openPage + 1);
  assert.equal(
    await evaluate('location.pathname + location.search + location.hash'),
    '/search-moves?audit=asset#results'
  );
  assert.ok(failedRequests > 0, 'The old document must try an unavailable route asset');
  console.log('PASS a missing lazy route asset recovers with one reload at the same URL');

  // Begin a new recovery attempt, then keep the asset unavailable through the reload.
  await evaluate("sessionStorage.removeItem('pokego-page-asset-reload')");
  const beforePersistentFailure = await evaluate(pageCount);
  failNext(/\/static\/js\/SearchMoves\./, Number.POSITIVE_INFINITY);
  onEvent('Page.frameNavigated', () => {});
  await navigate('/search-moves');
  await waitFor(loadError);
  assert.equal(await evaluate(pageCount), beforePersistentFailure + 2);
  assert.ok(failedRequests >= 2, 'Both documents must try the unavailable route asset');
  console.log('PASS a persistent missing asset stops after one reload and offers Retry Again');
});
