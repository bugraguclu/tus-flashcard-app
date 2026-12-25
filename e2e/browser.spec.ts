import type { Page } from '@playwright/test';
import { appDialog, expect, searchCards, settle, startFresh, test, visible } from './helpers';

async function selectOnly(page: Page, query: string): Promise<void> {
    await searchCards(page, query, 1);
    // A long press starts selection, as on the iPhone.
    const row = visible(page.getByRole('button', { name: /Temel Bilimler|Klinik Bilimler/ }));
    const box = (await row.boundingBox())!;
    await page.mouse.move(box.x + 60, box.y + 20);
    await page.mouse.down();
    await page.waitForTimeout(700);
    await page.mouse.up();
    await expect(visible(page.getByLabel('Seçimi kapat'))).toBeVisible();
}

test('Kartlarım: suspending a selected card is found by is:suspended', async ({ page }) => {
    await startFresh(page);
    await visible(page.getByLabel('Kartlarımı aç')).click();
    await selectOnly(page, 'Stauffer');
    await visible(page.getByLabel('Askıya al / askıdan çıkar')).click();
    await searchCards(page, 'is:suspended', 1);
});

test('Kartlarım: a selected card moves to another deck', async ({ page }) => {
    await startFresh(page);
    await visible(page.getByLabel('Kartlarımı aç')).click();
    await selectOnly(page, 'Stauffer');
    await visible(page.getByLabel('Desteyi değiştir')).click();
    await visible(page.getByText('Varsayılan', { exact: true })).click();
    await settle(page);
    await searchCards(page, 'deck:Varsayılan', 1);
});

test('Kartlarım: deleting the selected note removes it for good', async ({ page }) => {
    await startFresh(page);
    await visible(page.getByLabel('Kartlarımı aç')).click();
    await selectOnly(page, 'Stauffer');
    await visible(page.getByLabel('Diğer kart işlemleri')).click();
    await visible(page.getByText('Notları sil', { exact: true })).click();
    await visible(page.getByRole('alert')).getByRole('button').last().click();
    await appDialog(page, 'Silindi').getByRole('button', { name: 'Bitti' }).click();
    await searchCards(page, '', 43);
    await settle(page);
    await page.reload();
    await expect(visible(page.getByText('43 kart', { exact: true }))).toBeVisible();
});

test('Kartlarım: an edited note shows its new text after saving', async ({ page }) => {
    await startFresh(page);
    await visible(page.getByLabel('Kartlarımı aç')).click();
    await searchCards(page, 'Stauffer', 1);
    await visible(page.getByLabel('Kartı düzenle')).click();
    const field = page.frameLocator('iframe').first().locator('#editor');
    await field.click();
    await page.keyboard.press('End');
    await page.keyboard.type(' ekledim');
    await visible(page.getByLabel('Değişiklikleri kaydet')).click();
    await settle(page);
    await page.goto('/browser');
    await searchCards(page, 'ekledim', 1);
});
