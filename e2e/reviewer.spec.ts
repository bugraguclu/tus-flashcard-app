import { appDialog, cardMenu, expect, openDeck, revealAndGrade, searchCards, settle, startFresh, studyCounts, test, visible } from './helpers';

test('suspend: a suspended card leaves the queue, and Kartlarım finds it', async ({ page }) => {
    await startFresh(page);
    await openDeck(page, 'Anatomi', 4);
    await cardMenu(page, 'Kartı askıya al');
    await expect(studyCounts(page, 3)).toBeVisible();
    await settle(page);
    await page.goto('/browser');
    await searchCards(page, 'is:suspended', 1);
});

test('bury: a buried card waits for tomorrow, and undo brings it back', async ({ page }) => {
    await startFresh(page);
    await openDeck(page, 'Anatomi', 4);
    await cardMenu(page, 'Kartı göm');
    await expect(studyCounts(page, 3)).toBeVisible();
    await visible(page.getByLabel(/^Geri al: /)).click();
    await expect(studyCounts(page, 4)).toBeVisible();
});

test('flag and mark: both survive a reload and can be searched', async ({ page }) => {
    await startFresh(page);
    await openDeck(page, 'Anatomi', 4);
    await visible(page.getByLabel('Bayrakla işaretle')).click();
    await visible(page.getByRole('radio', { name: 'Kırmızı bayrak' })).click();
    await cardMenu(page, 'Notu işaretle');
    await settle(page);
    await page.goto('/browser');
    await searchCards(page, 'flag:1', 1);
    await searchCards(page, 'tag:marked', 1);
});

test('delete: removing the note from the reviewer takes its card out of the collection', async ({ page }) => {
    await startFresh(page);
    await openDeck(page, 'Anatomi', 4);
    await cardMenu(page, 'Notu sil');
    await appDialog(page, 'Notu sil').getByRole('button', { name: 'Sil' }).click();
    await visible(page.getByRole('button', { name: 'Bitti', exact: true })).click();
    await expect(studyCounts(page, 3)).toBeVisible();
    await settle(page);
    await page.goto('/browser');
    await expect(visible(page.getByText('43 kart', { exact: true }))).toBeVisible();
});

test('learning: Tekrar keeps the card in the session as a learning card', async ({ page }) => {
    await startFresh(page);
    await openDeck(page, 'Anatomi', 4);
    await revealAndGrade(page, 'Tekrar');
    await expect(studyCounts(page, 3, 1)).toBeVisible();
    await settle(page);
    await page.reload();
    await expect(studyCounts(page, 3, 1)).toBeVisible();
});

test('card info: an answered card lists the answer in its history', async ({ page }) => {
    await startFresh(page);
    await openDeck(page, 'Anatomi', 4);
    await cardMenu(page, 'Kart bilgisi');
    await expect(visible(page.getByRole('heading', { name: 'Çalışma geçmişi (0)' }))).toBeVisible();
    // A sample card has a fixed id, which must not read as a date in 1970.
    await expect(page.getByText(/1970/)).toHaveCount(0);
    const address = page.url();
    await visible(page.getByRole('button', { name: 'Kapat' })).click();
    await revealAndGrade(page, 'Kolay');
    await expect(studyCounts(page, 3)).toBeVisible();
    await settle(page);
    await page.goto(address);
    await expect(visible(page.getByRole('heading', { name: 'Çalışma geçmişi (1)' }))).toBeVisible();
    await expect(visible(page.getByText('Kolay').first())).toBeVisible();
});

test('leaving for the editor and back keeps the shown answer and the undo steps', async ({ page }) => {
    await startFresh(page);
    await openDeck(page, 'Anatomi', 4);
    await revealAndGrade(page, 'Kolay');
    await expect(studyCounts(page, 3)).toBeVisible();
    await visible(page.getByRole('button', { name: 'Cevabı göster' })).click();
    await cardMenu(page, 'Notu düzenle');
    await expect(visible(page.getByLabel('Değişiklikleri kaydet'))).toBeVisible();
    // The menu has faded out: while it is up the study screen takes no keys, by design.
    await expect(page.locator('[role="dialog"][aria-modal="true"]')).toHaveCount(0);
    await page.goBack();
    // The answer is still shown, and the card graded before can still be taken back.
    await expect(visible(page.getByRole('button', { name: /^İyi,/ }))).toBeVisible();
    await page.keyboard.press('ControlOrMeta+z');
    await expect(studyCounts(page, 4)).toBeVisible();
});

test('keyboard: burying straight after a grade never buries the card just answered', async ({ page }) => {
    await startFresh(page);
    await openDeck(page, 'Anatomi', 4);
    await page.keyboard.press(' ');
    // A grade tapped right after the reveal counts as a double tap and is ignored on purpose.
    await page.waitForTimeout(1_200);
    // Both keys before the answer has reached storage, as on a large collection.
    await page.evaluate(() => {
        for (const key of ['3', '-']) {
            const target = document.activeElement ?? document.body;
            target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
        }
    });
    await expect(visible(page.getByRole('button', { name: 'Cevabı göster' }))).toBeVisible();
    await page.waitForTimeout(800);
    await page.goto('/browser');
    const count = async (query: string) => {
        await visible(page.getByPlaceholder('Kartlarda ara')).fill(query);
        await page.waitForTimeout(1_200);
        return (await page.locator('body').innerText()).match(/(\d+) kart/)?.[1];
    };
    expect({ answered: await count('rated:1'), buriedAnswered: await count('rated:1 is:buried') }).toEqual({ answered: '1', buriedAnswered: '0' });
});
