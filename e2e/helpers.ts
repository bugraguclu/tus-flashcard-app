import { expect, test as base, type Locator, type Page } from '@playwright/test';

/**
 * Stacked screens stay in the DOM on web (the deck list is still there under the reviewer), so
 * a label can match a hidden copy. Every lookup goes through the one the learner can see.
 */
export function visible(locator: Locator): Locator {
    return locator.locator('visible=true').first();
}

/**
 * The web collection is a sql.js database copied to IndexedDB a moment after each write
 * (lib/webDb.ts debounces it by 250 ms). A test that reloads waits for that copy first, as a
 * learner who reloads at once could lose the last write.
 */
export async function settle(page: Page): Promise<void> {
    await page.waitForTimeout(800);
}

/** A fresh installation, past the welcome screen, on the deck list with the sample decks. */
export async function startFresh(page: Page): Promise<void> {
    await page.goto('/');
    await visible(page.getByRole('button', { name: 'Şimdilik geç' })).click();
    await expect(visible(page.getByLabel('Anatomi destesini çalış'))).toBeVisible();
}

export async function openDeckMenuItem(page: Page, deck: string, item: string): Promise<void> {
    await visible(page.getByLabel(`${deck} deste menüsü`)).click();
    await visible(page.getByText(item, { exact: true })).click();
    // A closing menu keeps the focus for its last moments, which a robot types into at once.
    await expect(page.locator('[aria-modal="true"]')
        .filter({ hasText: 'Deste seçenekleri' }).filter({ hasText: 'Desteyi sil' })).toHaveCount(0);
}

/** Opens a deck in the reviewer from the deck list and waits for its counts. */
export async function openDeck(page: Page, deck: string, newCards: number): Promise<void> {
    await visible(page.getByLabel(`${deck} destesini çalış`)).click();
    await expect(studyCounts(page, newCards)).toBeVisible();
}

export async function revealAndGrade(page: Page, grade: 'Tekrar' | 'Zor' | 'İyi' | 'Kolay'): Promise<void> {
    await visible(page.getByRole('button', { name: 'Cevabı göster' })).click();
    // A grade tapped right after the reveal counts as a double tap and is ignored on purpose.
    await page.waitForTimeout(1_200);
    await visible(page.getByRole('button', { name: new RegExp(`^${grade},`) })).click();
}

/** Picks an entry of the reviewer's ••• menu. */
export async function cardMenu(page: Page, item: string): Promise<void> {
    await visible(page.getByLabel('Kart ve not seçenekleri')).click();
    await visible(page.getByRole('menuitem', { name: item, exact: true })).click();
}

/** The app's own confirmation or notice on web (components/DialogHost.tsx). */
export function appDialog(page: Page, title: string): Locator {
    return visible(page.getByRole('alert').filter({ hasText: title }));
}

/** Kartlarım, opened from the deck list and narrowed by a search; resolves once the count shows. */
export async function searchCards(page: Page, query: string, count: number): Promise<void> {
    await visible(page.getByPlaceholder('Kartlarda ara')).fill(query);
    await expect(visible(page.getByText(`${count} kart`, { exact: true }))).toBeVisible();
}

/** Picks a package on the import screen and imports it with the options as they are. */
export async function importPackage(page: Page, file: string): Promise<void> {
    await page.goto('/import');
    const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        visible(page.getByRole('button', { name: 'Dosya seç' })).click(),
    ]);
    await chooser.setFiles(file);
    await visible(page.getByRole('button', { name: 'İçe aktar', exact: true })).click();
    await expect(visible(page.getByText('İçe aktarma günlüğü'))).toBeVisible({ timeout: 30_000 });
}

/** Deletes a deck from its menu: the confirmation, then Bitti on the notice that offers an undo. */
export async function deleteDeck(page: Page, deck: string): Promise<void> {
    await openDeckMenuItem(page, deck, 'Desteyi sil');
    await appDialog(page, 'Desteyi sil').getByRole('button').last().click();
    await appDialog(page, 'Deste silindi').getByRole('button', { name: 'Bitti' }).click();
    await expect(page.getByLabel(`${deck} destesini çalış`).locator('visible=true')).toHaveCount(0);
}

/** The reviewer's count strip, read the way VoiceOver reads it. */
export function studyCounts(page: Page, newCards: number, learning = 0, review = 0): Locator {
    return visible(page.getByLabel(`${newCards} yeni, ${learning} öğrenme, ${review} tekrar kartı`));
}

/** Every test fails on an uncaught error in the page, even when the screen looks right. */
export const test = base.extend<{ pageErrors: string[] }>({
    pageErrors: [async ({ page }, use) => {
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await use(errors);
        expect(errors, 'uncaught errors in the page').toEqual([]);
    }, { auto: true }],
});

export { expect };
