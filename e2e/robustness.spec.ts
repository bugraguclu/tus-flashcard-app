import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, openDeck, settle, startFresh, test, visible, appDialog, revealAndGrade } from './helpers';

/** What happens at the edges: things that are gone, broken files, a new day, a very small phone. */

const folder = mkdtempSync(path.join(tmpdir(), 'tusankim-robust-'));

async function writeField(page: import('@playwright/test').Page, title: string, html: string): Promise<void> {
    await page.frameLocator(`iframe[title="${title}"] >> visible=true`).locator('#editor').evaluate((element, value) => {
        element.innerHTML = value;
        element.dispatchEvent(new Event('input', { bubbles: true }));
    }, html);
}

test('editor: a card that is gone says so instead of offering an empty form', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await page.goto('/editor?cardId=999999');
    await expect(visible(page.getByText('Kart bulunamadı', { exact: true }))).toBeVisible();
    await expect(page.getByLabel('Notu kaydet')).toHaveCount(0);
    await visible(page.getByRole('button', { name: 'Destelere dön' })).click();
    await expect(visible(page.getByLabel('Anatomi destesini çalış'))).toBeVisible();
});

test('reviewer: a link to a deleted deck says the deck is gone, not empty', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await page.goto('/?deck=Silinmi%C5%9F');
    await expect(visible(page.getByText('Deste bulunamadı', { exact: true }))).toBeVisible();
    await expect(page.getByRole('button', { name: 'Yeni kart ekle' }).locator('visible=true')).toHaveCount(0);
});

test('import: a damaged package is refused in Turkish and changes nothing', async ({ page }) => {
    const whole = readFileSync('test/fixtures/anki-26.09-roundtrip-legacy.apkg');
    const file = path.join(folder, 'yarim.apkg');
    writeFileSync(file, whole.subarray(0, Math.floor(whole.length / 2)));
    await startFresh(page);
    await settle(page);
    await page.goto('/import');
    const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        visible(page.getByRole('button', { name: 'Dosya seç' })).click(),
    ]);
    await chooser.setFiles(file);
    await visible(page.getByRole('button', { name: 'İçe aktar', exact: true })).click();
    await expect(appDialog(page, 'Hata')).toContainText('İçe aktarma tamamlanamadı');
    await expect(appDialog(page, 'Hata')).not.toContainText(/zip|directory/i);
    await page.goto('/browser');
    await expect(visible(page.getByText('44 kart', { exact: true }))).toBeVisible();
});

test('reviewer: the answer of a long card comes to the top of the screen', async ({ page }) => {
    await startFresh(page);
    await settle(page);
    await page.goto('/editor');
    await writeField(page, 'Ön yaz…', Array.from({ length: 60 }, (_, index) => `satır ${index}`).join('<br>'));
    await writeField(page, 'Arka yaz…', `CEVAP BURADA${'<br>devam'.repeat(40)}`);
    await visible(page.getByLabel('Notu kaydet')).click();
    await settle(page);
    await page.goto('/?deck=Varsay%C4%B1lan');
    await visible(page.getByRole('button', { name: 'Cevabı göster' })).click();
    const answerTop = () => page.evaluate(() => {
        const frame = [...document.querySelectorAll('iframe')].find((item) => item.contentDocument?.getElementById('answer'));
        const anchor = frame?.contentDocument?.getElementById('answer');
        return frame && anchor ? frame.getBoundingClientRect().top + anchor.getBoundingClientRect().top : Number.NaN;
    });
    await expect.poll(answerTop).toBeLessThan(200);
    expect(await answerTop()).toBeGreaterThan(40);
});

test('a new study day begins on a screen left open', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-31T23:30:00+03:00') });
    await page.clock.resume();
    await startFresh(page);
    await openDeck(page, 'Anatomi', 4);
    await revealAndGrade(page, 'Kolay');
    await settle(page);
    await page.goto('/stats');
    // The Bugün card's own accuracy; other cards on the screen cover longer periods.
    const accuracy = visible(page.getByText('Doğruluk', { exact: true })).locator('..');
    await expect(accuracy).toContainText('%100');
    // 03:55 is still the same study day, 04:05 is the next.
    await page.clock.fastForward('04:25:00');
    await page.waitForTimeout(600);
    await expect(accuracy).toContainText('%100');
    await page.clock.fastForward('00:10:00');
    await expect(accuracy).toContainText('—');
});

test('a new study day does not take away the card being answered or the note being written', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-31T23:30:00+03:00') });
    await page.clock.resume();
    await startFresh(page);
    await openDeck(page, 'Anatomi', 4);
    await visible(page.getByRole('button', { name: 'Cevabı göster' })).click();
    const grade = visible(page.getByRole('button', { name: /^Kolay, sonraki gösterim/ }));
    await expect(grade).toBeVisible();
    const shown = page.locator('iframe >> visible=true').first().contentFrame().locator('body');
    const card = await shown.innerText();
    await page.clock.fastForward('04:40:00');
    await page.waitForTimeout(800);
    expect(await shown.innerText()).toBe(card);
    await grade.click();
    await expect(visible(page.getByRole('button', { name: 'Geri al: Kartı yanıtla' }))).toBeVisible();

    await settle(page);
    await page.goto('/editor');
    await writeField(page, 'Ön yaz…', 'Gece yazılan soru');
    await page.clock.fastForward('24:00:00');
    await page.waitForTimeout(800);
    await expect(page.frameLocator('iframe[title="Ön yaz…"] >> visible=true').locator('#editor')).toHaveText('Gece yazılan soru');
});

test.describe('the smallest iPhone screen (320 pt, Display Zoom)', () => {
    test.use({ viewport: { width: 320, height: 568 } });

    test('the dock’s captions keep apart, and a field can be deleted', async ({ page }) => {
        await startFresh(page);
        const boxes = await Promise.all(['Kartlarım', 'Kronometre', 'İstatistik', 'Ayarlar'].map(
            (caption) => visible(page.getByText(caption, { exact: true })).evaluate((element) => {
                const range = document.createRange();
                range.selectNodeContents(element);
                const { left, right } = range.getBoundingClientRect();
                return { left, right };
            }),
        ));
        for (let index = 1; index < boxes.length; index += 1) {
            expect(boxes[index].left).toBeGreaterThanOrEqual(boxes[index - 1].right);
        }
        await settle(page);
        await page.goto('/note-type?id=1');
        const remove = await visible(page.getByRole('button', { name: '“Front” alanını sil' })).boundingBox();
        expect(remove!.x + remove!.width).toBeLessThanOrEqual(320);
    });

    test('no title, choice or label is cut or broken at the largest text size', async ({ page }) => {
        await startFresh(page);
        await settle(page);
        await page.goto('/settings/general');
        const slider = visible(page.getByRole('slider'));
        await slider.scrollIntoViewIfNeeded();
        const track = (await slider.boundingBox())!;
        await page.mouse.click(track.x + track.width - 6, track.y + track.height / 2);
        await visible(page.getByRole('button', { name: 'Ayarları kaydet' })).click();
        await settle(page);
        for (const [route, ready] of [
            ['/stats', 'Kart süresi'],
            ['/study-plan-wizard/courses', 'Kaçıncı tekrardasın?'],
            ['/card-plan/scope', 'Seçtiklerim'],
            ['/card-plan/pace', 'Günde ortalama'],
        ]) {
            await page.goto(route);
            await expect(visible(page.getByText(ready, { exact: true }))).toBeVisible();
            const faults = await page.evaluate(() => {
                const found = new Set<string>();
                const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
                while (walker.nextNode()) {
                    const node = walker.currentNode as Text;
                    const element = node.parentElement!;
                    if (!node.data.trim() || !element.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
                    if (element.getBoundingClientRect().left < 0) continue;
                    const style = getComputedStyle(element);
                    const cut = (style.textOverflow === 'ellipsis' && element.scrollWidth > element.clientWidth + 1)
                        || (style.webkitLineClamp !== 'none' && element.scrollHeight > element.clientHeight + 3);
                    if (cut) found.add(`cut: ${element.innerText}`);
                    for (const word of node.data.matchAll(/[\p{L}\p{N}]{3,}/gu)) {
                        const range = document.createRange();
                        range.setStart(node, word.index);
                        range.setEnd(node, word.index + word[0].length);
                        if (new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1) found.add(`broken: ${word[0]}`);
                    }
                }
                return [...found];
            });
            expect(faults, route).toEqual([]);
        }
    });
});
