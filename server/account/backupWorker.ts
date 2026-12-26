import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { runBackup } from './backup.ts';
import type { BackupPaths, BackupResult } from './backup.ts';
import type { Logger } from './mailer.ts';

/*
 * Runs a backup on a thread of its own, so requests are answered while it copies. This file is
 * both sides: the server imports `BackupRunner`, and the thread it starts runs the block at the end.
 */

type WorkerMessage = { error: string; detail: string } | { result: BackupResult };

export class BackupRunner {
    private readonly paths: BackupPaths;
    private readonly log: Logger;
    private worker: Worker | null = null;
    private current: Promise<void> | null = null;

    constructor(paths: BackupPaths, log: Logger) {
        this.paths = paths;
        this.log = log;
    }

    /** Starts a run, or returns the one in progress. Never rejects: failures are logged. */
    run(): Promise<void> {
        this.current ??= this.start().finally(() => {
            this.current = null;
            this.worker = null;
        });
        return this.current;
    }

    /**
     * The snapshot taken while stopping: whatever changed since the last one, for at most
     * `limitMs`. Cut off, it loses nothing: finished copies stay whole, the live files are intact.
     */
    async finalRun(limitMs: number): Promise<void> {
        const deadline = Date.now() + limitMs;
        const withinLimit = async (work: Promise<void>): Promise<boolean> => {
            let timer: ReturnType<typeof setTimeout> | undefined;
            const late = new Promise<false>((resolve) => { timer = setTimeout(() => resolve(false), Math.max(0, deadline - Date.now())); });
            const done = await Promise.race([work.then(() => true), late]);
            clearTimeout(timer);
            return done;
        };
        // A run in progress may already have passed a collection that changed since.
        const finished = (!this.current || await withinLimit(this.current)) && await withinLimit(this.run());
        if (finished) return;
        this.log.warn('[account] the last backup was cut off by the shutdown; the next start completes it');
        await this.worker?.terminate();
    }

    private start(): Promise<void> {
        return new Promise((resolve) => {
            const worker = new Worker(new URL(import.meta.url), { workerData: this.paths });
            this.worker = worker;
            worker.on('message', (message: WorkerMessage) => {
                if ('error' in message) {
                    this.log.error(message.error, message.detail);
                    return;
                }
                const { collectionsCopied, collectionsRemoved, failures, ms } = message.result;
                this.log.info(`[account] backup: ${collectionsCopied} collections copied, ${collectionsRemoved} removed, ${failures} failures, ${ms} ms`);
            });
            worker.on('error', (error) => {
                this.log.error('[account] backup failed', error);
            });
            worker.on('exit', () => resolve());
        });
    }
}

if (!isMainThread && parentPort) {
    const port = parentPort;
    const send = (message: WorkerMessage) => port.postMessage(message);
    send({
        result: runBackup(workerData as BackupPaths, {
            error: (message, error) => send({ error: message, detail: error instanceof Error ? error.stack ?? error.message : String(error) }),
        }),
    });
}
