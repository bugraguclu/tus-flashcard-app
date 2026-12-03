/**
 * The learner's membership in words, for the profile and the Settings account row: which of the
 * three plans they are on (Ücretsiz, Gold, Çalışma Kartları; docs/DENEME_VE_DAVET.md) and, when it
 * runs out, how long is left. AppContext's catalog access stays the one source of the state.
 */
import type { CatalogAccessState } from './catalogPurchases';
import { formatGoldRemaining, spokenGoldRemaining } from './goldFormat';

type Localize = (turkish: string, english: string) => string;

export type MembershipPlan = 'free' | 'gold' | 'cards';

export interface Membership {
    plan: MembershipPlan;
    /** The plan's name, as the pricing page writes it. */
    name: string;
    /** One short line under the name: time left, or what the plan holds. */
    detail: string;
    /** The same, read in full by VoiceOver. */
    spoken: string;
}

/**
 * Null while the store and the Gold picture are still loading, so the profile never shows
 * "Ücretsiz" for a moment to someone who has paid. `now` is on the Gold clock (server time).
 */
export function describeMembership(access: CatalogAccessState, now: number, l: Localize): Membership | null {
    if (access.status === 'loading') return null;

    if (access.access === 'purchased') {
        const name = l('Çalışma Kartları', 'Study Cards');
        const detail = access.previewAccess
            ? l('Ücretsiz önizleme', 'Free preview')
            : l('Ömür boyu erişim', 'Lifetime access');
        return { plan: 'cards', name, detail, spoken: `${name}, ${detail}` };
    }

    const endsAt = access.access === 'gold' ? access.gold?.goldEndsAt ?? null : null;
    if (endsAt !== null && endsAt > now) {
        const left = endsAt - now;
        return {
            plan: 'gold',
            name: 'Gold',
            detail: l(`Ücretsiz deneme · ${formatGoldRemaining(left, l)} kaldı`, `Free trial · ${formatGoldRemaining(left, l)} left`),
            spoken: l(`Gold, ücretsiz deneme, ${spokenGoldRemaining(left, l)} kaldı`, `Gold, free trial, ${spokenGoldRemaining(left, l)} left`),
        };
    }

    const name = l('Ücretsiz', 'Free');
    const detail = l('Gold ve TUS Kartları için planlara bak', 'See the plans for Gold and the TUS cards');
    return { plan: 'free', name, detail, spoken: `${name}, ${detail}` };
}
