import * as Speech from 'expo-speech';
import { useCallback, useMemo, useRef, useState } from 'react';
import { AnkiSpeechQueue } from '../../lib/ankiSpeechQueue';
import { extractAnkiTtsSegments } from '../../lib/ankiTts';
import { canReplayCardAudio, type ReviewerPlaybackScope } from '../../lib/reviewerAudio';
import { avPlaybackOrder, AvSequencer } from '../../lib/reviewerAvSequence';
import { CarriedSoundGate } from '../../lib/reviewerCarriedSound';
import { ReviewerTtsLifecycle } from '../../lib/reviewerTtsLifecycle';
import { renderCardHtml } from '../../lib/templates';
import type { CardPayload } from './useCardPayload';
import type { ReviewerSession } from './useReviewerSession';

interface CardAudioInput {
    cardPayload: CardPayload;
    session: ReviewerSession;
}

/**
 * Which sounds and speech each side of the card has, and what is playing now.
 */
export function useCardAudio({ cardPayload, session }: CardAudioInput) {
    const { renderPayload } = cardPayload;
    const { voicePlaybackEnabled, showingAnswer } = session;

    // Audio: replay button / R key, plus per-deck auto-play when a side is shown.
    const [audioSignal, setAudioSignal] = useState(0);
    const cardHasAttachedMedia = useMemo(
        () => (renderPayload ? /\[sound:|<audio\b|<video\b/i.test(renderPayload.note.fields.join(' ')) : false),
        [renderPayload],
    );
    const explicitTtsSides = useMemo(() => {
        if (!renderPayload) return { question: false, answer: false, questionHtml: '', answerHtml: '' };
        const common = {
            deckName: renderPayload.deck?.name,
            clozeOrd: renderPayload.card.ord + 1,
        };
        const question = renderCardHtml(renderPayload.noteType, renderPayload.note, renderPayload.card.ord, 'question', common);
        const answer = renderCardHtml(renderPayload.noteType, renderPayload.note, renderPayload.card.ord, 'answer', {
            ...common,
            omitFrontSide: true,
        });
        return {
            question: extractAnkiTtsSegments(question, false).length > 0,
            answer: extractAnkiTtsSegments(answer, false).length > 0,
            questionHtml: question,
            answerHtml: answer,
        };
    }, [renderPayload]);
    // Sound files and speech of one side play one after the other, in the side's own order.
    const avOrderFor = useCallback((answerSide: boolean) => {
        const html = answerSide ? explicitTtsSides.answerHtml : explicitTtsSides.questionHtml;
        const explicit = answerSide ? explicitTtsSides.answer : explicitTtsSides.question;
        return html ? avPlaybackOrder(html, voicePlaybackEnabled && !explicit) : [];
    }, [explicitTtsSides, voicePlaybackEnabled]);
    const cardHasAudio = cardHasAttachedMedia || explicitTtsSides.question || explicitTtsSides.answer;
    // Replay Audio also reads the side again while whole-card text to speech is on, so it is offered
    // for a card with no audio of its own too; autoplay still goes by cardHasAudio.
    const canReplayAudio = useMemo(() => canReplayCardAudio({
        cardHasAudio,
        wholeCardReading: voicePlaybackEnabled,
        sideHtml: showingAnswer ? explicitTtsSides.answerHtml : explicitTtsSides.questionHtml,
    }), [cardHasAudio, voicePlaybackEnabled, showingAnswer, explicitTtsSides]);
    // Whether the back's OWN content (FrontSide excluded) embeds audio/video — decides where
    // a play signal goes once the answer is shown, so the answer's sound is reachable even
    // when the question has one too.
    const answerSideHasAudio = useMemo(() => {
        if (!renderPayload) return false;
        const html = renderCardHtml(renderPayload.noteType, renderPayload.note, renderPayload.card.ord, 'answer', {
            deckName: renderPayload.deck?.name,
            clozeOrd: renderPayload.card.ord + 1,
            omitFrontSide: true,
        });
        return /<audio\b|<video\b/i.test(html) || extractAnkiTtsSegments(html, false).length > 0;
    }, [renderPayload]);

    // Pause is broadcast to both sides — stopping whatever is playing is always safe.
    const [pauseSignal, setPauseSignal] = useState(0);

    // Anki's "wait for audio" needs to know when a side has fallen silent. Each card frame
    // reports its own playback, and TTS is tracked alongside them; refs are enough because the
    // only reader is the auto-advance interval below.
    const questionAudioActiveRef = useRef(false);
    const answerAudioActiveRef = useRef(false);
    const ttsActiveRef = useRef(false);
    const avSequencerRef = useRef(new AvSequencer());
    // "Interrupt audio when answering" off: a sound file still playing when the side changes plays
    // on in the view that was showing it, and the new side's audio waits (useCarriedCardSound).
    const carriedSoundGateRef = useRef(new CarriedSoundGate());
    const liveSoundPlayingRef = useRef(false);
    const handleLiveMediaPlaying = useCallback((playing: boolean) => {
        liveSoundPlayingRef.current = playing;
    }, []);
    const speechQueueRef = useRef<AnkiSpeechQueue | null>(null);
    if (!speechQueueRef.current) {
        speechQueueRef.current = new AnkiSpeechQueue({
            stop: Speech.stop,
            speak: Speech.speak,
            getAvailableVoices: Speech.getAvailableVoicesAsync,
            maximumInputLength: Speech.maxSpeechInputLength,
        }, (active) => {
            ttsActiveRef.current = active;
            avSequencerRef.current.report('tts', active);
        });
    }
    const ttsLifecycleRef = useRef<ReviewerTtsLifecycle | null>(null);
    if (!ttsLifecycleRef.current) {
        ttsLifecycleRef.current = new ReviewerTtsLifecycle(() => {
            void speechQueueRef.current?.stop();
        });
    }
    const anyAudioActive = () => questionAudioActiveRef.current
        || answerAudioActiveRef.current
        || ttsActiveRef.current
        || carriedSoundGateRef.current.active;

    const [audioPlaybackScope, setAudioPlaybackScope] = useState<ReviewerPlaybackScope>('question');
    const handleQuestionAudioActive = useCallback((active: boolean) => {
        questionAudioActiveRef.current = active;
        avSequencerRef.current.report('sound', active);
    }, []);
    const handleAnswerAudioActive = useCallback((active: boolean) => {
        answerAudioActiveRef.current = active;
        avSequencerRef.current.report('sound', active);
    }, []);

    return {
        anyAudioActive, speechQueueRef, ttsLifecycleRef, setAudioPlaybackScope, setAudioSignal,
        explicitTtsSides, cardHasAttachedMedia, carriedSoundGateRef, avSequencerRef, avOrderFor,
        answerSideHasAudio, setPauseSignal, questionAudioActiveRef, answerAudioActiveRef,
        liveSoundPlayingRef, cardHasAudio, audioSignal, audioPlaybackScope, pauseSignal,
        handleAnswerAudioActive, handleQuestionAudioActive, handleLiveMediaPlaying, canReplayAudio,
    };
}

export type CardAudio = ReturnType<typeof useCardAudio>;
