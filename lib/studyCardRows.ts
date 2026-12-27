import { getDB } from './db';
import { getSubjectIdSet, resolveSubjectDeckId } from './subjects';
import type { CardState, AppSettings, StudyCard } from './types';
import type { AnkiCard, Note, NoteType } from './models';
import { ankiCardToCardState, legacyCardIdFromAnkiCardId } from './ankiState';
import { readReviewLogs, withFsrsInputs, type ReviewLogs } from './fsrsCardInputs';
import { MARKED_TAG } from './noteManager';
import { isStatusTag } from './noteTags';
import { getDeck, getDeckByName, getDeckConfigForDeck } from './deckManager';
import { resolveSettingsFromConfig } from './settingsResolver';
import { isCatalogNote, isCatalogStudyAvailable } from './catalogProtection';
import { buildFilteredSearchClause, escapeLikePattern } from './studySearchSql';
import { reservedFilteredCardIds } from './filteredDeckMembership';
import { CATALOG_PACK_ID } from './catalogRows';

/**
 * Loading study cards: the queue rows read from the collection, the note payload each row
 * carries, and the StudyCard objects the reviewer and the browser work with.
 */

export interface QueueCardRow {
    cardId: number;
    noteId: number;
    deckId: number;
    ord: number;
    type: number;
    queue: number;
    due: number;
    ivl: number;
    factor: number;
    reps: number;
    lapses: number;
    left: number;
    flags: number;
    cardData: string | null;
    noteData: string;
    noteTypeData: string | null;
}

const SPECIAL_TEMPLATE_FIELDS = new Set(['FrontSide', 'Tags', 'Type', 'Deck', 'Card']);

function buildNoteTypeFieldMap(note: Note, noteType: NoteType | null): Map<string, string> {
    const fieldMap = new Map<string, string>();
    if (!noteType) return fieldMap;

    noteType.fields.forEach((field, index) => {
        fieldMap.set(field.name, note.fields[index] ?? '');
    });

    return fieldMap;
}

/**
 * Extract field name references from an Anki template string.
 *
 * Anki's template syntax (mustache-like):
 *   {{FieldName}}                — simple replacement
 *   {{#FieldName}} ... {{/FieldName}}  — conditional block
 *   {{^FieldName}} ... {{/FieldName}}  — negated conditional
 *   {{filter:FieldName}}         — filtered replacement (hint:, text:, cloze:, type:, tts:, etc.)
 *   {{filter1:filter2:FieldName}} — chained filters
 *
 * Anki source (template.rs classify_handle + ParsedNode::Replacement):
 *   1. Strip optional block marker (#, ^, /)
 *   2. Split on ':' — the LAST segment is the field name, preceding segments are filters
 *   3. Trim whitespace (Anki allows "{{ Front }}")
 *   4. Field names may contain any character except { and }
 *
 * Special pseudo-fields (FrontSide, Tags, Type, Deck, Card) are excluded
 * because they are not real note fields — Anki fills them dynamically.
 */
function extractTemplateFieldRefs(template: string): string[] {
    const seen = new Set<string>();
    const refs: string[] = [];
    // Match everything between {{ and }}, including unicode, spaces, and filter chains.
    const regex = /\{\{([^{}]+?)\}\}/g;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(template)) !== null) {
        let content = match[1].trim();
        if (!content) continue;

        // Strip optional block marker: # (conditional), ^ (negated), / (close)
        if (content[0] === '#' || content[0] === '^' || content[0] === '/') {
            content = content.slice(1).trim();
        }

        // Anki splits on ':' and takes the LAST segment as the field name.
        // Preceding segments are filters (cloze, type, hint, text, furigana, tts, etc.)
        const colonIdx = content.lastIndexOf(':');
        const fieldName = colonIdx >= 0 ? content.slice(colonIdx + 1).trim() : content;

        if (!fieldName) continue;
        if (SPECIAL_TEMPLATE_FIELDS.has(fieldName)) continue;
        if (seen.has(fieldName)) continue;
        seen.add(fieldName);
        refs.push(fieldName);
    }

    return refs;
}

function firstNonEmptyFieldName(fieldNames: string[], fieldMap: Map<string, string>): string | null {
    for (const name of fieldNames) {
        const value = fieldMap.get(name);
        if (value && value.trim().length > 0) {
            return name;
        }
    }
    return null;
}

export function parseNotePayload(note: Note, noteType: NoteType | null): { subject: string; topic: string; question: string; answer: string } {
    const knownSubjects = getSubjectIdSet();
    const subjectFromTag = note.tags.find((tag) => knownSubjects.has(tag));
    // Bundled BKA notes keep their source tags byte-for-byte. Curated navigation lives in
    // separate catalog metadata, so prefer it instead of guessing a course/topic from tags.
    const subject = note.catalogSubject || subjectFromTag || 'custom';

    if (!noteType) {
        const question = note.fields[0] ?? note.sfld ?? '';
        const answer = note.fields[1] ?? '';
        const topicFromTag = note.tags.find((tag) => tag !== subject && !tag.includes('::') && !isStatusTag(tag));
        const topic = note.catalogTopic || note.fields[2] || topicFromTag || 'General';
        return { subject, topic, question, answer };
    }

    const fieldMap = buildNoteTypeFieldMap(note, noteType);
    const orderedFieldNames = noteType.fields.map((field) => field.name);
    const primaryTemplate = noteType.templates[0];

    const questionRefs = extractTemplateFieldRefs(primaryTemplate?.qfmt ?? '');
    const answerRefs = extractTemplateFieldRefs(primaryTemplate?.afmt ?? '');

    const questionFieldName = firstNonEmptyFieldName(
        [...questionRefs, ...orderedFieldNames],
        fieldMap,
    );
    const question = questionFieldName
        ? (fieldMap.get(questionFieldName) ?? '')
        : (note.sfld || note.fields[0] || '');

    let answerFieldName = firstNonEmptyFieldName(
        [
            ...answerRefs.filter((name) => name !== questionFieldName),
            ...orderedFieldNames.filter((name) => name !== questionFieldName),
        ],
        fieldMap,
    );

    if (!answerFieldName) {
        answerFieldName = firstNonEmptyFieldName([...answerRefs, ...orderedFieldNames], fieldMap);
    }

    const answer = answerFieldName
        ? (fieldMap.get(answerFieldName) ?? '')
        : (note.fields[1] || '');

    // Topic: first remaining non-empty field (after question & answer), else a tag, else 'General'.
    const topicFieldName = firstNonEmptyFieldName(
        orderedFieldNames.filter((name) => name !== questionFieldName && name !== answerFieldName),
        fieldMap,
    );
    const topicFromField = topicFieldName != null ? (fieldMap.get(topicFieldName) ?? '') : '';
    const topicFromTag = note.tags.find((tag) => tag !== subject && !tag.includes('::') && !isStatusTag(tag));
    const topic = note.catalogTopic || topicFromField || topicFromTag || 'General';

    return { subject, topic, question, answer };
}

/**
 * Build a SQL WHERE fragment for subject/topic/deck scope filtering.
 * Returns { sql, params } where sql is either empty string or " AND (...)" —
 * always safe to append directly after another WHERE predicate.
 */
export function buildScopeClause(
    selectedSubject?: string | null,
    selectedTopic?: string | null,
    selectedDeckName?: string | null,
    excludeReservations: boolean = true,
): { sql: string; params: Array<string | number> } {
    const clauses: string[] = [];
    const params: Array<string | number> = [];
    // Ordinary study excludes fixed filtered reservations. Browser searches keep their own scope.
    // A build has no size limit, so the ids travel as one JSON parameter: one `?` per card would
    // break past SQLite's 32,766 bound variables.
    const reserved = excludeReservations ? reservedFilteredCardIds() : [];
    if (reserved.length) {
        clauses.push('c.id NOT IN (SELECT value FROM json_each(?))');
        params.push(JSON.stringify(reserved));
    }


    if (selectedDeckName) {
        const selectedDeck = getDeckByName(selectedDeckName);
        if (selectedDeck?.isFiltered && selectedDeck.searchQuery) {
            const filtered = buildFilteredSearchClause(selectedDeck.searchQuery);
            clauses.push(...filtered.clauses);
            params.push(...filtered.params);
        } else {
            // Exact, case-sensitive subtree match: LIKE folds ASCII case, so "Bio" would also
            // have taken a legacy "bio::Cells" subtree.
            clauses.push('(d.name = ? OR instr(d.name, ?) = 1)');
            params.push(selectedDeckName, `${selectedDeckName}::`);
        }
    } else {
        if (selectedSubject) {
            const homeDeckId = resolveSubjectDeckId(selectedSubject);
            const homeDeck = homeDeckId === 1 ? null : getDeck(homeDeckId);
            if (homeDeck) {
                // Courses own a physical deck. Scope by that deck tree so imported Anki tags stay
                // unchanged instead of injecting an app-only subject tag into every note.
                clauses.push('(c.deckId = ? OR instr(d.name, ?) = 1)');
                params.push(homeDeckId, `${homeDeck.name}::`);
            } else {
                // Legacy/unknown subjects fall back to a whole-tag match.
                clauses.push("(' ' || TRIM(n.tags) || ' ') LIKE ? ESCAPE '\\'");
                params.push(`% ${escapeLikePattern(selectedSubject)} %`);
            }
        }

        if (selectedTopic) {
            // A topic is stored two ways: as a whole tag with spaces dashed ("Hata-Ayıklama")
            // and verbatim as a note field, which appears JSON-quoted inside n.data. Substring
            // matching the raw topic against n.data would also hit question/answer TEXT (topic
            // "random" matching every card that merely mentions random), so require either the
            // whole tag or the exact quoted field value.
            const topicTag = selectedTopic.replace(/\s+/g, '-');
            clauses.push("((' ' || TRIM(n.tags) || ' ') LIKE ? ESCAPE '\\' OR n.data LIKE ? ESCAPE '\\')");
            params.push(
                `% ${escapeLikePattern(topicTag)} %`,
                `%${escapeLikePattern(JSON.stringify(selectedTopic))}%`,
            );
        }
    }

    return {
        sql: clauses.length > 0 ? ` AND ${clauses.join(' AND ')}` : '',
        params,
    };
}

export function loadRowsByQueue(
    queueSql: string,
    queueParams: Array<string | number>,
    selectedSubject?: string | null,
    selectedTopic?: string | null,
    selectedDeckName?: string | null,
    orderBy: string = 'c.id ASC',
    includeCardBlob: boolean = true,
    limit?: number,
    excludeReservations: boolean = true,
): QueueCardRow[] {
    const db = getDB();
    const scope = buildScopeClause(selectedSubject, selectedTopic, selectedDeckName, excludeReservations);
    const cardDataSelect = includeCardBlob ? 'c.data' : 'NULL';
    const hasLimit = Number.isFinite(limit) && (limit as number) > 0;
    const limitSql = hasLimit ? ' LIMIT ?' : '';
    const limitParams: number[] = hasLimit ? [Math.floor(limit as number)] : [];

    return db.getAllSync<QueueCardRow>(
        `SELECT
            c.id AS cardId,
            c.noteId AS noteId,
            c.deckId AS deckId,
            c.ord AS ord,
            c.type AS type,
            c.queue AS queue,
            c.due AS due,
            c.ivl AS ivl,
            c.factor AS factor,
            c.reps AS reps,
            c.lapses AS lapses,
            c."left" AS "left",
            c.flags AS flags,
            ${cardDataSelect} AS cardData,
            n.data AS noteData,
            NULL AS noteTypeData
         FROM anki_cards c
         JOIN notes n ON n.id = c.noteId
         JOIN note_types nt ON nt.id = n.noteTypeId
         JOIN decks d ON d.id = c.deckId
         WHERE ${queueSql}${scope.sql}
         ORDER BY ${orderBy}${limitSql}`,
        ...queueParams,
        ...scope.params,
        ...limitParams,
    );
}

/** Gather scheduler keys across the review backlog without loading fields or templates. */
export function loadReviewCandidates(
    baseSettings: AppSettings,
    nowMs: number,
    today: number,
    selectedSubject?: string | null,
    selectedTopic?: string | null,
    selectedDeckName?: string | null,
    settingsCache: Map<number, AppSettings> = new Map(),
): StudyCard[] {
    const scope = buildScopeClause(selectedSubject, selectedTopic, selectedDeckName);
    const catalogAllowed = isCatalogStudyAvailable();
    const rows = getDB().getAllSync<{ data: string }>(
        `SELECT c.data FROM anki_cards c
         JOIN notes n ON n.id = c.noteId
         JOIN note_types nt ON nt.id = n.noteTypeId
         JOIN decks d ON d.id = c.deckId
         WHERE c.queue = 2 AND c.due <= ?${scope.sql}
         ${catalogAllowed ? '' : "AND COALESCE(json_extract(n.data, '$.catalogPack'), '') != ?"}`,
        today, ...scope.params, ...(catalogAllowed ? [] : [CATALOG_PACK_ID]),
    );
    const candidates = rows.flatMap((row) => {
        try {
            const card = JSON.parse(row.data) as AnkiCard;
            return [{ card, settings: resolveSettingsForDeck(card.odid || card.deckId, baseSettings, settingsCache) }];
        } catch (error) {
            console.warn('[StudyRepo] Skipping corrupt review candidate:', error);
            return [];
        }
    });
    const reviewLogs = readReviewLogs(candidates);
    return candidates.flatMap(({ card, settings }): StudyCard[] => {
        try {
            return [{
                cardId: card.id, legacyCardId: legacyCardIdFromAnkiCardId(card.id),
                noteId: card.noteId, deckId: card.deckId, templateOrd: card.ord,
                subject: '', topic: '', question: '', answer: '', noteMarked: false,
                state: withFsrsInputs(ankiCardToCardState(card, settings, nowMs), card, settings, nowMs, reviewLogs(card.id)),
            }];
        } catch (error) {
            console.warn('[StudyRepo] Skipping corrupt review candidate:', error);
            return [];
        }
    });
}

/**
 * Count cards matching a queue predicate + scope filters.
 * JOINs the same 4 tables as loadRowsByQueue so that a card missing
 * its note_type row is excluded from both the count and the load —
 * preventing "N cards available" when only N-1 can actually render.
 */
export function countRowsByQueue(
    queueSql: string,
    queueParams: Array<string | number>,
    selectedSubject?: string | null,
    selectedTopic?: string | null,
    selectedDeckName?: string | null,
): number {
    const db = getDB();
    const scope = buildScopeClause(selectedSubject, selectedTopic, selectedDeckName);

    const row = db.getFirstSync<{ cnt: number }>(
        `SELECT COUNT(*) as cnt
         FROM anki_cards c
         JOIN notes n ON n.id = c.noteId
         JOIN note_types nt ON nt.id = n.noteTypeId
         JOIN decks d ON d.id = c.deckId
         WHERE ${queueSql}${scope.sql}`,
        ...queueParams,
        ...scope.params,
    );

    return row?.cnt ?? 0;
}

/** `countRowsByQueue`, split by the deck each card sits in. */
export function countRowsByDeck(
    queueSql: string,
    queueParams: Array<string | number>,
    selectedSubject?: string | null,
    selectedTopic?: string | null,
    selectedDeckName?: string | null,
): Map<number, number> {
    const scope = buildScopeClause(selectedSubject, selectedTopic, selectedDeckName);
    const rows = getDB().getAllSync<{ deckId: number; cnt: number }>(
        `SELECT c.deckId AS deckId, COUNT(*) AS cnt
         FROM anki_cards c
         JOIN notes n ON n.id = c.noteId
         JOIN note_types nt ON nt.id = n.noteTypeId
         JOIN decks d ON d.id = c.deckId
         WHERE ${queueSql}${scope.sql}
         GROUP BY c.deckId`,
        ...queueParams,
        ...scope.params,
    );
    return new Map(rows.map((row) => [Number(row.deckId), Number(row.cnt)]));
}

function makeShallowCardFromRow(row: QueueCardRow, nowMs: number): AnkiCard {
    return {
        id: row.cardId,
        noteId: row.noteId,
        deckId: row.deckId,
        ord: row.ord,
        mod: Math.floor(nowMs / 1000),
        usn: -1,
        type: row.type as AnkiCard['type'],
        queue: row.queue as AnkiCard['queue'],
        due: row.due,
        ivl: row.ivl,
        factor: row.factor,
        reps: row.reps,
        lapses: row.lapses,
        left: row.left || 0,
        odue: 0,
        odid: 0,
        flags: row.flags as AnkiCard['flags'],
        lastReview: 0,
    };
}

export function loadNextLearningDue(
    nowMs: number,
    selectedSubject?: string | null,
    selectedTopic?: string | null,
    selectedDeckName?: string | null,
): number | null {
    const db = getDB();
    const scope = buildScopeClause(selectedSubject, selectedTopic, selectedDeckName);

    const row = db.getFirstSync<{ nextDue: number | null }>(
        `SELECT MIN(c.due) AS nextDue
         FROM anki_cards c
         JOIN notes n ON n.id = c.noteId
         JOIN decks d ON d.id = c.deckId
         WHERE c.queue = 1 AND c.due > ?${scope.sql}`,
        nowMs,
        ...scope.params,
    );

    return row?.nextDue ?? null;
}

/**
 * The deck whose preset a card answers to. A card an imported filtered deck holds physically sits in
 * that deck with its home in `odid`; the answer, its scheduling and its state all read the home
 * deck, so the reviewer's button labels, timer, autoplay and Auto Advance must too.
 */
export function studyCardHomeDeckId(card: Pick<StudyCard, 'deckId' | 'rawCard'>): number {
    return card.rawCard?.odid || card.deckId;
}

export function resolveSettingsForDeck(deckId: number, base: AppSettings, cache?: Map<number, AppSettings>): AppSettings {
    if (cache?.has(deckId)) {
        return cache.get(deckId)!;
    }

    // Today-only limits are stamped with the study day, so they must be read with the
    // collection's own rollover hour rather than the 4 AM default.
    const config = getDeckConfigForDeck(deckId, base.dayRolloverHour);
    const resolved = resolveSettingsFromConfig(config, base);
    // Anki's `effective_desired_retention`: the deck's own target wins over its preset's.
    const deckRetention = getDeck(deckId)?.desiredRetention;
    const effective = typeof deckRetention === 'number' && Number.isFinite(deckRetention)
        ? { ...resolved, desiredRetention: deckRetention }
        : resolved;

    cache?.set(deckId, effective);
    return effective;
}

export function makeStudyCard(
    card: AnkiCard,
    note: Note,
    noteType: NoteType | null,
    settings: AppSettings,
    nowMs: number,
    includeRawCard: boolean,
    stateOverride?: CardState,
    includeRawNote: boolean = false,
    reviewLogs?: ReviewLogs,
): StudyCard {
    const payload = parseNotePayload(note, noteType);

    return {
        cardId: card.id,
        legacyCardId: legacyCardIdFromAnkiCardId(card.id),
        noteId: card.noteId,
        deckId: card.deckId,
        subject: payload.subject,
        topic: payload.topic,
        question: payload.question,
        answer: payload.answer,
        // Tags compare case-insensitively in Anki, so an imported "Marked" is the mark too.
        noteMarked: note.tags.some((tag) => tag.toLowerCase() === MARKED_TAG),
        templateOrd: card.ord,
        // TODO(boundary): remove CardState materialization from queue path once scheduler works directly on AnkiCard.
        state: stateOverride ?? withFsrsInputs(ankiCardToCardState(card, settings, nowMs), card, settings, nowMs, reviewLogs?.(card.id)),
        rawCard: includeRawCard ? card : undefined,
        rawNote: includeRawNote ? note : undefined,
    };
}

export function toStudyCards(
    rows: QueueCardRow[],
    baseSettings: AppSettings,
    nowMs: number,
    options: { includeRawCard?: boolean; includeRawNote?: boolean; settingsCache?: Map<number, AppSettings> } = {},
): StudyCard[] {
    const settingsCache = options.settingsCache ?? new Map<number, AppSettings>();
    const catalogUnlocked = isCatalogStudyAvailable();
    const noteCache = new Map<number, Note>();
    const noteTypeCache = new Map<number, NoteType | null>();

    const settingsForRow = (row: QueueCardRow) => resolveSettingsForDeck(row.deckId, baseSettings, settingsCache);
    // Parse the full card blob for learning queues (left/decode needed), under FSRS (the
    // memory state and last review time live in it, and the answer buttons read them), or
    // when the caller explicitly needs a full raw card object.
    const needsFullCard = (row: QueueCardRow) => Boolean(row.cardData) || options.includeRawCard
        || settingsForRow(row).fsrsEnabled === true
        || row.queue === 1
        || row.queue === 3
        || row.type === 1
        || row.type === 3;
    const cardData = readCardData(rows.filter((row) => !row.cardData && needsFullCard(row)).map((row) => row.cardId));

    const loaded = rows.flatMap((row) => {
        try {
            let note = noteCache.get(row.noteId);
            if (!note) {
                note = JSON.parse(row.noteData) as Note;
                noteCache.set(row.noteId, note);
            }
            // Fail closed for stale/deep-linked rows while entitlement reconciliation removes
            // the physical catalog. No reviewer/browser path may materialize the paid fields.
            if (!catalogUnlocked && isCatalogNote(note)) return [];
            let noteType = noteTypeCache.get(note.noteTypeId);
            if (noteType === undefined) {
                const rawType = row.noteTypeData ?? getDB().getFirstSync<{ data: string }>('SELECT data FROM note_types WHERE id = ?', note.noteTypeId)?.data;
                noteType = rawType ? JSON.parse(rawType) as NoteType : null;
                noteTypeCache.set(note.noteTypeId, noteType);
            }

            const stored = row.cardData ?? cardData.get(row.cardId);
            const card = stored && needsFullCard(row) ? JSON.parse(stored) as AnkiCard : makeShallowCardFromRow(row, nowMs);
            const settings = card.odid ? resolveSettingsForDeck(card.odid, baseSettings, settingsCache) : settingsForRow(row);
            return [{ card, note, noteType, settings }];
        } catch (e) {
            console.warn('[StudyRepo] Skipping corrupt row:', row.cardId, e);
            return [];
        }
    });

    const reviewLogs = readReviewLogs(loaded);
    return loaded.flatMap(({ card, note, noteType, settings }) => {
        try {
            return [makeStudyCard(
                card, note, noteType, settings, nowMs,
                Boolean(options.includeRawCard), undefined, Boolean(options.includeRawNote), reviewLogs,
            )];
        } catch (e) {
            console.warn('[StudyRepo] Skipping corrupt row:', card.id, e);
            return [];
        }
    });
}

/** Cards read in one query, well under SQLite's limit on bound values. */
const CARD_BATCH = 500;

/** The stored JSON of many cards at once; a queue used to ask for each of its cards separately. */
function readCardData(cardIds: number[]): Map<number, string> {
    const data = new Map<number, string>();
    for (let start = 0; start < cardIds.length; start += CARD_BATCH) {
        const batch = cardIds.slice(start, start + CARD_BATCH);
        const rows = getDB().getAllSync<{ id: number; data: string }>(
            `SELECT id, data FROM anki_cards WHERE id IN (${batch.map(() => '?').join(', ')})`,
            ...batch,
        );
        for (const row of rows) data.set(row.id, row.data);
    }
    return data;
}
