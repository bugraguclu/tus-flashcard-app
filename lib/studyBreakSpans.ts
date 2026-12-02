/**
 * When a Kronometre session's breaks ("Mola") were taken.
 *
 * A session keeps its total break time and count, and since this file also the spans themselves,
 * so the calendar can tell that a card answered on a break was not part of the stopwatch's study
 * time and count it as a card session instead. A session saved before the spans existed, or
 * entered by hand, has none: its breaks happened at an unknown time inside it.
 *
 * This module imports nothing from the stopwatch so the stopwatch, the store and the calendar can
 * all use it without an import cycle.
 */

export interface StudyBreakSpan {
    startMs: number;
    endMs: number;
}

/** Most spans one session keeps; the same as the most breaks it counts ("Mola Sayısı"). */
export const MAX_BREAK_SPANS = 99;

function isSpan(value: unknown): value is StudyBreakSpan {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const span = value as Record<string, unknown>;
    return Number.isSafeInteger(span.startMs) && Number.isSafeInteger(span.endMs)
        && (span.endMs as number) > (span.startMs as number);
}

/**
 * Whether stored spans are well-formed for a session from `startMs` to `endMs`: whole-millisecond
 * spans that each last some time, lie inside the session, run in order without overlapping and
 * add up to no more than its break time. A backup's spans are checked with this.
 */
export function validBreakSpans(value: unknown, startMs: number, endMs: number, breakMs: number): boolean {
    if (!Array.isArray(value) || value.length > MAX_BREAK_SPANS) return false;
    let previousEnd = startMs;
    let total = 0;
    for (const span of value) {
        if (!isSpan(span) || span.startMs < previousEnd || span.endMs > endMs) return false;
        previousEnd = span.endMs;
        total += span.endMs - span.startMs;
    }
    return total <= breakMs;
}

/**
 * Spans read back from storage (JSON text in the table, an array in a backup or the sync), cut to
 * the session and to its break time. Anything malformed reads as no spans at all, which only
 * means the calendar treats the session as one block, as it did before spans were kept.
 */
export function normalizeBreakSpans(value: unknown, startMs: number, endMs: number, breakMs: number): StudyBreakSpan[] {
    let raw = value;
    if (typeof raw === 'string') {
        if (!raw) return [];
        try {
            raw = JSON.parse(raw);
        } catch {
            return [];
        }
    }
    if (!Array.isArray(raw)) return [];
    const spans = raw
        .filter(isSpan)
        .map((span) => ({ startMs: Math.max(startMs, span.startMs), endMs: Math.min(endMs, span.endMs) }))
        .filter((span) => span.endMs > span.startMs)
        .sort((a, b) => a.startMs - b.startMs);
    const kept: StudyBreakSpan[] = [];
    let total = 0;
    for (const span of spans) {
        const last = kept[kept.length - 1];
        const from = last ? Math.max(span.startMs, last.endMs) : span.startMs;
        if (span.endMs <= from) continue;
        const length = Math.min(span.endMs - from, breakMs - total);
        if (length <= 0) break;
        kept.push({ startMs: from, endMs: from + length });
        total += length;
        if (kept.length >= MAX_BREAK_SPANS) break;
    }
    return kept;
}

/** The text a session's spans are stored as in the `study_sessions` table; empty for none. */
export function serializeBreakSpans(spans: readonly StudyBreakSpan[] | undefined): string {
    return spans && spans.length > 0 ? JSON.stringify(spans.map(({ startMs, endMs }) => ({ startMs, endMs }))) : '';
}

/**
 * The spans an edited session keeps. Moving the start or the end keeps the parts of the breaks
 * that still lie inside it; changing the total break time ("Toplam Mola Süresi") means the learner rewrote the
 * breaks, whose times are then no longer known.
 */
export function editedBreakSpans(
    original: { breakSpans?: readonly StudyBreakSpan[]; breakMs: number },
    edited: { startMs: number; endMs: number; breakMs: number },
): StudyBreakSpan[] {
    if (!original.breakSpans?.length || edited.breakMs !== original.breakMs) return [];
    return normalizeBreakSpans(original.breakSpans, edited.startMs, edited.endMs, edited.breakMs);
}

/**
 * The parts of `[startMs, endMs]` outside the breaks: the time a stopwatch was counting study,
 * during which a card's answer is already part of that study.
 */
export function studySpans(startMs: number, endMs: number, breaks: readonly StudyBreakSpan[] | undefined): StudyBreakSpan[] {
    const spans: StudyBreakSpan[] = [];
    let from = startMs;
    for (const span of breaks ?? []) {
        if (span.endMs <= from || span.startMs >= endMs) continue;
        if (span.startMs > from) spans.push({ startMs: from, endMs: span.startMs });
        from = Math.max(from, span.endMs);
    }
    if (endMs >= from) spans.push({ startMs: from, endMs });
    return spans;
}
