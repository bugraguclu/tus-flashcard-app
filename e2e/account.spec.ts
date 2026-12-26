import { newAccount, register, signedIn, signIn, syncNow, turnOnSync } from './accountHelpers';
import { deleteDeck, expect, openDeck, revealAndGrade, settle, startFresh, studyCounts, test, visible } from './helpers';

test('account: a wrong password is refused, the right one signs in', async ({ page, browser }) => {
    const account = newAccount();
    await startFresh(page);
    await settle(page);
    await register(page, account);

    const context = await browser.newContext();
    const other = await context.newPage();
    await startFresh(other);
    await settle(other);
    await signIn(other, { ...account, password: 'yanlis-sifre-1' });
    await expect(visible(other.getByText('E-posta veya şifre hatalı.'))).toBeVisible();
    await signIn(other, account);
    await signedIn(other);
    await other.goto('/account');
    await expect(visible(other.getByText(account.email))).toBeVisible();
    await context.close();
});

test('sync: an answer and a deleted deck on one device reach the other', async ({ page, browser }) => {
    const account = newAccount();
    await startFresh(page);
    await settle(page);
    await register(page, account);
    await turnOnSync(page);

    const context = await browser.newContext();
    const other = await context.newPage();
    await startFresh(other);
    await settle(other);
    await signIn(other, account);
    await signedIn(other);
    await turnOnSync(other);
    await syncNow(other);

    await page.goto('/decks');
    await openDeck(page, 'Anatomi', 4);
    await revealAndGrade(page, 'Kolay');
    await expect(studyCounts(page, 3)).toBeVisible();
    await page.goto('/decks');
    await deleteDeck(page, 'FHE');
    await settle(page);
    await syncNow(page);

    await syncNow(other);
    await other.goto('/decks');
    await expect(other.getByLabel('FHE destesini çalış').locator('visible=true')).toHaveCount(0);
    await openDeck(other, 'Anatomi', 3);
    await context.close();
});
