import { createServer } from 'node:http';
import { runBackup } from './backup.ts';
import { clearInterval, setInterval, setTimeout } from 'node:timers';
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
import { AccountStore } from './store.ts';
import { SyncService } from './sync.ts';
import { SyncCollections } from './syncStore.ts';
import { TrialService } from './trial.ts';

/*
 * Entry point: `node server/account/main.ts` (Node 24 runs the TypeScript directly).
 * Settings come from the environment; see `.env.example`.
 */

const MAINTENANCE_INTERVAL_MS = 10 * 60 * 1000;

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
        ? new SyncService({ accounts: store, collections, log, quotaBytes: config.syncQuotaBytes })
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
    const service = new AccountService({
        store,
        config,
        mailer,
        limiter,
        hasher: new PasswordHasher(),
        log,
        onAccountDeleted: (userId) => {
            sync?.deleteUser(userId);
            media?.deleteUser(userId);
        },
    });

    const trial = new TrialService({ store, limiter, secret: config.secret });
    const server = createServer(createAccountHandler(service, config, log, sync, trial, media));
    // A 2 MB push part on a weak mobile uplink can take a while; the long poll answers in 20 s.
    server.requestTimeout = 120_000;
    // Longer than the proxy keeps an idle upstream connection, so Node never closes one it reuses.
    server.keepAliveTimeout = 75_000;
    server.headersTimeout = 80_000;

    const accountExists = (userId: string) => Boolean(store.findUserById(userId));
    const sweepOrphans = () => {
        // A collection whose account is gone (the process stopped between deleting the account
        // and its file) holds personal data nobody can reach: remove it.
        if (!collections) return;
        for (const userId of collections.userIds()) {
            if (!store.findUserById(userId)) {
                collections.delete(userId);
                log.info('[sync] removed a collection with no account');
            }
        }
    };
    const maintenance = setInterval(() => {
        try {
            limiter.sweep();
            store.purgeExpired(Date.now());
            sweepOrphans();
            media?.sweepOrphans(accountExists);
            media?.sweep();
        } catch (error) {
            log.error('[account] maintenance failed', error);
        }
    }, MAINTENANCE_INTERVAL_MS);
    unref(maintenance);

    const backup = () => {
        if (!config.backupDirectory) return;
        try {
            const result = runBackup({ dir: config.backupDirectory, accounts: store, collections, log });
            log.info(`[account] backup: ${result.collectionsCopied} collections copied, ${result.collectionsRemoved} removed, ${result.failures} failures, ${result.ms} ms`);
        } catch (error) {
            log.error('[account] backup failed', error);
        }
    };
    // One run at a time: a first copy of many files can outlast the interval.
    let mediaBackup: Promise<void> | null = null;
    const backupMedia = (): Promise<void> => {
        if (!config.backupDirectory || !folders) return Promise.resolve();
        mediaBackup ??= runMediaBackup({ dir: config.backupDirectory, mediaDir: folders.dir, exists: accountExists }, log)
            .then((result) => log.info(`[media] backup: ${result.copied} files copied, ${result.removed} removed, ${result.failures} failures, ${result.ms} ms`))
            .catch((error: unknown) => log.error('[media] backup failed', error))
            .finally(() => { mediaBackup = null; });
        return mediaBackup;
    };
    const mediaBackups = config.backupDirectory && folders ? setInterval(() => void backupMedia(), config.backupIntervalMs) : null;
    if (mediaBackups) unref(mediaBackups);
    const backups = config.backupDirectory ? setInterval(backup, config.backupIntervalMs) : null;
    if (backups) unref(backups);
    sweepOrphans();
    media?.sweepOrphans(accountExists);
    backup();
    void backupMedia();

    server.listen(config.port, config.host, () => {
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
        if (backups) clearInterval(backups);
        if (mediaBackups) clearInterval(mediaBackups);
        let finishing = false;
        const finish = async () => {
            if (finishing) return;
            finishing = true;
            // A last snapshot, so a planned restart or update loses nothing. Many new files may not
            // fit in the time Docker gives; the next run after the start copies the rest.
            backup();
            await Promise.race([backupMedia(), new Promise((resolve) => { setTimeout(resolve, 3_000); })]);
            folders?.closeAll();
            collections?.closeAll();
            store.close();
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
