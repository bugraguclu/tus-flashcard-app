import { useEffect, useState } from 'react';
import { useGlobalSearchParams, usePathname } from 'expo-router';
import { hasExplicitStudyScope } from '../../lib/deckNavigation';

/** Kept outside the component: the app launches once, however often its navigator remounts. */
let launchRedirectDone = false;

/**
 * True once the launch has reached the screen it stays on.
 *
 * A launch starts at `/`, the study screen, which without a deck replaces itself with the deck
 * list. A screen pushed before that happens is the one that gets replaced: a file that opened the
 * app, a Shortcuts request or a tapped Kronometre reminder showed for a moment and was gone.
 */
export function useLaunchRedirectDone(): boolean {
    const pathname = usePathname();
    const params = useGlobalSearchParams();
    const [done, setDone] = useState(launchRedirectDone);
    const settled = pathname !== '/' || hasExplicitStudyScope(params);
    useEffect(() => {
        if (done || !settled) return;
        launchRedirectDone = true;
        setDone(true);
    }, [done, settled]);
    return done;
}
