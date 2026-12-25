import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { extractAnkiTtsSegments } from '../../lib/ankiTts';
import type { SupportedLocale } from '../../lib/i18n';
import { reviewerPlaybackScope } from '../../lib/reviewerAudio';
import { saveReviewerTtsEnabled } from '../../lib/reviewerTtsState';
import { renderCardHtml } from '../../lib/templates';
import type { AnswerTiming } from './useAnswerTiming';
import type { CardAudio } from './useCardAudio';
import type { CardPayload } from './useCardPayload';
import type { ReviewerSession } from './useReviewerSession';
import type { StudyQueue } from './useStudyQueue';

interface CardSpeechInput {
    cardAudio: CardAudio;
    session: ReviewerSession;
    studyQueue: StudyQueue;
    cardPayload: CardPayload;
    timing: AnswerTiming;
    hasStudyScope: boolean;
    locale: SupportedLocale;
}

/**
 * Reads a side aloud and replays its sounds, and starts and stops the clocks with the screen's focus.
 */
export function useCardSpeech({
    cardAudio, session, studyQueue, cardPayload, timing, hasStudyScope, locale,
}: CardSpeechInput) {
    const {
        speechQueueRef, ttsLifecycleRef, setAudioPlaybackScope, setAudioSignal, explicitTtsSides,
        cardHasAttachedMedia, carriedSoundGateRef, avSequencerRef, avOrderFor, answerSideHasAudio,
    } = cardAudio;
    const {
        setReviewerFocused, currentCardRef, autoAdvanceInteractionRef, autoAdvanceTimerRef,
        voicePlaybackEnabled, setVoicePlaybackEnabled, showingAnswer,
    } = session;
    const { buildQueue } = studyQueue;
    const { renderPayload } = cardPayload;
    const { cardDeckOptions } = timing;

    // --- Text to speech (Anki / AnkiDroid) ---
    const stopSpeech = useCallback(() => {
        void speechQueueRef.current?.stop();
    }, []);

    // `StudyScreen` remains mounted under the tab layout, so unmount cleanup alone is not enough:
    // a route blur or background transition must revoke the native speech owner immediately.
    useFocusEffect(useCallback(() => {
        if (!hasStudyScope) return;
        setReviewerFocused(true);
        ttsLifecycleRef.current?.setFocused(true);
        if (!currentCardRef.current) {
            buildQueue();
        }
        return () => {
            autoAdvanceInteractionRef.current.focused = false;
            autoAdvanceTimerRef.current.setActive(false, Date.now());
            setReviewerFocused(false);
            ttsLifecycleRef.current?.setFocused(false);
        };
    }, [hasStudyScope, buildQueue]));

    useEffect(() => {
        const subscription = AppState.addEventListener('change', (nextState) => {
            ttsLifecycleRef.current?.setForeground(nextState === 'active');
        });
        return () => subscription.remove();
    }, []);
    const speakSide = useCallback((answerSide: boolean) => {
        if (!renderPayload || !ttsLifecycleRef.current?.canSpeak()) return;
        const html = renderCardHtml(renderPayload.noteType, renderPayload.note, renderPayload.card.ord, answerSide ? 'answer' : 'question', {
            deckName: renderPayload.deck?.name,
            clozeOrd: renderPayload.card.ord + 1,
            // AnkiDroid's whole-card reader reads the newly revealed answer, not FrontSide twice.
            omitFrontSide: answerSide,
        });
        const segments = extractAnkiTtsSegments(html);
        if (segments.length === 0) return;
        void speechQueueRef.current?.play(
            segments,
            locale === 'tr' ? 'tr-TR' : 'en-US',
            Platform.OS === 'ios' || Platform.OS === 'android' || Platform.OS === 'web'
                ? Platform.OS
                : 'unknown',
        );
    }, [renderPayload, locale]);
    const handleToggleVoicePlayback = useCallback(() => {
        const next = !voicePlaybackEnabled;
        setVoicePlaybackEnabled(next);
        saveReviewerTtsEnabled(next);
        if (!next) stopSpeech();
    }, [stopSpeech, voicePlaybackEnabled]);
    const replayAudio = useCallback(() => {
        const playSounds = () => {
            setAudioPlaybackScope(reviewerPlaybackScope(showingAnswer, cardDeckOptions.skipQuestionWhenReplayingAnswer, false));
            setAudioSignal((value) => value + 1);
        };
        // Built-in {{tts}} regions are AV tags in Anki, so R / Replay Audio must replay them even
        // when whole-card text reading is off. Whole-card fallback is replayed only when enabled.
        const sideHasExplicitTts = showingAnswer ? explicitTtsSides.answer : explicitTtsSides.question;
        const speaks = sideHasExplicitTts || (voicePlaybackEnabled && !cardHasAttachedMedia);
        // Replay is asked for now: a sound carried over from the previous side gives way.
        carriedSoundGateRef.current.stop();
        avSequencerRef.current.cancel();
        if (!speaks) {
            playSounds();
            return;
        }
        // One after the other, in the side's order, rather than both at once.
        if (cardHasAttachedMedia && avOrderFor(showingAnswer)[0] === 'tts') {
            speakSide(showingAnswer);
            avSequencerRef.current.after('tts', playSounds);
        } else if (cardHasAttachedMedia) {
            playSounds();
            avSequencerRef.current.after('sound', () => speakSide(showingAnswer));
        } else {
            playSounds();
            speakSide(showingAnswer);
        }
    }, [
        avOrderFor,
        showingAnswer,
        explicitTtsSides,
        voicePlaybackEnabled,
        cardHasAttachedMedia,
        speakSide,
        answerSideHasAudio,
        cardDeckOptions.skipQuestionWhenReplayingAnswer,
    ]);

    return {
        replayAudio, stopSpeech, speakSide, handleToggleVoicePlayback,
    };
}

export type CardSpeech = ReturnType<typeof useCardSpeech>;
