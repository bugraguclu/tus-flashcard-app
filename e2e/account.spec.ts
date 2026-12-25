import { randomBytes } from 'node:crypto';
import type { Page } from '@playwright/test';
import { appDialog, deleteDeck, expect, openDeck, revealAndGrade, settle, startFresh, studyCounts, test, visible } from './helpers';

// Test accounts live only on the server Playwright starts for this run, in a temporary folder.
interface TestAccount { email: string; password: string }
const newAccount = (): TestAccount => ({
    email: `ogrenci-${randomBytes(5).toString('hex')}@example.com`,
    password: randomBytes(12).toString('base64url'),
});

async function fillSignIn(page: Page, account: TestAccount): Promise<void> {
    await visible(page.getByLabel('E-posta', { exact: true })).fill(account.email);
    await visible(page.getByLabel('Şifre', { exact: true })).fill(account.password);
}

async function register(page: Page, account: TestAccount): Promise<void> {
    await page.goto('/sign-in');
    await visible(page.getByRole('button', { name: /[Hh]esap oluştur/ })).click();
    await fillSignIn(page, account);
    await visible(page.getByRole('button', { name: 'Hesap oluştur', exact: true })).click();
    await visible(page.getByRole('button', { name: 'Daha sonra doğrula' })).click();
}

async function signIn(page: Page, account: TestAccount): Promise<void> {
    await page.goto('/sign-in');
    await fillSignIn(page, account);
    await visible(page.getByRole('button', { name: 'Giriş yap', exact: true })).click();
}

async function turnOnSync(page: Page): Promise<void> {
    await page.goto('/account');
    await visible(page.getByRole('button', { name: /^Eşitlemeyi aç/ })).click();
    await appDialog(page, 'iPhone ve web eşitlensin mi?').getByRole('button', { name: 'Eşitlemeyi aç' }).click();
    await expect(visible(page.getByRole('button', { name: /^Şimdi eşitle/ }))).toBeVisible();
}

async function syncNow(page: Page): Promise<void> {
    await page.goto('/account');
    await visible(page.getByRole('button', { name: /^Şimdi eşitle/ })).click();
    await expect(visible(page.getByText(/^Eşitlendi · (az önce|\d sn önce)/))).toBeVisible();
    await settle(page);
}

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
    await settle(other);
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
    await settle(other);
    await turnOnSync(other);
    await syncNow(other);

    await page.goto('/decks');
    await openDeck(page, 'Anatomi', 4);
    await revealAndGrade(page, 'Kolay');
    await expect(studyCounts(page, 3)).toBeVisible();
    await page.goto('/decks');
    await deleteDeck(page, 'FHE');
    await syncNow(page);

    await syncNow(other);
    await other.goto('/decks');
    await expect(other.getByLabel('FHE destesini çalış').locator('visible=true')).toHaveCount(0);
    await openDeck(other, 'Anatomi', 3);
    await context.close();
});
