import { readFile } from 'node:fs/promises';
import JSZip from 'jszip';
import type { Page } from '@playwright/test';
import { expect, openDeckMenuItem, settle, startFresh, studyCounts, test, visible } from './helpers';

// The sample collection a fresh installation starts with holds four new cards in Anatomi.
const ANKI_PACKAGE = 'test/fixtures/anki-26.09-roundtrip-legacy.apkg';

async function importPackage(page: Page, file: string): Promise<void> {
    await page.goto('/import');
    const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        visible(page.getByRole('button', { name: 'Dosya seç' })).click(),
    ]);
    await chooser.setFiles(file);
    await visible(page.getByRole('button', { name: 'İçe aktar', exact: true })).click();
    await expect(visible(page.getByText('İçe aktarma günlüğü'))).toBeVisible({ timeout: 30_000 });
}

async function revealAndGrade(page: Page, grade: 'Tekrar' | 'Zor' | 'İyi' | 'Kolay'): Promise<void> {
    await visible(page.getByRole('button', { name: 'Cevabı göster' })).click();
    // A grade tapped right after the reveal counts as a double tap and is ignored on purpose.
    await page.waitForTimeout(1_200);
    await visible(page.getByRole('button', { name: new RegExp(`^${grade},`) })).click();
}

test('1. first run: skipping the welcome opens the deck list and stays skipped', async ({ page }) => {
    await startFresh(page);
    await expect(visible(page.getByLabel('TUS Kartları hazır kart paketi', { exact: false }))).toBeVisible();
    await settle(page);
    await page.reload();
    await expect(visible(page.getByLabel('Anatomi destesini çalış'))).toBeVisible();
    await expect(page.getByRole('button', { name: 'Şimdilik geç' })).toHaveCount(0);
});

test('2. study: a graded card leaves the queue and stays answered after a reload', async ({ page }) => {
    await startFresh(page);
    await visible(page.getByLabel('Anatomi destesini çalış')).click();
    await expect(studyCounts(page, 4)).toBeVisible();
    await revealAndGrade(page, 'Kolay');
    await expect(studyCounts(page, 3)).toBeVisible();
    await settle(page);
    await page.reload();
    await expect(studyCounts(page, 3)).toBeVisible();
});

test('3. undo: the last answer comes back as a new card', async ({ page }) => {
    await startFresh(page);
    await visible(page.getByLabel('Anatomi destesini çalış')).click();
    await expect(visible(page.getByLabel('Geri alınacak işlem yok'))).toBeVisible();
    await revealAndGrade(page, 'İyi');
    await expect(studyCounts(page, 3, 1)).toBeVisible();
    await visible(page.getByLabel('Geri al: Kartı yanıtla')).click();
    await expect(studyCounts(page, 4)).toBeVisible();
    await expect(visible(page.getByRole('button', { name: 'Cevabı göster' }))).toBeVisible();
});

test('4. add a card: the saved note shows up in its deck', async ({ page }) => {
    await startFresh(page);
    await visible(page.getByLabel('Ekle', { exact: true })).click();
    await visible(page.getByText('Kart ekle', { exact: true })).click();
    // Typed key by key at machine speed: an older keystroke echoed back by the screen once
    // moved the caret to the start of the field mid-word (docs/E2E_TESTS.md).
    const front = page.frameLocator('iframe[title="Ön yaz…"]').locator('#editor');
    await front.click();
    await page.keyboard.type('Kalsitonini salgılayan hücre');
    await expect(front).toHaveText('Kalsitonini salgılayan hücre');
    const back = page.frameLocator('iframe[title="Arka yaz…"]').locator('#editor');
    await back.click();
    await page.keyboard.type('Tiroidin parafoliküler C hücresi');
    await expect(back).toHaveText('Tiroidin parafoliküler C hücresi');
    await visible(page.getByLabel('Notu kaydet')).click();
    await expect(visible(page.getByText('Not eklendi · 1 kart'))).toBeVisible();
    await visible(page.getByLabel('Geri dön')).click();
    await expect(visible(page.getByLabel('Varsayılan destesini çalış'))).toBeVisible();

    await visible(page.getByLabel('Kartlarımı aç')).click();
    await visible(page.getByPlaceholder('Kartlarda ara')).fill('parafoliküler');
    await expect(visible(page.getByText('1 kart', { exact: true }))).toBeVisible();
    await expect(visible(page.getByText('Kalsitonini salgılayan hücre', { exact: false }))).toBeVisible();
});

test('5. search: Kartlarım narrows to the matching card and clearing brings every card back', async ({ page }) => {
    await startFresh(page);
    await visible(page.getByLabel('Kartlarımı aç')).click();
    const total = visible(page.getByText(/^\d+ kart$/));
    await expect(total).toBeVisible();
    const before = await total.textContent();
    await visible(page.getByPlaceholder('Kartlarda ara')).fill('Stauffer');
    await expect(visible(page.getByText('1 kart', { exact: true }))).toBeVisible();
    await expect(page.getByLabel('Kartı düzenle').locator('visible=true')).toHaveCount(1);
    await expect(visible(page.getByText('Stauffer sendromu', { exact: false }))).toBeVisible();
    await visible(page.getByLabel('Aramayı temizle')).click();
    await expect(visible(page.getByText(before ?? '', { exact: true }))).toBeVisible();
});

test('6. deck options: a saved limit survives a reload', async ({ page }) => {
    await startFresh(page);
    await openDeckMenuItem(page, 'Anatomi', 'Deste seçenekleri');
    const limit = visible(page.getByLabel('Günlük en fazla tekrar', { exact: true }));
    await expect(limit).toHaveValue('200');
    await limit.fill('150');
    await limit.blur();
    await visible(page.getByRole('button', { name: 'Kaydet', exact: true })).click();
    await expect(visible(page.getByRole('button', { name: 'Kaydedildi', exact: true }))).toBeVisible();
    await settle(page);
    await page.reload();
    await expect(visible(page.getByLabel('Günlük en fazla tekrar', { exact: true }))).toHaveValue('150');
});

test('7. import: an Anki package brings its notes, cards and history', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await importPackage(page, ANKI_PACKAGE);
    await expect(visible(page.getByText('11 yeni not içe aktarıldı.'))).toBeVisible();
    await expect(visible(page.getByText('17 kart eklendi.'))).toBeVisible();
    await expect(visible(page.getByText('9 tekrar kaydı geçmişe eklendi.'))).toBeVisible();
    await visible(page.getByRole('button', { name: 'Tamamlandı' })).click();
    await visible(page.getByLabel('Kartlarımı aç')).click();
    await visible(page.getByPlaceholder('Kartlarda ara')).fill('deck:"TUS Örnek"');
    await expect(visible(page.getByText('17 kart', { exact: true }))).toBeVisible();
});

test('8. export: a deck leaves as an Anki package another installation can open', async ({ page, browser }, testInfo) => {
    await startFresh(page);
    await openDeckMenuItem(page, 'Anatomi', 'Desteyi dışa aktar');
    await visible(page.getByText('Anki Deste Paketi (.apkg)', { exact: true })).click();
    const [download] = await Promise.all([
        page.waitForEvent('download'),
        visible(page.getByRole('button', { name: 'Dışa aktar', exact: true })).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.apkg$/);
    // The importer goes by the file's extension, so keep the name the app gave it.
    const file = testInfo.outputPath(download.suggestedFilename());
    await download.saveAs(file);
    const zip = await JSZip.loadAsync(await readFile(file));
    expect(Object.keys(zip.files)).toEqual(expect.arrayContaining(['media']));
    expect(Object.keys(zip.files).some((name) => /^collection\.anki2[1b]?$/.test(name))).toBe(true);

    const other = await browser.newContext({ locale: 'tr-TR', viewport: { width: 390, height: 844 } });
    const second = await other.newPage();
    await startFresh(second);
    await settle(second);
    await importPackage(second, file);
    await expect(visible(second.getByText('Dosyada 4 not bulundu.'))).toBeVisible();
    await other.close();
});

test('9. finished deck: the next deck with cards is one tap away', async ({ page }) => {
    await startFresh(page);
    await visible(page.getByLabel('Anatomi destesini çalış')).click();
    for (let left = 4; left > 0; left -= 1) {
        await expect(studyCounts(page, left)).toBeVisible();
        await revealAndGrade(page, 'Kolay');
    }
    await expect(visible(page.getByText('Bugünlük bitti'))).toBeVisible();
    // The sample collection's next subject after Anatomi still holds its four new cards.
    await visible(page.getByLabel('Sıradaki desteyi çalış: FHE, 4 kart')).click();
    await expect(studyCounts(page, 4)).toBeVisible();
    await expect(visible(page.getByLabel('Deste seç. Geçerli kapsam: FHE', { exact: false }))).toBeVisible();
    await expect(visible(page.getByRole('button', { name: 'Cevabı göster' }))).toBeVisible();
});

