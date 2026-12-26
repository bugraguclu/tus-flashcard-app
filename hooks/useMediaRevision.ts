import { useEffect, useRef, useState } from 'react';
import { extractMediaFilenames } from '../lib/mediaAttachment';
import { onMediaChanged } from '../lib/mediaStore';

/** Files arrive in bursts; the document reloads once for all of them. */
const SETTLE_MS = 400;

/**
 * Counts up when a file the shown HTML uses was written, so a picture that arrives from another
 * device (or is saved again) appears on the card already on screen.
 */
export function useMediaRevision(html: string): number {
    const [revision, setRevision] = useState(0);
    const htmlRef = useRef(html);
    htmlRef.current = html;
    useEffect(() => {
        let timer: ReturnType<typeof setTimeout> | null = null;
        const stop = onMediaChanged((names) => {
            if (timer) return;
            const used = extractMediaFilenames([htmlRef.current]);
            if (!names.some((name) => used.has(name))) return;
            timer = setTimeout(() => {
                timer = null;
                setRevision((value) => value + 1);
            }, SETTLE_MS);
        });
        return () => {
            stop();
            if (timer) clearTimeout(timer);
        };
    }, []);
    return revision;
}
