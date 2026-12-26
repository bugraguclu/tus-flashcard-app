import { appDialog, deleteDeck, expect, openDeck, revealAndGrade, searchCards, settle, startFresh, studyCounts, test, visible } from './helpers';

test('five options: a question is written, studied and graded by the tapped option', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await page.goto('/settings/newStudy');
    await visible(page.getByRole('switch', { name: /[Çç]oktan seçmeli/ })).click();
    await visible(page.getByLabel('Ayarları kaydet')).click();
    await settle(page);
    await page.goto('/editor');
    await visible(page.getByRole('tab', { name: /5 şıklı|Çoktan seçmeli/ })).click();
    const texts = ['Kalsitonin hangi hücreden salgılanır?', 'Paratiroid esas hücresi', 'Tiroid folikül hücresi', 'Tiroid C hücresi', 'Hipofiz ön lob hücresi', 'Adrenal kromafin hücresi'];
    const editors = page.locator('iframe').locator('visible=true');
    await expect(editors.nth(5)).toBeAttached();
    for (const [index, text] of texts.entries()) {
        const editor = editors.nth(index).contentFrame().locator('#editor');
        await editor.scrollIntoViewIfNeeded();
        await editor.click();
        await page.keyboard.type(text);
        await expect(editor).toHaveText(text);
    }
    await visible(page.getByLabel('C şıkkı')).click();
    await visible(page.getByLabel('Notu kaydet')).click();
    await expect(visible(page.getByText('Not eklendi · 1 kart'))).toBeVisible();
    await settle(page);
    await page.goto('/decks');
    await openDeck(page, 'Varsayılan', 1);
    const card = page.locator('iframe').locator('visible=true').first();
    // The whole question is on the card: nothing under its first line is cut off (it was, in Safari).
    await expect.poll(() => card.evaluate((frame: HTMLIFrameElement) => frame.contentDocument!.body.scrollHeight - frame.clientHeight)).toBeLessThanOrEqual(1);
    await card.contentFrame().getByText('Tiroid C hücresi').click();
    await visible(page.getByRole('button', { name: 'Cevabı göster' })).click();
    await expect(visible(page.getByLabel(/^Doğru/))).toBeVisible();
});

test('a card takes taps but runs no script of its own', async ({ page }) => {
    await startFresh(page);
    await openDeck(page, 'Anatomi', 4);
    // Whatever reached the card's document past the sanitizer: every way in is put there by hand.
    const ran = await page.evaluate(async () => {
        const marks: string[] = [];
        (window as unknown as { cardRan: string[] }).cardRan = marks;
        const doc = [...document.querySelectorAll('iframe')].find((frame) => frame.contentDocument?.body?.textContent?.trim())!.contentDocument!;
        const script = doc.createElement('script');
        script.textContent = "parent.cardRan.push('script')";
        doc.body.append(script);
        const box = doc.createElement('div');
        box.innerHTML = `<img src="yok.png" onerror="parent.cardRan.push('onerror')">`
            + `<svg onload="parent.cardRan.push('svg')"></svg><b id="handler" onclick="parent.cardRan.push('onclick')">b</b>`
            + `<a id="address" href="javascript:parent.cardRan.push('address')">a</a>`
            + `<iframe srcdoc="<script>top.cardRan.push('frame')</scr` + `ipt>"></iframe>`;
        doc.body.append(box);
        doc.getElementById('handler')!.click();
        doc.getElementById('address')!.click();
        await new Promise((resolve) => setTimeout(resolve, 800));
        return marks;
    });
    expect(ran).toEqual([]);
});

test('note types: a new type with an added field is kept', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await page.goto('/note-types');
    await visible(page.getByLabel('Yeni not türü ekle')).click();
    await visible(page.getByRole('button', { name: 'Ekle: Temel', exact: true })).click();
    await visible(page.getByLabel('Yeni not türünün adı')).fill('Farmakoloji kartı');
    await visible(page.getByLabel('Not türünü oluştur')).click();
    await expect(visible(page.getByLabel('Not türü adı'))).toHaveValue('Farmakoloji kartı');
    await visible(page.getByRole('button', { name: 'Alan ekle' })).click();
    await visible(page.getByRole('button', { name: 'Kaydet', exact: true })).click();
    await visible(page.getByRole('alert')).getByRole('button').last().click();
    await settle(page);
    await page.goto('/note-types');
    await expect(visible(page.getByRole('button', { name: /^Farmakoloji kartı, 0 not · 3 alan/ }))).toBeVisible();
});

test('colpkg: replacing the collection asks first and brings the package in whole', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await page.goto('/import');
    const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        visible(page.getByRole('button', { name: 'Dosya seç' })).click(),
    ]);
    await chooser.setFiles('test/fixtures/anki-26.09-roundtrip.colpkg');
    await visible(page.getByRole('button', { name: /^(İçe aktar|Koleksiyonu değiştir)/ })).click();
    await visible(page.getByRole('alert')).getByRole('button').last().click();
    await page.waitForTimeout(3_000);
    await settle(page);
    await page.goto('/decks');
    await expect(visible(page.getByLabel(/destesini çalış$/))).toBeVisible();
    await expect(page.getByLabel('Anatomi destesini çalış').locator('visible=true')).toHaveCount(0);
    await page.goto('/backups');
    await expect(visible(page.getByLabel(/^Geri yükle: /))).toBeVisible();
});

test('reset: the collection starts over, and a safety backup stays', async ({ page }) => {
    await startFresh(page);
    await deleteDeck(page, 'FHE');
    await openDeck(page, 'Anatomi', 4);
    await revealAndGrade(page, 'Kolay');
    await expect(studyCounts(page, 3)).toBeVisible();
    await settle(page);
    await page.goto('/settings/data');
    await visible(page.getByRole('button', { name: /^Koleksiyonu sıfırla/ })).click();
    await appDialog(page, 'Koleksiyonu sıfırla').getByRole('button').last().click();
    await appDialog(page, 'Koleksiyon sıfırlandı').getByRole('button').last().click();
    await settle(page);
    // A first run again, with the sample decks as they came.
    await startFresh(page);
    await expect(visible(page.getByLabel('FHE destesini çalış'))).toBeVisible();
    await openDeck(page, 'Anatomi', 4);
    await settle(page);
    await page.goto('/backups');
    await expect(visible(page.getByLabel(/^Geri yükle: /))).toBeVisible();
});

test('keyboard: space shows the answer, 3 grades it, and Ctrl+Z takes it back', async ({ page }) => {
    await startFresh(page);
    await openDeck(page, 'Anatomi', 4);
    await page.keyboard.press('Space');
    await expect(visible(page.getByRole('button', { name: /^İyi,/ }))).toBeVisible();
    await page.waitForTimeout(1_200);
    await page.keyboard.press('3');
    await expect(visible(page.getByLabel('3 yeni, 1 öğrenme, 0 tekrar kartı'))).toBeVisible();
    await page.keyboard.press('Control+z');
    await expect(visible(page.getByLabel('4 yeni, 0 öğrenme, 0 tekrar kartı'))).toBeVisible();
});

test('find and replace: the chosen text changes in the selected notes', async ({ page }) => {
    await startFresh(page);
    await visible(page.getByLabel('Kartlarımı aç')).click();
    await searchCards(page, 'Stauffer', 1);
    await visible(page.getByLabel('Diğer seçenekler')).click();
    await visible(page.getByLabel('Notlarda bul ve değiştir')).click();
    await visible(page.getByLabel('Bulunacak metin')).fill('Stauffer');
    await visible(page.getByLabel('Yerine yazılacak metin')).fill('Staufer-Test');
    await visible(page.getByRole('button', { name: 'Değiştir', exact: true })).click();
    await visible(page.getByRole('alert')).getByRole('button').last().click();
    await visible(page.getByRole('alert')).getByRole('button').last().click();
    await searchCards(page, 'Staufer-Test', 1);
    await searchCards(page, 'Stauffer', 0);
});
