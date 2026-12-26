import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it, vi } from 'vitest';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let pathname = '/';
let params: Record<string, string> = {};
vi.mock('expo-router', () => ({
    usePathname: () => pathname,
    useGlobalSearchParams: () => params,
}));

async function harness() {
    const { useLaunchRedirectDone } = await import('../components/startup/useLaunchRedirectDone');
    let value = false;
    const Probe = () => {
        value = useLaunchRedirectDone();
        return null;
    };
    let renderer!: TestRenderer.ReactTestRenderer;
    act(() => { renderer = TestRenderer.create(React.createElement(Probe)); });
    return {
        done: () => value,
        render: () => act(() => renderer.update(React.createElement(Probe))),
        unmount: () => act(() => renderer.unmount()),
    };
}

describe('launch redirect', () => {
    beforeEach(() => {
        vi.resetModules();
        pathname = '/';
        params = {};
    });

    it('waits until the launch has moved from the study address to the deck list', async () => {
        const probe = await harness();
        expect(probe.done()).toBe(false);
        pathname = '/decks';
        probe.render();
        expect(probe.done()).toBe(true);
        // Studying later is at `/` too, and must not hold a file back.
        pathname = '/';
        probe.render();
        expect(probe.done()).toBe(true);
    });

    it('does not wait when the launch opens a deck to study, which stays at `/`', async () => {
        params = { deck: 'Dahiliye' };
        expect((await harness()).done()).toBe(true);
    });

    it('is done for the whole launch, also when the navigator mounts again', async () => {
        pathname = '/decks';
        const first = await harness();
        expect(first.done()).toBe(true);
        first.unmount();
        pathname = '/';
        expect((await harness()).done()).toBe(true);
    });
});
