import { readFile } from 'node:fs/promises';
import { appDialog, expect, settle, startFresh, test, visible } from './helpers';

test('settings: dark theme and English stay after a reload', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await page.goto('/settings/general');
    await visible(page.getByRole('tab', { name: 'Koyu' })).click();
    await visible(page.getByRole('tab', { name: 'English' })).click();
    await visible(page.getByRole('button', { name: /^(Ayarları kaydet|Save settings)$/ })).click();
    await expect(visible(page.getByRole('heading', { name: 'General' }))).toBeVisible();
    await settle(page);
    await page.reload();
    await expect(visible(page.getByRole('tab', { name: 'Dark' }))).toHaveAttribute('aria-selected', 'true');
    await page.goto('/decks');
    await expect(visible(page.getByLabel('Study Anatomi deck'))).toBeVisible();
});

test('settings: search finds a setting and opens its page', async ({ page }) => {
    await startFresh(page);
    await visible(page.getByLabel('Ayarları aç')).click();
    await visible(page.getByLabel('Ayarlarda ara')).fill('Sonraki günün başlangıcı');
    await visible(page.getByRole('button', { name: 'İnceleme', exact: true })).click();
    await expect(visible(page.getByText('Sonraki günün başlangıcı'))).toBeVisible();
});

test('settings: hiding the remaining counts reaches the reviewer', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await page.goto('/settings/newStudy');
    await visible(page.getByRole('switch', { name: /^Kalan kart sayısını göster/ })).click();
    await visible(page.getByLabel('Ayarları kaydet')).click();
    await settle(page);
    await page.goto('/decks');
    await visible(page.getByLabel('Anatomi destesini çalış')).click();
    await expect(visible(page.getByRole('button', { name: 'Cevabı göster' }))).toBeVisible();
    await expect(page.getByLabel('4 yeni, 0 öğrenme, 0 tekrar kartı').locator('visible=true')).toHaveCount(0);
});

test('card plan: applying it changes the card settings, and undo puts them back', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await page.goto('/card-plan');
    for (let step = 0; step < 3; step += 1) {
        await visible(page.getByRole('button', { name: 'Devam', exact: true })).click();
    }
    await visible(page.getByRole('button', { name: 'Planı göster' })).click();
    await visible(page.getByRole('button', { name: 'Planı uygula' })).click();
    await expect(visible(page.getByText(/^Uygulandı: /))).toBeVisible();
    await visible(page.getByRole('button', { name: 'Geri al', exact: true })).click();
    await expect(visible(page.getByRole('button', { name: 'Planı uygula' }))).toBeVisible();
});

test('unknown address: the page says so and leads back to the decks', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await page.goto('/yok-boyle-bir-yer');
    await visible(page.getByRole('button', { name: 'Destelere dön' })).click();
    await expect(visible(page.getByLabel('Anatomi destesini çalış'))).toBeVisible();
});

test('error log: an error is listed without the card text it quoted, shared as a file and cleared', async ({ page, pageErrors }) => {
    await startFresh(page);
    await settle(page);
    await page.goto('/settings/data');
    await expect(visible(page.getByRole('button', { name: 'Hata kayıtları, Kayıt yok' }))).toBeVisible();

    // One error nothing catches and one failed promise, each quoting what the learner wrote.
    await page.evaluate(() => {
        setTimeout(() => { JSON.parse('Miyokard enfarktüsü'); }, 0);
        void Promise.reject(new Error('near "Miyokard": syntax error'));
    });
    await page.waitForTimeout(1_500);
    // These two are raised on purpose; every other page error still fails the test.
    expect(pageErrors.splice(0)).toHaveLength(2);
    // The log survives a reload.
    await page.goto('/settings/data');
    await visible(page.getByRole('button', { name: 'Hata kayıtları, 2 kayıt' })).click();

    await visible(page.getByRole('button', { name: /^Tamamlanamayan işlem/ })).click();
    await expect(visible(page.getByText("Error: near '…': syntax error"))).toBeVisible();
    await expect(visible(page.getByText('Screen: settings/[section]'))).toBeVisible();

    const [download] = await Promise.all([
        page.waitForEvent('download'),
        visible(page.getByRole('button', { name: 'Paylaş', exact: true })).click(),
    ]);
    expect(download.suggestedFilename()).toBe('tusankim-hata-kayitlari.txt');
    const report = await readFile(await download.path(), 'utf8');
    expect(report).toContain('TusAnkim error report (2)');
    expect(report).toContain('SyntaxError');
    expect(report).not.toMatch(/miyokard|enfarkt/i);

    await visible(page.getByRole('button', { name: 'Temizle', exact: true })).click();
    await appDialog(page, 'Hata kayıtlarını temizle').getByRole('button', { name: 'Temizle' }).click();
    await expect(visible(page.getByText('Hata kaydı yok'))).toBeVisible();
});
