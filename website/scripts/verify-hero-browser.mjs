// Run against the built local preview. Uses the host's existing browser installation.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const pw = await import(process.env.PLAYWRIGHT_MODULE_PATH ? pathToFileURL(process.env.PLAYWRIGHT_MODULE_PATH).href : 'playwright');
const origin = process.env.HERO_PREVIEW_URL ?? 'http://127.0.0.1:4345';
const out = path.resolve(process.argv[2] ?? '../output/doping-hafiza-2026-11-30');
await fs.mkdir(out, { recursive: true });
const results = [];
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
      const active=()=>page.evaluate(()=>[...document.querySelectorAll('[data-slide]')].findIndex(s=>!s.inert));
      assert.equal(await active(),0);
      assert.equal(await root.getAttribute('data-playing'),null);
      assert.equal(await page.evaluate(()=>scrollY),0);
      for(let i=0;i<6;i++) {
        await dots.nth(i).click();
        await page.waitForFunction(i=>Math.abs(document.querySelector('[data-track]').scrollLeft-i*innerWidth)<2,i);
        assert.equal(await active(),i);
        assert.equal(await root.locator('[data-slide]:not([inert])').count(),1);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        const image=root.locator('[data-slide]').nth(i).locator('img');
        await image.evaluate(img=>img.decode());
        assert(await image.evaluate(img=>img.naturalWidth>0));
        if(engine==='chromium' && [390,1440].includes(width)) await root.screenshot({path:path.join(out,`sonra-slayt-${i+1}-${width}.png`)});
      }
      await dots.nth(5).press('Home'); assert.equal(await active(),0);
      await dots.nth(0).press('ArrowLeft'); assert.equal(await active(),5);
      await dots.nth(5).press('ArrowRight'); assert.equal(await active(),0);
      await page.setViewportSize({width:width+37,height:1000});
      await dots.nth(3).click();
      await page.setViewportSize({width,height:1000});
      await page.waitForFunction(()=>Math.abs(document.querySelector('[data-track]').scrollLeft-3*innerWidth)<2);
      assert.equal(await active(),3);
      // Tab from the visible CTA must skip every off-screen slide.
      await root.locator('[data-slide]').nth(3).locator('a').focus();
      await page.keyboard.press('Tab');
      assert(await page.evaluate(()=>!document.activeElement.closest('[data-slide][inert]')));
      for(const [route,selector,name] of [['/fiyatlar/','[data-tiers]','fiyat'],['/ozellikler/','.feature-scene','ozellikler']]) {
        await page.goto(origin+route); await page.evaluate(()=>document.fonts.ready);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        assert.equal(await page.locator('img').evaluateAll(imgs=>imgs.filter(i=>i.complete && i.naturalWidth===0).length),0);
        if(engine==='chromium' && [390,1440].includes(width)) await page.locator(selector).screenshot({path:path.join(out,`sonra-${name}-${width}.png`)});
      }
      await page.goto(origin);
      await page.addStyleTag({content: 'html { font-size: 200% !important; }'});
      for (let i = 0; i < 6; i++) {
        await dots.nth(i).click();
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
        assert(layout.target >= 44, 'touch target below 44px');
      }
      if (await page.locator('#mobile-nav-open').isVisible()) {
        await page.locator('#mobile-nav-open').click();
        assert(await page.locator('#mobile-nav-dialog').isVisible());
        await page.locator('#mobile-nav-close').click();
      }
      assert.deepEqual(errors,[]);
      results.push({engine,width,slides:6,keyboard:true,resize:true,noOverflow:true,reduceMotion:true,text200:true,errors});
      await page.close();
    }
    // Real timer: advances on its own, holds under the mouse, suspends off-screen. No pause
    // button: the owner removed it (3c485456).
    const p=await browser.newPage({viewport:{width:1440,height:1000}});
    await p.goto(origin);
    await p.waitForSelector('[data-hero-slider][data-playing]');
    assert.equal(await p.locator('[data-rotation]').count(),0);
    await p.mouse.move(0,0);
    await p.waitForFunction(()=>document.querySelector('[data-dot][aria-current="true"]').getAttribute('data-dot')==='1',{},{timeout:10000});
    await p.mouse.move(720,300);
    await p.waitForFunction(()=>!document.querySelector('[data-hero-slider]').hasAttribute('data-playing'));
    await p.mouse.move(0,0);
    await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
    await p.waitForFunction(()=>!document.querySelector('[data-hero-slider]').hasAttribute('data-playing'));
    results.push({engine,rotation:'advance/hover/offscreen passed'});
    await p.close();
  } finally { await browser.close(); }
}
await fs.writeFile(path.join(out,'verification.json'),JSON.stringify({testedAt:new Date().toISOString(),results},null,2));
console.log(JSON.stringify(results,null,2));
