import { randomBytes } from 'node:crypto';
import type { Page } from '@playwright/test';
import { appDialog, expect, settle, visible } from './helpers';

// Test accounts live only on the server Playwright starts for this run, in a temporary folder.
export interface TestAccount { email: string; password: string }
export const newAccount = (): TestAccount => ({
    email: `ogrenci-${randomBytes(5).toString('hex')}@example.com`,
    password: randomBytes(12).toString('base64url'),
});

async function fillSignIn(page: Page, account: TestAccount): Promise<void> {
    await visible(page.getByLabel('E-posta', { exact: true })).fill(account.email);
    await visible(page.getByLabel('Şifre', { exact: true })).fill(account.password);
}

export async function register(page: Page, account: TestAccount): Promise<void> {
    await page.goto('/sign-in');
    await visible(page.getByRole('button', { name: /[Hh]esap oluştur/ })).click();
    await fillSignIn(page, account);
    await visible(page.getByRole('button', { name: 'Hesap oluştur', exact: true })).click();
    await visible(page.getByRole('button', { name: 'Daha sonra doğrula' })).click();
}

export async function signIn(page: Page, account: TestAccount): Promise<void> {
    await page.goto('/sign-in');
    await fillSignIn(page, account);
    await visible(page.getByRole('button', { name: 'Giriş yap', exact: true })).click();
}

/** Leaving the sign-in screen is the answer; a page opened before it would cancel the request. */
export async function signedIn(page: Page): Promise<void> {
    await page.waitForURL((url) => !url.pathname.endsWith('/sign-in'));
    await settle(page);
}

export async function turnOnSync(page: Page): Promise<void> {
    await page.goto('/account');
    await visible(page.getByRole('button', { name: /^Eşitlemeyi aç/ })).click();
    await appDialog(page, 'iPhone ve web eşitlensin mi?').getByRole('button', { name: 'Eşitlemeyi aç' }).click();
    await expect(visible(page.getByRole('button', { name: /^Şimdi eşitle/ }))).toBeVisible();
}

export async function syncNow(page: Page): Promise<void> {
    await page.goto('/account');
    await visible(page.getByRole('button', { name: /^Şimdi eşitle/ })).click();
    await expect(visible(page.getByText(/^Eşitlendi · (az önce|\d sn önce)/))).toBeVisible();
    await settle(page);
}
