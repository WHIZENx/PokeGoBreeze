import assert from 'node:assert/strict';
import { withChrome } from '../support/chromeAudit.mjs';

const baseUrl = process.env.WEB_BASE_URL ?? 'http://localhost:9000';
const routes = [
  ['/search-moves', '.table-movesets .rdt_TableRow'],
  ['/search-types', '.rdt_TableRow'],
  ['/type-effective', 'table[aria-label] tbody tr'],
  ['/pokemon/9?form=GMAX', '.table-moves tbody tr'],
  ['/move/266', '.table-top-of-move .rdt_TableRow'],
  ['/stats-ranking', '.rdt_TableRow'],
  ['/dps-tdo-sheets', '.rdt_TableRow'],
  ['/find-cp-iv', '.rdt_TableRow'],
  ['/stats-table', '.rdt_TableRow'],
  ['/calculate-stats', '.table-info tbody tr'],
  ['/calculate-catch-chance', 'table tbody tr'],
  ['/damage-calculate', '.table-result tbody tr'],
  ['/calculate-point', '.table-raid-cal tbody tr'],
  ['/raid-battle', '.table-raid tbody tr'],
  ['/pvp/rankings/all/1500', '.ranking-container .MuiAccordionSummary-root'],
  ['/pvp/teams/all/1500', '.ranking-header'],
];
const routeFilter = process.argv.find((arg) => arg.startsWith('--route='))?.slice(8);
const theme = process.argv.find((arg) => arg.startsWith('--theme='))?.slice(8) ?? 'light';
assert.ok(['light', 'dark'].includes(theme), 'Choose either light or dark');
const widths = [320, 375, 430];
const moveLists = '.table-movesets';
const button = (label, selector = 'button') =>
  `[...document.querySelectorAll(${JSON.stringify(selector)})].find(element => element.textContent.trim() === ${JSON.stringify(label)})`;

const rightEdgeReachable = `(() => {
  const unreachable = [];
  for (const table of document.querySelectorAll('table:not(.table-movesets), .rdt_Table')) {
    const bounds = table.getBoundingClientRect();
    if (!bounds.width || !bounds.height || bounds.right <= document.documentElement.clientWidth + 1) continue;
    let scroller = table.parentElement;
    while (scroller && (!/auto|scroll/.test(getComputedStyle(scroller).overflowX) ||
      scroller.scrollWidth <= scroller.clientWidth + 1)) scroller = scroller.parentElement;
    if (scroller) {
      const original = scroller.scrollLeft;
      scroller.scrollLeft = scroller.scrollWidth;
      const right = scroller.getBoundingClientRect().left + scroller.clientLeft + scroller.clientWidth;
      const reachable = table.getBoundingClientRect().right <= right + 2;
      scroller.scrollLeft = original;
      if (reachable) continue;
    }
    unreachable.push(table.getAttribute('aria-label') || table.className);
  }
  return unreachable;
})()`;
const layout = `(() => {
  const viewport = document.documentElement.clientWidth;
  const visible = element => element.getClientRects().length && getComputedStyle(element).visibility === 'visible';
  const controls = [...document.querySelectorAll('.rdt-mui-pagination button, .rdt-mui-pagination [role=combobox]')];
  const clipped = controls.filter(element => {
    if (!visible(element)) return false;
    const {left, right} = element.getBoundingClientRect();
    const {left: containerLeft, right: containerRight} = element.closest('.rdt-mui-pagination').getBoundingClientRect();
    return left < Math.max(0, containerLeft) - 1 || right > Math.min(viewport, containerRight) + 1;
  }).map(element => element.getAttribute('aria-label') || element.textContent);
  return {viewport, documentWidth: document.documentElement.scrollWidth, clipped};
})()`;

await withChrome(
  async ({ sendToPage, evaluate, waitFor, click }) => {
    let failures = 0;
    let passed = 0;
    for (const width of widths) {
      await sendToPage('Emulation.setDeviceMetricsOverride', {
        width,
        height: 667,
        deviceScaleFactor: 1,
        mobile: true,
      });
      await sendToPage('Emulation.setTouchEmulationEnabled', { enabled: true });
      for (const [route, rows] of routes) {
        if (routeFilter && route !== routeFilter) continue;
        try {
          await sendToPage('Page.navigate', { url: new URL(route, baseUrl).href });
          await waitFor(
            `location.pathname === ${JSON.stringify(route.split('?')[0])} && !!document.querySelector(${JSON.stringify(rows)})`
          );
          if ((await evaluate('document.documentElement.dataset.theme')) !== theme) {
            await click(`document.querySelector('button[aria-label="Switch to ${theme} theme"]')`);
            await waitFor(`document.documentElement.dataset.theme === '${theme}'`);
          }
          const checkLayout = async () => {
            const { viewport, documentWidth, clipped } = await evaluate(layout);
            assert.equal(viewport, width);
            assert.ok(documentWidth <= width + 1, `Document is ${documentWidth}px wide`);
            assert.deepEqual(clipped, [], 'Pagination controls must fit their footer');
            assert.deepEqual(
              await evaluate(rightEdgeReachable),
              [],
              'Wide tables must scroll to their rightmost column'
            );
          };
          await checkLayout();

          if (route === '/search-types') {
            for (const label of ['Dual Type', 'Fast Moves', 'Charged Moves', 'Max Moves']) {
              const tab = button(label, '[role=tab]');
              await click(tab);
              await waitFor(`${tab}.getAttribute('aria-selected') === 'true' &&
                !document.querySelector('.type-search-results [aria-busy=true]') &&
                !!document.querySelector('.type-search-results .rdt_TableRow, .type-search-results [role=status]')`);
              await checkLayout();
            }
          }
          if (route === '/find-cp-iv') {
            const input = `document.querySelector('input[placeholder="Enter CP"]')`;
            await click(input);
            await sendToPage('Input.insertText', { text: '500' });
            await click(`${input}.form.querySelector('button[type=submit]')`);
            await click("document.querySelector('#formCP button[type=submit]')");
            await waitFor(`document.querySelectorAll('${rows}').length >= 30`);
            await checkLayout();
          }
          if (route === '/stats-ranking') {
            const range = `document.querySelector('.rdt-mui-pagination .MuiTablePagination-displayedRows')?.textContent`;
            const before = await waitFor(range);
            await click(`document.querySelector('.rdt-mui-pagination button[aria-label="Go to next page"]')`);
            await waitFor(`${range} && ${range} !== ${JSON.stringify(before)}`);
            await click("document.querySelector('.rdt-mui-pagination [role=combobox]')");
            await click('document.querySelector(\'[role=option][data-value="50"]\')');
            await waitFor("document.querySelector('.rdt-mui-pagination [role=combobox]')?.textContent.trim() === '50'");
            await checkLayout();
          }
          if (route === '/calculate-point') {
            for (const label of ['Breakpoint Defender', 'Bulkpoint Defender']) {
              const tab = button(label, '[role=tab]');
              await click(tab);
              await waitFor(`${tab}.getAttribute('aria-selected') === 'true' && !!document.querySelector('${rows}')`);
              await checkLayout();
            }
          }
          if (route === '/calculate-catch-chance') {
            await click(button('Advance options', 'label'));
            await waitFor("!!document.querySelector('input[aria-label=Radius]')");
            await checkLayout();
          }
          if (route === '/pvp/rankings/all/1500') {
            await click(`document.querySelector('${rows}')`);
            await waitFor("!!document.querySelector('.pokemon-ranking-body')");
            await checkLayout();
          }

          if (route === '/search-moves') {
            const bounds = await evaluate(`[...document.querySelectorAll('${moveLists}')].map(table => {
            const controls = table.querySelector('.table-sub-header');
            const title = controls.firstElementChild.firstElementChild.getBoundingClientRect();
            const select = controls.querySelector('[role=combobox]').closest('.MuiFormControl-root').getBoundingClientRect();
            const input = controls.querySelector('input[placeholder]').closest('.MuiFormControl-root').getBoundingClientRect();
            return {
              title: title.bottom <= Math.min(select.top, input.top) + 1,
              separate: select.right <= input.left + 1,
              contained: select.left >= controls.getBoundingClientRect().left - 1 &&
                input.right <= controls.getBoundingClientRect().right + 1,
            };
          })`);
            assert.equal(bounds.length, 3);
            for (const result of bounds) assert.deepEqual(result, { title: true, separate: true, contained: true });

            for (const index of [0, 1, 2]) {
              const list = `document.querySelectorAll('${moveLists}')[${index}]`;
              const within = (selector) => `(${list}).querySelector(${JSON.stringify(selector)})`;
              const rowText = `${within('.rdt_TableRow')}?.textContent`;
              const sort = `[...(${list}).querySelectorAll('.rdt_TableCol_Sortable')].find(column => column.textContent.trim() === 'Name')`;
              const previous = await waitFor(rowText);
              await click(sort);
              await waitFor(`${rowText} && ${rowText} !== ${JSON.stringify(previous)}`);

              const next = within('button[aria-label="Go to next page"]');
              if (await evaluate(`${next} && !${next}.disabled`)) {
                const beforePage = await evaluate(rowText);
                await click(next);
                await waitFor(`${rowText} && ${rowText} !== ${JSON.stringify(beforePage)}`);
              }

              await click(within('[role=combobox]'));
              await click(
                `[...document.querySelectorAll('[role=option]')].find(option => option.textContent.trim() === 'Normal')`
              );
              await waitFor(
                `${within('[role=combobox]')}.textContent.trim() === 'Normal' && /Normal/.test(${rowText})`
              );

              const input = within('input[placeholder]');
              const match = await waitFor(`${within('.rdt_TableRow a')}?.textContent.trim()`);
              await click(input);
              await sendToPage('Input.insertText', { text: match });
              await waitFor(`(${list}).querySelectorAll('.rdt_TableRow').length > 0 &&
                [...(${list}).querySelectorAll('.rdt_TableRow a')].every(link =>
                  link.textContent.toLowerCase().includes(${JSON.stringify(match.toLowerCase())}))`);
              await evaluate(`${input}.select()`);
              await sendToPage('Input.insertText', { text: 'no matching move 999999' });
              await waitFor(`(${list}).textContent.includes('No results found') && !${rowText}`);
            }
          }
          passed++;
          console.log(`PASS ${width}px ${route}`);
        } catch (error) {
          failures++;
          console.error(`FAIL ${width}px ${route}\n${error.message}`);
        }
      }
    }
    assert.ok(passed || failures, 'No routes matched the audit filter');
    console.log(`${passed} mobile table layout checks passed in ${theme} theme.`);
    if (failures) throw new Error(`${failures} mobile table layout checks failed in ${theme} theme`);
  },
  { headed: process.argv.includes('--headed') }
);
