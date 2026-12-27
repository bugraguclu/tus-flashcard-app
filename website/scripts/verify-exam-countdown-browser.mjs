// Run against an isolated production preview; optionally point PLAYWRIGHT_MODULE at an existing install.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
const require = createRequire(import.meta.url);
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.COUNTDOWN_URL || 'http://127.0.0.1:4434';
const out = process.env.COUNTDOWN_OUTPUT || '../output/countdown-live-2026-12-01';
const key = 'tusankim:exam-countdown:last-seen:v1:2027-03-27';
const currentDate = '2026-12-06T12:00:00+03:00';
const oldHistory = JSON.stringify({ days: 114, seenAt: new Date('2026-12-03T12:00:00+03:00').getTime() });
const selector = '.plan-count [data-exam-days]';
const report = [];
await mkdir(out, { recursive: true });

async function open(browser, { raw = null, motion = 'no-preference', width = 1440, font = 16, blocked = false, date = currentDate } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: motion, timezoneId: 'America/Los_Angeles' });
  await context.addInitScript(({ key, raw, blocked }) => {
    if (blocked) Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError'); } });
    else if (raw !== null) localStorage.setItem(key, raw);
  }, { key, raw, blocked });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.setFixedTime(new Date(date));
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.querySelector('.plan-count [data-exam-current]')?.textContent === '111');
  if (font !== 16) await page.addStyleTag({ content: `html { font-size: ${font}px; }` });
  await page.evaluate(() => document.fonts.ready);
  return { context, page, errors, number: page.locator(selector).first() };
}
async function stored(page) { return page.evaluate(key => localStorage.getItem(key), key); }
async function entered(page) {
  await page.locator(selector).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(100); // Allow the viewport observer to deliver.
}
async function finalValue(page, expected = '111') {
  await page.waitForFunction(({selector, expected}) => document.querySelector(selector)?.textContent === expected, { selector, expected });
}

for (const [engine, type] of Object.entries({ chromium, webkit })) {
  const browser = await type.launch({ headless: true, ...(engine === 'chromium' ? { channel: 'chrome' } : {}) });
  async function check(name, run) { await run(); report.push({ engine, name }); console.log('PASS', engine, name); }
  try {
    await check('first visit: real value, no offscreen history, smaller typography', async () => {
      const {context,page,number,errors} = await open(browser);
      assert.equal(await number.textContent(), '111');
      assert.equal(await stored(page), null);
      assert.equal(await page.evaluate(() => scrollY), 0);
      assert.equal(await page.locator('[data-exam-group="next"] [data-exam-days]').first().textContent(), '111');
      assert(await number.evaluate(el => parseFloat(getComputedStyle(el).fontSize)) <= 64);
      await entered(page);
      assert.equal(JSON.parse(await stored(page)).days, 111);
      if (engine === 'chromium') await page.locator('.plan-count').screenshot({path:`${out}/sonra-desktop.png`});
      assert.deepEqual(errors, []); await context.close();
    });
    await check('remembered 114 holds for one second then descends to 111 when seen', async () => {
      const {context,page,number,errors} = await open(browser,{raw:oldHistory});
      assert.equal(await number.textContent(), '114');
      assert.equal(await page.locator('.plan-count [data-exam-current]').first().textContent(), '111');
      assert.equal(await page.locator('[data-exam-group="next"] [data-exam-days]').first().textContent(), '111');
      await page.waitForTimeout(1100);
      assert.equal(await stored(page), oldHistory, 'Header must not overwrite unseen history');
      await page.evaluate(selector => {
        window.countdownFrames = [];
        new MutationObserver(() => window.countdownFrames.push(Number(document.querySelector(selector).textContent)))
          .observe(document.querySelector(selector), {childList:true});
      }, selector);
      await entered(page);
      await page.waitForTimeout(650);
      assert.equal(await number.textContent(), '114');
      assert.equal(await stored(page), oldHistory);
      if (engine === 'chromium') await page.locator('.plan-count').screenshot({path:`${out}/eski-sayi-bekleme.png`});
      await finalValue(page);
      const frames = await page.evaluate(() => window.countdownFrames);
      assert(frames.length > 1 && frames.every((n,i) => n >= 111 && n <= 114 && (!i || n <= frames[i-1])));
      assert.equal(JSON.parse(await stored(page)).days, 111);
      assert.deepEqual(errors, []); await context.close();
    });
    await check('leaving during the hold preserves old history until the count is actually seen', async () => {
      const {context,page,number} = await open(browser,{raw:oldHistory});
      await entered(page);
      await page.evaluate(() => scrollTo({top:0,behavior:'instant'}));
      await page.waitForTimeout(1700);
      assert.equal(await stored(page), oldHistory);
      assert.equal(await number.textContent(), '114');
      await entered(page); await finalValue(page);
      assert.equal(JSON.parse(await stored(page)).days, 111);
      await context.close();
    });
    await check('same-day visits, corrupt history and blocked storage stay accurate', async () => {
      for (const options of [{raw:JSON.stringify({days:111,seenAt:new Date(currentDate).getTime()})},{raw:'{broken'},{blocked:true}]) {
        const {context,page,number,errors} = await open(browser,options);
        assert.equal(await number.textContent(),'111');
        await entered(page); await page.waitForTimeout(100);
        assert.equal(await number.textContent(),'111'); assert.deepEqual(errors,[]);
        await context.close();
      }
    });
    await check('Reduce Motion skips replay, including a live preference change', async () => {
      const reduced = await open(browser,{raw:oldHistory,motion:'reduce'});
      assert.equal(await reduced.number.textContent(),'111');
      await entered(reduced.page);
      assert.equal(JSON.parse(await stored(reduced.page)).days,111);
      await reduced.context.close();
      const live = await open(browser,{raw:oldHistory});
      await entered(live.page); await live.page.emulateMedia({reducedMotion:'reduce'}); await finalValue(live.page);
      assert.equal(JSON.parse(await stored(live.page)).days,111);
      await live.context.close();
    });
    await check('timer changes both counters at Turkey 00:00, not the device timezone', async () => {
      const context = await browser.newContext({viewport:{width:1440,height:1000},timezoneId:'America/Los_Angeles'});
      const page = await context.newPage();
      const before = new Date('2026-12-01T23:59:50+03:00');
      await page.clock.install({time:before});
      await page.goto(base,{waitUntil:'networkidle'});
      await page.clock.pauseAt(new Date('2026-12-01T23:59:55+03:00'));
      await page.clock.runFor(4999);
      assert.equal(await page.locator(selector).first().textContent(),'116');
      assert.equal(await page.locator('[data-exam-group="next"] [data-exam-days]').first().textContent(),'116');
      await page.clock.runFor(1);
      assert.equal(await page.locator(selector).first().textContent(),'115');
      assert.equal(await page.locator('[data-exam-group="next"] [data-exam-days]').first().textContent(),'115');
      await page.clock.fastForward(86400000);
      assert.equal(await page.locator(selector).first().textContent(),'114','Midnight timer re-arms');
      await context.close();
    });
    await check('pageshow/focus/background recovery and exam expiry recompute absolute days', async () => {
      const {context,page,number} = await open(browser);
      await entered(page);
      await page.clock.setFixedTime(new Date('2026-12-09T12:00:00+03:00'));
      await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
      assert.equal(await number.textContent(),'108');
      await page.evaluate(() => { Object.defineProperty(document,'hidden',{value:true,configurable:true}); document.dispatchEvent(new Event('visibilitychange')); });
      await page.clock.setFixedTime(new Date('2026-12-10T12:00:00+03:00'));
      await page.evaluate(() => { Object.defineProperty(document,'hidden',{value:false,configurable:true}); document.dispatchEvent(new Event('visibilitychange')); });
      await finalValue(page,'107');
      await page.clock.setFixedTime(new Date('2027-03-27T23:59:59+03:00'));
      await page.evaluate(() => dispatchEvent(new Event('focus')));
      assert.equal(await number.textContent(),'0');
      assert.equal(await page.locator('.plan-count-list > li:visible').count(),2);
      await page.clock.setFixedTime(new Date('2027-03-28T00:00:00+03:00'));
      await page.evaluate(() => dispatchEvent(new Event('focus')));
      // Two slots always: August moves left, the undated next period fills the right.
      assert.deepEqual(await page.locator('.plan-count-list > li:visible h3').allTextContents(),['2027-TUS 2. Dönem','2028-TUS 1. Dönem']);
      assert.equal(await page.locator('[data-exam-group="next"] [data-exam-date]:visible').getAttribute('data-exam-date'),'2027-08-22');
      await page.clock.setFixedTime(new Date('2027-08-23T00:00:00+03:00'));
      await page.evaluate(() => dispatchEvent(new Event('focus')));
      assert.deepEqual(await page.locator('.plan-count-list > li:visible h3').allTextContents(),['2028-TUS 1. Dönem','2028-TUS 2. Dönem']);
      assert.equal(await page.locator('[data-exam-fallback]').isVisible(),true);
      await context.close();
    });
    for (const width of [320,390,768,1440]) for (const font of [16,32]) {
      await check(`layout ${width}px / ${font}px text`,async () => {
        const {context,page,errors} = await open(browser,{width,font,motion:'reduce'});
        const metrics = await page.locator('.plan-count').evaluate(el => ({
          overflow:document.documentElement.scrollWidth-innerWidth,
          clipped:[...el.querySelectorAll('h2,h3,dt,dd,time,small,[data-exam-days]')].filter(node => {
            const r=node.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth+1 || node.scrollWidth > node.clientWidth+1;
          }).map(node => node.outerHTML),
        }));
        assert(metrics.overflow<=1); assert.deepEqual(metrics.clipped,[]); assert.deepEqual(errors,[]);
        if (engine==='chromium' && width===390 && font===16) await page.locator('.plan-count').screenshot({path:`${out}/sonra-mobile.png`});
        await context.close();
      });
    }
  } finally { await browser.close(); }
}
await writeFile(`${out}/verification.json`,JSON.stringify(report,null,2));
console.log(`PASS: ${report.length} browser cases across Chromium and WebKit.`);
