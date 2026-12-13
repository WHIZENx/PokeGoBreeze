import assert from 'node:assert/strict';
import { withChrome } from '../support/chromeAudit.mjs';

const baseUrl = process.env.WEB_BASE_URL ?? 'http://localhost:9000';

await withChrome(
  async ({ sendToPage, evaluate, waitFor, click }) => {
    const button = (label) =>
      `[...document.querySelectorAll('button')].find(button => button.textContent.trim() === '${label}')`;
    for (const { width, theme } of [1280, 375, 320].flatMap((width) =>
      ['light', 'dark'].map((theme) => ({ width, theme }))
    )) {
      await sendToPage('Emulation.setDeviceMetricsOverride', {
        width,
        height: 800,
        deviceScaleFactor: 1,
        mobile: width < 768,
      });
      await sendToPage('Page.navigate', { url: new URL('/raid-battle', baseUrl).href });
      await waitFor(`!!document.querySelector('.theme-toggle')`);
      if ((await evaluate('document.documentElement.dataset.theme')) !== theme) {
        await click(`document.querySelector('button[aria-label="Switch to ${theme} theme"]')`);
        await waitFor(`document.documentElement.dataset.theme === '${theme}'`);
      }
      await click("document.querySelector('.trainer-battle button:has([data-testid=EditIcon])')");
      await click("document.querySelector('[role=dialog] input[type=text]')");
      await sendToPage('Input.insertText', { text: 'mewtwo' });
      await click(
        "[...document.querySelectorAll('[role=dialog] [role=menuitem]')].find(card => /mega y/i.test(card.textContent))"
      );
      await waitFor(`(() => {
      const dialog = document.querySelector('[role=dialog]');
      if (!dialog || !/mega y/i.test(dialog.querySelector('input[type=text]')?.value ?? '')) return false;
      const moves = [...dialog.querySelectorAll('input.MuiSelect-nativeInput')];
      return moves.length === 2 && moves.every(move => move.value);
    })()`);
      await click(button('Save'));
      await click(button('Calculate Raid Estimate'));
      await waitFor("!!document.querySelector('[data-testid=raid-boss-hp] .MuiLinearProgress-root')");
      const rows = await evaluate(`(() => [...document.querySelectorAll('.table-round-battle')].flatMap(table => {
      const track = [...table.querySelectorAll('[data-testid=raid-boss-hp] .MuiLinearProgress-root')].find(item => item.getBoundingClientRect().width > 0);
      if (!track) return [];
      const row = track.closest('tr');
      const summary = row.nextElementSibling;
      const badge = [...row.querySelectorAll('span')].find(item => item.textContent.trim().startsWith('HP:'));
      const caption = row.querySelector('.text-dps');
      const lastSummaryCell = summary.lastElementChild;
      lastSummaryCell.scrollIntoView({ block: 'nearest', inline: 'end', behavior: 'instant' });
      const bounds = row.getBoundingClientRect();
      const scroller = table.parentElement.getBoundingClientRect();
      const lastCellBounds = lastSummaryCell.getBoundingClientRect();
      return [{
        width: table.getBoundingClientRect().width,
        rowHeight: bounds.height,
        overlap: track.getBoundingClientRect().bottom - summary.getBoundingClientRect().top,
        badgeOverlap: badge.getBoundingClientRect().bottom - summary.getBoundingClientRect().top,
        captionOffset: caption.getBoundingClientRect().top - bounds.top,
        hp: badge.textContent.trim(),
        summary: summary.textContent.trim(),
        lastCellVisible: lastCellBounds.left >= scroller.left - 1 && lastCellBounds.right <= scroller.right + 1,
      }];
    }))()`);
      console.log(theme, width + 'px:', JSON.stringify(rows));
      assert.ok(rows.length);
      for (const row of rows) {
        assert.match(row.hp, /^HP: \d+ \/ \d+$/);
        assert.match(row.summary, /Total DPS:.*Total TDO:.*Boss HP Remain:/);
        assert.ok(row.lastCellVisible, 'The rightmost summary cell must remain reachable on narrow screens');
        assert.ok(
          row.overlap <= 0 && row.badgeOverlap <= 0 && row.captionOffset >= 0,
          'Raid summary and DPS must fit their own rows'
        );
      }
    }
  },
  { headed: process.argv.includes('--headed') }
);
