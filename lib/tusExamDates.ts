/**
 * TUS dates the Kronometre's "Hedeflediğiniz TUS" sheet offers, from ÖSYM's published calendar
 * (the same dates as the website's `website/src/data/exams.json`). Add a session here when ÖSYM
 * publishes the next year's calendar.
 */

export interface TusExamDate {
    /** YYYY-MM-DD. */
    ymd: string;
    /** ÖSYM's name for the session. */
    name: string;
}

export const KNOWN_TUS_EXAMS: readonly TusExamDate[] = [
    { ymd: '2027-03-27', name: '2027-TUS 1. Dönem' },
    { ymd: '2027-08-22', name: '2027-TUS 2. Dönem' },
];

/** The known TUS sessions still to come on `todayYmd` (today's included), soonest first. */
export function upcomingTusExams(todayYmd: string, exams: readonly TusExamDate[] = KNOWN_TUS_EXAMS): TusExamDate[] {
    return exams.filter((exam) => exam.ymd >= todayYmd).sort((a, b) => a.ymd.localeCompare(b.ymd));
}

/** The soonest TUS still to come, or null once every known one has passed. */
export function nearestTusExam(todayYmd: string, exams: readonly TusExamDate[] = KNOWN_TUS_EXAMS): TusExamDate | null {
    return upcomingTusExams(todayYmd, exams)[0] ?? null;
}

/**
 * The exam the countdown counts to: the learner's own date while it is still to come, else the
 * soonest known TUS — the nearest one is chosen for them until they pick another, and again once
 * the one they picked has passed.
 */
export function targetExamYmd(chosenYmd: string | null, todayYmd: string, exams: readonly TusExamDate[] = KNOWN_TUS_EXAMS): string | null {
    if (chosenYmd && chosenYmd >= todayYmd) return chosenYmd;
    return nearestTusExam(todayYmd, exams)?.ymd ?? chosenYmd;
}
