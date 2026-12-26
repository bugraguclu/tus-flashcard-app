import { describe, expect, it } from 'vitest';
import { nextRolloverMs } from './ankiState';
import { buildStudyWidgetSnapshot, type StudyWidgetInput } from './studyWidgetSnapshot';

const NOON = new Date(2026, 11, 26, 12, 0, 0).getTime();

const input = (patch: Partial<StudyWidgetInput> = {}): StudyWidgetInput => ({
    counts: { new: 12, learning: 3, review: 48 },
    streak: { current: 9, studiedToday: true },
    nowMs: NOON,
    rolloverHour: 4,
    locale: 'tr',
    ...patch,
});

describe('study widget snapshot', () => {
    it('shows today’s counts and the streak until the study day ends', () => {
        const [today] = buildStudyWidgetSnapshot(input()).entries;
        expect(today).toEqual({
            fromMs: new Date(2026, 11, 26, 4).getTime(),
            counts: { new: 12, learning: 3, review: 48, total: 63 },
            message: 'kart kaldı',
            streak: '9 günlük seri',
            inline: 'Bugün 63 kart',
            spoken: 'Bugün 63 kart kaldı: 12 yeni, 3 öğrenme, 48 tekrar. 9 günlük seri.',
        });
    });

    it('drops yesterday’s numbers at the rollover and the streak once it can no longer be alive', () => {
        const { entries } = buildStudyWidgetSnapshot(input());
        expect(entries.map((entry) => entry.fromMs)).toEqual([
            new Date(2026, 11, 26, 4).getTime(),
            new Date(2026, 11, 27, 4).getTime(),
            new Date(2026, 11, 28, 4).getTime(),
        ]);
        expect(entries[1]).toMatchObject({ counts: null, message: 'Bugünün kartları için aç', streak: '9 günlük seri' });
        expect(entries[2]).toMatchObject({ counts: null, message: 'Bugünün kartları için aç', streak: null });
    });

    it('does not carry a streak past today when nothing was studied today', () => {
        const { entries } = buildStudyWidgetSnapshot(input({ streak: { current: 9, studiedToday: false } }));
        expect(entries).toHaveLength(2);
        expect(entries[0].streak).toBe('9 günlük seri');
        expect(entries[1].streak).toBeNull();
    });

    it('belongs to the previous day before the rollover hour', () => {
        const night = new Date(2026, 11, 27, 1, 30).getTime();
        const { entries } = buildStudyWidgetSnapshot(input({ nowMs: night }));
        expect(entries[0].fromMs).toBe(new Date(2026, 11, 26, 4).getTime());
        expect(entries[1].fromMs).toBe(nextRolloverMs(night, 4));
    });

    it('is the same text for the same day, so an unchanged day is not redrawn', () => {
        const later = NOON + 3 * 3_600_000;
        expect(JSON.stringify(buildStudyWidgetSnapshot(input({ nowMs: later })))).toBe(JSON.stringify(buildStudyWidgetSnapshot(input())));
    });

    it('says that no cards are left for now, without a streak it does not have', () => {
        const [today] = buildStudyWidgetSnapshot(input({
            counts: { new: 0, learning: 0, review: 0 },
            streak: { current: 0, studiedToday: false },
        })).entries;
        expect(today).toMatchObject({ message: 'Şimdilik kart kalmadı', streak: null, inline: 'Şimdilik kart kalmadı' });
        expect(today.counts?.total).toBe(0);
    });

    it('speaks English, singular included', () => {
        const snapshot = buildStudyWidgetSnapshot(input({
            locale: 'en',
            counts: { new: 0, learning: 0, review: 1 },
            streak: { current: 1, studiedToday: true },
        }));
        expect(snapshot.labels).toEqual({ today: 'Today', new: 'New', learning: 'Learning', review: 'Review', cards: 'card' });
        expect(snapshot.entries[0]).toMatchObject({ message: 'card left', streak: '1-day streak', inline: '1 card today' });
        expect(snapshot.entries[1].message).toBe('Open for today’s cards');
    });

    it('never shows a broken count', () => {
        const [today] = buildStudyWidgetSnapshot(input({ counts: { new: -2, learning: Number.NaN, review: 4.6 } })).entries;
        expect(today.counts).toEqual({ new: 0, learning: 0, review: 4, total: 4 });
    });
});
