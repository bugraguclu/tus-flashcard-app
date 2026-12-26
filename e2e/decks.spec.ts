import type { Page } from '@playwright/test';
import { deleteDeck, expect, openDeckMenuItem, revealAndGrade, settle, startFresh, studyCounts, test, visible } from './helpers';

async function addMenu(page: Page, item: string): Promise<void> {
    await visible(page.getByLabel('Ekle', { exact: true })).click();
    await visible(page.getByRole('menuitem', { name: item, exact: true })).click();
}

test('decks: create, rename, nest and delete a deck', async ({ page }) => {
    await startFresh(page);
    await addMenu(page, 'Deste oluştur');
    await visible(page.getByLabel('Deste adı')).fill('Nöroloji');
    await visible(page.getByRole('button', { name: 'Oluştur', exact: true })).click();
    await expect(visible(page.getByLabel('Nöroloji destesini çalış'))).toBeVisible();

    await openDeckMenuItem(page, 'Nöroloji', 'Desteyi yeniden adlandır');
    await visible(page.getByLabel('Yeni deste adı')).fill('Nöroloji 2');
    await visible(page.getByRole('button', { name: 'Yeniden adlandır', exact: true })).click();
    await expect(visible(page.getByLabel('Nöroloji 2 destesini çalış'))).toBeVisible();

    await openDeckMenuItem(page, 'Nöroloji 2', 'Alt deste oluştur');
    await visible(page.getByLabel('Alt deste adı')).fill('İnme');
    await visible(page.getByRole('button', { name: 'Oluştur', exact: true })).click();
    await expect(visible(page.getByLabel('İnme destesini çalış'))).toBeVisible();

    await settle(page);
    await page.reload();
    await expect(visible(page.getByLabel('İnme destesini çalış'))).toBeVisible();

    await deleteDeck(page, 'Nöroloji 2');
    await expect(page.getByLabel('İnme destesini çalış').locator('visible=true')).toHaveCount(0);
    await expect(visible(page.getByLabel('Anatomi destesini çalış'))).toBeVisible();
});

test('filtered deck: gathers a search, is studied, and gives its cards back when deleted', async ({ page }) => {
    await startFresh(page);
    await addMenu(page, 'Filtrelenmiş deste oluştur');
    await visible(page.getByLabel('Deste adı', { exact: true })).fill('Oturum');
    await visible(page.getByLabel(/arama/i)).fill('deck:"Temel Bilimler::Anatomi"');
    await visible(page.getByRole('button', { name: 'Oluştur', exact: true })).click();
    await settle(page);
    await page.goto('/decks');
    await visible(page.getByLabel('Oturum destesini çalış')).click();
    await expect(studyCounts(page, 4)).toBeVisible();
    await revealAndGrade(page, 'Kolay');
    await expect(studyCounts(page, 3)).toBeVisible();
    await settle(page);

    await page.goto('/decks');
    await deleteDeck(page, 'Oturum');
    // The graded card went home as a review; the other three are still new there.
    await visible(page.getByLabel('Anatomi destesini çalış')).click();
    await expect(studyCounts(page, 3)).toBeVisible();
});

test('custom study: preview of new cards opens a session over the deck', async ({ page }) => {
    await startFresh(page);
    await openDeckMenuItem(page, 'Anatomi', 'Özel çalışma');
    await visible(page.getByText('Yeni kartları önizle', { exact: false })).click();
    await visible(page.getByRole('button', { name: 'Tamam', exact: true })).click();
    await settle(page);
    await page.goto('/decks');
    await expect(visible(page.getByLabel('Özel Çalışma Oturumu destesini çalış'))).toBeVisible();
});

test('empty cards: a clean collection says so', async ({ page }) => {
    await startFresh(page);
    await visible(page.getByLabel('Diğer seçenekler')).click();
    await visible(page.getByRole('menuitem', { name: 'Boş kartlar' })).click();
    await expect(visible(page.getByText('Boş kart bulunamadı.'))).toBeVisible();
    await visible(page.getByLabel('Destelere dön')).click();
    await expect(visible(page.getByLabel('Anatomi destesini çalış'))).toBeVisible();
});

test('deck options: an address of a deleted deck does not open another deck', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await page.goto('/deck-options?deckId=99999');
    await expect(visible(page.getByText('Deste bulunamadı.'))).toBeVisible();
});
