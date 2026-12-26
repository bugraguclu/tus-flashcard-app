import { useCallback, useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { getDbSetting, setDbSetting } from '../../lib/dbSettings';
import { recoverDraft, storeDraft, type DraftStore, type RecoverableDraft } from '../../lib/editorDraftRecovery';

const KEY = 'tus_editor_draft_v1';
/** Typing goes on while the draft waits; leaving the app stores it at once. */
const STORE_DELAY_MS = 700;

/**
 * On iPhone the draft lies in the collection's own file. In a browser it belongs to the tab, so a
 * second tab does not take over what is being typed in the first.
 */
const store: DraftStore = Platform.OS === 'web'
    ? {
        read: () => { try { return sessionStorage.getItem(KEY); } catch { return null; } },
        write: (value) => { try { sessionStorage.setItem(KEY, value); } catch { /* Storage full or blocked. */ } },
    }
    : { read: () => getDbSetting(KEY), write: (value) => setDbSetting(KEY, value) };

interface DraftRecoveryInput {
    /** Whose draft this is; null for a form opened with its text already in it. */
    slot: string | null;
    /** A new value whenever the unsaved draft changes, and null while there is none. */
    draftKey: unknown;
    /** The unsaved draft at this moment, read from refs; null when nothing is unsaved. */
    read: () => RecoverableDraft | null;
    /** Brings every field's last edit in before the draft is read. */
    flush: () => Promise<void>;
    /** The baseline this visit started from, once the note has been loaded. */
    baseline: () => string;
    onRecover: (draft: RecoverableDraft) => void;
}

/**
 * Keeps the note being written until it is saved or discarded, also when iOS ends the app in the
 * background. Call it after the effect that loads an edited note: the draft goes over it.
 */
export function useDraftRecovery(input: DraftRecoveryInput): void {
    const inputRef = useRef(input);
    inputRef.current = input;
    const { slot, draftKey } = input;
    const settledRef = useRef(false);

    const storeNow = useCallback(() => {
        const { slot: current, read } = inputRef.current;
        if (current) storeDraft(store, current, read());
    }, []);

    useEffect(() => {
        settledRef.current = false;
        if (!slot) return;
        const draft = recoverDraft(store, slot, inputRef.current.baseline());
        if (draft) inputRef.current.onRecover(draft);
    }, [slot]);

    useEffect(() => {
        // The first pass runs beside the recovery above, before its text is on the screen.
        if (!settledRef.current) {
            settledRef.current = true;
            return undefined;
        }
        if (draftKey === null) {
            storeNow();
            return undefined;
        }
        const timer = setTimeout(storeNow, STORE_DELAY_MS);
        return () => clearTimeout(timer);
    }, [draftKey, slot, storeNow]);

    useEffect(() => {
        if (Platform.OS === 'web') return undefined;
        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') return;
            // What has already arrived is stored first: iOS may not leave time for the rest.
            storeNow();
            void inputRef.current.flush().then(storeNow);
        });
        return () => subscription.remove();
    }, [storeNow]);

    // Leaving the screen has already been answered for: the note was saved or its text discarded.
    // An app that is ended, or a page that is reloaded, never gets here.
    useEffect(() => {
        if (!slot) return undefined;
        return () => storeDraft(store, slot, null);
    }, [slot]);
}
