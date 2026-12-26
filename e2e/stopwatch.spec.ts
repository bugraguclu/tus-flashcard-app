import type { Page } from '@playwright/test';
import { appDialog, expect, settle, startFresh, test, visible } from './helpers';

/** A fixed morning, so a session never crosses the day's 04:00 start while a test runs. */
const MORNING = new Date('2026-12-15T10:00:00+03:00');

async function startStopwatch(page: Page): Promise<void> {
    await visible(page.getByRole('button', { name: 'Kronometreyi başlat' })).click();
    await visible(page.getByRole('button', { name: /: kronometreyi başlat$/ })).click();
    await expect(visible(page.getByLabel('Çalışmayı sonlandır ve kaydet'))).toBeVisible();
}

async function finishStopwatch(page: Page): Promise<void> {
    await visible(page.getByLabel('Çalışmayı sonlandır ve kaydet')).click();
    await appDialog(page, 'Çalışmayı sonlandır').getByRole('button', { name: 'Sonlandır' }).click();
    await expect(visible(page.getByRole('button', { name: 'Kronometreyi başlat' }))).toBeVisible();
}

test.beforeEach(async ({ page }) => {
    await page.clock.install({ time: MORNING });
});

test('stopwatch: a session with a break is saved and shows on the calendar', async ({ page }) => {
    await startFresh(page);
    await visible(page.getByLabel('Kronometreyi aç')).click();
    await startStopwatch(page);
    await page.clock.fastForward('25:00');
    await visible(page.getByLabel('Mola ver')).click();
    await page.clock.fastForward('05:00');
    await visible(page.getByLabel('Moladan dön, devam et')).click();
    await page.clock.fastForward('20:00');
    await finishStopwatch(page);
    // 25 + 20 minutes of work; the five-minute break does not count.
    await expect(visible(page.getByLabel(/^Bugün toplam çalışma 45 dk/))).toBeVisible();
    await settle(page);
    await page.reload();
    await expect(visible(page.getByLabel(/^Bugün toplam çalışma 45 dk/))).toBeVisible();
    await visible(page.getByLabel('Çalışma Takvimi')).click();
    await expect(visible(page.getByLabel('15 Aralık 2026: 0:45 çalışma'))).toBeVisible();
});

test('stopwatch: a running session goes on through a reload', async ({ page }) => {
    await startFresh(page);
    await visible(page.getByLabel('Kronometreyi aç')).click();
    await startStopwatch(page);
    await page.clock.fastForward('10:00');
    await settle(page);
    await page.reload();
    await page.clock.fastForward('20:00');
    await finishStopwatch(page);
    await expect(visible(page.getByLabel(/^Bugün toplam çalışma 30 dk/))).toBeVisible();
});

test('stopwatch: the daily goal is kept', async ({ page }) => {
    await startFresh(page);
    await visible(page.getByLabel('Kronometreyi aç')).click();
    await visible(page.getByLabel('Günlük hedefi yarım saat azalt')).click();
    await expect(visible(page.getByText('07:30', { exact: true }))).toBeVisible();
    await settle(page);
    await page.reload();
    await expect(visible(page.getByText('07:30', { exact: true }))).toBeVisible();
});

test('stopwatch: a past session can be added by hand and cleared again', async ({ page }) => {
    await startFresh(page);
    await visible(page.getByLabel('Kronometreyi aç')).click();
    await visible(page.getByLabel('Geçmiş çalışma ekle')).click();
    await visible(page.getByLabel(/^Ders: /)).click();
    await visible(page.getByRole('radio', { name: 'Patoloji', exact: true })).click();
    await expect(visible(page.getByLabel('Ders: Patoloji'))).toBeVisible();
    await visible(page.getByRole('dialog').getByRole('button', { name: 'Çalışma ekle', exact: true })).click();
    await expect(visible(page.getByLabel(/^Bugün toplam çalışma [1-9]/))).toBeVisible();
    await settle(page);
    await page.goto('/study-clear');
    await visible(page.getByRole('button', { name: 'Çalışmaları Temizle' })).click();
    await visible(page.getByRole('alert')).getByRole('button').last().click();
    await settle(page);
    await page.goto('/stopwatch');
    await expect(visible(page.getByLabel(/^Bugün toplam çalışma 0 dk/))).toBeVisible();
});

test('study plan: a simple plan is saved, listed and deleted', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await page.goto('/study-plans');
    await visible(page.getByRole('button', { name: /^Sade Plan\./ })).click();
    await visible(page.getByLabel('Plan adı')).fill('Sabah tekrarı');
    await visible(page.getByRole('button', { name: 'Kaydet', exact: true })).click();
    await expect(visible(page.getByText('Sabah tekrarı'))).toBeVisible();
    await settle(page);
    await page.reload();
    await visible(page.getByRole('button', { name: /^Sabah tekrarı/ })).click();
    await visible(page.getByRole('button', { name: /[Pp]lanı sil/ })).click();
    await visible(page.getByRole('alert')).getByRole('button').last().click();
    await expect(page.getByRole('button', { name: /^Sabah tekrarı/ }).locator('visible=true')).toHaveCount(0);
});

test('stopwatch: the deck list shows it running, and a wrong subject is corrected while it runs', async ({ page }) => {
    await startFresh(page);
    await visible(page.getByLabel('Kronometreyi aç')).click();
    await startStopwatch(page);
    await page.clock.fastForward('25:00');
    // The first fixed program is 60 / 15 minutes.
    await expect(visible(page.getByText('Molaya 35 dk', { exact: true }))).toBeVisible();
    await visible(page.getByLabel('Çalışan oturumun dersini, türünü ve notunu düzenle')).click();
    await visible(page.getByRole('button', { name: /^Ders: / })).click();
    await visible(page.getByRole('radio', { name: 'Patoloji', exact: true })).click();
    await visible(page.getByRole('dialog').getByRole('button', { name: 'Kaydet', exact: true })).click();
    await expect(visible(page.getByLabel(/^Şu an Patoloji/))).toBeVisible();
    await visible(page.getByLabel('Geri dön')).click();
    await expect(visible(page.getByLabel('Kronometreyi aç. Patoloji çalışılıyor, 25 dk'))).toBeVisible();
});

test('stopwatch: a session left on its break can be corrected instead of deleted', async ({ page }) => {
    await startFresh(page);
    await visible(page.getByLabel('Kronometreyi aç')).click();
    await startStopwatch(page);
    await page.clock.fastForward('02:00');
    await visible(page.getByLabel('Mola ver')).click();
    await page.clock.fastForward('30:00');
    await visible(page.getByLabel('Çalışmayı sonlandır ve kaydet')).click();
    await page.getByRole('button', { name: 'Süreyi düzelt' }).click();
    await visible(page.getByLabel('Bir mola az')).click();
    await visible(page.getByRole('button', { name: 'Kaydet ve kronometreyi kapat' })).click();
    await expect(visible(page.getByLabel(/^Bugün toplam çalışma 32 dk/))).toBeVisible();
    await expect(visible(page.getByRole('button', { name: 'Kronometreyi başlat' }))).toBeVisible();
});
