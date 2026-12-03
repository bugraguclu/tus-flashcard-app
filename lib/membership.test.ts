import { describe, expect, it } from 'vitest';
import type { CatalogAccessState, GoldCatalogAccess } from './catalogPurchases';
import { describeMembership } from './membership';

const tr = (turkish: string) => turkish;
const en = (_turkish: string, english: string) => english;
const NOW = Date.UTC(2026, 11, 3, 12);
const HOUR = 60 * 60 * 1000;

const loading: CatalogAccessState = {
    status: 'loading',
    hasAccess: false,
    access: 'none',
    gold: null,
    previewAccess: false,
    configured: false,
    price: '₺2.000',
    productAvailable: false,
};
const ready: CatalogAccessState = { ...loading, status: 'ready' };
const gold = (goldEndsAt: number | null): GoldCatalogAccess => ({
    grantId: 'g1',
    goldEndsAt,
    cardsOpen: false,
    cardsEndsAt: null,
    cardMinutesLeft: 0,
    canOpenCards: true,
    cardHoursToOpen: 6,
    cardsUsedUp: false,
});

describe('describeMembership', () => {
    it('shows nothing while access is still loading', () => {
        expect(describeMembership(loading, NOW, tr)).toBeNull();
    });

    it('names the free plan when nothing runs or was bought', () => {
        expect(describeMembership(ready, NOW, tr)).toMatchObject({ plan: 'free', name: 'Ücretsiz' });
        expect(describeMembership(ready, NOW, en)).toMatchObject({ plan: 'free', name: 'Free' });
    });

    it('names Gold with the time left on the Gold clock', () => {
        const state: CatalogAccessState = { ...ready, access: 'gold', gold: gold(NOW + 6 * 24 * HOUR + 23 * HOUR) };
        expect(describeMembership(state, NOW, tr)).toEqual({
            plan: 'gold',
            name: 'Gold',
            detail: 'Ücretsiz deneme · 6 gün 23 sa kaldı',
            spoken: 'Gold, ücretsiz deneme, 6 gün 23 saat kaldı',
        });
        expect(describeMembership(state, NOW, en)?.detail).toBe('Free trial · 6 d 23 h left');
    });

    it('falls back to the free plan once the Gold week has ended', () => {
        const state: CatalogAccessState = { ...ready, access: 'gold', gold: gold(NOW - 1) };
        expect(describeMembership(state, NOW, tr)?.plan).toBe('free');
        expect(describeMembership({ ...ready, access: 'gold', gold: gold(null) }, NOW, tr)?.plan).toBe('free');
    });

    it('names the study cards for a purchase, and marks the free preview', () => {
        const bought: CatalogAccessState = { ...ready, hasAccess: true, access: 'purchased' };
        expect(describeMembership(bought, NOW, tr)).toMatchObject({ plan: 'cards', name: 'Çalışma Kartları', detail: 'Ömür boyu erişim' });
        expect(describeMembership({ ...bought, previewAccess: true }, NOW, tr)?.detail).toBe('Ücretsiz önizleme');
    });

    it('lets a purchase win over a Gold week still on the clock', () => {
        const both: CatalogAccessState = { ...ready, hasAccess: true, access: 'purchased', gold: gold(NOW + HOUR) };
        expect(describeMembership(both, NOW, tr)?.plan).toBe('cards');
    });
});
