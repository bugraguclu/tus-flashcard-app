import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    createErrorLog, type ErrorLogStorage, formatErrorReport, MAX_ENTRIES, MAX_LOG_CHARACTERS, parseErrorLog, WRITE_INTERVAL_MS,
} from './errorLog';

function memoryStorage(initial: string | null = null) {
    const state = { contents: initial, writes: 0 };
    const storage: ErrorLogStorage = {
        read: () => state.contents,
        write: (contents) => { state.contents = contents; state.writes += 1; },
        remove: () => { state.contents = null; },
    };
    return { state, storage };
}

const environment = () => ({ app: '1.0.0 (2)', os: 'iOS 26.1', route: 'settings/[section]' });
const failure = (line: number, message = 'timeout') => Object.assign(new Error(message), { stack: `Error: ${message}\n    at f (a.js:${line}:1)` });

describe('error log', () => {
    beforeEach(() => { vi.useFakeTimers({ now: Date.parse('2026-12-26T10:00:00Z') }); });
    afterEach(() => { vi.useRealTimers(); });

    it('has a fatal error on disk before the call returns, and reads it after a restart', () => {
        const { state, storage } = memoryStorage();
        const log = createErrorLog(storage, environment);
        log.record(failure(1), { kind: 'uncaught' });
        log.record(failure(2), { kind: 'uncaught', fatal: true });
        expect(parseErrorLog(state.contents)).toHaveLength(2);

        const [entry] = createErrorLog(storage, environment).entries();
        expect(entry).toMatchObject({
            firstAt: '2026-12-26T10:00:00.000Z', count: 1, kind: 'uncaught', fatal: true, name: 'Error', message: 'timeout',
            stack: ['f (a.js:2:1)'], app: '1.0.0 (2)', os: 'iOS 26.1', route: 'settings/[section]',
        });
    });

    it('does not touch the disk until something fails', () => {
        const read = vi.fn(() => null);
        createErrorLog({ read, write: vi.fn(), remove: vi.fn() }, environment);
        expect(read).not.toHaveBeenCalled();
    });

    it('counts repeats in one entry and brings it to the top', () => {
        const log = createErrorLog(memoryStorage().storage, environment);
        log.record(failure(1), { kind: 'uncaught' });
        log.record(failure(2), { kind: 'uncaught' });
        vi.advanceTimersByTime(5_000);
        log.record(failure(1), { kind: 'uncaught' });
        expect(log.entries().map((entry) => [entry.stack[0], entry.count, entry.firstAt, entry.lastAt])).toEqual([
            ['f (a.js:1:1)', 2, '2026-12-26T10:00:00.000Z', '2026-12-26T10:00:05.000Z'],
            ['f (a.js:2:1)', 1, '2026-12-26T10:00:00.000Z', '2026-12-26T10:00:00.000Z'],
        ]);
        log.record(failure(1), { kind: 'rejection' });
        expect(log.entries()).toHaveLength(3);
    });

    it('writes an error loop once a second, and nothing is lost at its end', () => {
        const { state, storage } = memoryStorage();
        const log = createErrorLog(storage, environment);
        for (let index = 0; index < 1_000; index++) log.record(failure(1), { kind: 'uncaught' });
        expect(state.writes).toBe(1);
        vi.advanceTimersByTime(WRITE_INTERVAL_MS);
        expect(state.writes).toBe(2);
        expect(parseErrorLog(state.contents)[0].count).toBe(1_000);
    });

    it('keeps the newest entries within both limits', () => {
        const { state, storage } = memoryStorage();
        const log = createErrorLog(storage, environment);
        for (let line = 1; line <= MAX_ENTRIES + 20; line++) log.record(failure(line), { kind: 'uncaught', fatal: true });
        expect(log.entries()).toHaveLength(MAX_ENTRIES);
        expect(log.entries()[0].stack[0]).toBe(`f (a.js:${MAX_ENTRIES + 20}:1)`);

        for (let line = 1; line <= MAX_ENTRIES; line++) {
            const error = new Error('error '.repeat(500));
            error.stack = Array.from({ length: 40 }, (_, index) => `    at ${'f'.repeat(70)}${index} (${'a'.repeat(80)}.js:${line}:1)`).join('\n');
            log.record(error, { kind: 'uncaught', fatal: true, componentStack: error.stack });
        }
        expect(state.contents?.length).toBeLessThanOrEqual(MAX_LOG_CHARACTERS);
        expect(log.entries().length).toBeGreaterThan(5);
        expect(log.entries()[0].stack[0]).toContain(`.js:${MAX_ENTRIES}:1`);
    });

    it('starts over from a broken file and keeps the readable part of a mixed one', () => {
        const good = createErrorLog(memoryStorage().storage, environment).record(failure(1), { kind: 'startup', fatal: true });
        for (const contents of ['', '{"version":1,"entries":[{"fir', 'null', '[]', '7', '{"version":2,"entries":[]}', '{"version":1,"entries":{}}']) {
            const { state, storage } = memoryStorage(contents);
            const log = createErrorLog(storage, environment);
            expect(log.entries()).toEqual([]);
            log.record(failure(1), { kind: 'uncaught' });
            expect(parseErrorLog(state.contents)).toHaveLength(1);
        }
        const mixed = JSON.stringify({ version: 1, entries: [null, 3, { ...good, count: 'x' }, { ...good, stack: [1] }, { ...good, lastAt: 'x' }, good] });
        expect(parseErrorLog(mixed)).toEqual([good]);
    });

    it('keeps the stored log when it cannot be read yet, and joins the two once it can', () => {
        const { state, storage } = memoryStorage();
        createErrorLog(storage, environment).record(failure(1), { kind: 'uncaught' });
        let locked = true;
        const log = createErrorLog({
            ...storage,
            read: () => { if (locked) throw new Error('locked'); return storage.read(); },
        }, environment);
        log.record(failure(2), { kind: 'uncaught', fatal: true });
        expect(log.entries()).toHaveLength(1);
        expect(parseErrorLog(state.contents).map((entry) => entry.stack[0])).toEqual(['f (a.js:1:1)']);

        locked = false;
        log.record(failure(3), { kind: 'uncaught', fatal: true });
        expect(parseErrorLog(state.contents).map((entry) => entry.stack[0])).toEqual(['f (a.js:3:1)', 'f (a.js:2:1)', 'f (a.js:1:1)']);
    });

    it('never throws: storage, environment and clock may all fail', () => {
        const fail = () => { throw new Error('disk full'); };
        const log = createErrorLog({ read: fail, write: fail, remove: fail }, environment);
        expect(log.record(failure(1), { kind: 'uncaught', fatal: true })).toMatchObject({ count: 1 });
        expect(log.entries()).toHaveLength(1);
        expect(log.clear()).toBe(false);
        expect(createErrorLog(memoryStorage().storage, fail).record(failure(1), { kind: 'uncaught' })).toBeNull();
        expect(createErrorLog(memoryStorage().storage, environment, fail).record(failure(1), { kind: 'uncaught' })).toBeNull();
    });

    it('ignores an error its own work raises', () => {
        const nested: unknown[] = [];
        const log = createErrorLog({
            read: () => null,
            write: () => { nested.push(log.record(new Error('again'), { kind: 'uncaught', fatal: true })); },
            remove: () => undefined,
        }, environment);
        log.record(failure(1), { kind: 'uncaught', fatal: true });
        expect(nested).toEqual([null]);
        expect(log.entries()).toHaveLength(1);
    });

    it('clears the log, a waiting write included', () => {
        const { state, storage } = memoryStorage();
        const log = createErrorLog(storage, environment);
        log.record(failure(1), { kind: 'uncaught' });
        log.record(failure(2), { kind: 'uncaught' });
        expect(log.clear()).toBe(true);
        vi.advanceTimersByTime(WRITE_INTERVAL_MS * 2);
        expect(state.contents).toBeNull();
        expect(log.entries()).toEqual([]);
    });

    it('writes a plain text report without the quoted text', () => {
        const log = createErrorLog(memoryStorage().storage, environment);
        log.record(failure(1, 'near "Miyokard": syntax error'), { kind: 'render', componentStack: '\n    in DeckRow\n    in Screen' });
        expect(formatErrorReport(log.entries())).toBe([
            'TusAnkim error report (1)',
            '',
            '2026-12-26T10:00:00.000Z  screen could not be drawn',
            'App: 1.0.0 (2), iOS 26.1',
            'Screen: settings/[section]',
            "Error: near '…': syntax error",
            '  at f (a.js:1:1)',
            'Components: DeckRow < Screen',
        ].join('\n'));
    });
});
