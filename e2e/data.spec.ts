import { appDialog, deleteDeck, expect, openDeck, revealAndGrade, searchCards, settle, startFresh, studyCounts, test, visible } from './helpers';

test('backup: restoring one brings the deleted deck back, and keeps a copy of the state before', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await page.goto('/backups');
    await visible(page.getByLabel('Yedek adı', { exact: true })).fill('once');
    await visible(page.getByRole('button', { name: 'Şimdi yedekle' })).click();
    await appDialog(page, 'Güncel veriler yerel bir yedek olarak kaydedildi.').getByRole('button').click();

    await page.goto('/decks');
    await deleteDeck(page, 'Anatomi');
    await settle(page);

    await page.goto('/backups');
    await visible(page.getByLabel(/^Geri yükle: “once/)).click();
    await appDialog(page, 'Yedeği geri yükle').getByRole('button').last().click();
    await appDialog(page, 'Yedek geri yüklendi.').getByRole('button').click();
    await expect(visible(page.getByText('Geri yükleme öncesi kopya'))).toBeVisible();
    await settle(page);
    await page.goto('/decks');
    await openDeck(page, 'Anatomi', 4);
});

test('database check: a healthy collection passes', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await page.goto('/settings/data');
    await visible(page.getByRole('button', { name: /^Veritabanını kontrol et/ })).click();
    await expect(appDialog(page, 'Veritabanını kontrol et').getByText('Bütünlük: tamam')).toBeVisible();
});

test('text import: a semicolon CSV becomes notes in the chosen deck', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await page.goto('/import');
    const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        visible(page.getByRole('button', { name: 'Dosya seç' })).click(),
    ]);
    await chooser.setFiles({
        name: 'notlar.csv', mimeType: 'text/csv',
        buffer: Buffer.from('Aldosteron nereden salgılanır?;Zona glomerulosa\nKortizol nereden salgılanır?;Zona fasciculata\n', 'utf8'),
    });
    await visible(page.getByRole('button', { name: 'İçe aktar', exact: true })).click();
    await expect(visible(page.getByText('2 yeni not içe aktarıldı.'))).toBeVisible({ timeout: 30_000 });
    await settle(page);
    await page.goto('/browser');
    await searchCards(page, 'glomerulosa', 1);
});

test('text import: a sheet’s title row is not added as a card', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await page.goto('/import');
    const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        visible(page.getByRole('button', { name: 'Dosya seç' })).click(),
    ]);
    await chooser.setFiles({
        name: 'tablo.csv', mimeType: 'text/csv',
        buffer: Buffer.from('Soru;Cevap;Kaynak;Etiket\nMitral stenozda üfürüm?;Diyastolik rulman;Ders notu;kalp\n', 'utf8'),
    });
    const toggle = visible(page.getByRole('checkbox', { name: 'İlk satır sütun adları' }));
    await expect(toggle).toBeChecked();
    await expect(visible(page.getByText('1 not', { exact: true }))).toBeVisible();
    // The learner can turn the guess over, and back.
    await toggle.click();
    await expect(visible(page.getByText('2 not', { exact: true }))).toBeVisible();
    await toggle.click();
    await visible(page.getByRole('button', { name: 'İçe aktar', exact: true })).click();
    await expect(visible(page.getByText('1 yeni not içe aktarıldı.'))).toBeVisible({ timeout: 30_000 });
    await settle(page);
    await page.goto('/browser');
    // The tags come from the column called "Etiket", not from the first column after the fields.
    await searchCards(page, 'tag:kalp', 1);
});

test('statistics: an answer shows up in Bugün and in the week strip', async ({ page }) => {
    await startFresh(page);
    await openDeck(page, 'Anatomi', 4);
    await revealAndGrade(page, 'İyi');
    await expect(studyCounts(page, 3, 1)).toBeVisible();
    await settle(page);
    await page.goto('/stats');
    await expect(visible(page.getByLabel('Cevap: 1', { exact: true }))).toBeVisible();
    await expect(visible(page.getByLabel('Yeni kart: 1', { exact: true }))).toBeVisible();
    await expect(visible(page.getByLabel('Çalışma serisi: 1 gün'))).toBeVisible();
});

test('statistics: a deck row opens its own statistics, and Back returns to all decks', async ({ page }) => {
    await startFresh(page);
    await visible(page.getByLabel('İstatistikleri aç')).click();
    await visible(page.getByLabel(/^Temel Bilimler: 24 kart/)).click();
    await expect(visible(page.getByLabel('İstatistik destesi: Temel Bilimler'))).toBeVisible();
    await page.goBack();
    await expect(visible(page.getByLabel('İstatistik destesi: Tüm koleksiyon'))).toBeVisible();
});

test('text import: a quote that is never closed is named, and an empty file cannot be imported', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await page.goto('/import');
    const pick = async (button: string, name: string, text: string) => {
        const [chooser] = await Promise.all([
            page.waitForEvent('filechooser'),
            visible(page.getByRole('button', { name: button })).click(),
        ]);
        await chooser.setFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(text, 'utf8') });
    };
    await pick('Dosya seç', 'notlar.csv', 'a;b\n"açık tırnak;c\nd;e\nf;g\n');
    await expect(visible(page.getByText('2. satırdaki tırnak kapanmıyor'))).toBeVisible();
    await pick('Dosyayı değiştir', 'bos.csv', '');
    await expect(visible(page.getByText('Dosyada okunabilir satır bulunamadı.'))).toBeVisible();
    await expect(page.getByText(/tırnak kapanmıyor/)).toHaveCount(0);
    await expect(visible(page.getByRole('button', { name: 'İçe aktar', exact: true }))).toBeDisabled();
});
