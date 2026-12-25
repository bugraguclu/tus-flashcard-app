import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import {
    gradeForHardwareKey,
    matchesKeyBinding,
    matchesShowAnswerKey,
    normalizeHardwareKey,
    typesCharacter,
} from '../../lib/hardwareKeyboard';
import type { CardFlag } from '../../lib/models';
import { getAnkiCard } from '../../lib/noteManager';
import { isAutoRepeatKey } from '../../lib/reviewerInputGuards';
import { isReviewerUndoKey } from '../../lib/reviewerPresentation';
import { getTypeAnswerField } from '../../lib/templates';
import type { AppSettings } from '../../lib/types';
import type { AnswerCard } from './useAnswerCard';
import type { AnswerUndo } from './useAnswerUndo';
import type { CardActions } from './useCardActions';
import type { CardPayload } from './useCardPayload';
import type { CardSpeech } from './useCardSpeech';
import type { ReviewerNavigation } from './useReviewerNavigation';
import type { ReviewerSession } from './useReviewerSession';

interface ReviewerKeyboardInput {
    cardPayload: CardPayload;
    session: ReviewerSession;
    navigate: ReviewerNavigation;
    history: AnswerUndo;
    speech: CardSpeech;
    cardActions: CardActions;
    answering: AnswerCard;
    settings: AppSettings;
    pathname: string;
}

/**
 * The typed-answer field and the hardware keyboard: which key does what, on the web and on iPhone.
 */
export function useReviewerKeyboard({
    cardPayload, session, navigate, history, speech, cardActions, answering, settings, pathname,
}: ReviewerKeyboardInput) {
    const { renderPayload, multipleChoiceGrade } = cardPayload;
    const {
        setTypedAnswer, setShowingAnswer, showingAnswer, toolsMenuVisible, flagMenuVisible,
        deckPickerVisible, nativeTypeAnswerRef, currentCard, catalogUnlockVisible, customStudyOpen,
        undoKeys, nativeShortcutCaptureRef,
    } = session;
    const { handleReturnToDecks } = navigate;
    const { undoLast } = history;
    const { replayAudio } = speech;
    const { handleBury, handleSuspend, handleToggleMarkNote, handleFlag } = cardActions;
    const { answerCard } = answering;

    // Present only for note types whose template embeds {{type:Field}} (built-in or custom).
    // Depending on the preference, the trusted input is either inserted at the template marker
    // or rendered as a native field alongside the card. Both paths feed the same answer diff.
    const activeTemplate = renderPayload
        ? (renderPayload.noteType.templates[renderPayload.card.ord]
            || (renderPayload.noteType.kind === 'cloze' ? renderPayload.noteType.templates[0] : undefined))
        : undefined;
    const typeAnswerField = !settings.neverTypeAnswer && activeTemplate
        ? getTypeAnswerField(activeTemplate)
        : null;
    const typeAnswerInCard = Boolean(typeAnswerField && settings.typeAnswerInCard);
    const submitTypedAnswer = useCallback((value: string) => {
        setTypedAnswer(value);
        setShowingAnswer(true);
    }, []);

    useEffect(() => {
        if (!typeAnswerField || typeAnswerInCard
            || settings.focusTypeAnswer === false || showingAnswer
            || toolsMenuVisible || flagMenuVisible || deckPickerVisible) return;
        const timer = setTimeout(() => nativeTypeAnswerRef.current?.focus(), 50);
        return () => clearTimeout(timer);
    }, [
        currentCard?.cardId,
        typeAnswerField,
        typeAnswerInCard,
        settings.focusTypeAnswer,
        showingAnswer,
        toolsMenuVisible,
        flagMenuVisible,
        deckPickerVisible,
    ]);

    /**
     * One shortcut table for every keyboard: iPhone hardware keys arrive through the hidden
     * responder-chain capture below, browser keys through the DOM listener after it. Returns
     * whether the key was consumed.
     */
    const handleShortcutKey = useCallback((rawKey: string): boolean => {
        if (toolsMenuVisible || flagMenuVisible || deckPickerVisible || catalogUnlockVisible || customStudyOpen) return false;
        const key = normalizeHardwareKey(rawKey);

        if (key === 'Escape') {
            handleReturnToDecks();
            return true;
        }

        if (isReviewerUndoKey(key, undoKeys)) {
            void undoLast();
            return true;
        }

        if (!currentCard) return false;
        const bindings = settings.keyBindings;

        if (matchesKeyBinding(key, bindings.replayAudio)) {
            replayAudio();
            return true;
        }
        if (matchesKeyBinding(key, bindings.buryCard)) {
            handleBury();
            return true;
        }
        if (matchesKeyBinding(key, bindings.suspendCard)) {
            handleSuspend();
            return true;
        }
        if (matchesKeyBinding(key, bindings.markNote)) {
            handleToggleMarkNote();
            return true;
        }
        if (matchesShowAnswerKey(key, bindings.showAnswer)) {
            if (!showingAnswer) setShowingAnswer(true);
            else void answerCard(multipleChoiceGrade ?? 3);
            return true;
        }
        if (!showingAnswer) return false;

        const grade = gradeForHardwareKey(key, bindings);
        if (grade === null) return false;
        void answerCard(grade);
        return true;
    }, [
        currentCard,
        toolsMenuVisible,
        flagMenuVisible,
        deckPickerVisible,
        catalogUnlockVisible,
        customStudyOpen,
        settings.keyBindings,
        undoKeys,
        handleReturnToDecks,
        undoLast,
        replayAudio,
        handleBury,
        handleSuspend,
        handleToggleMarkNote,
        showingAnswer,
        answerCard,
        multipleChoiceGrade,
    ]);

    // Browser keys reach the same table through a DOM listener. It stands down while another
    // screen is on top of the reviewer or any dialog is open — iOS gets both for free, because
    // the capture input loses focus — and adds the desktop modifier shortcuts Anki has.
    const consumedWebKeyRef = useRef<string | null>(null);
    // How focus last moved: by a pointer, or by Tab. Chrome's own :focus-visible switches on for a
    // clicked button as soon as any key is pressed, so it cannot tell the two apart here.
    const webFocusModalityRef = useRef<'pointer' | 'keyboard'>('pointer');
    useEffect(() => {
        if (Platform.OS !== 'web' || typeof window === 'undefined') return;

        const isEditableTarget = (target: EventTarget | null): boolean => {
            if (!(target instanceof HTMLElement)) return false;
            const tag = target.tagName.toLowerCase();
            return tag === 'input' || tag === 'textarea' || target.isContentEditable;
        };
        // A control reached with Tab keeps Space and Enter, as keyboard users expect. One a click
        // left focused (undo, the flag, a closed menu's opener) does not: it would take the keys
        // for itself, and Space would undo or reopen a menu instead of showing the answer.
        const isKeyboardFocusedControl = (target: EventTarget | null): boolean => (
            webFocusModalityRef.current === 'keyboard'
            && target instanceof HTMLElement
            && (target.tagName === 'BUTTON' || target.getAttribute('role') === 'button')
        );
        const onPointerDown = () => { webFocusModalityRef.current = 'pointer'; };
        const isMacPlatform = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || '');

        // The reviewer listens in the capture phase, ahead of the focused control, and stops a key
        // it acts on — including the key's release, on which a button would otherwise fire. The
        // key is remembered across this effect's re-runs: acting on it (showing the answer) re-runs
        // the effect before the key comes up.
        const consume = (event: KeyboardEvent) => {
            event.preventDefault();
            event.stopPropagation();
            consumedWebKeyRef.current = event.key;
        };

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Tab') webFocusModalityRef.current = 'keyboard';
            if (pathname !== '/' || event.defaultPrevented || isEditableTarget(event.target)) return;
            if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
            if ((event.key === ' ' || event.key === 'Enter') && isKeyboardFocusedControl(event.target)) return;
            // AltGr and the Mac Option key type characters (@ on a Turkish keyboard is AltGr+Q or
            // Option+Q); such a press is the character, not a Ctrl or Alt chord.
            const typed = typesCharacter({
                key: event.key,
                ctrlKey: event.ctrlKey,
                metaKey: event.metaKey,
                altKey: event.altKey,
                altGraph: event.getModifierState?.('AltGraph') ?? false,
            }, isMacPlatform);

            if (!typed && (event.ctrlKey || event.metaKey)) {
                const key = event.key.toLowerCase();
                if (key === 'z') {
                    consume(event);
                    void undoLast();
                    return;
                }
                // Anki: Ctrl/Cmd+1..7 toggles the matching flag on the current card.
                if (currentCard && key >= '1' && key <= '7') {
                    consume(event);
                    const flag = Number(key) as CardFlag;
                    const active = (getAnkiCard(currentCard.cardId)?.flags ?? 0) as CardFlag;
                    handleFlag(active === flag ? 0 : flag);
                }
                return;
            }
            if (!typed && event.altKey) return;
            // A held key's auto-repeat never acts: holding Space used to answer card after card.
            if (isAutoRepeatKey(event)) {
                if (consumedWebKeyRef.current === event.key) consume(event);
                return;
            }
            if (handleShortcutKey(event.key)) consume(event);
        };
        const onKeyUp = (event: KeyboardEvent) => {
            if (consumedWebKeyRef.current === null || event.key !== consumedWebKeyRef.current) return;
            consumedWebKeyRef.current = null;
            event.preventDefault();
            event.stopPropagation();
        };

        window.addEventListener('pointerdown', onPointerDown, true);
        window.addEventListener('keydown', onKeyDown, true);
        window.addEventListener('keyup', onKeyUp, true);
        return () => {
            window.removeEventListener('pointerdown', onPointerDown, true);
            window.removeEventListener('keydown', onKeyDown, true);
            window.removeEventListener('keyup', onKeyUp, true);
        };
    }, [pathname, currentCard, undoLast, handleFlag, handleShortcutKey]);

    // A hidden, soft-keyboard-free TextInput participates in iOS' responder chain and receives
    // physical-keyboard events. Real type-answer inputs take focus normally; after the answer is
    // revealed this capture regains focus so Anki's 1-4 grading shortcuts work again.
    useEffect(() => {
        if (Platform.OS === 'web' || pathname !== '/' || toolsMenuVisible || flagMenuVisible || deckPickerVisible || catalogUnlockVisible || customStudyOpen) {
            nativeShortcutCaptureRef.current?.blur();
            return;
        }
        if (typeAnswerField && !showingAnswer && settings.focusTypeAnswer !== false) {
            nativeShortcutCaptureRef.current?.blur();
            return;
        }
        const timer = setTimeout(() => nativeShortcutCaptureRef.current?.focus(), 0);
        return () => clearTimeout(timer);
    }, [
        pathname,
        currentCard?.cardId,
        showingAnswer,
        toolsMenuVisible,
        flagMenuVisible,
        deckPickerVisible,
        catalogUnlockVisible,
        customStudyOpen,
        typeAnswerField,
        settings.focusTypeAnswer,
    ]);

    return {
        typeAnswerField, typeAnswerInCard, submitTypedAnswer, handleShortcutKey,
    };
}

export type ReviewerKeyboard = ReturnType<typeof useReviewerKeyboard>;
