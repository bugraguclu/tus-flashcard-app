import { useCallback, useState } from 'react';
import { loadStopwatchPrefs, saveStopwatchPrefs } from '../lib/stopwatchStore';
import { addCustomKind, type CustomStudyKind } from '../lib/studyKinds';

function readKinds(): CustomStudyKind[] {
    try {
        return loadStopwatchPrefs().customKinds;
    } catch (error) {
        console.warn('[StudyKinds] could not read the own types:', error);
        return [];
    }
}

/**
 * The learner's own study types ("Tür" ＋), kept in the stopwatch preferences so every type
 * list — the plan form, the hand-entry form and the start sheet — offers the same ones.
 */
export function useCustomStudyKinds() {
    const [kinds, setKinds] = useState<CustomStudyKind[]>(readKinds);

    /** Adds `name` (or finds it) and gives back its kind; null when the name is not usable. */
    const add = useCallback((name: string): CustomStudyKind | null => {
        const prefs = loadStopwatchPrefs();
        const result = addCustomKind(prefs.customKinds, name);
        if (!result) return null;
        if (result.kinds.length !== prefs.customKinds.length) {
            setKinds(saveStopwatchPrefs({ ...prefs, customKinds: result.kinds }).customKinds);
        }
        return result.kind;
    }, []);

    /** Takes a type off the lists; sessions and plans already saved with it keep it. */
    const remove = useCallback((kind: CustomStudyKind) => {
        const prefs = loadStopwatchPrefs();
        setKinds(saveStopwatchPrefs({ ...prefs, customKinds: prefs.customKinds.filter((item) => item !== kind) }).customKinds);
    }, []);

    return { kinds, add, remove };
}
