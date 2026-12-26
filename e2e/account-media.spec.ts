import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import JSZip from 'jszip';
import type { Page } from '@playwright/test';
import initSqlJs from 'sql.js';
import { newAccount, register, signedIn, signIn, syncNow, turnOnSync } from './accountHelpers';
import { expect, importPackage, searchCards, settle, startFresh, test, visible } from './helpers';

// One card of this package shows kalp.png.
const PACKAGE = 'test/fixtures/anki-26.05-legacy.apkg';

/** A one-colour PNG; its width tells the two pictures of the same name apart on the screen. */
function png(width: number, height: number): Buffer {
    const crcTable = Array.from({ length: 256 }, (_, index) => {
        let value = index;
        for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
        return value >>> 0;
    });
    const chunk = (type: string, data: Buffer) => {
        const body = Buffer.concat([Buffer.from(type), data]);
        let crc = 0xffffffff;
        for (const byte of body) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
        const out = Buffer.alloc(body.length + 8);
        out.writeUInt32BE(data.length, 0);
        body.copy(out, 4);
        out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, body.length + 4);
        return out;
    };
    const header = Buffer.alloc(13);
    header.writeUInt32BE(width, 0);
    header.writeUInt32BE(height, 4);
    header.set([8, 2, 0, 0, 0], 8);
    const rows = Buffer.alloc((width * 3 + 1) * height, 120);
    for (let row = 0; row < height; row += 1) rows[row * (width * 3 + 1)] = 0;
    return Buffer.concat([
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
        chunk('IHDR', header), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0)),
    ]);
}

/** The package with other notes (`shift`) whose kalp.png is `picture`. */
async function variant(file: string, picture: Buffer, shift: number, word: string): Promise<string> {
    const zip = await JSZip.loadAsync(await readFile(PACKAGE));
    const media = JSON.parse(await zip.file('media')!.async('string')) as Record<string, string>;
    zip.file(Object.entries(media).find(([, name]) => name === 'kalp.png')![0], picture);
    const SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' });
    const db = new SQL.Database(await zip.file('collection.anki21')!.async('uint8array'));
    db.run(`UPDATE revlog SET cid = cid + ${shift}, id = id + ${shift}`);
    db.run(`UPDATE cards SET nid = nid + ${shift}, id = id + ${shift}`);
    db.run(`UPDATE notes SET id = id + ${shift}, guid = guid || '${word}', flds = '${word} ' || flds, sfld = '${word} ' || sfld`);
    zip.file('collection.anki21', db.export());
    db.close();
    await writeFile(file, await zip.generateAsync({ type: 'nodebuffer' }));
    return file;
}

/** name → hash of the files this browser keeps. */
function storedMedia(page: Page): Promise<Record<string, string>> {
    return page.evaluate(async () => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
            const request = indexedDB.open('tus-media');
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
        const store = db.objectStoreNames[0];
        const read = <T>(work: (objects: IDBObjectStore) => IDBRequest<T>) => new Promise<T>((resolve, reject) => {
            const request = work(db.transaction(store).objectStore(store));
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
        const out: Record<string, string> = {};
        for (const key of await read((objects) => objects.getAllKeys())) {
            const blob = await read((objects) => objects.get(key)) as Blob;
            const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()));
            out[String(key)] = [...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('');
        }
        db.close();
        return out;
    });
}

const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
const filesSynced = (page: Page) => expect(visible(page.getByText('Eşitlendi', { exact: true }))).toBeVisible({ timeout: 20_000 });

/** Opens the one card found in the editor and gives the width of the picture shown there. */
async function shownWidth(page: Page, query: string): Promise<number> {
    await page.goto('/decks');
    await visible(page.getByLabel('Kartlarımı aç')).click();
    await searchCards(page, query, 1);
    await visible(page.getByLabel('Kartı düzenle')).click();
    const picture = page.locator('iframe').locator('visible=true').nth(1).contentFrame().locator('img').first();
    await expect(picture).toBeVisible();
    await expect.poll(() => picture.evaluate((element) => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    return picture.evaluate((element) => (element as HTMLImageElement).naturalWidth);
}

test('media: two pictures of one name reach both devices, each on its own note', async ({ page, browser }, testInfo) => {
    test.setTimeout(120_000);
    const [first, second] = [png(31, 20), png(47, 20)];
    const account = newAccount();
    await startFresh(page);
    await settle(page);
    await importPackage(page, await variant(testInfo.outputPath('birinci.apkg'), first, 1_000, 'birinci'));
    await register(page, account);
    await turnOnSync(page);
    await filesSynced(page);

    const context = await browser.newContext({ locale: 'tr-TR', viewport: { width: 390, height: 844 } });
    const other = await context.newPage();
    await startFresh(other);
    await settle(other);
    await importPackage(other, await variant(testInfo.outputPath('ikinci.apkg'), second, 2_000, 'ikinci'));
    await signIn(other, account);
    await signedIn(other);
    // The first request for a file is lost; the round goes on by itself afterwards.
    let lost = 0;
    await other.route('**/v1/media/blob', (route) => {
        if (lost > 0) return route.continue();
        lost += 1;
        return route.abort();
    });
    await turnOnSync(other);
    await filesSynced(other);
    expect(lost).toBe(1);
    await syncNow(page);
    await filesSynced(page);

    const renamed = `kalp-${sha(second).slice(0, 8)}.png`;
    for (const device of [page, other]) {
        expect(await storedMedia(device)).toMatchObject({ 'kalp.png': sha(first), [renamed]: sha(second) });
        expect(await shownWidth(device, 'birinci pacemaker')).toBe(31);
        expect(await shownWidth(device, 'ikinci pacemaker')).toBe(47);
    }
    await context.close();
});

test('sync: a note too large to send is named, and the notes around it still arrive', async ({ page, browser }, testInfo) => {
    test.setTimeout(120_000);
    const account = newAccount();
    await startFresh(page);
    await settle(page);
    const file = testInfo.outputPath('notlar.csv');
    await writeFile(file, `Küçük not;cevap\nDev not;${'uzun metin '.repeat(200_000)}\n`);
    await importPackage(page, file);
    await register(page, account);
    await turnOnSync(page);
    await syncNow(page);
    await expect(visible(page.getByText('Eşitlenmeyen büyük notlar'))).toBeVisible();
    await expect(visible(page.getByRole('button', { name: /^Dev not, 2,1 MB/ }))).toBeVisible();

    const context = await browser.newContext({ locale: 'tr-TR', viewport: { width: 390, height: 844 } });
    const other = await context.newPage();
    await startFresh(other);
    await settle(other);
    await signIn(other, account);
    await signedIn(other);
    await turnOnSync(other);
    await syncNow(other);
    await other.goto('/decks');
    await visible(other.getByLabel('Kartlarımı aç')).click();
    await searchCards(other, 'Küçük', 1);

    await visible(page.getByRole('button', { name: /^Dev not, 2,1 MB/ })).click();
    await expect(page.locator('iframe').locator('visible=true').first().contentFrame().locator('#editor')).toHaveText('Dev not');
    await context.close();
});
