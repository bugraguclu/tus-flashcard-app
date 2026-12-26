import { readFileSync } from 'node:fs';
import JSZip from 'jszip';
import { unpackCatalogBytes } from '../lib/catalogPack';
import { catalogPackKey } from '../lib/catalogPackKey';

/** The pictures the bundled catalog package carries: file name → bytes. */
export async function readBundledCatalogMedia(): Promise<Map<string, Uint8Array>> {
    const zip = await JSZip.loadAsync(unpackCatalogBytes(catalogPackKey(), readFileSync('assets/catalog/bka-tus-complete.tuspack')));
    const list = JSON.parse(await zip.file('media')!.async('string')) as Record<string, string>;
    const files = new Map<string, Uint8Array>();
    for (const [entry, name] of Object.entries(list)) files.set(name, await zip.file(entry)!.async('uint8array'));
    return files;
}
