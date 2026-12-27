// Run against a built preview. Supply PLAYWRIGHT_MODULE when Playwright lives outside this checkout.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.KEYBOARD_URL || 'http://127.0.0.1:4337';
const report = [];
async function focused(locator) {
  await locator.page().waitForFunction(el => el === document.activeElement, await locator.elementHandle(), { timeout: 3000 });
}
async function closed(dialog) { await dialog.waitFor({ state: 'hidden' }); }
for (const [name, engine] of Object.entries({ chromium, webkit })) {
  const browser = await engine.launch({ headless: true });
  try {
    for (const width of [390, 1440]) {
      console.log(`Checking ${name} at ${width}px`);
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: width === 390 ? 'reduce' : 'no-preference' });
      // macOS Safari defaults to Option+Tab for links and buttons.
      const tabKey = name === 'webkit' ? 'Alt+Tab' : 'Tab';
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base, { waitUntil: 'networkidle' });
      assert.equal(await page.evaluate(() => scrollY), 0, 'No initial scroll');
      await page.keyboard.press(tabKey);
      await focused(page.locator('.skip-link'));
      await page.keyboard.press('Enter');
      await focused(page.locator('#icerik'));
      const opener = page.locator('#site-search-open');
      await opener.focus();
      await page.keyboard.press('Control+k');
      const search = page.locator('#site-search');
      await focused(page.locator('#site-search-query'));
      await page.keyboard.press('ArrowDown');
      await focused(page.locator('#site-search-suggestions a').first());
      await page.keyboard.press('ArrowUp');
      await focused(page.locator('#site-search-query'));
      await page.locator('#site-search-query').fill('yedek');
      await page.locator('#site-search-results a').first().waitFor();
      await page.keyboard.press('ArrowDown');
      await focused(page.locator('#site-search-results a').first());
      await page.keyboard.press('Escape'); await closed(search); await focused(opener);
      if (width === 1440) {
        const trigger = page.locator('[data-nav-group] button').first();
        const links = page.locator('[data-nav-group]').first().locator('.nav-panel a');
        await trigger.focus(); await page.keyboard.press('ArrowDown'); await focused(links.first());
        await page.keyboard.press('End'); await focused(links.last());
        await page.keyboard.press('ArrowDown'); await focused(links.first());
        await page.keyboard.press('Home'); await focused(links.first());
        await page.keyboard.press('Escape'); await focused(trigger);
        await page.keyboard.press('Enter'); await page.keyboard.press(tabKey); await focused(links.first());
        await page.setViewportSize({ width: 390, height: 900 });
        await page.waitForFunction(() => document.activeElement?.id === 'mobile-nav-open');
      }
      const mobile = page.locator('#mobile-nav-open');
      await mobile.focus(); await page.keyboard.press('Enter');
      const nav = page.locator('#mobile-nav-dialog');
      assert(await nav.evaluate(el => el.open && el.contains(document.activeElement)));
      await page.keyboard.press('Escape'); await closed(nav); await focused(mobile);
      await page.keyboard.press('Enter');
      await page.setViewportSize({ width: 1440, height: 900 });
      await closed(nav); await focused(page.locator('[data-nav-group] button').first());
      const demo = page.locator('[data-live-demo]');
      await demo.locator('[data-demo-study]').first().focus(); await page.keyboard.press('Enter');
      const body = demo.locator('[data-demo-body]'); await focused(body);
      await page.keyboard.press('Space'); await focused(demo.locator('[data-demo-grade="good"]'));
      // A held or modified shortcut must not advance the review.
      await body.dispatchEvent('keydown', { key: '3', repeat: true, bubbles: true });
      await page.keyboard.press('Shift+1');
      assert(await demo.locator('[data-demo-grades]').isVisible());
      // The second card is a five-option question: its first option takes the focus.
      await page.keyboard.press('3'); await focused(demo.locator('[data-demo-option="0"]'));
      await demo.locator('[data-home-undo]').focus(); await page.keyboard.press('Space');
      await focused(demo.locator('[data-demo-reveal]'));
      await demo.locator('[data-demo-menu]').focus(); await page.keyboard.press('Enter');
      const dialog = demo.locator('[data-demo-dialog]');
      await dialog.locator('[data-demo-sidebar-action="Desteler"]').focus(); await page.keyboard.press('Enter');
      await closed(dialog); await focused(demo.locator('[data-demo-deck-heading]'));
      await page.keyboard.press(tabKey);
      assert(await demo.evaluate(el => el.contains(document.activeElement) && document.activeElement.getClientRects().length > 0));
      // Inline combobox suggestions must not trap Tab/Shift+Tab in their results.
      for (const route of ['/yardim/', '/sss/']) {
        await page.goto(base + route, { waitUntil: 'networkidle' });
        const input = page.locator('input[role="combobox"]').first();
        await input.fill('kart');
        await page.keyboard.press('ArrowDown');
        assert(await input.getAttribute('aria-activedescendant'));
        await focused(input);
        await page.keyboard.press(tabKey);
        assert(!(await input.evaluate(el => el === document.activeElement)), 'Tab must leave suggestions');
        await input.focus(); await page.keyboard.press('ArrowDown');
        await page.keyboard.press(name === 'webkit' ? 'Shift+Alt+Tab' : 'Shift+Tab');
        assert(!(await input.evaluate(el => el === document.activeElement)), 'Shift+Tab must leave suggestions');
      }
      await page.goto(base + '/hizli-baslangic/', { waitUntil: 'networkidle' });
      const shot = page.locator('.anki-step-shot a').first();
      await shot.focus(); await page.keyboard.press('Enter');
      const viewer = page.locator('.anki-viewer');
      const next = viewer.locator('[data-viewer-next]');
      await next.focus(); await page.keyboard.press('End');
      await page.waitForFunction(() => document.querySelector('[data-viewer-next]')?.getAttribute('aria-disabled') === 'true');
      await focused(next);
      await page.keyboard.press('ArrowLeft');
      await page.waitForFunction(() => document.querySelector('[data-viewer-next]')?.getAttribute('aria-disabled') === 'false');
      await page.keyboard.press('Home');
      await page.waitForFunction(() => document.querySelector('[data-viewer-prev]')?.getAttribute('aria-disabled') === 'true');
      await page.keyboard.press('Escape'); await closed(viewer); await focused(shot);
      // Closing goes back in history; a page opened before that lands is aborted.
      await page.waitForFunction(() => !history.state?.ankiViewer);
      await page.goto(base + '/tus-calisma-rehberi/', { waitUntil: 'networkidle' });
      const tablet = page.locator('[data-demo-simulator]');
      await tablet.locator('[data-demo-study]:enabled').first().focus(); await page.keyboard.press('Enter');
      await focused(tablet.locator('[data-demo-reveal]'));
      await page.keyboard.press('Space'); await focused(tablet.locator('[data-demo-grade="good"]'));
      await page.keyboard.press('3'); await focused(tablet.locator('[data-demo-option], [data-demo-reveal]').first());
      await tablet.locator('[data-demo-scope]').focus(); await page.keyboard.press('Enter');
      await page.keyboard.press('Escape'); await closed(tablet.locator('[data-demo-dialog]'));
      await focused(tablet.locator('[data-demo-scope]'));
      assert(await tablet.locator('[data-demo-screen="study"]').isVisible(), 'Modal Escape must not leave study');
      // Every normal tab stop must be visible, named and have a keyboard ring.
      for (const route of ['/', '/calisma-plani/', '/puan-hesapla/', '/yardim/', '/sss/', '/tus-calisma-rehberi/']) {
        await page.goto(base + route, { waitUntil: 'networkidle' });
        for (let i = 0; i < 30; i++) {
          await page.keyboard.press(tabKey);
          const state = await page.evaluate(() => {
            const el = document.activeElement;
            if (!el || el === document.body) return { body: true };
            const css = getComputedStyle(el);
            // The countdown strip's link draws its ring on ::after, clear of the strip's edge.
            const after = getComputedStyle(el, '::after');
            let ring = after.content !== 'none' && after.outlineStyle !== 'none' && parseFloat(after.outlineWidth) > 0;
            for (let node = el; node && node !== document.body; node = node.parentElement) {
              const style = getComputedStyle(node);
              ring ||= style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0;
            }
            return { visible: !!el.getClientRects().length && css.visibility !== 'hidden' && !el.closest('[inert], [hidden]'),
              ring: ring || !!(el instanceof HTMLInputElement && el.type === 'radio'),
              name: !!(el.textContent?.trim() || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.labels?.length || el.querySelector('img[alt]')),
              html: el.outerHTML.slice(0, 220) };
          });
          if (state.body) continue;
          assert(state.visible, `Hidden Tab stop on ${route}: ${state.html}`);
          assert(state.ring, `Missing focus ring on ${route}: ${state.html}`);
          assert(state.name, `Unnamed Tab stop on ${route}: ${state.html}`);
        }
      }
      assert.deepEqual(errors, []);
      report.push({ browser: name, width, passed: true });
      await page.close();
    }
  } finally { await browser.close(); }
}
console.log(JSON.stringify(report, null, 2));
