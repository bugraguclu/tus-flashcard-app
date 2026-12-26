import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ os: 'ios', contents: null as string | null }));
vi.mock('react-native', () => ({ Platform: { get OS() { return h.os; }, Version: '26.1' } }));
vi.mock('./errorLogStorage', () => ({
    errorLogStorage: {
        read: () => h.contents,
        write: (contents: string) => { h.contents = contents; },
        remove: () => { h.contents = null; },
    },
}));

const stored = () => (h.contents ? JSON.parse(h.contents).entries : []);

describe('installErrorHandlers', () => {
    beforeEach(() => {
        h.os = 'ios';
        h.contents = null;
        vi.resetModules();
    });
    afterEach(() => {
        vi.unstubAllGlobals();
        delete (globalThis as Record<string, unknown>).__tusErrorHandlersInstalled;
    });

    function nativeGlobals() {
        const order: string[] = [];
        let handler = (_error: unknown, isFatal?: boolean) => { order.push(`${isFatal ? 'fatal' : 'error'} after ${stored().length} stored`); };
        const tracker = vi.fn();
        vi.stubGlobal('ErrorUtils', { getGlobalHandler: () => handler, setGlobalHandler: (next: typeof handler) => { handler = next; } });
        vi.stubGlobal('HermesInternal', { hasPromise: () => true, enablePromiseRejectionTracker: tracker });
        return { order, tracker, raise: (error: unknown, isFatal?: boolean) => handler(error, isFatal) };
    }

    it('stores a fatal error, then lets the handler that was there end the app', async () => {
        const { order, raise } = nativeGlobals();
        const { installErrorHandlers, setErrorLogRoute } = await import('./errorReporter');
        installErrorHandlers(false);
        installErrorHandlers(false);
        setErrorLogRoute(['davet', '[code]']);
        raise(new Error('timeout'), true);
        expect(order).toEqual(['fatal after 1 stored']);
        expect(stored()[0]).toMatchObject({ kind: 'uncaught', fatal: true, count: 1, os: 'iOS 26.1', route: 'davet/[code]' });
    });

    it('hands a startup screen only the newest startup failure', async () => {
        const { errorLog, startupErrorReport } = await import('./errorReporter');
        errorLog.record(new Error('timeout'), { kind: 'startup', fatal: true });
        errorLog.record(new Error('no such table: cards'), { kind: 'startup', fatal: true });
        errorLog.record(new Error('offline'), { kind: 'uncaught' });
        expect(startupErrorReport()).toContain('Error: no such table: cards');
        expect(startupErrorReport()).not.toMatch(/timeout|offline/);
    });

    it('listens to promises in a released app and leaves the development handler in place', async () => {
        const { tracker } = nativeGlobals();
        const { installErrorHandlers } = await import('./errorReporter');
        installErrorHandlers(true);
        expect(tracker).not.toHaveBeenCalled();
        delete (globalThis as Record<string, unknown>).__tusErrorHandlersInstalled;
        installErrorHandlers(false);
        tracker.mock.calls[0][0].onUnhandled(1, new Error('request failed'));
        expect(stored()[0]).toMatchObject({ kind: 'rejection', fatal: false, message: 'request failed' });
    });

    it('listens to the window on the web, without its layout notices', async () => {
        h.os = 'web';
        const listeners: Record<string, (event: unknown) => void> = {};
        vi.stubGlobal('window', { addEventListener: (name: string, listener: (event: unknown) => void) => { listeners[name] = listener; } });
        const { errorLog, installErrorHandlers } = await import('./errorReporter');
        installErrorHandlers(false);
        listeners.error({ message: 'ResizeObserver loop completed with undelivered notifications.' });
        listeners.error({ message: 'Uncaught Error: timeout', error: new Error('timeout') });
        listeners.unhandledrejection({ reason: 'offline' });
        expect(errorLog.entries().map((entry) => [entry.kind, entry.message])).toEqual([['rejection', 'offline'], ['uncaught', 'timeout']]);
    });

    it('does nothing where there is neither a window nor React Native', async () => {
        h.os = 'web';
        const { installErrorHandlers } = await import('./errorReporter');
        expect(() => installErrorHandlers(false)).not.toThrow();
    });

    it('names the browser without the rest of the user agent', async () => {
        const { browserName } = await import('./errorReporter');
        expect(browserName('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15')).toBe('web Safari 26');
        expect(browserName('Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0')).toBe('web Edge 143');
        expect(browserName('x')).toBe('web');
    });
});
