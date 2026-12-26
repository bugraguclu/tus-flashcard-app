import type { Locator, Page } from '@playwright/test';
import { expect, startFresh, test, visible } from './helpers';

// Writing a question: what real browsers do with a paste, a dropped file, the caret and undo,
// none of which the unit tests' stand-in document has.

async function openAdd(page: Page): Promise<{ front: Locator; back: Locator }> {
    await startFresh(page);
    await visible(page.getByLabel('Ekle', { exact: true })).click();
    await visible(page.getByText('Kart ekle', { exact: true })).click();
    const field = (name: string) => page.frameLocator(`iframe[title="${name} yaz…"]`).locator('#editor');
    await field('Ön').click();
    return { front: field('Ön'), back: field('Arka') };
}

interface Clipboard { html?: string; text?: string; picture?: boolean; file?: string }

/** Pastes into (or drops on) a field; resolves to whether the field took it over from the browser. */
function hand(field: Locator, how: 'paste' | 'drop', clipboard: Clipboard): Promise<boolean> {
    return field.evaluate(async (editor, [kind, parts]) => {
        const view = editor.ownerDocument.defaultView as Window & typeof globalThis;
        const data = new view.DataTransfer();
        if (parts.text !== undefined) data.setData('text/plain', parts.text);
        if (parts.html !== undefined) data.setData('text/html', parts.html);
        if (parts.picture) {
            const canvas = document.createElement('canvas');
            canvas.width = 1200;
            canvas.height = 800;
            const context = canvas.getContext('2d')!;
            context.fillStyle = 'teal';
            context.fillRect(0, 0, 1200, 800);
            const blob = await new Promise<Blob>((resolve) => { canvas.toBlob((made) => resolve(made!), 'image/png'); });
            data.items.add(new view.File([blob], 'sekil.png', { type: 'image/png' }));
        }
        if (parts.file) data.items.add(new view.File(['metin'], parts.file, { type: 'text/plain' }));
        const box = editor.getBoundingClientRect();
        const event = kind === 'drop'
            ? new view.DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true, clientX: box.right - 4, clientY: box.top + 16 })
            : new view.ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true });
        return !editor.dispatchEvent(event);
    }, [how, clipboard] as const);
}

const pictures = (field: Locator) => field.locator('img');
const tool = (page: Page, name: string) => visible(page.getByLabel(name, { exact: true }));
const selectAll = (field: Locator) => field.evaluate((editor) => {
    editor.ownerDocument.getSelection()?.selectAllChildren(editor);
});
const openInsertTab = (page: Page) => visible(page.getByRole('tab', { name: 'Ekle' }).or(page.getByRole('radio', { name: 'Ekle' }))).click();

test('a picture pasted right before saving is saved with the note', async ({ page }) => {
    const { front } = await openAdd(page);
    await page.keyboard.type('Oklu yapı hangisidir? ');
    expect(await hand(front, 'paste', { picture: true })).toBe(true);
    await visible(page.getByLabel('Notu kaydet')).click();
    await expect(visible(page.getByText('Not eklendi · 1 kart'))).toBeVisible();
    // Nothing of it lands late in the next, empty note.
    await page.waitForTimeout(500);
    await expect(front).toHaveText('');
    await expect(pictures(front)).toHaveCount(0);

    await visible(page.getByLabel('Geri dön')).click();
    await visible(page.getByLabel('Kartlarımı aç')).click();
    await visible(page.getByPlaceholder('Kartlarda ara')).fill('front:*pasted_*');
    await expect(visible(page.getByText('1 kart', { exact: true }))).toBeVisible();
});

test('a pasted picture is shown, and typing goes on after it', async ({ page }) => {
    const { front } = await openAdd(page);
    await page.keyboard.type('Önce ');
    await hand(front, 'paste', { picture: true });
    await expect(pictures(front)).toHaveAttribute('data-tus-src', /^pasted_\d+_\d+\.jpg$/);
    await expect.poll(() => pictures(front).evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1200);
    await page.keyboard.type('sonra');
    expect(await front.evaluate((editor) => editor.innerHTML)).toMatch(/^Önce(?: |&nbsp;)<img [^>]*>sonra$/);
});

test('text copied with a picture of itself, as from Word, arrives as text', async ({ page }) => {
    const { front } = await openAdd(page);
    await hand(front, 'paste', { html: '<p><b>Wernicke</b> afazisi</p>', text: 'Wernicke afazisi', picture: true });
    await expect(front).toHaveText('Wernicke afazisi');
    await expect(pictures(front)).toHaveCount(0);
    // A picture copied from a page brings only its own tag as HTML; that is still a picture.
    await hand(front, 'paste', { html: '<img src="https://example.com/a.png" alt="şekil">', picture: true });
    await expect(pictures(front)).toHaveAttribute('data-tus-src', /^pasted_/);
});

test('pictures written into pasted HTML become files, in their places', async ({ page }) => {
    const { front } = await openAdd(page);
    const data = await page.evaluate(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 20;
        canvas.height = 10;
        return canvas.toDataURL('image/png');
    });
    await hand(front, 'paste', {
        html: `<p>bir <img src="${data}"> iki <img src="data:image/png;base64,AAAA"> üç <img src="${data}"></p>`,
        text: 'bir iki üç',
    });
    await expect(pictures(front)).toHaveCount(2);
    const html = await front.evaluate((editor) => editor.innerHTML);
    expect(html).not.toContain('data:image');
    expect(html).not.toContain('tus-pasted-picture');
    expect(html).toMatch(/bir.*<img.*iki.*üç.*<img/);
    // The broken one is reported rather than dropped in silence.
    await expect(visible(page.getByText('Görsel eklenemedi'))).toBeVisible();
});

test('a picture file can be dropped on a field; another file is refused with a reason', async ({ page }) => {
    const { front } = await openAdd(page);
    await page.keyboard.type('Şekil: ');
    expect(await hand(front, 'drop', { picture: true })).toBe(true);
    await expect(pictures(front)).toHaveCount(1);
    expect(await hand(front, 'drop', { file: 'notlar.txt' })).toBe(true);
    await expect(visible(page.getByText('Dosya eklenmedi'))).toBeVisible();
    await expect(front).toHaveText(/^Şekil:/);
});

test('a tapped picture can be resized and removed, one undo step each', async ({ page }) => {
    const { front } = await openAdd(page);
    await page.keyboard.type('Şekil ');
    await hand(front, 'paste', { picture: true });
    await expect.poll(() => pictures(front).evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1200);
    const options = page.frameLocator('iframe[title="Ön yaz…"]').getByRole('button', { name: 'Görsel seçenekleri' });
    await expect(options).toHaveCount(0);

    await pictures(front).click();
    await options.click();
    await visible(page.getByRole('tab', { name: 'Orta' }).or(page.getByRole('radio', { name: 'Orta' }))).click();
    await expect(pictures(front)).toHaveAttribute('style', /width: 50%/);
    await expect(options).toBeHidden();

    await pictures(front).click();
    await options.click();
    await visible(page.getByText('Görseli kaldır', { exact: true })).click();
    await expect(pictures(front)).toHaveCount(0);

    await tool(page, 'Geri al').click();
    await expect(pictures(front)).toHaveAttribute('style', /width: 50%/);
    await tool(page, 'Geri al').click();
    await expect(pictures(front)).not.toHaveAttribute('style', /width/);
    // Neither the frame nor the button is part of the field.
    expect(await front.evaluate((editor) => editor.innerHTML)).not.toContain('button');
});

test('a callout keeps the selected text and the caret, on a line of its own', async ({ page }) => {
    const { front } = await openAdd(page);
    await page.keyboard.type('Klasik triad');
    await openInsertTab(page);
    await tool(page, 'Bilgi kutusu ekle').click();
    await visible(page.getByLabel('Uyarı', { exact: true })).click();
    const box = front.locator('div[style*="border-left"]');
    await expect(box).toHaveCount(1);
    await page.keyboard.type('Ateş');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Sarılık');
    await expect(box).toHaveText('AteşSarılık');
    await expect(box).toHaveCount(1);
    await expect(front).toHaveText(/^Klasik triadAteşSarılık$/);

    await selectAll(front);
    await page.keyboard.press('Delete');
    await page.keyboard.type('seçili bilgi');
    await selectAll(front);
    await tool(page, 'Bilgi kutusu ekle').click();
    await visible(page.getByLabel('Bilgi', { exact: true })).click();
    await expect(box).toHaveText('seçili bilgi');
});

test('a table goes under the text and the caret waits in its first cell', async ({ page }) => {
    const { front } = await openAdd(page);
    await page.keyboard.type('Karşılaştır');
    await openInsertTab(page);
    await tool(page, 'Tablo ekle').click();
    await tool(page, '2 satır 2 sütun tablo').click();
    await expect(front.locator('table')).toHaveCount(1);
    await page.keyboard.type('Crohn');
    await expect(front.locator('th').first()).toHaveText('Crohn');
    await expect(front.locator('th')).toHaveCount(2);
    await expect(front.locator('td')).toHaveCount(2);
});

test('a link goes on the selected text and keeps its formatting', async ({ page }) => {
    const { front } = await openAdd(page);
    await tool(page, 'Kalın').click();
    await page.keyboard.type('TUS kılavuzu');
    await selectAll(front);
    await openInsertTab(page);
    await tool(page, 'Bağlantı ekle').click();
    await expect(tool(page, 'Bağlantı metni')).toHaveValue('TUS kılavuzu');
    await tool(page, 'Bağlantı adresi').fill('osym.gov.tr');
    await visible(page.getByRole('button', { name: 'Ekle', exact: true }).last()).click();
    await expect(front.locator('a')).toHaveAttribute('href', /^https:\/\/osym\.gov\.tr\/?$/);
    await expect(front).toHaveText('TUS kılavuzu');
    await expect(front.locator('b a, a b, strong a, a strong')).toHaveCount(1);
});

test('the Insert tab opens the attachment menu of the field being written', async ({ page }) => {
    const { back } = await openAdd(page);
    await back.click();
    await openInsertTab(page);
    await tool(page, 'Görsel veya dosya ekle').click();
    await expect(visible(page.getByText('Galeriden fotoğraf seç', { exact: true }))).toBeVisible();
});

const QUESTION = 'Hangisi bir beta-laktamdır?\nA) Gentamisin\nB) Sefazolin\nC) Klindamisin\nD) Vankomisin\nE) Linezolid\nCevap: B\nAçıklama: Sefalosporinler beta-laktamdır.';

test('a whole question pasted at once is put into its fields, and back', async ({ page }) => {
    await openAdd(page);
    await visible(page.getByRole('tab', { name: 'Çoktan seçmeli' })).click();
    const field = (index: number) => page.locator('iframe').locator('visible=true').nth(index).contentFrame().locator('#editor');
    await expect(page.locator('iframe').locator('visible=true')).toHaveCount(7);
    await field(0).click();
    // A real paste: plain text is laid out by the browser itself, which a made-up event is not.
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.evaluate((text) => navigator.clipboard.writeText(text), QUESTION);
    await page.keyboard.press('ControlOrMeta+v');
    await visible(page.getByRole('button', { name: 'Şıklara dağıt' })).click();
    await expect(field(0)).toHaveText('Hangisi bir beta-laktamdır?');
    await expect(field(2)).toHaveText('Sefazolin');
    await expect(field(5)).toHaveText('Linezolid');
    await expect(field(6)).toHaveText('Sefalosporinler beta-laktamdır.');

    await visible(page.getByRole('button', { name: 'Şıkları geri birleştir' })).click();
    await expect(field(0)).toContainText('E) Linezolid');
    await expect(field(2)).toHaveText('');
    await visible(page.getByRole('button', { name: 'Şıklara dağıt' })).click();
    await visible(page.getByLabel('Notu kaydet')).click();
    await expect(visible(page.getByText('Not eklendi · 1 kart'))).toBeVisible();
});

test('a refused save puts the caret where the note is unfinished', async ({ page }) => {
    await openAdd(page);
    await visible(page.getByRole('tab', { name: 'Çoktan seçmeli' })).click();
    const field = (index: number) => page.locator('iframe').locator('visible=true').nth(index).contentFrame().locator('#editor');
    await expect(page.locator('iframe').locator('visible=true')).toHaveCount(7);
    const refuse = async (reason: string) => {
        await visible(page.getByLabel('Notu kaydet')).click();
        await expect(visible(page.getByText(reason))).toBeVisible();
        await visible(page.getByRole('button', { name: 'Tamam' })).click();
        await expect(page.locator('[aria-modal="true"]')).toHaveCount(0);
        await page.waitForTimeout(200);
    };
    await refuse('alanı boş');
    await page.keyboard.type('Soru?');
    await expect(field(0)).toHaveText('Soru?');
    await refuse('En az iki şık yaz.');
    await page.keyboard.type('bir');
    await expect(field(1)).toHaveText('bir');
    await refuse('En az iki şık yaz.');
    await page.keyboard.type('iki');
    await expect(field(2)).toHaveText('iki');
    await refuse('Doğru şıkkı A–E arasından seç.');
    await expect(visible(page.getByLabel('A şıkkı', { exact: true }))).toBeInViewport();
});

test('a note left unfinished by a reload comes back; a discarded one does not', async ({ page }) => {
    const { front } = await openAdd(page);
    await page.keyboard.type('yarım kalan soru');
    await page.waitForTimeout(1_200);
    page.on('dialog', (dialog) => { void dialog.accept(); });
    await page.reload();
    await expect(front).toHaveText('yarım kalan soru');
    await expect(visible(page.getByText('Yarım kalan not geri getirildi'))).toBeVisible();

    await visible(page.getByLabel('Geri dön')).click();
    await visible(page.getByRole('alert').or(page.getByRole('dialog')).getByRole('button').last()).click();
    await visible(page.getByLabel('Ekle', { exact: true })).click();
    await visible(page.getByText('Kart ekle', { exact: true })).click();
    await front.click();
    await expect(front).toHaveText('');
});

test('letters typed while no field has the caret do not leave the note', async ({ page }) => {
    const { front } = await openAdd(page);
    await page.keyboard.type('yazı');
    await tool(page, 'Notu kaydet').focus();
    await page.keyboard.type('datkb?');
    await page.waitForTimeout(300);
    expect(new URL(page.url()).pathname).toBe('/editor');
    await expect(front).toHaveText('yazı');
});

test('several photos picked at once are all added, in order', async ({ page }) => {
    const { front } = await openAdd(page);
    const [first, second] = await page.evaluate(() => [[30, 20], [50, 40]].map(([width, height]) => {
        const canvas = Object.assign(document.createElement('canvas'), { width, height });
        canvas.getContext('2d')!.fillRect(0, 0, width, height);
        return canvas.toDataURL('image/png').split(',')[1];
    }));
    await visible(page.getByLabel('Ek ekle')).click();
    const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        visible(page.getByText('Galeriden fotoğraf seç', { exact: true })).click(),
    ]);
    expect(chooser.isMultiple()).toBe(true);
    await chooser.setFiles([
        { name: 'lam.png', mimeType: 'image/png', buffer: Buffer.from(first, 'base64') },
        { name: 'yakin.png', mimeType: 'image/png', buffer: Buffer.from(second, 'base64') },
    ]);
    await expect(visible(page.getByText('2 fotoğrafı nasıl ekleyelim?'))).toBeVisible();
    await visible(page.getByLabel('Fotoğrafları olduğu gibi ekle')).click();
    await expect(pictures(front)).toHaveCount(2);
    await expect.poll(() => pictures(front).evaluateAll((all) => all.map((img) => (img as HTMLImageElement).naturalWidth))).toEqual([30, 50]);
});
