const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.TUS_PLAYWRIGHT_MODULE || '/Users/bugra/Projeler/yemek-takibi/frontend/node_modules/playwright');
const phase = process.argv[2] || 'after';
const base = process.env.TUS_FOCUS_URL || 'http://localhost:8103';
const results = [];
fs.rmSync(path.join(__dirname,`${phase}-failure.txt`),{force:true});
async function open(page, route) {
 await page.goto(base+route,{waitUntil:'networkidle',timeout:90000});
 const skip=page.getByRole('button',{name:'Hesapsız devam et',exact:true});
 if(await skip.count()){await skip.click();await page.goto(base+route,{waitUntil:'networkidle'});}
}
async function state(target) {
 return target.evaluate(e=>{
  const css=x=>{const s=getComputedStyle(x);return {background:s.backgroundImage,outline:s.outlineStyle,width:s.outlineWidth,radius:s.borderRadius};};
  const f=e.querySelector('[data-focus-face]');
  return {target:css(e),face:f?css(f):null,rect:e.getBoundingClientRect().toJSON(),faceRect:f?.getBoundingClientRect().toJSON()};
 });
}
async function keyboard(page,target){await target.focus();await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');if(!await target.evaluate(e=>document.activeElement===e))await target.focus();}
async function snap(page,target,name,xpad=90,ypad=30){const r=await target.boundingBox(),v=page.viewportSize();const x=Math.max(0,r.x-xpad),y=Math.max(0,r.y-ypad);await page.screenshot({path:path.join(__dirname,`${phase}-${name}.png`),clip:{x,y,width:Math.min(v.width-x,r.width+2*xpad),height:Math.min(v.height-y,r.height+2*ypad)}});}
async function run(engine,width,theme,capture){
 const browser=await engine.launch(engine===chromium?{args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']}:{});
 const context=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:capture?2:1,reducedMotion:'reduce'});
 if(engine===chromium)await context.grantPermissions(['microphone']);
 const page=await context.newPage();
 try{
 await open(page,'/settings/general');
 await page.getByRole('tab',{name:theme==='dark'?'Koyu':'Açık',exact:true}).click();
 const save=page.getByRole('button',{name:'Ayarları kaydet',exact:true});
 if(await save.isEnabled()){
  await save.click();
  await page.getByRole('button',{name:'Ayarlar kaydedildi',exact:true}).waitFor();
 }
 await open(page,'/browser');
 const search=page.getByRole('searchbox').first();await search.fill('odak');
 const clear=page.getByRole('button',{name:'Aramayı temizle',exact:true});
 await clear.hover();const hover=await state(clear);
 if(phase==='after'){assert.equal(hover.target.background,'none');assert.match(hover.face.background,/linear-gradient/);assert.equal(hover.rect.width,44);assert.equal(hover.faceRect.width,20);}else{assert.equal(hover.face,null);assert.match(hover.target.background,/linear-gradient/);}
 if(capture)await snap(page,clear,'search-hover');
 await page.mouse.move(0,0);await keyboard(page,clear);const focus=await state(clear);
 if(phase==='after'){assert.equal(focus.target.outline,'none');assert.equal(focus.face.outline,'solid');}
 if(capture)await snap(page,clear,'search-keyboard');
 await page.keyboard.press('Space');assert.equal(await search.inputValue(),'');assert.equal(new URL(page.url()).pathname,'/browser');
 results.push({engine:engine.name(),width,theme,case:'search clear hover, keyboard, 44pt target and Space clearing',hover,focus,pass:true});
 await open(page,'/sign-in');
 const password=page.getByLabel('Şifre',{exact:true});await password.fill('OrnekSifre123');
 const show=page.getByRole('button',{name:'Şifreyi göster',exact:true});await show.hover();const ph=await state(show);
 if(phase==='after'){assert.ok(parseFloat(ph.target.radius)>0);assert.equal(ph.rect.width,44);}
 if(capture)await snap(page,show,'password-hover');
 await page.mouse.move(0,0);await keyboard(page,show);const pf=await state(show);
 if(capture)await snap(page,show,'password-keyboard');
 await page.keyboard.press('Space');assert.equal(await password.evaluate(e=>e.type),'text');
 const hide=page.getByRole('button',{name:'Şifreyi gizle',exact:true});await hide.click();assert.equal(await password.evaluate(e=>e.type),'password');
 assert.equal(await password.inputValue(),'OrnekSifre123');
 results.push({engine:engine.name(),width,theme,case:'password accessory rounded feedback and show/hide preserving value',hover:ph,focus:pf,pass:true});
 if(engine===chromium){
  await open(page,'/editor');await page.getByRole('button',{name:'Ek ekle',exact:true}).first().click();
  await page.getByRole('menuitem',{name:'Ses kaydet',exact:true}).click();
  await page.getByRole('button',{name:'Kaydı başlat',exact:true}).click();
  const pause=page.getByRole('button',{name:'Kaydı duraklat',exact:true});await pause.waitFor();
  await pause.hover();const ah=await state(pause);
  if(phase==='after'){assert.equal(ah.target.background,'none');assert.match(ah.face.background,/linear-gradient/);assert.equal(ah.faceRect.width,48);}else assert.equal(ah.face,null);
  if(capture)await snap(page,pause,'recorder-hover',60,28);
  await page.mouse.move(0,0);await keyboard(page,pause);const af=await state(pause);
  if(phase==='after'){assert.equal(af.target.outline,'none');assert.equal(af.face.outline,'solid');}
  if(capture)await snap(page,pause,'recorder-keyboard',60,28);
  await page.keyboard.press('Space');
  const resume=page.getByRole('button',{name:'Kayda devam et',exact:true});await resume.waitFor();
  // The caption is part of the original wide target, even though only the round face is tinted.
  const rr=await resume.boundingBox();await resume.click({position:{x:rr.width/2,y:rr.height-3}});await pause.waitFor();
  await page.getByRole('button',{name:'Kaydı bitir',exact:true}).click();
  const redo=page.getByRole('button',{name:'Yeniden kaydet',exact:true});await redo.waitFor();
  if(phase==='after')assert.ok((await state(redo)).face);
  results.push({engine:engine.name(),width,theme,case:'recorder pause/resume/redo face, Space and caption click (synthetic microphone)',hover:ah,focus:af,pass:true});
 }
 console.log('PASS',engine.name(),width,theme);
 }finally{await browser.close();}
}
(async()=>{
 const cases=phase==='before'?[[chromium,1000,'dark',true]]:[[chromium,1000,'dark',true],[chromium,390,'light',false],[webkit,1000,'dark',false],[webkit,390,'light',false]];
 for(const args of cases)await run(...args);
 fs.writeFileSync(path.join(__dirname,`${phase}-verification.json`),JSON.stringify(results,null,2));
})().catch(e=>{console.error(e);fs.writeFileSync(path.join(__dirname,`${phase}-failure.txt`),e.stack);process.exit(1)});
