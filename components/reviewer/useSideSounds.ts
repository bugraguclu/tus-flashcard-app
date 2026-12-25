import { useCallback } from 'react';
import { reviewerPlaybackScope } from '../../lib/reviewerAudio';
import { useReviewerAutoplay } from '../../lib/reviewerAutoplay';
import type { AppSettings } from '../../lib/types';
import type { AnswerTiming } from './useAnswerTiming';
import type { CardAudio } from './useCardAudio';
import type { CardSpeech } from './useCardSpeech';
import type { ReviewerSession } from './useReviewerSession';

interface SideSoundsInput {
    cardAudio: CardAudio;
    session: ReviewerSession;
    timing: AnswerTiming;
    speech: CardSpeech;
    settings: AppSettings;
}

/**
 * Plays a side's sounds and speech once, when it is shown.
 */
export function useSideSounds({ cardAudio, session, timing, speech, settings }: SideSoundsInput): void {
    const {
        setAudioPlaybackScope, setAudioSignal, explicitTtsSides, cardHasAudio, answerSideHasAudio,
        avOrderFor, carriedSoundGateRef, avSequencerRef,
    } = cardAudio;
    const { currentCard, showingAnswer, reviewerFocused, appForegrounded, voicePlaybackEnabled } = session;
    const { cardDeckOptions } = timing;
    const { speakSide, stopSpeech } = speech;

    // A side's sound files and speech start once, when it is shown: a flag, a mark, a tag edit or
    // coming back from Card Info, Deck Options or the editor leaves them alone.
    const playSideSounds = useCallback((answerSide: boolean) => {
        setAudioPlaybackScope(reviewerPlaybackScope(answerSide, false, true));
        setAudioSignal((value) => value + 1);
    }, []);
    useReviewerAutoplay({
        cardId: currentCard?.cardId,
        answerSide: showingAnswer,
        focused: reviewerFocused,
        foregrounded: appForegrounded,
        autoPlayAudio: cardDeckOptions.autoPlayAudio,
        wholeCardReading: voicePlaybackEnabled,
        interruptAudioOnAnswer: Boolean(settings.interruptAudioOnAnswer),
        sideHasExplicitTts: showingAnswer ? explicitTtsSides.answer : explicitTtsSides.question,
        cardHasAudio,
        answerSideHasAudio,
        order: avOrderFor(showingAnswer),
        speak: speakSide,
        stopSpeech,
        playSounds: playSideSounds,
        gate: carriedSoundGateRef.current,
        sequencer: avSequencerRef.current,
    });
}
