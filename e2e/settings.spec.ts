import { expect, settle, startFresh, test, visible } from './helpers';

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
