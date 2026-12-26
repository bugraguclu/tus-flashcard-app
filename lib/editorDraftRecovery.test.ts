import { describe, expect, it } from 'vitest';
import { cardSlot, fitDraftFields, NEW_NOTE_SLOT, recoverDraft, storeDraft, type DraftStore, type RecoverableDraft } from './editorDraftRecovery';

function memory(initial: string | null = null) {
    let value = initial;
    let writes = 0;
    const store: DraftStore = { read: () => value, write: (next) => { value = next; writes += 1; } };
    return { store, writes: () => writes };
}

const draft = (text: string, baseline = ''): RecoverableDraft => ({ fields: [text, ''], tags: ['kalp'], deckId: 3, cardTypeId: 1, baseline });

describe('a note that outlives an ended app', () => {
    it('comes back to the screen it was written on, and only there', () => {
        const { store } = memory();
        storeDraft(store, NEW_NOTE_SLOT, draft('yarım soru'));
        storeDraft(store, cardSlot(7), draft('düzeltme', 'eski'));
        expect(recoverDraft(store, NEW_NOTE_SLOT, 'başka')).toEqual(draft('yarım soru'));
        expect(recoverDraft(store, cardSlot(7), 'eski')).toEqual(draft('düzeltme', 'eski'));
        expect(recoverDraft(store, cardSlot(8), 'eski')).toBeNull();
    });

    it('does not cover a note that changed after the draft was typed', () => {
        const { store } = memory();
        storeDraft(store, cardSlot(7), draft('düzeltme', 'eski'));
        expect(recoverDraft(store, cardSlot(7), 'eşitlemeyle gelen')).toBeNull();
    });

    it('is forgotten once saved or discarded, without a write when there was none', () => {
        const { store, writes } = memory();
        storeDraft(store, NEW_NOTE_SLOT, null);
        expect(writes()).toBe(0);
        storeDraft(store, NEW_NOTE_SLOT, draft('a'));
        storeDraft(store, NEW_NOTE_SLOT, null);
        expect(recoverDraft(store, NEW_NOTE_SLOT, '')).toBeNull();
    });

    it('keeps the newest text and a handful of drafts', () => {
        const { store } = memory();
        for (let card = 1; card <= 9; card += 1) storeDraft(store, cardSlot(card), draft(`${card}`));
        storeDraft(store, cardSlot(9), draft('son'));
        expect(recoverDraft(store, cardSlot(9), '')?.fields[0]).toBe('son');
        expect(recoverDraft(store, cardSlot(1), '')).toBeNull();
        expect(JSON.parse(store.read()!)).toHaveLength(4);
    });

    it('survives damaged storage', () => {
        for (const value of ['{', 'null', '{"slot":"new"}', '[{"slot":"new","fields":[1],"tags":[],"deckId":1,"cardTypeId":1,"baseline":""}]']) {
            expect(recoverDraft(memory(value).store, NEW_NOTE_SLOT, '')).toBeNull();
        }
    });

    it('loses no text on a note type with fewer fields', () => {
        expect(fitDraftFields(['a', 'b', '', 'd'], 2)).toEqual(['a', 'b<br>d']);
        expect(fitDraftFields(['a'], 3)).toEqual(['a', '', '']);
    });
});
