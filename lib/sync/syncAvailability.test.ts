import { describe, expect, it } from 'vitest';
import { syncIsAvailable } from './syncAvailability';

describe('whether sync runs', () => {
    it('follows the server once it answered', () => {
        expect(syncIsAvailable({ userId: 'a', config: { sync: true }, syncedWith: null })).toBe(true);
        expect(syncIsAvailable({ userId: 'a', config: { sync: false }, syncedWith: 'a' })).toBe(false);
    });

    it('goes on for a collection that already syncs when the server cannot be reached at launch', () => {
        expect(syncIsAvailable({ userId: 'a', config: null, syncedWith: 'a' })).toBe(true);
        expect(syncIsAvailable({ userId: 'a', config: null, syncedWith: 'b' })).toBe(false);
        expect(syncIsAvailable({ userId: 'a', config: null, syncedWith: null })).toBe(false);
    });

    it('never runs signed out', () => {
        expect(syncIsAvailable({ userId: null, config: null, syncedWith: 'a' })).toBe(false);
        expect(syncIsAvailable({ userId: null, config: { sync: true }, syncedWith: null })).toBe(false);
    });
});
