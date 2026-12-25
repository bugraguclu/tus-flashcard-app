import { useCallback, useEffect, useRef, useState } from 'react';
import {
    Keyboard,
    type KeyboardEvent as NativeKeyboardEvent,
    LayoutAnimation,
    type LayoutChangeEvent,
    type NativeScrollEvent,
    type NativeSyntheticEvent,
    Platform,
} from 'react-native';
import { answerScrollTarget } from '../../lib/reviewerPresentation';
import type { ReviewerKeyboard } from './useReviewerKeyboard';
import type { ReviewerSession } from './useReviewerSession';

/** Space left above the answer when the reviewer scrolls to it, so the divider stays visible. */
const ANSWER_ANCHOR_MARGIN = 12;

/** How long a reported answer anchor may still move the scroll view once it has arrived. */
const ANSWER_ANCHOR_TTL_MS = 1500;

interface AnswerScrollInput {
    session: ReviewerSession;
    keyboard: ReviewerKeyboard;
    windowHeight: number;
}

/**
 * Brings a revealed answer to the top of the view, and lifts the card above the keyboard.
 */
export function useAnswerScroll({ session, keyboard, windowHeight }: AnswerScrollInput) {
    const { reviewerScrollRef, currentCard, showingAnswer } = session;
    const { typeAnswerField } = keyboard;

    // Anki scrolls a revealed answer to the template's `id=answer` element once the side's images
    // have loaded (ts/reviewer/index.ts). The card document reports that offset; the positions
    // below place the document inside the scroll content, so the same element can be brought to
    // the top of the viewport. A drag by the learner cancels a scroll that has not happened yet.
    const scrollOffsetRef = useRef(0);
    const scrollViewportHeightRef = useRef(0);
    const scrollContentHeightRef = useRef(0);
    const cardContainerYRef = useRef(0);
    const cardBodyYRef = useRef(0);
    const cardFrameYRef = useRef(0);
    const pendingAnswerAnchorRef = useRef<number | null>(null);

    // The anchor usually arrives before the answer's new height has been laid out, so the target
    // is recomputed on every layout change until the anchor expires rather than taken once.
    const scrollToPendingAnswer = useCallback(() => {
        const anchor = pendingAnswerAnchorRef.current;
        if (anchor === null) return;
        const next = answerScrollTarget({
            anchorInDocument: anchor,
            documentInContent: cardContainerYRef.current + cardBodyYRef.current + cardFrameYRef.current,
            contentHeight: scrollContentHeightRef.current,
            viewportHeight: scrollViewportHeightRef.current,
            margin: ANSWER_ANCHOR_MARGIN,
        });
        if (next === null || Math.abs(next - scrollOffsetRef.current) < 2) return;
        reviewerScrollRef.current?.scrollTo({ y: next, animated: true });
    }, []);
    const handleAnswerAnchor = useCallback((offsetY: number) => {
        pendingAnswerAnchorRef.current = offsetY;
        scrollToPendingAnswer();
        setTimeout(() => {
            if (pendingAnswerAnchorRef.current === offsetY) pendingAnswerAnchorRef.current = null;
        }, ANSWER_ANCHOR_TTL_MS);
    }, [scrollToPendingAnswer]);
    const cancelAnswerScroll = useCallback(() => {
        pendingAnswerAnchorRef.current = null;
    }, []);
    const handleReviewerScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
        scrollOffsetRef.current = event.nativeEvent.contentOffset.y;
    }, []);
    const handleReviewerViewportLayout = useCallback((event: LayoutChangeEvent) => {
        scrollViewportHeightRef.current = event.nativeEvent.layout.height;
        scrollToPendingAnswer();
    }, [scrollToPendingAnswer]);
    const handleReviewerContentSize = useCallback((_width: number, height: number) => {
        scrollContentHeightRef.current = height;
        scrollToPendingAnswer();
    }, [scrollToPendingAnswer]);
    useEffect(() => {
        pendingAnswerAnchorRef.current = null;
    }, [currentCard?.cardId, showingAnswer]);

    // A typed-answer card keeps its text box and Show Answer button above the software keyboard,
    // so the question stays at the top and the answer box sits where the thumbs are. Only iOS
    // needs this: Android resizes the window for the keyboard on its own.
    const [typeAnswerFocused, setTypeAnswerFocused] = useState(false);
    const [keyboardInset, setKeyboardInset] = useState(0);
    const keyboardInsetRef = useRef(0);
    const keyboardLiftActive = Boolean(currentCard && !showingAnswer && typeAnswerField);
    const keyboardLiftActiveRef = useRef(keyboardLiftActive);
    keyboardLiftActiveRef.current = keyboardLiftActive;
    const windowHeightRef = useRef(windowHeight);
    windowHeightRef.current = windowHeight;
    useEffect(() => {
        if (Platform.OS !== 'ios') return;
        const follow = (event: NativeKeyboardEvent) => {
            const overlap = Math.max(0, windowHeightRef.current - event.endCoordinates.screenY);
            const next = keyboardLiftActiveRef.current ? overlap : 0;
            if (next === keyboardInsetRef.current) return;
            keyboardInsetRef.current = next;
            if (event.duration) {
                LayoutAnimation.configureNext({
                    duration: event.duration,
                    update: { duration: event.duration, type: LayoutAnimation.Types.keyboard },
                });
            }
            setKeyboardInset(next);
        };
        const subscriptions = [
            Keyboard.addListener('keyboardWillShow', follow),
            Keyboard.addListener('keyboardWillChangeFrame', follow),
            Keyboard.addListener('keyboardWillHide', follow),
        ];
        return () => subscriptions.forEach((subscription) => subscription.remove());
    }, []);
    // Revealing the answer unmounts the text box and the keyboard's own hide event lowers the bar
    // in step with it. Should no event arrive (a hardware keyboard, say), the bar still settles.
    useEffect(() => {
        if (keyboardLiftActive || keyboardInsetRef.current === 0) return;
        const timer = setTimeout(() => {
            keyboardInsetRef.current = 0;
            setKeyboardInset(0);
        }, 450);
        return () => clearTimeout(timer);
    }, [keyboardLiftActive]);
    const [answerBarHeight, setAnswerBarHeight] = useState(0);

    return {
        handleAnswerAnchor, answerBarHeight, keyboardInset, setAnswerBarHeight, typeAnswerFocused,
        setTypeAnswerFocused, handleReviewerScroll, cancelAnswerScroll, handleReviewerViewportLayout,
        handleReviewerContentSize, cardContainerYRef, cardBodyYRef, cardFrameYRef,
        scrollToPendingAnswer,
    };
}

export type AnswerScroll = ReturnType<typeof useAnswerScroll>;
