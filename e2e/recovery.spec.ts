import type { Page } from '@playwright/test';
import { expect, openDeckMenuItem, settle, startFresh, test, visible } from './helpers';

/** A damaged collection in the browser: the backup screen that takes the app's place. */

const DAMAGED = 'bu bir veritabanı değil '.repeat(400);

// A page of the site without the app in it: the app would save its own copy again on leaving.
test.use({ serviceWorkers: 'block' });

type StoredCall = { put: string } | { read: 'keys' | 'collection' };

/** One request to the collection's own IndexedDB store; bytes come back as their first six letters. */
async function onStoredCollection(page: Page, call: StoredCall): Promise<unknown> {
    await page.route('**/bos-sayfa', (route) => route.fulfill({ contentType: 'text/html', body: '<title>boş</title>' }));
    await page.goto('/bos-sayfa');
    return page.evaluate(async (asked) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
            const request = indexedDB.open('tus_flashcard');
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
        const tx = db.transaction('sqlite', 'readwrite');
        const store = tx.objectStore('sqlite');
        const request: IDBRequest = 'put' in asked
            ? store.put(new TextEncoder().encode(asked.put), 'collection')
            : asked.read === 'keys' ? store.getAllKeys() : store.get('collection');
        await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
        db.close();
        return request.result instanceof Uint8Array ? String.fromCharCode(...request.result.slice(0, 6)) : request.result;
    }, call);
}

const damageCollection = (page: Page) => onStoredCollection(page, { put: DAMAGED });
const storedKeys = async (page: Page) => await onStoredCollection(page, { read: 'keys' }) as string[];
const storedStart = (page: Page) => onStoredCollection(page, { read: 'collection' });

test('a damaged collection is replaced by a backup, once that is confirmed, and is kept', async ({ page }) => {
    await startFresh(page);
    await openDeckMenuItem(page, 'Anatomi', 'Desteyi yeniden adlandır');
    await visible(page.getByLabel('Yeni deste adı')).fill('Yedekteki deste');
    await visible(page.getByRole('button', { name: 'Yeniden adlandır', exact: true })).click();
    await expect(visible(page.getByLabel('Yedekteki deste destesini çalış'))).toBeVisible();
    await settle(page);
    await page.goto('/backups');
    await visible(page.getByRole('button', { name: 'Şimdi yedekle' })).click();
    await expect(visible(page.getByText('Güncel veriler yerel bir yedek olarak kaydedildi.'))).toBeVisible();
    await settle(page);
    await damageCollection(page);

    await page.goto('/decks');
    await expect(page.getByRole('heading', { name: 'Koleksiyonun açılamadı' })).toBeVisible();
    const newest = page.getByRole('button', { name: /Koleksiyon yedeği/ }).first();
    await newest.click();
    await expect(page.getByRole('heading', { name: 'Bu yedek geri yüklensin mi?' })).toBeVisible();
    await page.getByRole('button', { name: 'İptal' }).click();
    await newest.click();
    await page.getByRole('button', { name: 'Geri yükle' }).click();

    await expect(visible(page.getByLabel('Yedekteki deste destesini çalış'))).toBeVisible();
    await settle(page);
    const keys = await storedKeys(page);
    expect(keys.filter((key) => key.startsWith('damaged-'))).toHaveLength(1);
    expect(await storedStart(page)).toBe('SQLite');
});

test('a damaged collection stays as it is until a file that can be restored is chosen', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await damageCollection(page);
    await page.goto('/');
    const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        page.getByRole('button', { name: 'Dosyadan yedek seç' }).click(),
    ]);
    await chooser.setFiles({ name: 'baska.json', mimeType: 'application/json', buffer: Buffer.from('{"merhaba": 1}') });
    await expect(page.getByText(/Bu dosya geri yüklenebilir bir yedek değil/)).toBeVisible();
    await page.getByRole('button', { name: 'Tekrar dene' }).click();
    await expect(page.getByRole('heading', { name: 'Koleksiyonun açılamadı' })).toBeVisible();
    expect(await storedStart(page)).toBe('bu bir');
    expect(await storedKeys(page)).toEqual(['collection']);
});

test('a damaged collection can be replaced by an exported .colpkg', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await damageCollection(page);
    await page.goto('/');
    const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        page.getByRole('button', { name: 'Dosyadan yedek seç' }).click(),
    ]);
    await chooser.setFiles('test/fixtures/anki-26.09-roundtrip.colpkg');
    await expect(page.getByRole('heading', { name: 'Bu yedek geri yüklensin mi?' })).toBeVisible();
    await page.getByRole('button', { name: 'Geri yükle' }).click();
    await expect(visible(page.getByText('Desteler', { exact: true }))).toBeVisible();
    await expect(page.getByLabel('Anatomi destesini çalış')).toHaveCount(0);
    await settle(page);
    expect(await storedStart(page)).toBe('SQLite');
});
