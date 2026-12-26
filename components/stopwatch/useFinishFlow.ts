import { useEffect, useRef } from 'react';
import * as Haptics from 'expo-haptics';
import { useI18n } from '../../hooks/useI18n';
import type { useStopwatch } from '../../hooks/useStopwatch';
import { chooseOption, confirm } from '../../lib/confirm';
import {
    MIN_SESSION_MS,
    finishForgottenStopwatch,
    finishStopwatch,
    forgottenAtMs,
    looksForgotten,
    type RunningStopwatch,
    type StudySessionDraft,
} from '../../lib/stopwatch';
import { loadRunningStopwatch } from '../../lib/stopwatchStore';
import { formatClockHhMm, formatSessionDuration } from '../../lib/studyCalendar';
import type { SessionEditorInitial } from './SessionEditorSheet';

const MINUTE_MS = 60_000;

export function lightHaptic(): void {
    try {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    } catch {
        // Haptics unavailable on this platform.
    }
}

/** The stopwatch as the editor opens it to be corrected; saving there replaces the stopwatch. */
const correctionOf = (draft: StudySessionDraft): SessionEditorInitial => ({
    recordId: null,
    fromStopwatch: true,
    subject: draft.subject,
    kind: draft.kind,
    pass: draft.pass,
    startMs: draft.startMs,
    endMs: draft.endMs,
    studyMs: draft.studyMs,
    breakMs: draft.breakMs,
    breakCount: draft.breakCount,
    note: draft.note,
});

interface FinishFlowOptions {
    stopwatch: ReturnType<typeof useStopwatch>;
    openEditor: (initial: SessionEditorInitial) => void;
    /** Runs an action; false after telling the learner that it failed. */
    attempt: (action: () => unknown) => Promise<boolean>;
    /** A session was saved: the collection changed. */
    onSaved: () => void;
}

/**
 * How a running session ends: the question before it is saved, the one for a session too short to
 * save, the one for a stopwatch that looks forgotten, and the switch to another subject.
 */
export function useFinishFlow({ stopwatch, openEditor, attempt, onSaved }: FinishFlowOptions) {
    const { l, locale } = useI18n();
    const { running, nowMs } = stopwatch;

    /** Save the running session as it stood at `atMs`: when Finish was tapped, as its dialog said. */
    const saveFinished = (atMs: number): Promise<boolean> => attempt(async () => {
        await stopwatch.finish(false, atMs);
        onSaved();
    });

    /**
     * A stopwatch untouched for hours: did the learner forget it? "Evet" saves the session as it
     * stood when it started to look forgotten and opens it in the editor, where its end can be
     * moved; "Hayır" lets it run on as if nothing was asked, then goes on with `next`, which the
     * learner was doing when it was asked (finishing, or switching subject).
     */
    const forgottenAsked = useRef<number | null>(null);
    const askForgotten = async (state: RunningStopwatch, next?: () => void) => {
        forgottenAsked.current = forgottenAtMs(state);
        const draft = finishForgottenStopwatch(state);
        const since = formatClockHhMm(Math.max(state.phaseStartedAtMs, state.touchedAtMs ?? 0));
        const end = formatClockHhMm(draft.endMs);
        const study = formatSessionDuration(draft.studyMs, locale);
        const onBreak = state.phase === 'break';
        const tooShort = draft.studyMs < MIN_SESSION_MS;
        const choice = await chooseOption(
            l('Kronometre açık mı kaldı?', 'Did you leave the stopwatch running?'),
            [
                l(
                    `${state.subject} kronometresi hâlâ ${onBreak ? 'molada' : 'çalışıyor'}; son işlem saati ${since}.`,
                    `The ${state.subject} stopwatch is still ${onBreak ? 'on a break' : 'running'}; it was last used at ${since}.`,
                ),
                tooShort
                    ? l('Kapatmayı unuttuysan bitiş saatini düzeltip çalışmanı kaydedebilirsin.', 'If you forgot to stop it, you can correct the end and save the session.')
                    : l(
                        `Kapatmayı unuttuysan çalışman ${end} bitiş saatiyle kaydedilir (${study} çalışma); bitiş saatini hemen ardından düzeltebilirsin.`,
                        `If you forgot to stop it, the session is saved with ${end} as its end (${study} of study); you can correct the end right after.`,
                    ),
            ].join(' '),
            [
                l('Evet, unuttum', 'Yes, I forgot'),
                l('Hayır, çalışıyorum', 'No, I am still studying'),
            ],
        );
        if (choice === 0) {
            await attempt(async () => {
                // Under five minutes of study (a stopwatch left on a break soon after it started):
                // it is not dropped. The editor opens on it so its end can be moved to when the
                // study really ended; saving there replaces the stopwatch.
                const current = loadRunningStopwatch();
                const forgotten = current ? finishForgottenStopwatch(current) : null;
                if (forgotten && forgotten.studyMs < MIN_SESSION_MS) {
                    openEditor(correctionOf(forgotten));
                    return;
                }
                const record = await stopwatch.finish(true);
                onSaved();
                if (record) {
                    const { id, source: _source, ...session } = record;
                    openEditor({ recordId: id, ...session });
                }
            });
        } else if (choice === 1) {
            if (await attempt(stopwatch.keepRunning)) next?.();
        }
    };

    // Asked by itself as soon as the stopwatch looks forgotten while the Kronometre is open, or
    // when the learner comes back to it; once for each time it starts to look forgotten.
    useEffect(() => {
        if (!running || !looksForgotten(running, nowMs)) return;
        if (forgottenAsked.current === forgottenAtMs(running)) return;
        void askForgotten(running);
    });

    /**
     * Under five minutes of study is not saved. When the whole session was longer — a break left
     * on, or studied through — its times can be corrected instead of losing it.
     */
    const askShort = async (draft: StudySessionDraft) => {
        const discard = () => { void attempt(stopwatch.discard); };
        const title = l('Kısa çalışma', 'Short session');
        if (draft.endMs - draft.startMs < MIN_SESSION_MS) {
            confirm(
                title,
                l(
                    'Kronometreyle tutulan beş dakikadan kısa çalışmalar kaydedilmez. Çalışmayı silmek istiyor musun?',
                    'Stopwatch sessions shorter than five minutes are not saved. Delete this session?',
                ),
                discard,
                { destructive: true, confirmLabel: l('Sil', 'Delete') },
            );
            return;
        }
        const study = formatSessionDuration(draft.studyMs, locale);
        const rest = formatSessionDuration(draft.breakMs, locale);
        const choice = await chooseOption(
            title,
            l(
                `Kronometre ${study} çalışma ve ${rest} mola ölçtü. Beş dakikadan kısa çalışmalar kaydedilmez. Molada da çalıştıysan süreyi düzeltip kaydedebilirsin.`,
                `The stopwatch measured ${study} of study and ${rest} of break. Sessions shorter than five minutes are not saved. If you studied during the break, you can correct the time and save it.`,
            ),
            [l('Süreyi düzelt', 'Correct the time'), l('Çalışmayı sil', 'Delete the session')],
        );
        if (choice === 0) openEditor(correctionOf(draft));
        else if (choice === 1) {
            // Beside "Süreyi düzelt" it looks like any other choice, so deleting is asked once more.
            confirm(
                l('Çalışma silinsin mi?', 'Delete this session?'),
                l(`${draft.subject} çalışması kaydedilmeden silinecek.`, `The ${draft.subject} session will be deleted without being saved.`),
                discard,
                { destructive: true, confirmLabel: l('Sil', 'Delete') },
            );
        }
    };

    const confirmFinish = () => {
        // Read again: after "Hayır, çalışıyorum" the state on screen is one write behind.
        const current = loadRunningStopwatch();
        if (!current) return;
        const tappedAtMs = Date.now();
        const draft = finishStopwatch(current, tappedAtMs);
        if (draft.studyMs < MIN_SESSION_MS) {
            void askShort(draft);
            return;
        }
        const study = formatSessionDuration(draft.studyMs, locale);
        const rest = draft.breakMs >= MINUTE_MS ? formatSessionDuration(draft.breakMs, locale) : null;
        confirm(
            l('Çalışmayı sonlandır', 'Finish the session'),
            l(
                `'${current.subject}' çalışman sonlandırılacak. Çalışmayı sonlandırdıktan sonra aynı çalışmayı devam ettiremezsin.\n\n${study} çalışma${rest ? ` ve ${rest} mola` : ''} kaydedilecek.`,
                `Your '${current.subject}' session will be finished. Once it is finished, it cannot be continued.\n\n${study} of study${rest ? ` and ${rest} of break` : ''} will be saved.`,
            ),
            async () => {
                if (await saveFinished(tappedAtMs)) lightHaptic();
            },
            { confirmLabel: l('Sonlandır', 'Finish') },
        );
    };

    /** "Sonlandır". A stopwatch left on for hours is asked about first, however little it measured. */
    const finish = () => {
        if (!running) return;
        if (looksForgotten(running, Date.now())) void askForgotten(running, confirmFinish);
        else confirmFinish();
    };

    /**
     * Leave the running session for another subject: it is saved first, after asking — or, shorter
     * than five minutes, deleted after saying so — and then `start` runs.
     */
    const switchTo = (subject: string, start: () => Promise<void>) => {
        const ask = () => {
            const current = loadRunningStopwatch();
            if (!current) {
                void start();
                return;
            }
            const tappedAtMs = Date.now();
            const short = finishStopwatch(current, tappedAtMs).studyMs < MIN_SESSION_MS;
            confirm(
                l('Derse geç', 'Switch subject'),
                short
                    ? l(
                        `${current.subject} çalışması beş dakikadan kısa olduğu için kaydedilmeyecek ve silinecek. ${subject} başlatılsın mı?`,
                        `The ${current.subject} session is shorter than five minutes, so it will be deleted, not saved. Start ${subject}?`,
                    )
                    : l(
                        `${current.subject} çalışması kaydedilip ${subject} başlatılsın mı?`,
                        `Save the ${current.subject} session and start ${subject}?`,
                    ),
                async () => {
                    if (await saveFinished(tappedAtMs)) await start();
                },
                short ? { destructive: true, confirmLabel: l('Sil ve başlat', 'Delete and start') } : {},
            );
        };
        if (running && looksForgotten(running, Date.now())) void askForgotten(running, ask);
        else ask();
    };

    return { finish, switchTo };
}
