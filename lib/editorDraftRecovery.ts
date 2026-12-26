/**
 * The note being written, kept outside the screen while it is unsaved. iOS ends an app it has in
 * the background whenever it needs the memory: a learner who went to a PDF for the next option
 * came back to an empty form. The editor stores its draft here as it is typed and takes it back
 * the next time it opens; saving the note or choosing to discard it removes the draft.
 */

export interface RecoverableDraft {
    fields: string[];
    tags: string[];
    deckId: number | null;
    cardTypeId: number;
    /** What the screen held before anything was typed: an edited note that has changed since is not overwritten. */
    baseline: string;
}

/** Where the drafts are kept; tests hand in their own. */
export interface DraftStore {
    read(): string | null;
    write(value: string): void;
}

/** The Add screen's draft; an edited note's draft belongs to its card. */
export const NEW_NOTE_SLOT = 'new';
export const cardSlot = (cardId: number) => `card:${cardId}`;

/** Drafts are left behind only by an app that was ended, so a few cover every case. */
const MAX_DRAFTS = 4;
/** A field this long is not worth writing on every pause in typing. */
const MAX_STORED_CHARS = 1_000_000;

type Entry = RecoverableDraft & { slot: string };

function isEntry(value: unknown): value is Entry {
    const entry = value as Partial<Entry> | null;
    return Boolean(entry) && typeof entry === 'object' && typeof entry!.slot === 'string' && typeof entry!.cardTypeId === 'number'
        && typeof entry!.baseline === 'string'
        && (entry!.deckId === null || typeof entry!.deckId === 'number')
        && Array.isArray(entry!.fields) && entry!.fields.every((field) => typeof field === 'string')
        && Array.isArray(entry!.tags) && entry!.tags.every((tag) => typeof tag === 'string');
}

function readEntries(store: DraftStore): Entry[] {
    try {
        const parsed: unknown = JSON.parse(store.read() || '[]');
        return Array.isArray(parsed) ? parsed.filter(isEntry) : [];
    } catch {
        return [];
    }
}

/** Keeps `draft` for `slot`, or forgets that slot's draft when there is nothing unsaved. */
export function storeDraft(store: DraftStore, slot: string, draft: RecoverableDraft | null): void {
    const entries = readEntries(store);
    const others = entries.filter((entry) => entry.slot !== slot);
    if (!draft) {
        if (others.length !== entries.length) store.write(JSON.stringify(others));
        return;
    }
    const { fields, tags, deckId, cardTypeId, baseline } = draft;
    const value = JSON.stringify([{ slot, fields, tags, deckId, cardTypeId, baseline }, ...others].slice(0, MAX_DRAFTS));
    if (value.length <= MAX_STORED_CHARS) store.write(value);
}

/** The draft an ended visit left for `slot`; null when there is none, or it was typed over other text. */
export function recoverDraft(store: DraftStore, slot: string, baseline: string): RecoverableDraft | null {
    const entry = readEntries(store).find((candidate) => candidate.slot === slot);
    if (!entry || (slot !== NEW_NOTE_SLOT && entry.baseline !== baseline)) return null;
    const { fields, tags, deckId, cardTypeId } = entry;
    return { fields, tags, deckId, cardTypeId, baseline: entry.baseline };
}

/** A draft's fields on a note type with `count` of them; text with no field left goes to the last one. */
export function fitDraftFields(fields: readonly string[], count: number): string[] {
    const fitted = Array.from({ length: count }, (_, index) => fields[index] ?? '');
    const rest = fields.slice(count).filter((field) => field.trim() !== '');
    if (count > 0 && rest.length > 0) fitted[count - 1] = [fitted[count - 1], ...rest].filter(Boolean).join('<br>');
    return fitted;
}
