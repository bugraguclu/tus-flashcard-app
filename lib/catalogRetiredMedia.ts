/**
 * Media files earlier catalog packages shipped and the current one does not.
 *
 * Installing only ever adds media, so a file dropped from the package would stay in the media
 * folder of every collection that installed it before. Each retired file is listed here with the
 * hash of the bytes the package carried, and is deleted only when it is exactly that file and
 * nothing in the collection refers to it any more: a note type the learner imported under the
 * same file name keeps its file.
 */

import { referencedMediaFilenames } from './mediaCheck';
import { readMediaBytes, removeMediaFiles } from './mediaStore';
import { sha1Hex } from './sha1';

/** File name → SHA-1 of the bytes the catalog shipped under it. */
export const RETIRED_CATALOG_MEDIA: Readonly<Record<string, string>> = {
    // The round author logo of the note type the catalog was first built on.
    '_AnKingRound.png': 'd2eab8b3b5c7b8dfe7c24b221795c9de96e59b07',
};

/** Delete the retired catalog files nothing refers to. Returns the names deleted. */
export async function removeRetiredCatalogMedia(): Promise<string[]> {
    const referenced = referencedMediaFilenames();
    const removable: string[] = [];
    for (const [name, sha1] of Object.entries(RETIRED_CATALOG_MEDIA)) {
        if (referenced.has(name)) continue;
        const bytes = await readMediaBytes(name);
        if (bytes && sha1Hex(bytes) === sha1) removable.push(name);
    }
    await removeMediaFiles(removable);
    return removable;
}
