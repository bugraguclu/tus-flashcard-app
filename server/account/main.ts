import { createServer } from 'node:http';
import { dirname } from 'node:path';
import { clearInterval, setInterval, setTimeout } from 'node:timers';
import { assertOwnBackup } from './backup.ts';
import { BackupRunner } from './backupWorker.ts';
import { ConfigError, loadConfig } from './config.ts';
import type { ServerConfig } from './config.ts';
import { createAccountHandler } from './http.ts';
import { createMailer } from './mailer.ts';
import type { Logger } from './mailer.ts';
import { MediaService } from './media.ts';
import { runMediaBackup } from './mediaBackup.ts';
import { MediaFolders } from './mediaStore.ts';
import { PasswordHasher } from './passwords.ts';
import { RateLimiter } from './rateLimit.ts';
import { AccountService } from './service.ts';
import { startVitals } from './stats.ts';
import { AccountStore } from './store.ts';
import { SyncService } from './sync.ts';
import { SyncCollections } from './syncStore.ts';
import { TrialService } from './trial.ts';
import { countUnownedFiles, finishDeletions, removeAccountFiles, runJobs } from './upkeep.ts';

/*
 * Entry point: `node server/account/main.ts` (Node 24 runs the TypeScript directly).
 * Settings come from the environment; see `.env.example`.
 */

const MAINTENANCE_INTERVAL_MS = 10 * 60 * 1000;
const SEEN_INTERVAL_MS = 60 * 1000;
/** Connections that may wait to be accepted: after a restart every open app comes back at once. */
const LISTEN_BACKLOG = 4096;
/**
 * Nobody can sync while the server stops, so the last snapshot gets a few seconds; the next start
 * finishes it in the background.
 */
const LAST_BACKUP_LIMIT_MS = 5_000;
/** The pictures' and sounds' share of the same. */
const LAST_MEDIA_BACKUP_LIMIT_MS = 3_000;

/** Lets the process exit while the timer is pending (the DOM typings in this repo hide `unref`). */
function unref(timer: unknown): void {
    (timer as { unref?: () => void }).unref?.();
}

const log: Logger = {
    info: (message) => console.log(message),
    warn: (message) => console.warn(message),
    error: (message, error) => console.error(message, error),
};

function readConfig(): ServerConfig {
    try {
        return loadConfig(process.env);
    } catch (error) {
        if (error instanceof ConfigError) {
            console.error(`[account] ${error.message}`);
            process.exit(1);
        }
        throw error;
    }
}

function main(): void {
    const config = readConfig();
    for (const warning of config.warnings) log.warn(`[account] ${warning}`);

    const store = new AccountStore(config.databasePath);
    store.purgeExpired(Date.now());
    const limiter = new RateLimiter();
    const mailer = createMailer(config, log);
    const collections = config.syncEnabled ? new SyncCollections(config.syncDirectory) : null;
    const sync = collections
        ? new SyncService({ accounts: store, collections, log, quotaBytes: config.syncQuotaBytes, minFreeBytes: config.syncMinFreeBytes })
        : null;
    const folders = sync && config.syncMedia ? new MediaFolders(config.mediaDirectory) : null;
    const media = folders
        ? new MediaService({
            folders,
            log,
            quotaBytes: config.mediaQuotaBytes,
            maxFileBytes: config.mediaFileBytes,
            minFreeBytes: config.mediaMinFreeBytes,
            changed: (userId, deviceId) => sync?.nudge(userId, deviceId),
        })
        : null;
    const files = { store, sync, media, syncDirectory: config.syncDirectory, mediaDirectory: config.mediaDirectory };
    const service = new AccountService({
        store,
        config,
        mailer,
        limiter,
        hasher: new PasswordHasher(),
        log,
        onAccountDeleted: (userId) => removeAccountFiles(files, userId),
    });

    const trial = new TrialService({ store, limiter, secret: config.secret });
    const server = createServer(createAccountHandler(service, config, log, sync, trial, media));
    // A 2 MB push part on a weak mobile uplink can take a while; the long poll answers in 20 s.
    server.requestTimeout = 120_000;
    // Longer than the proxy keeps an idle upstream connection, so Node never closes one it reuses.
    server.keepAliveTimeout = 75_000;
    server.headersTimeout = 80_000;

    // A media backup cut short by the shutdown may still ask after the store closed; it keeps all.
    let storeOpen = true;
    const accountExists = (userId: string) => !storeOpen || Boolean(store.findUserById(userId));
    const vitals = startVitals(log, dirname(config.databasePath), () => ({
        accounts: store.countUsers(),
        connected: sync?.waitingCount() ?? 0,
        openCollections: collections?.openCount ?? 0,
    }));
    const maintenance = setInterval(() => runJobs({
        vitals,
        'rate limits': () => limiter.sweep(),
        'expired sessions and codes': () => store.purgeExpired(Date.now()),
        'deleted accounts': () => finishDeletions(files),
        'released media': () => media?.sweep(),
    }, log), MAINTENANCE_INTERVAL_MS);
    unref(maintenance);

    const flushSeen = () => runJobs({ 'device times': () => sync?.flushSeen() }, log);
    const seen = setInterval(flushSeen, SEEN_INTERVAL_MS);
    unref(seen);

    const backup = config.backupDirectory
        ? new BackupRunner({
            dir: config.backupDirectory,
            accountsPath: config.databasePath,
            collectionsDir: config.syncEnabled ? config.syncDirectory : null,
        }, log)
        : null;
    // One run at a time: a first copy of many files can outlast the interval.
    let mediaBackup: Promise<void> | null = null;
    const backupMedia = (): Promise<void> => {
        if (!config.backupDirectory || !folders) return Promise.resolve();
        try {
            assertOwnBackup(config.backupDirectory, config.databasePath);
        } catch {
            // The database backup, which runs beside this one, says so in the log.
            return Promise.resolve();
        }
        mediaBackup ??= runMediaBackup({ dir: config.backupDirectory, mediaDir: folders.dir, exists: accountExists }, log)
            .then((result) => log.info(`[media] backup: ${result.copied} files copied, ${result.removed} removed, ${result.failures} failures, ${result.ms} ms`))
            .catch((error: unknown) => log.error('[media] backup failed', error))
            .finally(() => { mediaBackup = null; });
        return mediaBackup;
    };
    const backups = config.backupDirectory
        ? setInterval(() => {
            void backup?.run();
            void backupMedia();
        }, config.backupIntervalMs)
        : null;
    if (backups) unref(backups);
    runJobs({
        'deleted accounts': () => finishDeletions(files),
        'unowned files': () => {
            const unowned = countUnownedFiles({ store, collections, folders });
            if (unowned > 0) log.warn(`[account] ${unowned} accounts have synced files but are not in ${config.databasePath}; the files are kept. Is this the right database?`);
        },
    }, log);
    void backup?.run();
    void backupMedia();

    server.listen({ port: config.port, host: config.host, backlog: LISTEN_BACKLOG }, () => {
        const address = server.address();
        const port = typeof address === 'object' && address ? address.port : config.port;
        const mode = config.production ? 'production' : config.dev ? 'development' : 'local';
        log.info(`[account] listening on http://${config.host}:${port} · ${mode} · mail: ${mailer.mode} · sync: ${sync ? 'on' : 'off'} · media: ${media ? 'on' : 'off'}`);
    });

    let stopping = false;
    const stop = (signal: string) => {
        if (stopping) return;
        stopping = true;
        log.info(`[account] ${signal} received, stopping`);
        clearInterval(maintenance);
        clearInterval(seen);
        if (backups) clearInterval(backups);
        let finishing = false;
        const finish = async () => {
            if (finishing) return;
            finishing = true;
            flushSeen();
            // Many new files may not fit in the time Docker gives; the next run after the start
            // copies the rest.
            await Promise.race([backupMedia(), new Promise((resolve) => { setTimeout(resolve, LAST_MEDIA_BACKUP_LIMIT_MS); })]);
            storeOpen = false;
            folders?.closeAll();
            // Closed first, so the last snapshot finds every change folded into its file.
            collections?.closeAll();
            store.close();
            // A last snapshot, so a planned restart or update loses nothing.
            await backup?.finalRun(LAST_BACKUP_LIMIT_MS);
            process.exit(0);
        };
        server.close(() => void finish());
        // Long polls would hold the close for 20 s: answer them now; the devices poll again.
        sync?.releaseWaiters();
        server.closeIdleConnections();
        // Requests still running after this are cut off; the snapshot is still taken.
        unref(setTimeout(() => {
            server.closeAllConnections();
            void finish();
        }, 5_000));
    };
    process.on('uncaughtException', (error) => {
        // State may be half-changed: log it and let Docker restart the process.
        log.error('[account] uncaught exception, exiting', error);
        process.exit(1);
    });
    process.on('SIGINT', () => stop('SIGINT'));
    process.on('SIGTERM', () => stop('SIGTERM'));
}

main();
