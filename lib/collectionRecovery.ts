import { markAccountPromptResolved, markInstallSeen } from './accountLocalState';
import { ensureBuiltinNoteTypesSeeded, initAnkiData } from './ankiInit';
import { validateBackupContents } from './backup';
import { replaceDamagedCollection } from './db';
import { setDbSetting } from './dbSettings';
import { dismissWelcome } from './deckListFirstRun';
import { extractCollectionBytes, hardenAndValidateAnkiReader, openAnkiReader } from './importApkg';
import { importPackage } from './packageImportWorkflow';
import { STARTER_DEMO_SEEDED_KEY } from './starterDemoDecks';
import { importAllData, loadSettings } from './storage';

/** What a damaged collection can be replaced from: a backup of the app, or an exported `.colpkg`. */
export type RecoverySource =
    | { kind: 'backup'; contents: string }
    | { kind: 'package'; bytes: Uint8Array };

/** Why a chosen backup was not restored; the damaged collection is still stored as it was. */
export class BackupRefusedError extends Error {
    constructor(public readonly reason: string) {
        super(`Backup refused: ${reason}`);
        this.name = 'BackupRefusedError';
    }
}

/** Throws for a file that can never be restored; changes nothing. */
export async function assertRestorable(source: RecoverySource): Promise<void> {
    if (source.kind === 'backup') {
        const result = validateBackupContents(source.contents);
        if (!result.valid) throw new BackupRefusedError(result.reason);
        return;
    }
    const reader = await openAnkiReader(await extractCollectionBytes(source.bytes));
    try {
        hardenAndValidateAnkiReader(reader);
    } finally {
        reader.close();
    }
}

/**
 * Restore on the web when the stored collection is too damaged to open, where Backups in Settings
 * and Import cannot be reached. Both of those first save the current collection, which is the very
 * thing that cannot be read, so here the damaged file itself is kept beside the new collection
 * instead (lib/webDb.ts). The caller reloads the page afterwards: every screen, cache and startup
 * step then begins from the restored collection.
 */
export async function restoreOverDamagedCollection(source: RecoverySource): Promise<void> {
    await assertRestorable(source);
    await replaceDamagedCollection(async () => {
        // The first start's own work comes before the restore. Left to the reload, it would take the
        // new database for a first installation and write its defaults over the restored presets.
        initAnkiData();
        ensureBuiltinNoteTypesSeeded();
        await writeSource(source);
        // Someone who had a collection here is not new: no demo decks, no welcome, still signed in.
        setDbSetting(STARTER_DEMO_SEEDED_KEY, 'skipped');
        dismissWelcome();
        markInstallSeen();
        markAccountPromptResolved();
    });
}

async function writeSource(source: RecoverySource): Promise<void> {
    if (source.kind === 'backup') {
        if (!await importAllData(source.contents)) throw new BackupRefusedError('import-failed');
        return;
    }
    await importPackage(source.bytes, {
        subject: 'genel',
        topic: 'Genel',
        rolloverHour: loadSettings().dayRolloverHour,
        withScheduling: true,
        withDeckConfigs: true,
        replaceCollection: true,
    });
}
