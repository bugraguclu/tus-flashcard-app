import { useCallback, useRef } from 'react';
import { Platform, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollView, type View } from 'react-native';
import type { RichTextEditorHandle } from '../RichTextEditor';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { caretRevealOffset } from '../../lib/caretReveal';

/**
 * Keeps the line being typed above the keyboard. Each field is a web view of its own, so iOS does
 * not know where its caret is and leaves the form where it was: the back of a card, or the lower
 * options of a multiple-choice question, was typed behind the keyboard. The field reports its caret
 * instead, and the form scrolls to it when the caret changes line and when the keyboard takes room.
 * A browser follows the caret by itself.
 */
export function useCaretReveal() {
    const reduceMotion = useReduceMotion();
    const scrollRef = useRef<ScrollView>(null);
    const offsetRef = useRef(0);
    const heightRef = useRef(0);
    const editorRef = useRef<RichTextEditorHandle | null>(null);

    const reveal = useCallback(() => {
        const scroll = scrollRef.current;
        if (Platform.OS !== 'ios' || !scroll) return;
        editorRef.current?.measureCaret((caretTop, caretBottom) => {
            scroll.getNativeScrollRef()?.measureInWindow((_x, viewTop, _width, height) => {
                const y = caretRevealOffset({
                    offset: offsetRef.current, viewTop, viewBottom: viewTop + height, caretTop, caretBottom,
                });
                if (y === null) return;
                scroll.scrollTo({ y, animated: !reduceMotion });
            });
        });
    }, [reduceMotion]);

    /** The caret of this field moved. */
    const handleCaretMove = useCallback((editor: RichTextEditorHandle | null) => {
        editorRef.current = editor;
        reveal();
    }, [reveal]);

    /** Brings a part of the form that takes no caret into view, such as the row of option letters. */
    const revealView = useCallback((view: View | null) => {
        const scroll = scrollRef.current;
        view?.measureInWindow((_x, top, _width, height) => {
            scroll?.getNativeScrollRef()?.measureInWindow((_viewX, viewTop, _viewWidth, viewHeight) => {
                const y = caretRevealOffset({
                    offset: offsetRef.current, viewTop, viewBottom: viewTop + viewHeight, caretTop: top, caretBottom: top + height,
                });
                if (y !== null) scroll.scrollTo({ y, animated: !reduceMotion });
            });
        });
    }, [reduceMotion]);

    const scrollProps = {
        ref: scrollRef,
        scrollEventThrottle: 16,
        onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => { offsetRef.current = event.nativeEvent.contentOffset.y; },
        onLayout: (event: LayoutChangeEvent) => {
            const { height } = event.nativeEvent.layout;
            // Only when room is lost: closing the keyboard leaves the form where the learner has it.
            const shrank = height < heightRef.current;
            heightRef.current = height;
            if (shrank) reveal();
        },
    };
    return { scrollProps, handleCaretMove, revealView };
}
