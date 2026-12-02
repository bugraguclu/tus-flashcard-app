/**
 * What a study session was spent on ("Tür"): the built-in kinds and the learner's own ones.
 *
 * A learner's own kind is stored inside the kind itself as `custom:<name>`, so sessions and plans
 * keep their type with no new column, and a build that predates them reads it as a pass. The
 * names the pickers offer are kept in the stopwatch preferences (`customKinds`).
 *
 * Import-free on purpose: `stopwatch.ts` re-exports it.
 */

/**
 * `pass` is a pass through the subject ("N. Tekrar") and keeps its number in the session's `pass`;
 * the others are the kinds of TUS study that are not a pass: past TUS questions, past YDUS
 * questions, question practice, a prep course, a video lesson and a mock exam. Ids are stored in
 * sessions and plans: add new ones, never rename one (a build that predates an id reads it as a pass).
 */
export type BuiltinStudyKind = 'pass' | 'pastQuestions' | 'pastYdusQuestions' | 'questions' | 'course' | 'video' | 'mockExam';
/** A kind the learner named in a "Tür" list's ＋. */
export type CustomStudyKind = `custom:${string}`;
export type StudyKind = BuiltinStudyKind | CustomStudyKind;

/** Every built-in kind, in the order the type pickers list them. */
export const STUDY_KINDS: readonly BuiltinStudyKind[] = ['pass', 'pastQuestions', 'pastYdusQuestions', 'questions', 'course', 'video', 'mockExam'];

const CUSTOM_PREFIX = 'custom:';
/** Longest name of a learner's own kind; it has to fit on a chip and a session card. */
export const MAX_CUSTOM_KIND_LENGTH = 32;
/** Most own kinds the pickers keep. */
export const MAX_CUSTOM_KINDS = 20;

/** A learner's own kind for `name` (spaces tidied), or null when the name is empty or too long. */
export function customStudyKind(name: unknown): CustomStudyKind | null {
    if (typeof name !== 'string') return null;
    const tidy = name.replace(/\s+/g, ' ').trim();
    if (tidy.length === 0 || tidy.length > MAX_CUSTOM_KIND_LENGTH) return null;
    return `${CUSTOM_PREFIX}${tidy}`;
}

/** The name of a learner's own kind, or null for a built-in one. */
export function customKindName(kind: StudyKind): string | null {
    return kind.startsWith(CUSTOM_PREFIX) ? kind.slice(CUSTOM_PREFIX.length) : null;
}

export function isStudyKind(value: unknown): value is StudyKind {
    if (typeof value !== 'string') return false;
    if ((STUDY_KINDS as readonly string[]).includes(value)) return true;
    return value.startsWith(CUSTOM_PREFIX) && customStudyKind(value.slice(CUSTOM_PREFIX.length)) === value;
}

/** A stored kind, or `pass` for a session saved before kinds existed. */
export function normalizeStudyKind(value: unknown): StudyKind {
    return isStudyKind(value) ? value : 'pass';
}

/** Where a kind sorts in lists: the built-in order, then own kinds. */
export function studyKindOrder(kind: StudyKind): number {
    const index = (STUDY_KINDS as readonly string[]).indexOf(kind);
    return index < 0 ? STUDY_KINDS.length : index;
}

/** Stored own kinds, valid and each once (case-insensitively), oldest first. */
export function normalizeCustomKinds(value: unknown): CustomStudyKind[] {
    if (!Array.isArray(value)) return [];
    const seen = new Set<string>();
    const kinds: CustomStudyKind[] = [];
    for (const item of value) {
        if (!isStudyKind(item)) continue;
        const name = customKindName(item);
        if (name === null) continue;
        const key = name.toLocaleLowerCase('tr');
        if (seen.has(key)) continue;
        seen.add(key);
        kinds.push(item as CustomStudyKind);
        if (kinds.length >= MAX_CUSTOM_KINDS) break;
    }
    return kinds;
}

/**
 * The list with `name` added, and the kind it stands for. A name already on the list (in any
 * case) gives back that kind instead of a second one.
 */
export function addCustomKind(kinds: readonly CustomStudyKind[], name: string): { kinds: CustomStudyKind[]; kind: CustomStudyKind } | null {
    const kind = customStudyKind(name);
    if (!kind) return null;
    const key = customKindName(kind)!.toLocaleLowerCase('tr');
    const existing = kinds.find((item) => customKindName(item)!.toLocaleLowerCase('tr') === key);
    if (existing) return { kinds: [...kinds], kind: existing };
    if (kinds.length >= MAX_CUSTOM_KINDS) return null;
    return { kinds: [...kinds, kind], kind };
}
