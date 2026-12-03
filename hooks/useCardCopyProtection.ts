import { useEffect, useId } from 'react';
import { Platform } from 'react-native';
import * as ScreenCapture from 'expo-screen-capture';
import { useCatalogStatus } from '../contexts/AppContext';
import { isCatalogCopyBlocked, isCatalogCopyRestricted } from '../lib/catalogProtection';
import { notifyCopyBlocked } from '../lib/copyProtectionNotice';

type Owner = { catalogPack?: string; guid?: unknown } | null | undefined;

/**
 * Whether a card on screen is a free Gold-week catalog card, whose copying is refused. True when
 * the note or its note type belongs to the catalog and either the access state says Gold or the
 * installed tier is Gold (a lock in progress still protects). Purchased catalogs and the
 * learner's own cards return false, so their behaviour is unchanged.
 */
export function useCardCopyProtection(...owners: Owner[]): boolean {
    const { catalogAccess } = useCatalogStatus();
    const catalogOwned = owners.some((owner) => Boolean(owner && (owner.catalogPack || isCatalogCopyBlocked(owner))));
    if (!catalogOwned || catalogAccess.access === 'purchased') return false;
    return catalogAccess.access === 'gold' || isCatalogCopyRestricted();
}

/** Protected cards on screen (a question and an answer frame can be up together). */
let shieldCount = 0;

/**
 * While `active`, keeps the screen out of screen recordings and (iOS 13+) screenshots with
 * expo-screen-capture, blurs the app-switcher snapshot, and shows the copyright notice when iOS
 * reports a screenshot. iOS cannot refuse a screenshot outright: the protected window is drawn
 * through a secure layer, so the captured image comes out blank, and the notice follows it.
 * Web has none of this; there only the copy guard applies.
 */
export function useScreenCaptureProtection(active: boolean): void {
    const id = useId();
    useEffect(() => {
        if (!active || Platform.OS === 'web') return;
        const key = `gold-card-${id}`;
        let cancelled = false;
        void ScreenCapture.preventScreenCaptureAsync(key).catch((error) => {
            if (!cancelled) console.warn('[gold] screen capture protection unavailable:', error);
        });
        shieldCount += 1;
        if (shieldCount === 1 && Platform.OS === 'ios') void ScreenCapture.enableAppSwitcherProtectionAsync(0.8).catch(() => undefined);
        const subscription = ScreenCapture.addScreenshotListener(() => { notifyCopyBlocked(); });
        return () => {
            cancelled = true;
            subscription.remove();
            void ScreenCapture.allowScreenCaptureAsync(key).catch(() => undefined);
            shieldCount -= 1;
            if (shieldCount === 0 && Platform.OS === 'ios') void ScreenCapture.disableAppSwitcherProtectionAsync().catch(() => undefined);
        };
    }, [active, id]);
}
