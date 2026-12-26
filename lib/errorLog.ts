import { describeError, redactComponentStack } from './errorRedaction';

/**
 * The error log: what broke on this device, kept on this device. Nothing here sends anything; the
 * learner shares the text by hand from Settings › Data Management › Error log, or not at all.
 *
 * It sits outside the collection's database on purpose (lib/errorLogStorage.ts): it has to work when
 * that database is what failed, and it must not travel with sync or a backup.
 *
 * Recording runs while something is already going wrong, so it never throws, never logs to the
 * console (which could come back here) and ignores an error raised by its own work.
 */

export const MAX_ENTRIES = 50;
/** The whole log on disk. The oldest entries go first. */
export const MAX_LOG_CHARACTERS = 64_000;
/** A loop that fails on every frame writes at most this often; a fatal error is never held back. */
export const WRITE_INTERVAL_MS = 1_000;

export type ErrorKind =
    /** Nothing caught it: an exception in an event, a timer or a module. */
    | 'uncaught'
    /** A promise that failed with nobody listening. */
    | 'rejection'
    /** A screen that could not be drawn; the learner saw the error screen. */
    | 'render'
    /** The app did not open: the database or a migration. */
    | 'startup';

const KINDS: readonly ErrorKind[] = ['uncaught', 'rejection', 'render', 'startup'];

export interface ErrorLogEntry {
    /** When it first and last happened, in ISO time; the same when it happened once. */
    firstAt: string;
    lastAt: string;
    count: number;
    kind: ErrorKind;
    /** The app could not go on. */
    fatal: boolean;
    name: string;
    message: string;
    stack: string[];
    /** The components around a screen that could not be drawn, innermost first. */
    components: string[];
    /** The route's pattern (`settings/[section]`), never its values. */
    route: string;
    app: string;
    os: string;
}

export interface ErrorDetails {
    kind: ErrorKind;
    fatal?: boolean;
    componentStack?: string | null;
}

export interface ErrorLogStorage {
    /** Both are synchronous: a fatal error leaves no later moment to finish a write in. */
    read(): string | null;
    write(contents: string): void;
    remove(): void;
}

export interface ErrorEnvironment {
    app: string;
    os: string;
    route: string;
}

function sameError(a: ErrorLogEntry, b: ErrorLogEntry): boolean {
    return a.kind === b.kind && a.fatal === b.fatal && a.name === b.name && a.message === b.message
        && a.app === b.app && a.stack.slice(0, 3).join('\n') === b.stack.slice(0, 3).join('\n');
}

function serialize(entries: ErrorLogEntry[]): string {
    return JSON.stringify({ version: 1, entries });
}

/** Newest first. A repeat raises the count of its entry and brings it to the top. */
export function withEntry(entries: readonly ErrorLogEntry[], entry: ErrorLogEntry): ErrorLogEntry[] {
    const repeated = entries.find((item) => sameError(item, entry));
    const newest = repeated
        ? { ...entry, firstAt: repeated.firstAt, count: repeated.count + entry.count }
        : entry;
    const next = [newest, ...entries.filter((item) => item !== repeated)].slice(0, MAX_ENTRIES);
    while (next.length > 1 && serialize(next).length > MAX_LOG_CHARACTERS) next.pop();
    return next;
}

function storedEntry(value: unknown): ErrorLogEntry | null {
    if (value === null || typeof value !== 'object') return null;
    const item = value as Record<string, unknown>;
    const texts = [item.firstAt, item.lastAt, item.name, item.message, item.route, item.app, item.os];
    if (texts.some((text) => typeof text !== 'string')) return null;
    if (Number.isNaN(Date.parse(item.firstAt as string)) || Number.isNaN(Date.parse(item.lastAt as string))) return null;
    if (!KINDS.includes(item.kind as ErrorKind) || typeof item.fatal !== 'boolean') return null;
    if (!Number.isInteger(item.count) || (item.count as number) < 1) return null;
    if (![item.stack, item.components].every((list) => Array.isArray(list) && list.every((line) => typeof line === 'string'))) return null;
    return item as unknown as ErrorLogEntry;
}

/** A log cut short by a kill, or written by something else, gives what is still readable. */
export function parseErrorLog(contents: string | null): ErrorLogEntry[] {
    if (!contents) return [];
    try {
        const parsed = JSON.parse(contents) as { version?: unknown; entries?: unknown } | null;
        if (parsed?.version !== 1 || !Array.isArray(parsed.entries)) return [];
        return parsed.entries.map(storedEntry).filter((entry) => entry !== null).slice(0, MAX_ENTRIES);
    } catch {
        return [];
    }
}

const REPORT_KIND: Record<ErrorKind, string> = {
    uncaught: 'uncaught error',
    rejection: 'unhandled promise rejection',
    render: 'screen could not be drawn',
    startup: 'startup failure',
};

/** One entry as text. The screen shows this same text, so the learner sees what sharing would hand over. */
export function formatErrorEntry(entry: ErrorLogEntry): string {
    return [
        `${entry.lastAt}  ${REPORT_KIND[entry.kind]}${entry.fatal ? ' (fatal)' : ''}`,
        entry.count > 1 ? `Times: ${entry.count}, first ${entry.firstAt}` : '',
        `App: ${entry.app}, ${entry.os}`,
        `Screen: ${entry.route || '-'}`,
        `${entry.name}: ${entry.message || '-'}`,
        ...entry.stack.map((frame) => `  at ${frame}`),
        entry.components.length > 0 ? `Components: ${entry.components.join(' < ')}` : '',
    ].filter(Boolean).join('\n');
}

/** The plain text that is shared as a file and copied from the error screen. */
export function formatErrorReport(entries: readonly ErrorLogEntry[]): string {
    return [`TusAnkim error report (${entries.length})`, ...entries.map(formatErrorEntry)].join('\n\n');
}

export interface ErrorLog {
    /** Keeps the error and returns what was kept, or null when even describing it failed. */
    record(error: unknown, details: ErrorDetails): ErrorLogEntry | null;
    entries(): ErrorLogEntry[];
    /** False when the stored log could not be removed. */
    clear(): boolean;
}

export function createErrorLog(
    storage: ErrorLogStorage,
    environment: () => ErrorEnvironment,
    now: () => number = Date.now,
): ErrorLog {
    // Read when first needed, so an app that never fails never opens the file at startup.
    let cached: ErrorLogEntry[] = [];
    let loaded = false;
    let recording = false;
    let lastWriteAt = Number.NEGATIVE_INFINITY;
    let pendingWrite: ReturnType<typeof setTimeout> | null = null;

    const load = (): ErrorLogEntry[] => {
        if (!loaded) {
            try {
                const stored = parseErrorLog(storage.read());
                // What this run kept while the file could not be read goes on top of what is in it.
                cached = cached.reduceRight(withEntry, stored);
                loaded = true;
            } catch {
                // The phone is locked, say: the file is not empty, so it must not be written over.
            }
        }
        return cached;
    };

    const cancelPendingWrite = () => {
        if (pendingWrite) clearTimeout(pendingWrite);
        pendingWrite = null;
    };

    const write = () => {
        cancelPendingWrite();
        const current = load();
        if (!loaded) return;
        lastWriteAt = now();
        try {
            storage.write(serialize(current));
        } catch {
            // A full disk or blocked storage: the entry lives on in memory for this run.
        }
    };

    return {
        record(error, details) {
            if (recording) return null;
            recording = true;
            try {
                const at = new Date(now()).toISOString();
                const entry: ErrorLogEntry = {
                    firstAt: at,
                    lastAt: at,
                    count: 1,
                    kind: details.kind,
                    fatal: details.fatal === true,
                    ...describeError(error),
                    components: redactComponentStack(details.componentStack),
                    ...environment(),
                };
                cached = withEntry(load(), entry);
                const wait = lastWriteAt + WRITE_INTERVAL_MS - now();
                if (entry.fatal || wait <= 0) write();
                else pendingWrite ??= setTimeout(write, wait);
                return cached[0];
            } catch {
                return null;
            } finally {
                recording = false;
            }
        },
        entries: () => [...load()],
        clear() {
            cancelPendingWrite();
            try {
                storage.remove();
            } catch {
                return false;
            }
            cached = [];
            loaded = true;
            return true;
        },
    };
}
