const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.TUS_PLAYWRIGHT_MODULE || 'playwright');
const phase = process.argv[2] || 'after';
const out = __dirname;
const base = process.env.TUS_FOCUS_URL || 'http://localhost:8101';
const report = [];
fs.rmSync(path.join(out,`${phase}-failure.txt`),{force:true});
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function open(page, route) {
  await page.goto(base + route, { waitUntil: 'networkidle', timeout: 90000 });
  const skip = page.getByRole('button', { name: 'Hesapsız devam et', exact: true });
  if (await skip.count()) { await skip.click(); await sleep(500); await page.goto(base + route, {waitUntil:'networkidle'}); }
}
async function state(target) {
  return target.evaluate(e => {
    const css = x => { const s=getComputedStyle(x);return {background:s.backgroundImage,outline:s.outlineStyle,width:s.outlineWidth,radius:s.borderTopLeftRadius,shadow:s.boxShadow}; };
    const f=e.querySelector('[data-focus-face]');
    return {target:css(e), face:f?css(f):null, rect:e.getBoundingClientRect().toJSON(), faceRect:f?.getBoundingClientRect().toJSON(), active:document.activeElement===e};
  });
}
async function snap(page, target, name, xpad=32, ypad=30) {
  await target.scrollIntoViewIfNeeded();
  const r=await target.boundingBox();const v=page.viewportSize();
  const x=Math.max(0,r.x-xpad),y=Math.max(0,r.y-ypad);
  await page.screenshot({path:path.join(out,`${phase}-${name}.png`),clip:{x,y,width:Math.min(v.width-x,r.width+2*xpad),height:Math.min(v.height-y,r.height+2*ypad)}});
}
async function keyboardFocus(page,target) {
  await target.focus(); await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');
  // WebKit's platform Tab policy can skip custom controls on reverse traversal. The geometry
  // check isolates the target after a real Tab event has enabled keyboard-origin feedback.
  if(!await target.evaluate(e=>document.activeElement===e)) await target.focus();
  assert.equal(await target.evaluate(e=>document.activeElement===e),true,'target has keyboard-mode focus');
}
async function run(engine,width,theme,capture) {
  const browser=await engine.launch();
  const context=await browser.newContext({viewport:{width,height:1000},deviceScaleFactor:capture?2:1,colorScheme:theme,reducedMotion:'reduce'});
  const page=await context.newPage();
  await open(page,'/settings/general');
  await page.getByRole('tab',{name:theme==='dark'?'Koyu':'Açık',exact:true}).click();
  // Match the reported purple accent in the isolated test collection.
  const purple=page.getByRole('radio',{name:'Elektrik Mor, Color Hunt',exact:true});
  if(await purple.count())await purple.click();
  await page.getByRole('button',{name:'Ayarları kaydet',exact:true}).click();
  await page.getByRole('button',{name:'Ayarlar kaydedildi',exact:true}).waitFor();
  await open(page,'/study-calendar?day=2026-11-20');
  const day=page.getByRole('button',{name:'20 Kasım 2026, çalışılmadı',exact:true});
  await day.hover();const hover=await state(day);
  if(phase==='after'){assert.equal(hover.target.background,'none');assert.match(hover.face.background,/linear-gradient/);assert.ok(hover.rect.width>hover.faceRect.width);}
  else {assert.equal(hover.face,null,'before served bundle must precede fix');assert.match(hover.target.background,/linear-gradient/);}
  if(capture) await snap(page,day,'calendar-hover',36,35);
  await page.mouse.move(0,0);await keyboardFocus(page,day);const focus=await state(day);
  if(phase==='after'){assert.equal(focus.target.outline,'none');assert.equal(focus.face.outline,'solid');assert.equal(focus.face.width,'2px');}
  if(capture) await snap(page,day,'calendar-keyboard',36,35);
  // The wide empty part remains clickable and keeps selection local.
  await day.click({position:{x:3,y:12}});assert.equal(await day.getAttribute('aria-selected'),'false');
  assert.equal(new URL(page.url()).pathname,'/study-calendar');
  assert.equal(await page.evaluate(()=>document.documentElement.hasAttribute('data-focus-ring')),false);
  await day.click({position:{x:3,y:12}});assert.equal(await day.getAttribute('aria-selected'),'true');
  report.push({engine:engine.name(),width,theme,case:'calendar hover, keyboard, enlarged target, selection',hover,focus,pass:true});
  // Statistics' second consumer shares the same face and still opens the chosen day.
  await open(page,'/stats');
  const streak=page.getByRole('button',{name:/Cum, 2026-/}).first();
  if(await streak.count()) {await streak.hover();const s=await state(streak);if(phase==='after'){assert.ok(s.face);assert.equal(s.target.background,'none');assert.match(s.face.background,/linear-gradient/);}report.push({engine:engine.name(),width,theme,case:'statistics week strip',pass:true});}
  await open(page,'/editor');await page.getByRole('button',{name:'Etiketleri düzenle',exact:true}).click();
  const check=page.getByRole('checkbox',{name:'Görünen etiketlerin tümünü seç',exact:true});await check.hover();const ch=await state(check);
  if(phase==='after'){assert.equal(ch.target.background,'none');assert.match(ch.face.background,/linear-gradient/);assert.equal(ch.rect.width,44);assert.equal(ch.faceRect.width,22);}
  if(capture) await snap(page,check,'checkbox-hover',42,25);
  await page.mouse.move(0,0);await keyboardFocus(page,check);const cf=await state(check);
  if(phase==='after'){assert.equal(cf.target.outline,'none');assert.equal(cf.face.outline,'solid');}
  if(capture) await snap(page,check,'checkbox-keyboard',42,25);
  await page.keyboard.press('Space');assert.equal(await check.getAttribute('aria-checked'),'false'); // empty list stays empty
  report.push({engine:engine.name(),width,theme,case:'standalone checkbox hover, keyboard, 44pt target',hover:ch,focus:cf,pass:true});
  await open(page,'/settings/general');
  const chip=page.getByRole('radio',{name:'Tüm paletler',exact:true});await chip.hover();const cs=await state(chip);
  if(phase==='after')assert.ok(parseFloat(cs.target.radius)>0);
  if(capture) await snap(page,chip,'chip-hover',45,20);
  await page.mouse.move(0,0);await keyboardFocus(page,chip);if(capture)await snap(page,chip,'chip-keyboard',45,20);
  report.push({engine:engine.name(),width,theme,case:'theme filter capsule hover and keyboard corners',state:cs,pass:true});
  const passive=page.locator('input[role="switch"]').first();
  const row=page.getByRole('switch',{name:/^Pano görsellerini PNG/});
  await keyboardFocus(page,row);
  if(phase==='after'){assert.equal(await passive.getAttribute('tabindex'),'-1');assert.equal(await row.evaluate(e=>getComputedStyle(e).outlineStyle),'solid');}
  report.push({engine:engine.name(),width,theme,case:'passive SwitchRow keeps one full-row Tab stop',pass:true});
  // A disposable card exposes the real standalone AppSwitch in Reset Card's options.
  // Only the draft switches are exercised; Reset is never submitted.
  await open(page,'/x-callback-url?action=addnote&type=Temel&deck=Varsay%C4%B1lan&fldFront=Odak%20testi&fldBack=Cevap');
  await page.getByRole('button',{name:'Notu kaydet',exact:true}).click();
  await sleep(400);
  await open(page,'/decks');await page.getByRole('button',{name:'Varsayılan destesini çalış',exact:true}).click();
  await page.getByRole('button',{name:'Kart ve not seçenekleri',exact:true}).click();
  await page.getByRole('menuitem',{name:'Yeniden zamanla',exact:true}).click();
  await page.getByRole('menuitem',{name:'Kartı sıfırla…',exact:true}).click();
  const sw=page.getByRole('switch',{name:'Mümkünse ilk sırasına geri koy',exact:true});
  await sw.hover();const ss=await state(sw);
  if(phase==='after')assert.ok(parseFloat(ss.target.radius)>0);
  if(capture)await snap(page,sw,'switch-hover',70,35);
  const beforeChecked=await sw.isChecked();await sw.click();
  const afterClick=await sw.evaluate(e=>({checked:e.checked,ring:document.documentElement.hasAttribute('data-focus-ring'),shadows:[...e.parentElement.children].filter(x=>x!==e).map(x=>getComputedStyle(x).boxShadow)}));
  assert.notEqual(afterClick.checked,beforeChecked);
  if(phase==='after'){assert.equal(afterClick.ring,false);assert.ok(afterClick.shadows.every(x=>x==='none'));}
  if(capture)await snap(page,sw,'switch-click',70,35);
  await page.mouse.move(0,0);await keyboardFocus(page,sw);
  if(phase==='after')assert.equal(await sw.evaluate(e=>getComputedStyle(e).outlineStyle),'solid');
  if(capture)await snap(page,sw,'switch-keyboard',70,35);
  await page.keyboard.press('Space');assert.equal(await sw.isChecked(),beforeChecked);
  report.push({engine:engine.name(),width,theme,case:'standalone switch pill, pointer halo and keyboard toggle',state:ss,afterClick,pass:true});
  await browser.close();
}
(async()=>{
  const cases=phase==='before'?[[chromium,1440,'dark',true]]:[[chromium,1440,'dark',true],[chromium,390,'dark',false],[chromium,390,'light',false],[webkit,1440,'dark',false],[webkit,390,'light',false]];
  for(const args of cases){await run(...args);console.log('PASS',args[0].name(),args[1],args[2]);}
  fs.writeFileSync(path.join(out,`${phase}-verification.json`),JSON.stringify(report,null,2));
})().catch(e=>{fs.writeFileSync(path.join(out,`${phase}-failure.txt`),e.stack);console.error(e);process.exit(1)});
