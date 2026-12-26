import { normalizeBackupPolicy } from './backupPolicy';
import { stableSnapshot } from './dirtyState';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
    CardState,
    SessionStats,
    AppSettings,
    Card,
} from './types';
import { todayLocalYMD } from './scheduler';
import { flushDatabaseWrites, getDB } from './db';
import { getDbSetting, setDbSetting } from './dbSettings';
import { getDeckConfig, saveDeckConfig } from './deckPresets';
import { normalizeAudioPlaybackRate, resolveSettingsFromConfig } from './settingsResolver';
import { normalizeReviewerToolbarPosition } from './reviewerPresentation';
import { normalizeStudyNotificationThreshold } from './studyNotificationPolicy';
import { normalizeTextSizeLevel } from './textScale';
import { normalizeAccentColor } from './accentTheme';
import {
    DEFAULT_ANSWER_TAP_ACTIONS,
    DEFAULT_QUESTION_TAP_ACTIONS,
    normalizeReviewTapActions,
    normalizeSwipeSensitivity,
} from './reviewerTouchControls';
import { DEFAULT_SETTINGS } from './settingsDefaults';
import {
    boundedNumber,
    normalizeKeyBindings,
    normalizeLanguage,
    normalizeQueueOrder,
    normalizeReviewSwipeAction,
    normalizeThemeMode,
    validateSettings,
} from './settingsValidation';
export { DEFAULT_KEY_BINDINGS, DEFAULT_SETTINGS } from './settingsDefaults';
export { validateSettings } from './settingsValidation';


/**
 * App settings and session statistics: their defaults, loading, validation and saving, and the
 * one-time migrations from the AsyncStorage era.
 */

export const KEYS = {
    CARD_STATES: 'tus_card_states_v2',
    CUSTOM_CARDS: 'tus_custom_cards_v2',
    SESSION_STATS: 'tus_stats_v2', // legacy AsyncStorage key (migration source only)
    SETTINGS: 'tus_settings_v2', // legacy AsyncStorage key (migration source only)
};

const DB_SETTINGS_KEYS = {
    APP_SETTINGS_META: 'tus_app_settings_meta_v1',
    LEGACY_SETTINGS_MIGRATED: 'tus_legacy_settings_migrated_v1',
    LEGACY_SESSION_STATS_MIGRATED: 'tus_legacy_session_stats_migrated_v1',
};

/** Where the app-wide settings are stored; absent until something saves them. */
export const APP_SETTINGS_META_KEY = DB_SETTINGS_KEYS.APP_SETTINGS_META;

let legacySessionStatsMigrationPromise: Promise<void> | null = null;
let settingsWriteGeneration = 0;

// Legacy per-card state keys used by old builds.
const CARD_STATE_PREFIX = 'tus_cs:';

// --- Legacy Card States (AsyncStorage migration source only) ---
export async function loadCardStates(): Promise<Record<string, CardState>> {
    try {
        const allKeys = await AsyncStorage.getAllKeys();
        const perCardKeys = allKeys.filter((k: string) => k.startsWith(CARD_STATE_PREFIX));

        const blobData = await AsyncStorage.getItem(KEYS.CARD_STATES);
        const states: Record<string, CardState> = blobData ? JSON.parse(blobData) : {};

        if (perCardKeys.length > 0) {
            const pairs = await AsyncStorage.multiGet(perCardKeys);
            for (const [key, value] of pairs) {
                if (!value) continue;
                const id = key.replace(CARD_STATE_PREFIX, '');
                states[id] = JSON.parse(value);
            }
        }

        return states;
    } catch (e) {
        console.warn('[Storage] loadCardStates failed:', e);
        return {};
    }
}

export async function clearLegacyCardStates(): Promise<void> {
    const allKeys = await AsyncStorage.getAllKeys();
    const perCardKeys = allKeys.filter((k: string) => k.startsWith(CARD_STATE_PREFIX));
    const keys = [KEYS.CARD_STATES, ...perCardKeys];
    if (keys.length > 0) {
        await AsyncStorage.multiRemove(keys);
    }
}

// --- Legacy Settings (AsyncStorage -> SQLite one-shot migration) ---
export async function migrateLegacySettingsIfNeeded(): Promise<{ migrated: boolean }> {
    if (getDbSetting(DB_SETTINGS_KEYS.LEGACY_SETTINGS_MIGRATED) === 'true') {
        return { migrated: false };
    }

    let migrated = false;

    try {
        const legacyRaw = await AsyncStorage.getItem(KEYS.SETTINGS);
        if (legacyRaw) {
            const parsed = validateSettings(JSON.parse(legacyRaw) as Record<string, unknown>);
            saveSettings(parsed);
            migrated = true;
        }
    } catch (error) {
        console.warn('[Storage] Legacy settings migration failed:', error);
    }

    await AsyncStorage.removeItem(KEYS.SETTINGS);
    setDbSetting(DB_SETTINGS_KEYS.LEGACY_SETTINGS_MIGRATED, 'true');

    return { migrated };
}

// --- Legacy Custom Cards (AsyncStorage migration source only) ---
export async function loadCustomCards(): Promise<Card[]> {
    try {
        const data = await AsyncStorage.getItem(KEYS.CUSTOM_CARDS);
        return data ? JSON.parse(data) : [];
    } catch (e) {
        console.warn('[Storage] loadCustomCards failed:', e);
        return [];
    }
}

export async function saveCustomCards(cards: Card[]): Promise<void> {
    try {
        await AsyncStorage.setItem(KEYS.CUSTOM_CARDS, JSON.stringify(cards));
    } catch (e) {
        console.error('Custom cards kayıt hatası:', e);
    }
}

function defaultSessionStats(date: string): SessionStats {
    return {
        reviewed: 0,
        correct: 0,
        wrong: 0,
        startTime: Date.now(),
        newCardsToday: 0,
        date,
    };
}

function loadSessionStatsFromDb(date: string): SessionStats | null {
    try {
        const db = getDB();
        const row = db.getFirstSync<{ data: string }>(
            'SELECT data FROM session_stats WHERE date = ?',
            date,
        );
        if (!row?.data) return null;

        const parsed = JSON.parse(row.data) as SessionStats;
        return {
            ...defaultSessionStats(date),
            ...parsed,
            date,
        };
    } catch (e) {
        console.warn('[Storage] loadSessionStatsFromDb failed:', e);
        return null;
    }
}

function saveSessionStatsToDb(date: string, stats: SessionStats): void {
    const db = getDB();
    db.runSync(
        'INSERT OR REPLACE INTO session_stats (date, data) VALUES (?, ?)',
        date,
        JSON.stringify({
            ...defaultSessionStats(date),
            ...stats,
            date,
        }),
    );
}

async function migrateLegacySessionStatsIfNeeded(today: string): Promise<void> {
    if (getDbSetting(DB_SETTINGS_KEYS.LEGACY_SESSION_STATS_MIGRATED) === 'true') {
        return;
    }

    if (!legacySessionStatsMigrationPromise) {
        legacySessionStatsMigrationPromise = (async () => {
            if (getDbSetting(DB_SETTINGS_KEYS.LEGACY_SESSION_STATS_MIGRATED) === 'true') {
                return;
            }

            try {
                const raw = await AsyncStorage.getItem(KEYS.SESSION_STATS);
                if (raw) {
                    const parsed = JSON.parse(raw) as SessionStats;
                    const date = typeof parsed.date === 'string' && parsed.date.trim() ? parsed.date : today;
                    saveSessionStatsToDb(date, parsed);
                }
            } catch (error) {
                console.warn('[Storage] Legacy session stats migration failed:', error);
            }

            await AsyncStorage.removeItem(KEYS.SESSION_STATS);
            setDbSetting(DB_SETTINGS_KEYS.LEGACY_SESSION_STATS_MIGRATED, 'true');
        })().finally(() => {
            legacySessionStatsMigrationPromise = null;
        });
    }

    await legacySessionStatsMigrationPromise;
}

// --- Session Stats (SQLite canonical) ---
export async function loadSessionStats(): Promise<SessionStats> {
    const settings = loadSettings();
    const today = todayLocalYMD(undefined, settings.dayRolloverHour);

    const existing = loadSessionStatsFromDb(today);
    if (existing) return existing;

    await migrateLegacySessionStatsIfNeeded(today);
    return loadSessionStatsFromDb(today) ?? defaultSessionStats(today);
}

export async function saveSessionStats(stats: SessionStats): Promise<void> {
    try {
        const settings = loadSettings();
        const date = todayLocalYMD(undefined, settings.dayRolloverHour);
        saveSessionStatsToDb(date, stats);
    } catch (e) {
        console.error('Stats kayıt hatası:', e);
    }
}

function syncDefaultDeckConfig(settings: AppSettings): void {
    const config = getDeckConfig(1);
    const previous = stableSnapshot(config);
    config.newPerDay = settings.dailyNewLimit;
    config.maxReviewsPerDay = settings.dailyReviewLimit;
    config.learningSteps = [...settings.learningSteps];
    config.relearningSteps = [...settings.lapseSteps];
    config.graduatingIvl = settings.graduatingInterval;
    config.easyIvl = settings.easyInterval;
    config.startingEase = Math.round(settings.startingEase * 1000);
    config.newIvlPercent = settings.lapseIntervalMultiplier;
    config.minIvl = settings.minLapseInterval;
    config.insertionOrder = settings.newCardOrder;
    config.hardIvl = settings.hardIntervalMultiplier;
    config.easyBonus = settings.easyBonus;
    config.ivlModifier = settings.intervalModifier;
    config.maxIvl = settings.maxInterval;
    // Settings shows "Automatically play audio" from the default preset, so its Save writes it back.
    config.autoPlayAudio = settings.autoPlayAudio;
    if (typeof settings.audioPlaybackRate === 'number') {
        config.audioPlaybackRate = settings.audioPlaybackRate;
    }
    // A display/control/notification preference must not rewrite a preset or enumerate decks.
    if (stableSnapshot(config) === previous) return;
    config.mod = Math.floor(Date.now() / 1000);
    config.usn = -1;
    saveDeckConfig(config);
}

function hydrateSettingsFromDeckConfig(base: AppSettings): AppSettings {
    try {
        const config = getDeckConfig(1);
        return resolveSettingsFromConfig(config, base);
    } catch (e) {
        console.warn('[Storage] hydrateSettingsFromDeckConfig failed:', e);
        return base;
    }
}

function loadAppSettingsMeta(): Partial<AppSettings> {
    try {
        const raw = getDbSetting(DB_SETTINGS_KEYS.APP_SETTINGS_META);
        if (!raw) return {};

        const parsed = JSON.parse(raw) as Partial<AppSettings>;

        return {
            language: normalizeLanguage(parsed.language),
            themeMode: normalizeThemeMode(parsed.themeMode),
            accentColor: normalizeAccentColor(parsed.accentColor),
            textSizeLevel: normalizeTextSizeLevel(parsed.textSizeLevel),
            keyBindings: normalizeKeyBindings(parsed.keyBindings),
            autoAdvance: Boolean(parsed.autoAdvance),
            // Default-on prefs (Anki parity): only an explicit false turns them off, so
            // settings blobs written before these fields existed keep the default.
            interruptAudioOnAnswer: parsed.interruptAudioOnAnswer !== false,
            showRemainingCount: parsed.showRemainingCount !== false,
            showNextReviewTimes: parsed.showNextReviewTimes !== false,
            newCardDeckMode: parsed.newCardDeckMode === 'default' ? 'default' : 'current',
            newCardQuestionType: parsed.newCardQuestionType === 'multipleChoice' ? 'multipleChoice' : 'classic',
            editorFontSize: Math.max(12, Math.min(32, Number(parsed.editorFontSize ?? 16) || 16)),
            editorCapitalizeSentences: parsed.editorCapitalizeSentences !== false,
            editorToolbarVisible: parsed.editorToolbarVisible !== false,
            editorToolbarScrollable: parsed.editorToolbarScrollable !== false,
            pasteClipboardImagesAsPng: Boolean(parsed.pasteClipboardImagesAsPng),
            newStudyScreenEnabled: Boolean(parsed.newStudyScreenEnabled),
            studyFrameStyle: parsed.studyFrameStyle === 'plain' ? 'plain' : 'card',
            showAudioPlayButtons: parsed.showAudioPlayButtons !== false,
            showAnswerFeedback: parsed.showAnswerFeedback !== false,
            showAnswerButtons: parsed.showAnswerButtons !== false,
            hideHardAndEasy: Boolean(parsed.hideHardAndEasy),
            multipleChoiceAutoGrade: Boolean(parsed.multipleChoiceAutoGrade),
            showStudyTopBar: parsed.showStudyTopBar !== false,
            reviewerToolbarPosition: normalizeReviewerToolbarPosition(parsed.reviewerToolbarPosition),
            showToolsOverlayButton: Boolean(parsed.showToolsOverlayButton),
            toolsOverlayPosition: parsed.toolsOverlayPosition === 'left' ? 'left' : 'right',
            neverTypeAnswer: Boolean(parsed.neverTypeAnswer),
            typeAnswerInCard: Boolean(parsed.typeAnswerInCard),
            focusTypeAnswer: parsed.focusTypeAnswer !== false,
            showDeckTitle: parsed.showDeckTitle !== false,
            centerCardContent: Boolean(parsed.centerCardContent),
            showRemainingTime: Boolean(parsed.showRemainingTime),
            timeboxMinutes: Math.max(0, Math.min(9999, Math.round(Number(parsed.timeboxMinutes ?? 0) || 0))),
            keepScreenOn: Boolean(parsed.keepScreenOn),
            ninePointTouchEnabled: parsed.ninePointTouchEnabled !== false,
            questionTapActions: normalizeReviewTapActions(parsed.questionTapActions, DEFAULT_QUESTION_TAP_ACTIONS),
            answerTapActions: normalizeReviewTapActions(parsed.answerTapActions, DEFAULT_ANSWER_TAP_ACTIONS),
            deckMovementEnabled: parsed.deckMovementEnabled === true,
            gesturesEnabled: Boolean(parsed.gesturesEnabled),
            swipeSensitivity: normalizeSwipeSensitivity(parsed.swipeSensitivity),
            swipeLeftAction: normalizeReviewSwipeAction(parsed.swipeLeftAction, 'tools'),
            swipeRightAction: normalizeReviewSwipeAction(parsed.swipeRightAction, 'decks'),
            swipeUpAction: normalizeReviewSwipeAction(parsed.swipeUpAction, 'off'),
            swipeDownAction: normalizeReviewSwipeAction(parsed.swipeDownAction, 'off'),
            fullScreenNavigationDrawer: Boolean(parsed.fullScreenNavigationDrawer),
            doubleBackToExit: Boolean(parsed.doubleBackToExit),
            cardZoomPercent: Math.max(50, Math.min(200, Number(parsed.cardZoomPercent ?? 100) || 100)),
            imageZoomPercent: Math.max(50, Math.min(200, Number(parsed.imageZoomPercent ?? 100) || 100)),
            answerButtonScalePercent: Math.max(100, Math.min(175, Number(parsed.answerButtonScalePercent ?? 100) || 100)),
            twoRowAnswerButtons: Boolean(parsed.twoRowAnswerButtons),
            browserFontScalePercent: Math.max(75, Math.min(175, Number(parsed.browserFontScalePercent ?? 100) || 100)),
            showBrowserAudioFilenames: Boolean(parsed.showBrowserAudioFilenames),
            showAnswerLongPressMs: Math.max(0, Math.min(2000, Number(parsed.showAnswerLongPressMs ?? 0) || 0)),
            answerDoubleTapMs: Math.max(0, Math.min(2000, Number(parsed.answerDoubleTapMs ?? 200) || 0)),
            autoBackupEnabled: parsed.autoBackupEnabled !== false,
            ...normalizeBackupPolicy(parsed),
            studyNotificationsEnabled: parsed.studyNotificationsEnabled !== false,
            studyNotificationThreshold: normalizeStudyNotificationThreshold(parsed.studyNotificationThreshold),
            studyNotificationHour: Math.max(0, Math.min(23, Number(parsed.studyNotificationHour ?? 9) || 0)),
            studyNotificationMinute: Math.max(0, Math.min(59, Number(parsed.studyNotificationMinute ?? 0) || 0)),
            queueOrder: normalizeQueueOrder(parsed.queueOrder),
            newCardsIgnoreReviewLimit: parsed.newCardsIgnoreReviewLimit !== false,
            limitsStartFromTop: parsed.limitsStartFromTop === true,
            dayRolloverHour: Math.round(boundedNumber(parsed.dayRolloverHour, 0, 23, DEFAULT_SETTINGS.dayRolloverHour)),
            learnAheadMinutes: Math.max(0, Number(parsed.learnAheadMinutes ?? DEFAULT_SETTINGS.learnAheadMinutes) || 0),
            algorithm: 'ANKI_V3',
            // Only a stand-in: loadSettings() reads the speed from the default preset when it has one.
            audioPlaybackRate: parsed.audioPlaybackRate === undefined
                ? undefined
                : normalizeAudioPlaybackRate(parsed.audioPlaybackRate),
            // Collection-wide FSRS switches. Parameters and retention live on the preset and are
            // resolved per deck, so they are deliberately not stored here.
            fsrsEnabled: parsed.fsrsEnabled === true,
            fsrsShortTermWithSteps: parsed.fsrsShortTermWithSteps === true,
        };
    } catch (e) {
        console.warn('[Storage] loadAppSettingsMeta failed:', e);
        return {};
    }
}

/**
 * Set while FSRS is on only because this collection was created with it on
 * (`enableFsrsForFreshCollection`). Sync then treats that switch as an untouched default, so a
 * new device never turns FSRS on across an account whose learner left it off. It is cleared once
 * the switch is turned off here or arrives from another device; it is never synced itself.
 */
export const FRESH_FSRS_DEFAULT_KEY = 'tus_fresh_fsrs_default_v1';

export function clearFreshFsrsDefault(): void {
    try {
        getDB().runSync('DELETE FROM settings WHERE key = ?', FRESH_FSRS_DEFAULT_KEY);
    } catch (e) {
        console.warn('[Storage] clearFreshFsrsDefault failed:', e);
    }
}

function persistAppSettingsMeta(settings: AppSettings): void {
    if (settings.fsrsEnabled !== true) clearFreshFsrsDefault();
    const meta = {
        language: settings.language,
        themeMode: settings.themeMode,
        accentColor: settings.accentColor,
        textSizeLevel: settings.textSizeLevel,
        keyBindings: settings.keyBindings,
        autoAdvance: settings.autoAdvance,
        interruptAudioOnAnswer: settings.interruptAudioOnAnswer,
        showRemainingCount: settings.showRemainingCount,
        showNextReviewTimes: settings.showNextReviewTimes,
        newCardDeckMode: settings.newCardDeckMode,
        newCardQuestionType: settings.newCardQuestionType,
        editorFontSize: settings.editorFontSize,
        editorCapitalizeSentences: settings.editorCapitalizeSentences,
        editorToolbarVisible: settings.editorToolbarVisible,
        editorToolbarScrollable: settings.editorToolbarScrollable,
        pasteClipboardImagesAsPng: settings.pasteClipboardImagesAsPng,
        newStudyScreenEnabled: settings.newStudyScreenEnabled,
        studyFrameStyle: settings.studyFrameStyle,
        showAudioPlayButtons: settings.showAudioPlayButtons,
        showAnswerFeedback: settings.showAnswerFeedback,
        showAnswerButtons: settings.showAnswerButtons,
        hideHardAndEasy: settings.hideHardAndEasy,
        multipleChoiceAutoGrade: settings.multipleChoiceAutoGrade,
        showStudyTopBar: settings.showStudyTopBar,
        reviewerToolbarPosition: settings.reviewerToolbarPosition,
        showToolsOverlayButton: settings.showToolsOverlayButton,
        toolsOverlayPosition: settings.toolsOverlayPosition,
        neverTypeAnswer: settings.neverTypeAnswer,
        typeAnswerInCard: settings.typeAnswerInCard,
        focusTypeAnswer: settings.focusTypeAnswer,
        showDeckTitle: settings.showDeckTitle,
        centerCardContent: settings.centerCardContent,
        showRemainingTime: settings.showRemainingTime,
        timeboxMinutes: settings.timeboxMinutes,
        keepScreenOn: settings.keepScreenOn,
        ninePointTouchEnabled: settings.ninePointTouchEnabled,
        questionTapActions: settings.questionTapActions,
        answerTapActions: settings.answerTapActions,
        deckMovementEnabled: settings.deckMovementEnabled === true,
        gesturesEnabled: settings.gesturesEnabled,
        swipeSensitivity: settings.swipeSensitivity,
        swipeLeftAction: settings.swipeLeftAction,
        swipeRightAction: settings.swipeRightAction,
        swipeUpAction: settings.swipeUpAction,
        swipeDownAction: settings.swipeDownAction,
        fullScreenNavigationDrawer: settings.fullScreenNavigationDrawer,
        doubleBackToExit: settings.doubleBackToExit,
        cardZoomPercent: settings.cardZoomPercent,
        imageZoomPercent: settings.imageZoomPercent,
        answerButtonScalePercent: settings.answerButtonScalePercent,
        twoRowAnswerButtons: settings.twoRowAnswerButtons,
        browserFontScalePercent: settings.browserFontScalePercent,
        showBrowserAudioFilenames: settings.showBrowserAudioFilenames,
        showAnswerLongPressMs: settings.showAnswerLongPressMs,
        answerDoubleTapMs: settings.answerDoubleTapMs,
        autoBackupEnabled: settings.autoBackupEnabled,
        backupIntervalMinutes: settings.backupIntervalMinutes,
        backupDailyCopies: settings.backupDailyCopies,
        backupWeeklyCopies: settings.backupWeeklyCopies,
        backupMonthlyCopies: settings.backupMonthlyCopies,
        studyNotificationsEnabled: settings.studyNotificationsEnabled,
        studyNotificationThreshold: settings.studyNotificationThreshold,
        studyNotificationHour: settings.studyNotificationHour,
        studyNotificationMinute: settings.studyNotificationMinute,
        queueOrder: settings.queueOrder,
        newCardsIgnoreReviewLimit: settings.newCardsIgnoreReviewLimit,
        limitsStartFromTop: settings.limitsStartFromTop,
        dayRolloverHour: settings.dayRolloverHour,
        learnAheadMinutes: settings.learnAheadMinutes,
        algorithm: settings.algorithm,
        audioPlaybackRate: settings.audioPlaybackRate ?? 1.0,
        fsrsEnabled: settings.fsrsEnabled === true,
        fsrsShortTermWithSteps: settings.fsrsShortTermWithSteps === true,
    };

    setDbSetting(DB_SETTINGS_KEYS.APP_SETTINGS_META, JSON.stringify(meta));
}

/**
 * Save the two collection-wide controls that Anki places in Deck Options without rewriting the
 * default preset. `saveSettings()` also synchronizes preset fields, which would otherwise be able
 * to overwrite unsaved edits when this screen is opened for the default preset.
 */
export function saveCollectionDeckOptions(options: Pick<AppSettings,
    'newCardsIgnoreReviewLimit' | 'limitsStartFromTop'>
    & Partial<Pick<AppSettings, 'fsrsEnabled' | 'fsrsShortTermWithSteps'>>): void {
    const current = loadSettings();
    const validated = validateSettings({ ...current, ...options } as unknown as Record<string, unknown>);
    persistAppSettingsMeta(validated);
    settingsWriteGeneration += 1;
}

// --- Settings (source of truth: SQLite deck config + SQLite settings metadata) ---
export function loadSettings(): AppSettings {
    // The default preset owns the audio speed, as it owns autoplay: Deck Options edits both there.
    // The copy saved with the app settings only fills in for a preset written before the speed
    // existed; letting it win showed a stale speed here and wrote it back over the preset on Save.
    const { audioPlaybackRate: storedRate, ...meta } = loadAppSettingsMeta();
    const fromDeck = hydrateSettingsFromDeckConfig({
        ...DEFAULT_SETTINGS,
        audioPlaybackRate: storedRate ?? DEFAULT_SETTINGS.audioPlaybackRate,
    });

    return { ...fromDeck, ...meta };
}

/**
 * Default-preset fields that only Deck Options edits. Settings reads them through the preset and
 * hands them back on every save, so they must survive validation and a settings reset unchanged.
 */
const DECK_OPTIONS_OWNED_FIELDS = [
    'dailyNewLimit', 'dailyReviewLimit', 'learningSteps', 'lapseSteps', 'graduatingInterval',
    'easyInterval', 'startingEase', 'lapseIntervalMultiplier', 'minLapseInterval', 'newCardOrder',
    'hardIntervalMultiplier', 'easyBonus', 'intervalModifier', 'maxInterval',
] as const satisfies ReadonlyArray<keyof AppSettings>;

/**
 * Collection-wide switches that Deck Options saves through saveCollectionDeckOptions(). Settings
 * never shows them, so restoring its defaults must not quietly turn FSRS off or change how the
 * daily limits are counted.
 */
const COLLECTION_DECK_OPTIONS_FIELDS = [
    'newCardsIgnoreReviewLimit', 'limitsStartFromTop', 'fsrsEnabled', 'fsrsShortTermWithSteps',
] as const satisfies ReadonlyArray<keyof AppSettings>;

/** What "Restore default settings" saves: factory app settings, with Deck Options' own values kept. */
export function defaultSettingsKeepingDeckOptions(current: AppSettings): AppSettings {
    const kept = Object.fromEntries(
        [...DECK_OPTIONS_OWNED_FIELDS, ...COLLECTION_DECK_OPTIONS_FIELDS].map((field) => [field, current[field]]),
    );
    return { ...DEFAULT_SETTINGS, ...kept } as AppSettings;
}

/** Resets only the app settings (not decks/cards/history) to factory defaults. */
export function resetSettingsToDefaults(): SaveSettingsResult {
    return saveSettings(defaultSettingsKeepingDeckOptions(loadSettings()));
}

export type SaveSettingsResult =
    | { ok: true; settings: AppSettings }
    | { ok: false; error: unknown };

/** UI saves wait for the web snapshot as well as the SQLite transaction. */
export async function saveSettingsDurably(settings: AppSettings): Promise<SaveSettingsResult> {
    const previous = loadSettings();
    const result = saveSettings(settings);
    if (!result.ok) return result;
    const savedGeneration = settingsWriteGeneration;
    try {
        await flushDatabaseWrites();
        return result;
    } catch (error) {
        // A later ordinary DB write must not persist a change whose explicit Save failed.
        // Leave a newer settings save alone if one happened while this commit was pending.
        if (settingsWriteGeneration === savedGeneration) {
            saveSettings(previous);
        }
        return { ok: false, error };
    }
}

/**
 * Write the settings rows inside a transaction the caller owns (a restore writes them with the
 * collection it restores). Returns the validated settings that were written.
 */
export function writeSettingsRows(settings: AppSettings): AppSettings {
    const validated = validateSettings(settings as unknown as Record<string, unknown>);
    syncDefaultDeckConfig(validated);
    persistAppSettingsMeta(validated);
    settingsWriteGeneration += 1;
    return validated;
}

/** Today's session stats row, inside a transaction the caller owns. */
export function writeSessionStatsRow(stats: SessionStats, rolloverHour: number = loadSettings().dayRolloverHour): void {
    saveSessionStatsToDb(todayLocalYMD(undefined, rolloverHour), stats);
}

export function saveSettings(settings: AppSettings): SaveSettingsResult {
    const db = getDB();
    let transactionStarted = false;
    try {
        const validated = validateSettings(settings as unknown as Record<string, unknown>);
        db.execSync('BEGIN TRANSACTION;');
        transactionStarted = true;
        syncDefaultDeckConfig(validated);
        persistAppSettingsMeta(validated);
        db.execSync('COMMIT;');
        settingsWriteGeneration += 1;
        return { ok: true, settings: validated };
    } catch (e) {
        console.error('Settings kayıt hatası:', e);
        if (transactionStarted) {
            try {
                db.execSync('ROLLBACK;');
            } catch (rollbackError) {
                console.error('[Storage] settings rollback failed:', rollbackError);
            }
        }
        return { ok: false, error: e };
    }
}
