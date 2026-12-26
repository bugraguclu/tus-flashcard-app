/**
 * What the iPhone home-screen widget shows: today's remaining cards as the deck list counts them,
 * and the study streak. Pure: `studyWidget.ts` reads the collection and hands the result to the
 * widget (`modules/study-widget`), which only draws it. Counts, the streak and these words are all
 * that leave the collection; no deck name and no card content does.
 *
 * The app may not be opened for days, so the snapshot already says what holds later. Today's
 * numbers end at the next rollover, when new reviews fall due that nobody has counted yet: from
 * then on the widget asks to be opened instead of showing yesterday's numbers. The streak is
 * carried over only for as long as it is still alive.
 */

import { nextRolloverMs } from './ankiState';
import { formatCount, type SupportedLocale } from './i18n';

export const STUDY_WIDGET_SNAPSHOT_VERSION = 1;

export interface StudyWidgetCounts {
    new: number;
    learning: number;
    review: number;
}

export interface StudyWidgetStreak {
    /** Consecutive study days ending today, or yesterday when today has no study yet. */
    current: number;
    studiedToday: boolean;
}

/** One stretch of time and what the widget says during it. */
export interface StudyWidgetEntry {
    /** When this entry takes over from the one before it. */
    fromMs: number;
    /** Today's counts; null once the study day they belong to is over. */
    counts: (StudyWidgetCounts & { total: number }) | null;
    /** The line under the total, or the whole message without counts. */
    message: string;
    /** "12 günlük seri"; null without a streak. */
    streak: string | null;
    /** One line for the lock screen's inline slot. */
    inline: string;
    /** The entry read out by VoiceOver. */
    spoken: string;
}

export interface StudyWidgetSnapshot {
    version: typeof STUDY_WIDGET_SNAPSHOT_VERSION;
    labels: { today: string; new: string; learning: string; review: string; cards: string };
    entries: StudyWidgetEntry[];
}

export interface StudyWidgetInput {
    counts: StudyWidgetCounts;
    streak: StudyWidgetStreak;
    nowMs: number;
    rolloverHour: number;
    locale: SupportedLocale;
}

const wholeCount = (value: number) => (Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0);

/** The rollover that ended the previous study day: when `nowMs`'s study day began. */
function studyDayStartMs(nowMs: number, rolloverHour: number): number {
    const start = new Date(nextRolloverMs(nowMs, rolloverHour));
    start.setDate(start.getDate() - 1);
    return start.getTime();
}

export function buildStudyWidgetSnapshot(input: StudyWidgetInput): StudyWidgetSnapshot {
    const { nowMs, rolloverHour, locale } = input;
    const l = (turkish: string, english: string) => (locale === 'tr' ? turkish : english);
    const n = (value: number) => formatCount(value, locale);
    const counts = {
        new: wholeCount(input.counts.new),
        learning: wholeCount(input.counts.learning),
        review: wholeCount(input.counts.review),
    };
    const total = counts.new + counts.learning + counts.review;
    const streakDays = wholeCount(input.streak.current);
    const streakText = (alive: boolean) => (alive && streakDays > 0
        ? l(`${streakDays} günlük seri`, `${streakDays}-day streak`)
        : null);
    const withStreak = (text: string, streak: string | null) => (streak ? `${text}. ${streak}.` : `${text}.`);

    const today = (): StudyWidgetEntry => {
        const streak = streakText(true);
        const cards = l(`${n(total)} kart`, total === 1 ? '1 card' : `${n(total)} cards`);
        const none = l('Şimdilik kart kalmadı', 'No cards left for now');
        return {
            // The start of the study day, not the moment of writing: an unchanged day then gives an
            // unchanged snapshot, which is not written or redrawn again.
            fromMs: studyDayStartMs(nowMs, rolloverHour),
            counts: { ...counts, total },
            message: total > 0 ? l('kart kaldı', total === 1 ? 'card left' : 'cards left') : none,
            streak,
            inline: total > 0 ? l(`Bugün ${cards}`, `${cards} today`) : none,
            spoken: withStreak(total > 0
                ? l(
                    `Bugün ${cards} kaldı: ${n(counts.new)} yeni, ${n(counts.learning)} öğrenme, ${n(counts.review)} tekrar`,
                    `${cards} left today: ${n(counts.new)} new, ${n(counts.learning)} learning, ${n(counts.review)} review`,
                )
                : none, streak),
        };
    };

    const uncounted = (fromMs: number, streakAlive: boolean): StudyWidgetEntry => {
        const streak = streakText(streakAlive);
        const message = l('Bugünün kartları için aç', 'Open for today’s cards');
        return { fromMs, counts: null, message, streak, inline: message, spoken: withStreak(message, streak) };
    };

    // Studying today keeps the streak through tomorrow; without it, today was its last day.
    const tomorrowMs = nextRolloverMs(nowMs, rolloverHour);
    const entries = [today(), uncounted(tomorrowMs, input.streak.studiedToday)];
    if (input.streak.studiedToday && streakDays > 0) {
        entries.push(uncounted(nextRolloverMs(tomorrowMs, rolloverHour), false));
    }

    return {
        version: STUDY_WIDGET_SNAPSHOT_VERSION,
        labels: {
            today: l('Bugün', 'Today'),
            new: l('Yeni', 'New'),
            learning: l('Öğrenme', 'Learning'),
            review: l('Tekrar', 'Review'),
            cards: l('kart', total === 1 ? 'card' : 'cards'),
        },
        entries,
    };
}
