import { statfsSync } from 'node:fs';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import type { Logger } from './mailer.ts';

/*
 * One line of vital signs per maintenance round, so growth shows in the server's log before the
 * learners feel it. Counts and durations only: never an account, an address or a path.
 */

/** Below this much free disk the log warns: a full disk refuses every sync. */
export const LOW_DISK_BYTES = 5 * 1024 * 1024 * 1024;
/** A request waiting this long for the thread means one job holds everybody up. */
export const SLOW_LOOP_MS = 500;

export interface VitalSigns {
    accounts: number;
    /** Devices with a long poll open right now. */
    connected: number;
    openCollections: number;
    loopP99Ms: number;
    loopMaxMs: number;
    rssMB: number;
    freeDiskBytes: number;
}

export function describeVitals(vitals: VitalSigns): { level: 'info' | 'warn'; line: string } {
    const disk = `${(vitals.freeDiskBytes / 1024 ** 3).toFixed(1)} GB free`;
    const problems = [
        ...(vitals.freeDiskBytes < LOW_DISK_BYTES ? ['LOW DISK'] : []),
        ...(vitals.loopMaxMs > SLOW_LOOP_MS ? ['SLOW: one job held every request up'] : []),
    ];
    const line = `[account] vitals: ${vitals.accounts} accounts, ${vitals.connected} connected, ${vitals.openCollections} open collections, `
        + `loop p99 ${vitals.loopP99Ms.toFixed(0)} ms max ${vitals.loopMaxMs.toFixed(0)} ms, ${vitals.rssMB} MB, ${disk}`;
    return problems.length > 0 ? { level: 'warn', line: `${line} (${problems.join('; ')})` } : { level: 'info', line };
}

export function startVitals(log: Logger, dataDirectory: string, counts: () => Pick<VitalSigns, 'accounts' | 'connected' | 'openCollections'>): () => void {
    const loop = monitorEventLoopDelay({ resolution: 20 });
    loop.enable();
    return () => {
        const { bavail, bsize } = statfsSync(dataDirectory);
        const { level, line } = describeVitals({
            ...counts(),
            loopP99Ms: loop.percentile(99) / 1e6,
            loopMaxMs: loop.max / 1e6,
            rssMB: Math.round(process.memoryUsage().rss / 1024 ** 2),
            freeDiskBytes: bavail * bsize,
        });
        loop.reset();
        log[level](line);
    };
}
