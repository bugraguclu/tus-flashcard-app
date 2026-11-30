/**
 * The daily-limit and desired-retention tabs of the Deck Options screen as the cards drive them:
 * which value the review-limit field shows, what it says when empty, and what choosing a tab does
 * to the form. The screen (`app/deck-options.tsx`) owns the chosen tabs; `limitScope.ts` holds
 * which values Save stores.
 */
import type { MutableRefObject } from 'react';
import { chosenTabValue, type LimitScope } from './limitScope';
import type { DeckOptionsForm, SetDeckOption } from './deckOptionsDraft';

type TabField = 'deckReviewLimit' | 'todayReviewLimit' | 'deckDesiredRetention';

export function limitTabControls({
    form, formToSave, set, reviewLimitScope, setReviewLimitScope, retentionScope, setRetentionScope,
    borrowedTabValues,
}: {
    form: DeckOptionsForm;
    /** The form as Save will store it (`formForSave`). */
    formToSave: DeckOptionsForm;
    set: SetDeckOption;
    reviewLimitScope: LimitScope;
    setReviewLimitScope: (next: LimitScope) => void;
    retentionScope: 'preset' | 'deck';
    setRetentionScope: (next: 'preset' | 'deck') => void;
    /** Values a tab took from the screen when it was chosen. */
    borrowedTabValues: MutableRefObject<Map<string, string>>;
}) {
    const scopedReviewValue = reviewLimitScope === 'preset'
        ? form.maxReviewsPerDay
        : reviewLimitScope === 'deck'
            ? form.deckReviewLimit
            : form.todayReviewLimit;
    // An empty override leaves the broader tab's value in force, as Save will store it.
    const scopedReviewPlaceholder = reviewLimitScope === 'preset'
        ? '200'
        : reviewLimitScope === 'deck'
            ? (formToSave.maxReviewsPerDay.trim() || '200')
            : (formToSave.deckReviewLimit.trim() || formToSave.maxReviewsPerDay.trim() || '200');

    const setScopedReviewValue = (value: string) => set(reviewLimitScope === 'preset' ? 'maxReviewsPerDay' : reviewLimitScope === 'deck' ? 'deckReviewLimit' : 'todayReviewLimit', value);
    /**
     * Anki's tabs (TabbedValue.svelte): a tab chosen without a value of its own starts from the
     * value on screen, so choosing "This deck" shows what will apply and Save can store it. Which
     * tab values Save keeps is `formToSave`'s rule; leaving a tab only gives an untouched borrowed
     * value back, so choosing that tab again starts from the value on screen then.
     */
    const fillChosenTab = (key: TabField, shown: string) => {
        const value = chosenTabValue(form[key], shown);
        if (value === form[key]) return;
        borrowedTabValues.current.set(key, value);
        set(key, value);
    };
    const returnBorrowedValue = (key: TabField) => {
        if (borrowedTabValues.current.get(key) !== form[key]) return;
        borrowedTabValues.current.delete(key);
        set(key, '');
    };
    const chooseReviewLimitScope = (next: LimitScope) => {
        if (next === reviewLimitScope) return;
        const shown = scopedReviewValue.trim() || scopedReviewPlaceholder;
        if (next !== 'deck') returnBorrowedValue('deckReviewLimit');
        if (next !== 'today') returnBorrowedValue('todayReviewLimit');
        if (next === 'deck') fillChosenTab('deckReviewLimit', shown);
        if (next === 'today') fillChosenTab('todayReviewLimit', shown);
        setReviewLimitScope(next);
    };
    const chooseRetentionScope = (next: 'preset' | 'deck') => {
        if (next === retentionScope) return;
        if (next === 'deck') fillChosenTab('deckDesiredRetention', form.desiredRetention);
        else returnBorrowedValue('deckDesiredRetention');
        setRetentionScope(next);
    };

    return { scopedReviewValue, scopedReviewPlaceholder, setScopedReviewValue, chooseReviewLimitScope, chooseRetentionScope };
}
