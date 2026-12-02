import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KNOWN_TUS_EXAMS, nearestTusExam, targetExamYmd, upcomingTusExams } from './tusExamDates';

describe('TUS exam dates', () => {
    it('lists the sessions still to come, soonest first, today included', () => {
        expect(upcomingTusExams('2026-11-30').map((exam) => exam.ymd)).toEqual(['2027-03-27', '2027-08-22']);
        expect(upcomingTusExams('2027-03-27').map((exam) => exam.ymd)).toEqual(['2027-03-27', '2027-08-22']);
        expect(upcomingTusExams('2027-03-28').map((exam) => exam.ymd)).toEqual(['2027-08-22']);
        expect(upcomingTusExams('2027-08-23')).toEqual([]);
    });

    it('counts down to the nearest TUS until the learner picks a date', () => {
        expect(nearestTusExam('2026-11-30')?.name).toBe('2027-TUS 1. Dönem');
        expect(targetExamYmd(null, '2026-11-30')).toBe('2027-03-27');
        expect(targetExamYmd('2027-08-22', '2026-11-30')).toBe('2027-08-22');
        expect(targetExamYmd(null, '2028-01-01')).toBeNull();
        // A chosen exam that has passed gives way to the next TUS.
        expect(targetExamYmd('2027-03-27', '2027-04-01')).toBe('2027-08-22');
        expect(targetExamYmd('2027-03-27', '2028-01-01')).toBe('2027-03-27');
    });

    it('holds real calendar dates in order', () => {
        for (const exam of KNOWN_TUS_EXAMS) expect(exam.ymd).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect([...KNOWN_TUS_EXAMS].sort((a, b) => a.ymd.localeCompare(b.ymd))).toEqual([...KNOWN_TUS_EXAMS]);
    });
});

describe('KNOWN_TUS_EXAMS', () => {
    it('matches the website calendar the ÖSYM watcher keeps current', () => {
        const website = JSON.parse(readFileSync(join(__dirname, '../website/src/data/exams.json'), 'utf8')) as {
            exams: { name: string; examDate: string }[];
        };
        expect(KNOWN_TUS_EXAMS).toEqual(website.exams.map((exam) => ({ ymd: exam.examDate, name: exam.name })));
    });
});
