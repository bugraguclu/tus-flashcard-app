import { useEffect, useRef, useState } from 'react';
import { waitIndicatorHold } from '../lib/responseTime';

/**
 * Whether a control still looks busy: while `busy`, and after it for the rest of the indicator's
 * minimum when the indicator had appeared. It only holds the picture; the work's result and the
 * control's own `busy` state are never delayed by it.
 */
export function useHeldWait(busy: boolean): boolean {
    const [held, setHeld] = useState(busy);
    const startedAt = useRef<number | null>(null);
    useEffect(() => {
        if (busy) {
            startedAt.current = Date.now();
            setHeld(true);
            return;
        }
        if (startedAt.current === null) return;
        const hold = waitIndicatorHold(Date.now() - startedAt.current);
        startedAt.current = null;
        if (hold === 0) {
            setHeld(false);
            return;
        }
        const timer = setTimeout(() => setHeld(false), hold);
        return () => clearTimeout(timer);
    }, [busy]);
    return busy || held;
}
