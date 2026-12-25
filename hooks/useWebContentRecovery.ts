import { useCallback, useRef, useState } from 'react';

/** Remounts allowed inside the window; a document that keeps killing its process stays down. */
const MAX_RECOVERIES = 3;
const RECOVERY_WINDOW_MS = 20_000;

/**
 * Brings a WebView back after iOS ends its web content process.
 *
 * iOS closes that process to reclaim memory, most often while the app is in the background, and
 * the WebView then stays on screen as an empty box: nothing reloads it. Give the WebView the
 * returned `attempt` as part of its key and call `recover` from `onContentProcessDidTerminate`; the
 * new WebView loads the same source again. `recover` returns false, and changes nothing, once a
 * document has taken its process down three times in twenty seconds, so a page that cannot be
 * rendered does not remount forever.
 */
export function useWebContentRecovery(): { attempt: number; recover: () => boolean } {
    const [attempt, setAttempt] = useState(0);
    const recentRef = useRef<number[]>([]);
    const recover = useCallback(() => {
        const now = Date.now();
        const recent = recentRef.current.filter((time) => now - time < RECOVERY_WINDOW_MS);
        recentRef.current = recent;
        if (recent.length >= MAX_RECOVERIES) return false;
        recent.push(now);
        setAttempt((value) => value + 1);
        return true;
    }, []);
    return { attempt, recover };
}
