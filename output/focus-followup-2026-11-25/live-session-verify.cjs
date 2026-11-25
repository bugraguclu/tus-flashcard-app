const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('/Users/bugra/Projeler/yemek-takibi/frontend/node_modules/playwright');
const phase = process.argv[2] || 'before';
const out = __dirname;
(async () => {
  const browser = await chromium.launch({headless:true});
  try {
    const page = await browser.newPage({viewport:{width:1100,height:900}});
    await page.goto('http://localhost:8103/stopwatch');
    await page.getByRole('button',{name:'Hesapsız devam et',exact:true}).click();
    await page.getByRole('button',{name:'Kronometreyi başlat',exact:true}).click();
    await page.getByRole('button',{name:/kronometreyi başlat$/}).click();
    const note = page.getByRole('button',{name:'Çalışmaya not ekle',exact:true});
    const message = page.getByText('İyi çalışmalar',{exact:true}).locator('..');
    await message.waitFor();
    await page.getByRole('dialog').waitFor({state:'hidden'});
    await page.waitForTimeout(80);
    await note.scrollIntoViewIfNeeded();
    // The plain message is an intentional pointer shortcut for the named book action.
    const geometry = await message.evaluate(el=>({tabIndex:el.tabIndex,role:el.getAttribute('role'),name:el.getAttribute('aria-label'),hidden:el.getAttribute('aria-hidden')}));
    await note.focus();
    await page.keyboard.press('Tab');
    const tabLandsOnMessage = await message.evaluate(el=>el===document.activeElement);
    const noteSlotZIndex = await note.evaluate(el=>getComputedStyle(el.parentElement).zIndex);
    if(phase==='before') {
      assert.equal(geometry.tabIndex,0);
      assert.equal(geometry.role,null);
      assert.equal(tabLandsOnMessage,true);
    } else {
      assert.equal(geometry.tabIndex,-1);
      assert.equal(geometry.hidden,'true');
      assert.equal(noteSlotZIndex,'1');
      assert.equal(tabLandsOnMessage,false);
      // Keep the screenshot on the single named action for this note.
      await note.focus();
    }
    const card = message.locator('../../..');
    const box = await card.boundingBox();
    await page.screenshot({path:path.join(out,`live-session-${phase}-keyboard.png`),clip:{x:Math.max(0,box.x-6),y:Math.max(0,box.y-6),width:Math.min(1100-box.x+6,box.width+12),height:box.height+12}});
    // The single named keyboard action and the pointer shortcut both still open the note.
    await note.press('Enter');
    await page.getByRole('dialog').waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({state:'hidden'});
    await message.click();
    await page.getByRole('dialog').waitFor();
    const result = {phase,viewport:{width:1100,height:900},message:geometry,tabLandsOnMessage,noteSlotZIndex,keyboardOpensNote:true,namedNoteActions:await page.getByRole('button',{name:'Çalışmaya not ekle',exact:true}).count(),pointerOpensNote:true};
    fs.writeFileSync(path.join(out,`live-session-${phase}-verification.json`),JSON.stringify(result,null,2)+'\n');
    console.log(JSON.stringify(result));
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exit(1)});
