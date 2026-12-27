// Run against the built local preview. Uses the host's existing browser installation.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const pw = await import(process.env.PLAYWRIGHT_MODULE_PATH ? pathToFileURL(process.env.PLAYWRIGHT_MODULE_PATH).href : 'playwright');
const origin = process.env.HERO_PREVIEW_URL ?? 'http://127.0.0.1:4345';
const SLIDES = 7;
const out = path.resolve(process.argv[2] ?? '../output/doping-hafiza-2026-11-30');
await fs.mkdir(out, { recursive: true });
const results = [];

// Every slide is a layer moved by `translate`; the one on show stands at 0 and is the only one not inert.
const active = (page) => page.evaluate(() => [...document.querySelectorAll('[data-slide]')].findIndex(s => !s.inert));
const atSlide = (page, index) => page.waitForFunction(i => {
  const track = document.querySelector('[data-track]').getBoundingClientRect();
  const slide = document.querySelectorAll('[data-slide]')[i];
  return !slide.inert && Math.abs(slide.getBoundingClientRect().left - track.left) < 2;
}, index);
const select = async (page, index) => {
  await page.locator('[data-dot]').nth(index).click();
  await atSlide(page, index);
};
const checkControls = async (page, label) => {
  const layout = await page.evaluate(() => {
    const rect = node => {
      const r = node.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
    };
    const root = rect(document.querySelector('[data-hero-slider]'));
    const arrows = [...document.querySelectorAll('.hero-arrow')].map(rect);
    const dots = rect(document.querySelector('.hero-dots'));
    const actions = [...document.querySelectorAll('[data-slide]:not([inert]) .hero-btn')].map(rect);
    const overlap = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    return { arrows, inside: arrows.every(a => a.left >= root.left && a.right <= root.right && a.top >= root.top && a.bottom <= root.bottom),
      overlap: overlap(arrows[0], arrows[1]) || arrows.some(a => overlap(a, dots)),
      centered: arrows.every(a => Math.abs((a.top + a.bottom) / 2 - (root.top + root.bottom) / 2) < 1),
      actionOverlap: arrows.some(a => actions.some(action => overlap(a, action))) };
  });
  // The arrows show on wide windows only; on phones a swipe or the bars move the slides.
  if (layout.arrows.every(a => a.width === 0)) return;
  for (const arrow of layout.arrows) assert(arrow.width >= 44 && arrow.height >= 44, `${label}: hidden or undersized arrow`);
  assert(layout.inside, `${label}: arrow outside banner`);
  assert(!layout.overlap, `${label}: navigation controls overlap`);
  assert(layout.centered, `${label}: arrow is not vertically centered`);
  assert(!layout.actionOverlap, `${label}: arrow overlaps slide actions`);
};

for (const engine of ['chromium', 'webkit']) {
  const browser = await pw[engine].launch({ headless: true,
    ...(process.env[`${engine.toUpperCase()}_EXECUTABLE`] ? {executablePath:process.env[`${engine.toUpperCase()}_EXECUTABLE`]} : {}) });
  try {
    for (const width of [320, 390, 900, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
      const errors=[]; page.on('pageerror',e=>errors.push(e.message));
      await page.goto(origin); await page.evaluate(()=>document.fonts.ready);
      const root=page.locator('[data-hero-slider]');
      const dots=root.locator('[data-dot]');
      await atSlide(page, 0);
      assert.equal(await active(page),0);
      assert.equal(await root.getAttribute('data-playing'),null);
      assert.equal(await page.evaluate(()=>scrollY),0);
      await checkControls(page, `${engine}/${width}`);
      assert.equal(await root.locator('[data-slide]').count(), SLIDES);
      for(let i=0;i<SLIDES;i++) {
        await select(page, i);
        assert.equal(await active(page),i);
        assert.equal(await root.locator('[data-slide]:not([inert])').count(),1);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        const image=root.locator('[data-slide]').nth(i).locator('img');
        await page.waitForFunction(img => img.complete && img.naturalWidth > 0, await image.elementHandle());
        await image.evaluate(img=>img.decode());
        assert(await image.evaluate(img=>img.naturalWidth>0));
        if(engine==='chromium' && [390,1440].includes(width)) await root.screenshot({path:path.join(out,`sonra-slayt-${i+1}-${width}.png`)});
      }
      // Both arrows go round from the last slide to the first and back.
      await root.locator('[data-next]').dispatchEvent('click'); await atSlide(page, 0);
      await root.locator('[data-prev]').dispatchEvent('click'); await atSlide(page, SLIDES - 1);
      await dots.nth(SLIDES - 1).press('Home'); await atSlide(page, 0);
      await dots.nth(0).press('ArrowLeft'); await atSlide(page, SLIDES - 1);
      await dots.nth(SLIDES - 1).press('ArrowRight'); await atSlide(page, 0);
      await page.setViewportSize({width:width+37,height:1000});
      await select(page, 3);
      await page.setViewportSize({width,height:1000});
      await atSlide(page, 3);
      // Tab from the visible CTA must skip every off-screen slide.
      await root.locator('[data-slide]').nth(3).locator('a').focus();
      await page.keyboard.press('Tab');
      assert(await page.evaluate(()=>!document.activeElement.closest('[data-slide][inert]')));
      for(const [route,selector,name] of [['/fiyatlar/','[data-tiers]','fiyat'],['/ozellikler/','#kartlar','ozellikler']]) {
        await page.goto(origin+route); await page.evaluate(()=>document.fonts.ready);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        assert.equal(await page.locator('img').evaluateAll(imgs=>imgs.filter(i=>i.complete && i.naturalWidth===0).length),0);
        if(engine==='chromium' && [390,1440].includes(width)) await page.locator(selector).screenshot({path:path.join(out,`sonra-${name}-${width}.png`)});
      }
      await page.goto(origin);
      await page.addStyleTag({content: 'html { font-size: 200% !important; }'});
      for (let i = 0; i < SLIDES; i++) {
        await select(page, i);
        const layout = await page.evaluate(i => {
          const slide = document.querySelectorAll('[data-slide]')[i];
          const copy = slide.querySelector('.hero-slide-copy').getBoundingClientRect();
          const rect = slide.getBoundingClientRect();
          return { overflow: document.documentElement.scrollWidth - innerWidth,
            fits: copy.bottom <= rect.bottom && copy.right <= rect.right + 1,
            target: document.querySelector('[data-dot]').getBoundingClientRect().width };
        }, i);
        assert.equal(layout.overflow, 0, `${engine}/${width}/200%: overflow`);
        assert(layout.fits, `${engine}/${width}/200%: clipped copy`);
        // Seven bars and the freeze button share a 320 px row, so there the bars narrow.
        assert(layout.target >= (width < 360 ? 32 : 43), `touch target ${layout.target}px`);
        await checkControls(page, `${engine}/${width}/200%/slide${i + 1}`);
      }
      if (await page.locator('#mobile-nav-open').isVisible()) {
        await page.locator('#mobile-nav-open').click();
        assert(await page.locator('#mobile-nav-dialog').isVisible());
        await page.locator('#mobile-nav-close').click();
      }
      assert.deepEqual(errors,[]);
      results.push({engine,width,slides:SLIDES,keyboard:true,resize:true,infiniteArrows:true,visibleArrows:true,noOverflow:true,reduceMotion:true,text200:true,errors});
      await page.close();
    }
    // With motion allowed, the slide after the last one must come in from the next side in one move.
    // A long backwards journey through all slides would pass an index-only wrap test.
    const motion = await browser.newPage({viewport:{width:390,height:1000}});
    await motion.goto(origin);
    await motion.mouse.move(0,0);
    for (const [from, to, selector, direction] of [[SLIDES - 1,0,'[data-next]',1],[0,SLIDES - 1,'[data-prev]',-1]]) {
      await select(motion, from);
      await motion.evaluate((to) => {
        const track = document.querySelector('[data-track]').getBoundingClientRect();
        const slide = document.querySelectorAll('[data-slide]')[to];
        const trace = window.__heroTrace = { width: track.width, offsets: [], on: true };
        const note = () => { trace.offsets.push(slide.getBoundingClientRect().left - track.left); if (trace.on) requestAnimationFrame(note); };
        requestAnimationFrame(note);
      }, to);
      await motion.locator(selector).dispatchEvent('click');
      await atSlide(motion, to);
      const { offsets, width } = await motion.evaluate(() => { window.__heroTrace.on = false; return window.__heroTrace; });
      const seen = offsets.filter(x => Math.abs(x) < width - 1);
      assert(seen.length > 5 && seen.every(x => x * direction > -2), `${engine}: boundary wrap came in from the wrong side`);
      assert(seen.every((x, i) => !i || Math.abs(x) <= Math.abs(seen[i - 1]) + 1), `${engine}: boundary wrap moved back and forth`);
    }
    // Rapid actions retain their requested destination even while the first smooth move runs.
    await select(motion, SLIDES - 1);
    await motion.evaluate(() => {
      for (let i = 0; i < 3; i++) document.querySelector('[data-next]').click();
    });
    await atSlide(motion, 2);
    await motion.evaluate(() => {
      for (let i = 0; i < 3; i++) document.querySelector('[data-prev]').click();
    });
    await atSlide(motion, SLIDES - 1);
    await motion.locator('[data-next]').dispatchEvent('click');
    await motion.setViewportSize({width:427,height:1000});
    await atSlide(motion, 0);
    await checkControls(motion, `${engine}/resize-during-wrap`);
    results.push({engine,smoothWrapDirection:true,rapidArrows:true,resizeDuringWrap:true});
    await motion.close();

    // Real timer: advances on its own, keeps running under the mouse (the owner's choice), suspends
    // off-screen. A click on the banner, or the small button beside the bars, freezes and releases it.
    const p=await browser.newPage({viewport:{width:1440,height:1000}});
    await p.goto(origin);
    await p.waitForSelector('[data-hero-slider][data-playing]');
    const bar = () => p.evaluate(()=>getComputedStyle(document.querySelector('[data-dot][aria-current="true"] span'),'::after').transform);
    const button = p.locator('[data-pause]');
    await p.waitForTimeout(1000);
    await p.mouse.click(720,300);
    assert.equal(await button.getAttribute('aria-label'),'Slaytları oynat');
    await p.waitForTimeout(300); // the browser stops the running bar on its next frame
    const frozen = await bar();
    assert.notEqual(frozen,'matrix(1, 0, 0, 1, 0, 0)');
    await p.waitForTimeout(7000);
    assert.equal(await bar(),frozen,'the bar moved while frozen');
    assert.equal(await active(p),0,'the slide moved while frozen');
    await button.click();
    assert.equal(await button.getAttribute('aria-label'),'Slaytları durdur');
    // The pause mark shows for a moment after going on, then fades; while the slides run nothing shows.
    const seen = () => button.evaluate(el => Number(getComputedStyle(el).opacity));
    await p.mouse.move(5,5); await button.evaluate(el => el.blur()); await p.waitForTimeout(900); assert.equal(await seen(),1);
    await p.waitForTimeout(2200); assert.equal(await seen(),0);
    // A slide chosen while frozen shows and stays.
    await button.click(); await select(p,3); await p.waitForTimeout(7500); assert.equal(await active(p),3);
    await p.mouse.click(720,300); await p.waitForSelector('[data-hero-slider][data-playing]');
    // A drag moves the slides and does not freeze them; a link on the banner keeps its own job.
    await p.mouse.move(900,300); await p.mouse.down(); await p.mouse.move(500,300,{steps:8}); await p.mouse.up(); await atSlide(p,4);
    assert.equal(await p.locator('[data-hero-slider][data-paused]').count(),0);
    await select(p,0);
    await p.mouse.move(0,0);
    await p.waitForFunction(()=>document.querySelector('[data-dot][aria-current="true"]').getAttribute('data-dot')==='1',{},{timeout:10000});
    await p.mouse.move(720,300);
    await p.waitForFunction(()=>document.querySelector('[data-dot][aria-current="true"]').getAttribute('data-dot')==='2',{},{timeout:10000});
    await p.mouse.move(0,0);
    await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
    await p.waitForFunction(()=>!document.querySelector('[data-hero-slider]').hasAttribute('data-playing'));
    results.push({engine,rotation:'freeze/advance/hover/offscreen passed'});
    await p.close();
  } finally { await browser.close(); }
}
await fs.writeFile(path.join(out,'verification.json'),JSON.stringify({testedAt:new Date().toISOString(),results},null,2));
console.log(JSON.stringify(results,null,2));
