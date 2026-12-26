import Constants from 'expo-constants';
import { nextRolloverMs } from './ankiState';
import { getDB } from './db';
import {
    isStudyHabit, parseRatingHistory, RATING_MIN_ANSWERS, RATING_MIN_STUDY_DAYS, ratingRequestAllowed,
    type RatingHistory, type StudyHabit,
} from './ratingPrompt';

/*
 * The rating prompt's memory and its one request. The memory is a row of the settings table that
 * account sync (SYNCED_SETTING_KEYS) and backups (lib/backupSnapshot.ts) do not carry: when this
 * iPhone last asked says nothing about another device, and a restored backup must not turn it back.
 */
export const RATING_HISTORY_KEY = 'app_rating_prompt_v1';

/** Throws when the database cannot be read, so a failed read is never taken for "never asked". */
function readHistory(): RatingHistory | null {
    const row = getDB().getFirstSync<{ value: string }>('SELECT value FROM settings WHERE key = ?', RATING_HISTORY_KEY);
    return parseRatingHistory(row?.value);
}

function writeHistory(history: RatingHistory): void {
    getDB().runSync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', RATING_HISTORY_KEY, JSON.stringify(history));
}

/** Starts counting the learner's habit, once per installation. */
export function startRatingHistory(nowMs: number = Date.now()): void {
    try {
        if (!readHistory()) writeHistory({ since: nowMs, lastRequestedAt: null, lastVersion: null });
    } catch (error) {
        console.warn('[Rating] could not start the history:', error);
    }
}

/**
 * Study days and answers since a moment, counted only as far as the rule needs: one primary-key
 * step per study day and at most RATING_MIN_ANSWERS rows, however long the review log is.
 */
export function readStudyHabit(sinceMs: number, rolloverHour: number): StudyHabit {
    const db = getDB();
    let days = 0;
    let from = sinceMs;
    while (days < RATING_MIN_STUDY_DAYS) {
        const row = db.getFirstSync<{ id: number }>('SELECT id FROM revlog WHERE id >= ? AND ease != 0 ORDER BY id LIMIT 1', from);
        if (!row) break;
        days += 1;
        from = nextRolloverMs(Number(row.id), rolloverHour);
    }
    const answers = db.getFirstSync<{ n: number }>(
        'SELECT COUNT(*) AS n FROM (SELECT 1 FROM revlog WHERE id >= ? AND ease != 0 LIMIT ?)',
        sinceMs, RATING_MIN_ANSWERS,
    )?.n ?? 0;
    return { days, answers };
}

const REACHABILITY_URL = 'https://www.apple.com/library/test/success.html';
const REACHABILITY_TIMEOUT_MS = 3000;

/**
 * Whether Apple can be reached. The prompt cannot send a rating offline, and iOS does not say so, so
 * a request made there would spend this version's only one. This is the page iOS itself checks a
 * Wi-Fi sign-in with; nothing about the learner is sent. It is read only when all else allows a request.
 */
export async function appleReachable(fetchImpl: typeof fetch = fetch): Promise<boolean> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REACHABILITY_TIMEOUT_MS);
    try {
        const response = await fetchImpl(REACHABILITY_URL, { cache: 'no-store', credentials: 'omit', signal: controller.signal });
        return response.ok && (await response.text()).includes('Success');
    } catch {
        return false;
    } finally {
        clearTimeout(timer);
    }
}

interface StoreReviewApi {
    isAvailableAsync(): Promise<boolean>;
    requestReview(): Promise<void>;
}

interface RatingRequest {
    rolloverHour: number;
    /** Whether the finished screen is still in front, with nothing opened over it. */
    stillCalm: () => boolean;
    version?: string | null;
    nowMs?: number;
    loadStoreReview?: () => Promise<StoreReviewApi>;
    reachable?: () => Promise<boolean>;
}

/**
 * Asks iOS for its rating prompt when the rules allow it, and says whether it asked. Anything that
 * fails (no native module in an older build, TestFlight, no connection, a database error) means no
 * request; study never notices.
 */
export async function requestRatingIfDue({
    rolloverHour, stillCalm, version = Constants.expoConfig?.version, nowMs = Date.now(),
    // Loaded late: the import throws in a build made before the module was added.
    loadStoreReview = () => import('expo-store-review'),
    reachable = appleReachable,
}: RatingRequest): Promise<boolean> {
    try {
        const history = readHistory();
        if (!history || !version || !ratingRequestAllowed(history, version, nowMs)) return false;
        if (!isStudyHabit(readStudyHabit(history.since, rolloverHour))) return false;
        const storeReview = await loadStoreReview();
        if (!(await storeReview.isAvailableAsync()) || !(await reachable()) || !stillCalm()) return false;
        // Recorded first: a request that cannot be remembered would be repeated after every session.
        writeHistory({ ...history, lastRequestedAt: nowMs, lastVersion: version });
        await storeReview.requestReview();
        return true;
    } catch (error) {
        console.warn('[Rating] no request made:', error);
        return false;
    }
}
