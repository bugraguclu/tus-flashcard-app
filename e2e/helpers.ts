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
