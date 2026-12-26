import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { readBundledCatalogMedia } from '../test/catalogMediaFixture';
import { CATALOG_MEDIA_FILES, isCatalogMediaHash, isCatalogMediaName } from './catalogMediaFiles';
import { sanitizeMediaFilename } from './mediaFilename';

describe('the catalog’s pictures', () => {
    it('are all listed, so none of them can reach the account server', async () => {
        const media = await readBundledCatalogMedia();
        expect(media.size).toBeGreaterThan(0);
        for (const [name, bytes] of media) {
            const sha = createHash('sha256').update(bytes).digest('hex');
            expect(isCatalogMediaHash(sha), `${name}: add it to lib/catalogMediaFiles.ts`).toBe(true);
            // The name the installer stores it under.
            expect(CATALOG_MEDIA_FILES[sanitizeMediaFilename(name)]).toBe(sha);
        }
    });

    it('do not include other names or hashes', () => {
        expect(isCatalogMediaName('constructor')).toBe(false);
        expect(isCatalogMediaName('image.png')).toBe(false);
        expect(isCatalogMediaHash('0'.repeat(64))).toBe(false);
    });
});
