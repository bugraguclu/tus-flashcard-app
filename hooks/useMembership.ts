import { useCatalogStatus } from '../contexts/AppContext';
import { goldClock } from '../lib/goldTrial';
import { describeMembership, type Membership } from '../lib/membership';
import { useI18n } from './useI18n';

/**
 * The learner's plan for the profile and Settings. AppContext re-evaluates catalog access each
 * minute while Gold counts down, so the time left stays current without a timer here.
 */
export function useMembership(): Membership | null {
    const { l } = useI18n();
    const { catalogAccess, goldCache } = useCatalogStatus();
    const now = goldCache ? goldClock(goldCache, Date.now()).now : Date.now();
    return describeMembership(catalogAccess, now, l);
}
