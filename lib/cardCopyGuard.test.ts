import { beforeEach, describe, expect, it, vi } from 'vitest';

const holder = vi.hoisted(() => ({ tier: null as string | null, alerts: [] as Array<[string, string]> }));
vi.mock('./db', () => ({
    getDB: () => ({
        getFirstSync: () => (holder.tier === null ? null : { value: holder.tier }),
    }),
}));
vi.mock('./confirm', () => ({
    alert: (title: string, message: string) => { holder.alerts.push([title, message]); },
}));

import { BKA_MANIFEST } from './bkaManifest';
import {
    CatalogCopyBlockedError,
    PaidCatalogProtectionError,
    assertCatalogCopyAllowed,
    catalogExportBlockedError,
    isCatalogCopyBlocked,
    isCatalogCopyRestricted,
    isCatalogStudyAvailable,
    isPaidCatalogUnlocked,
} from './catalogProtection';
import { CATALOG_PACK_ID } from './catalogRows';
import { BLOCKED_EVENTS, attachWebCopyGuard, isCopyShortcut, nativeCopyGuardScript } from './cardCopyGuard';
import { notifyCopyBlocked, resetCopyBlockedNotice } from './copyProtectionNotice';
import { translate } from './i18n';

const catalogNote = { catalogPack: CATALOG_PACK_ID, guid: 'changed-guid' };
const knownGuidNote = { guid: BKA_MANIFEST.protectedNoteGuids[0] };
const ownNote = { guid: 'learner-note' };

beforeEach(() => {
    holder.tier = null;
    holder.alerts = [];
    resetCopyBlockedNotice();
});

describe('copy protection in the data layer (lib/catalogProtection.ts)', () => {
    it('blocks copying Gold-week catalog content by marker or by known GUID', () => {
        holder.tier = 'gold';
        expect(isCatalogCopyRestricted()).toBe(true);
        expect(isCatalogStudyAvailable()).toBe(true);
        expect(isPaidCatalogUnlocked()).toBe(false);
        expect(isCatalogCopyBlocked(catalogNote)).toBe(true);
        expect(isCatalogCopyBlocked(knownGuidNote)).toBe(true);
        expect(() => assertCatalogCopyAllowed([ownNote, catalogNote])).toThrow(CatalogCopyBlockedError);
        expect(catalogExportBlockedError()).toBeInstanceOf(CatalogCopyBlockedError);
    });

    it('never restricts the learner\'s own cards during a Gold week', () => {
        holder.tier = 'gold';
        expect(isCatalogCopyBlocked(ownNote)).toBe(false);
        expect(isCatalogCopyBlocked(null)).toBe(false);
        expect(() => assertCatalogCopyAllowed([ownNote])).not.toThrow();
    });

    it('leaves copying free after a purchase (the full tier)', () => {
        holder.tier = 'full';
        expect(isCatalogCopyRestricted()).toBe(false);
        expect(isCatalogCopyBlocked(catalogNote)).toBe(false);
        expect(() => assertCatalogCopyAllowed([catalogNote])).not.toThrow();
        // Exporting the paid package stays refused as before, with its old message.
        const error = catalogExportBlockedError();
        expect(error).toBeInstanceOf(PaidCatalogProtectionError);
        expect(error).not.toBeInstanceOf(CatalogCopyBlockedError);
    });

    it('does not change the old trial or no-catalog behaviour', () => {
        for (const tier of [null, 'trial']) {
            holder.tier = tier;
            expect(isCatalogCopyRestricted()).toBe(false);
            expect(isCatalogCopyBlocked(catalogNote)).toBe(false);
        }
    });

    it('carries the copyright notice in both languages', () => {
        holder.tier = 'gold';
        expect(new CatalogCopyBlockedError().message).toBe(translate('tr', 'gold.copyBlocked'));
        expect(translate('tr', 'gold.copyBlocked')).toBe(
            'Ücretsiz deneme sürümünde telif hakkı nedeniyle kopyalamaya ve ekran görüntüsü almaya izin verilmemektedir.',
        );
        expect(translate('en', 'gold.copyBlocked')).toMatch(/copyright/i);
    });
});

describe('the card document guard (lib/cardCopyGuard.ts)', () => {
    function fakeDocument() {
        const listeners = new Map<string, EventListener[]>();
        return {
            listeners,
            addEventListener: (type: string, handler: EventListener) => {
                listeners.set(type, [...(listeners.get(type) ?? []), handler]);
            },
            removeEventListener: (type: string, handler: EventListener) => {
                listeners.set(type, (listeners.get(type) ?? []).filter((item) => item !== handler));
            },
            fire(type: string, init: Record<string, unknown> = {}) {
                const event = { type, defaultPrevented: false, target: { tagName: 'DIV' }, ...init } as Record<string, unknown>;
                event.preventDefault = () => { event.defaultPrevented = true; };
                event.stopPropagation = () => {};
                for (const handler of listeners.get(type) ?? []) handler(event as unknown as Event);
                return event;
            },
        };
    }

    it('cancels copy, cut, the context menu, selection, drags and copy shortcuts', () => {
        const doc = fakeDocument();
        const blocked = vi.fn();
        const detach = attachWebCopyGuard(doc as unknown as Document, blocked);
        for (const type of BLOCKED_EVENTS) expect(doc.fire(type).defaultPrevented).toBe(true);
        expect(blocked).toHaveBeenCalledTimes(3); // copy, cut and the menu tell the learner why
        expect(doc.fire('keydown', { key: 'c', metaKey: true }).defaultPrevented).toBe(true);
        expect(doc.fire('keydown', { key: 'a', ctrlKey: true }).defaultPrevented).toBe(true);
        expect(doc.fire('keydown', { key: 'c' }).defaultPrevented).toBe(false);
        expect(blocked).toHaveBeenCalledTimes(5);

        detach();
        expect(doc.fire('copy').defaultPrevented).toBe(false);
    });

    it('leaves typing in a card field alone', () => {
        const doc = fakeDocument();
        attachWebCopyGuard(doc as unknown as Document, vi.fn());
        expect(doc.fire('selectstart', { target: { tagName: 'INPUT' } }).defaultPrevented).toBe(false);
        expect(doc.fire('keydown', { key: 'a', metaKey: true, target: { tagName: 'INPUT' } }).defaultPrevented).toBe(false);
    });

    it('recognizes copy shortcuts', () => {
        expect(isCopyShortcut({ key: 'C', metaKey: true })).toBe(true);
        expect(isCopyShortcut({ key: 'x', ctrlKey: true })).toBe(true);
        expect(isCopyShortcut({ key: 'v', metaKey: true })).toBe(false);
    });

    it('the native script reports to the app and guards every blocked event', () => {
        const script = nativeCopyGuardScript();
        expect(script).toContain('"COPYBLOCK"');
        for (const type of BLOCKED_EVENTS) expect(script).toContain(`"${type}"`);
        expect(() => new Function(script)).not.toThrow();
    });
});

describe('the copyright notice (lib/copyProtectionNotice.ts)', () => {
    it('shows once per attempt, not for every event an attempt fires', () => {
        expect(notifyCopyBlocked(1_000)).toBe(true);
        expect(notifyCopyBlocked(1_200)).toBe(false);
        expect(holder.alerts).toHaveLength(1);
        expect(holder.alerts[0][1]).toBe(translate('tr', 'gold.copyBlocked'));
    });
});
