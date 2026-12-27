// Anki-style deck options screen: preset management plus every per-deck scheduling,
// display-order, burying, audio and easy-days setting the queue engine honors.
// Edits the deck's RAW config (boost-free) — "today only" extras live in custom study.
// The screen keeps the state and the order of events; the form, its cards, the save and the
// optimizer live in components/deck-options/.

import { useEffect, useMemo, useRef, useState } from 'react';
import {
    View,
    ScrollView,
    Keyboard,
    Platform,
    StyleSheet,
    useWindowDimensions,
} from 'react-native';
import { Text, type TextInput } from '../components/AppText';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Spacing, useThemeColors } from '../constants/theme';
import { alert, confirm } from '../lib/confirm';
import { goBackOr } from '../lib/backNavigation';
import { useAppSettings, useCollectionInvalidation } from '../contexts/AppContext';
import {
    getDeck,
    getAllDecks,
    getDeckConfig,
    getDecksUsingConfig,
    presetWithDefaults,
    presetDisplayName,
    getDeckTodayLimits,
} from '../lib/deckManager';
import ScreenHeader from '../components/ScreenHeader';
import { Type } from '../components/ui/tokens';
import { DEFAULT_DECK_CONFIG, type Deck, type DeckConfig } from '../lib/models';
import { resolveReviewSortOrderForScheduler, type DeckOptionsWarningId } from '../lib/deckOptionsRules';
import { dayNumberToYmd, localDayNumber } from '../lib/ankiState';
import { useI18n } from '../hooks/useI18n';
import { hasSnapshotChanged, stableSnapshot } from '../lib/dirtyState';
import { useUnsavedChangesGuard } from '../hooks/useUnsavedChangesGuard';
import { DeckOptionsContext } from '../components/deck-options/DeckOptionsContext';
import { effectiveLimitScope, formForSave } from '../components/deck-options/limitScope';
import { limitTabControls } from '../components/deck-options/limitTabControls';
import { buildOptionHelp, deckOptionsWarningText } from '../components/deck-options/deckOptionsCopy';
import { PresetPickerModal } from '../components/deck-options/PresetModals';
import { PresetMenu, PresetNameDialogs, usePresetActions } from '../components/deck-options/usePresetActions';
import { keepNonPresetEdits } from '../components/deck-options/nonPresetFields';
import { usePresetStaging } from '../components/deck-options/usePresetStaging';
import {
    cycleEasyDayFactor,
    deckOptionsFormFromConfig,
    deckOptionsWarningsByField,
    fsrsParamsHint,
    validateDeckOptionsDraft,
    type DeckOptionsForm,
    type TodayLimits,
} from '../components/deck-options/deckOptionsDraft';
import { refreshFsrsMemory, writeDeckOptions } from '../components/deck-options/saveDeckOptions';
import { useFsrsOptimizer } from '../components/deck-options/useFsrsOptimizer';
import {
    DeckOptionsDeckPicker,
    DeckOptionsHeaderActions,
    DeckOptionsSaveStatus,
    DeckOptionsTargetCard,
    type DeckOptionsSaveState,
} from '../components/deck-options/DeckOptionsToolbar';
import {
    AdvancedCard,
    AudioCard,
    AutoAdvanceCard,
    BuryingCard,
    DailyLimitsCard,
    DescriptionCard,
    DisplayOrderCard,
    EasyDaysCard,
    LapsesCard,
    NewCardsCard,
    TimersCard,
} from '../components/deck-options/OptionCards';
import { FsrsOptionsCard } from '../components/deck-options/FsrsOptionsCard';
import { KEYBOARD_DISMISS_MODE } from '../lib/keyboardDismiss';

export default function DeckOptionsScreen() {
    const { t, l } = useI18n();
    const colors = useThemeColors();
    const { width } = useWindowDimensions();
    const useTwoColumns = width >= 900;
    const router = useRouter();
    const params = useLocalSearchParams();
    const { settings, refreshSettings: refreshData } = useAppSettings();
    const { markSchedulingStale, invalidateCollection } = useCollectionInvalidation();

    const routeDeckId = Number(Array.isArray(params.deckId) ? params.deckId[0] : params.deckId);
    const [activeDeckId, setActiveDeckId] = useState(routeDeckId);
    const [deckRevision, setDeckRevision] = useState(0);
    const deck = useMemo(
        // A named deck that is gone (deleted meanwhile, or on another device) is not replaced by
        // another one, whose options would then be changed by mistake.
        () => (Number.isFinite(activeDeckId) ? getDeck(activeDeckId) : getAllDecks().find((d) => !d.isFiltered)) ?? null,
        [activeDeckId, deckRevision],
    );
    const todayLimits = useMemo(
        () => deck ? getDeckTodayLimits(deck.id, settings.dayRolloverHour) : {},
        [deck?.id, settings.dayRolloverHour],
    );

    const focusField = typeof params.focus === 'string' ? params.focus : null;
    const reviewLimitInputRef = useRef<TextInput>(null);

    useEffect(() => {
        if (focusField === 'reviewLimit') {
            const timer = setTimeout(() => {
                reviewLimitInputRef.current?.focus();
            }, 150);
            return () => clearTimeout(timer);
        }
    }, [focusField]);

    const [configId, setConfigId] = useState<number>(deck?.configId || DEFAULT_DECK_CONFIG.id);
    const [presetRevision, setPresetRevision] = useState(0);
    // Added, cloned, renamed and removed presets wait for Save, as on Anki's screen.
    const presetStaging = usePresetStaging();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const initialConfig = useMemo(() => presetStaging.presetFor(configId), [configId, presetRevision, presetStaging.presetFor]);

    // Form state, re-seeded whenever the preset changes.
    const [form, setForm] = useState(() => formFromConfig(initialConfig, deck?.description ?? ''));
    const [savedSnapshot, setSavedSnapshot] = useState(() => stableSnapshot({
        configId: deck?.configId || DEFAULT_DECK_CONFIG.id,
        form: formFromConfig(initialConfig, deck?.description ?? ''),
    }));
    const [saveState, setSaveState] = useState<DeckOptionsSaveState>('idle');
    /**
     * "Reschedule cards on change" is a request carried by one save, not a stored preference:
     * Anki's screen starts it off every time it opens, so that agreeing to rewrite every due date
     * once cannot quietly rewrite them all again on the next unrelated save.
     */
    const [rescheduleOnSave, setRescheduleOnSave] = useState(false);
    /** Restore Defaults fills the form and waits for Save, like every other preset action. */
    const [restoreDefaultsPending, setRestoreDefaultsPending] = useState(false);
    /** Set by the optimizer so the save can record when these parameters were fitted. */
    const [optimizedAtMs, setOptimizedAtMs] = useState<number | null>(null);
    const fsrsOptimizer = useFsrsOptimizer(l, t);
    // Evaluate and Optimize take turns, as on Anki's screen.
    const [evaluatingFsrs, setEvaluatingFsrs] = useState(false);
    const [saveMessage, setSaveMessage] = useState('');
    const [deckPickerOpen, setDeckPickerOpen] = useState(false);
    const [presetPickerOpen, setPresetPickerOpen] = useState(false);
    const [presetActionsOpen, setPresetActionsOpen] = useState(false);
    // The ••• menu hangs under its button, wherever the form has scrolled it to.
    const presetMenuButtonRef = useRef<View>(null);
    const [presetMenuAnchor, setPresetMenuAnchor] = useState<{ top: number; right: number } | undefined>(undefined);
    const insets = useSafeAreaInsets();
    const initialScope = (params.scope === 'deck' || params.scope === 'today')
        ? params.scope
        : effectiveLimitScope(form.deckReviewLimit, form.todayReviewLimit);
    const [reviewLimitScope, setReviewLimitScope] = useState<'preset' | 'deck' | 'today'>(initialScope);
    // Anki opens desired retention on "This deck" when the deck carries its own value.
    const [retentionScope, setRetentionScope] = useState<'preset' | 'deck'>(
        deck?.desiredRetention === undefined ? 'preset' : 'deck',
    );
    /** Values a tab took from the screen when it was chosen (`chooseReviewLimitScope`). */
    const borrowedTabValues = useRef(new Map<string, string>());

    useEffect(() => {
        if (params.scope === 'deck' || params.scope === 'today') {
            setReviewLimitScope(params.scope);
        }
    }, [params.scope]);

    function formFromConfig(
        config: DeckConfig,
        description: string,
        sourceDeck: Deck | null = deck,
        sourceTodayLimits: TodayLimits = todayLimits,
    ) {
        return deckOptionsFormFromConfig(config, description, sourceDeck, sourceTodayLimits, settings);
    }

    const snapshotForm = (nextConfigId: number, nextForm: DeckOptionsForm) => stableSnapshot({
        configId: nextConfigId,
        form: nextForm,
    });
    // What Save stores, which the tabs settle (`formForSave`): a broader tab passed over goes back
    // to the value it was loaded with, the preset's (its defaults once Restore Defaults is pending)
    // or the deck's own. It is also what is checked and compared, so a value typed on a tab the
    // learner then left neither blocks Save nor counts as a change.
    const formToSave = formForSave(
        form,
        formFromConfig(restoreDefaultsPending ? presetWithDefaults(initialConfig) : initialConfig, ''),
        reviewLimitScope,
        retentionScope,
    );
    // A reschedule request is an unsaved change like any other: it starts off, so it can only
    // be on because the learner turned it on, and Save is what carries it out.
    const isDirty = hasSnapshotChanged(savedSnapshot, { configId, form: formToSave }) || rescheduleOnSave || presetStaging.hasChanges
        || restoreDefaultsPending;
    useUnsavedChangesGuard(isDirty, {
        title: l('Kaydedilmemiş değişiklikler', 'Unsaved changes'),
        message: l(
            'Bu sayfada kaydedilmemiş ayarlar var. Çıkarsan değişiklikler kaybolacak.',
            'There are unsaved settings on this page. They will be lost if you leave.',
        ),
    });

    /** The form as it is on disk for `config`: the deck's stored limits, description and today-only limits. */
    const storedFormFor = (config: DeckConfig) => {
        const currentDeck = getDeck(activeDeckId) ?? deck;
        const currentTodayLimits = currentDeck
            ? getDeckTodayLimits(currentDeck.id, settings.dayRolloverHour)
            : {};
        return formFromConfig(config, currentDeck?.description ?? '', currentDeck, currentTodayLimits);
    };

    const applyPresetSelection = (nextId: number, preset?: DeckConfig, keepDeckEdits = false) => {
        const storedForm = storedFormFor(preset ?? presetStaging.presetFor(nextId));
        const nextForm = keepDeckEdits
            ? keepNonPresetEdits(storedForm, form)
            : { ...storedForm, description: form.description };
        setConfigId(nextId);
        setForm(nextForm);
        setRescheduleOnSave(false);
        setRestoreDefaultsPending(false);
        setOptimizedAtMs(null);
        setSaveState('idle');
        setSaveMessage('');
        setPresetPickerOpen(false);
    };

    const applyDeckSelection = (nextDeckId: number) => {
        const nextDeck = getDeck(nextDeckId);
        if (!nextDeck) return;
        const nextConfigId = nextDeck.configId || DEFAULT_DECK_CONFIG.id;
        const nextTodayLimits = getDeckTodayLimits(nextDeck.id, settings.dayRolloverHour);
        const nextForm = formFromConfig(
            getDeckConfig(nextConfigId),
            nextDeck.description,
            nextDeck,
            nextTodayLimits,
        );
        setActiveDeckId(nextDeck.id);
        presetStaging.reset();
        setReviewLimitScope(effectiveLimitScope(nextForm.deckReviewLimit, nextForm.todayReviewLimit));
        setRetentionScope(nextDeck.desiredRetention === undefined ? 'preset' : 'deck');
        borrowedTabValues.current.clear();
        setConfigId(nextConfigId);
        setForm(nextForm);
        setSavedSnapshot(snapshotForm(nextConfigId, nextForm));
        setRescheduleOnSave(false);
        setRestoreDefaultsPending(false);
        setOptimizedAtMs(null);
        setSaveState('idle');
        setSaveMessage('');
        setDeckPickerOpen(false);
    };

    const switchDeck = (nextDeckId: number) => {
        if (nextDeckId === activeDeckId) {
            setDeckPickerOpen(false);
            return;
        }
        if (!isDirty) {
            applyDeckSelection(nextDeckId);
            return;
        }
        confirm(
            l('Kaydedilmemiş ayarlar', 'Unsaved settings'),
            l(
                'Başka bir desteye geçersen bu formdaki kaydedilmemiş değişiklikler silinecek.',
                'Switching decks will discard the unsaved changes in this form.',
            ),
            () => applyDeckSelection(nextDeckId),
            { destructive: true, confirmLabel: l('Değişiklikleri bırak', 'Discard changes') },
        );
    };

    const switchPreset = (nextId: number) => {
        if (nextId === configId) {
            setPresetPickerOpen(false);
            return;
        }
        if (!isDirty) {
            applyPresetSelection(nextId);
            return;
        }
        confirm(
            l('Kaydedilmemiş ayarlar', 'Unsaved settings'),
            l(
                'Başka bir ayar grubuna geçersen bu formdaki kaydedilmemiş değişiklikler silinecek.',
                'Switching presets will discard the unsaved changes in this form.',
            ),
            () => applyPresetSelection(nextId),
            { destructive: true, confirmLabel: l('Değişiklikleri bırak', 'Discard changes') },
        );
    };

    // The visible toolbar summary is stable while the form is edited. Avoid repeating deck
    // ownership queries for every keystroke or toggle change.
    const currentPresetSummary = useMemo(() => {
        // This deck counts for the preset on screen, as in Anki: Save assigns it there.
        const otherDecks = getDecksUsingConfig(configId).filter((presetDeck) => presetDeck.id !== deck?.id);
        return {
            usedBy: otherDecks.length + (deck ? 1 : 0),
            name: presetDisplayName(presetStaging.presetFor(configId), l),
        };
    }, [configId, deck?.id, presetRevision, presetStaging.presetFor, l]);
    const usedBy = currentPresetSummary.usedBy;
    const presetName = currentPresetSummary.name;
    const regularDecks = useMemo(
        () => getAllDecks().filter((d) => !d.isFiltered),
        [deckRevision],
    );

    const presetActions = usePresetActions({
        l,
        deck,
        configId,
        setConfigId,
        presetStaging,
        presetName,
        usedBy,
        presetEditsUnsaved: () => hasSnapshotChanged(savedSnapshot, { configId, form: formToSave }),
        applyPresetSelection,
        showDefaults: (defaults) => {
            setForm((current) => keepNonPresetEdits(storedFormFor(defaults), current));
            setRestoreDefaultsPending(true);
            setOptimizedAtMs(null);
            setSaveState('idle');
            setSaveMessage(l(
                'Varsayılan değerler gösteriliyor; uygulamak için Kaydet’e bas.',
                'The defaults are shown; press Save to apply them.',
            ));
        },
    });

    if (!deck) {
        return (
            <SafeAreaView style={[styles.container, { backgroundColor: colors.bgPrimary }]}>
                <ScreenHeader
                    title={l('Deste seçenekleri', 'Deck Options')}
                    backAccessibilityLabel={l('Geri dön', 'Go back')}
                    onBack={() => goBackOr(router)}
                />
                <Text style={[Type.body, styles.missing, { color: colors.textMuted }]}>{l('Deste bulunamadı.', 'Deck not found.')}</Text>
            </SafeAreaView>
        );
    }

    // Anki limits "Ignore reviews before" to the collection's today (ankitects/anki#5294).
    const cutoffLatest = dayNumberToYmd(localDayNumber(Date.now(), settings.dayRolloverHour));
    const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
        setSaveState('idle');
        setSaveMessage('');
        setForm((prev) => ({ ...prev, [key]: value }));
    };

    const cycleEasyDay = (index: number) => {
        setSaveState('idle');
        setSaveMessage('');
        setForm((prev) => ({ ...prev, easyDays: cycleEasyDayFactor(prev.easyDays, index) }));
    };

    const handleOptimizeFsrs = () => fsrsOptimizer.optimize({
        form,
        configId,
        settings,
        cutoffLatest,
        onOptimized: (parameters) => {
            set('fsrsParams', parameters);
            setOptimizedAtMs(Date.now());
        },
    });

    // The preset as it is on disk. Read from the memo rather than the database: this runs on
    // every keystroke, and a stable object is also what keeps the advice below memoized.
    const validation = validateDeckOptionsDraft(formToSave, {
        stored: initialConfig,
        restoreDefaultsPending,
        deck,
        todayLimits,
        l,
    });
    const hasValidationErrors = Object.keys(validation.errors).length > 0;

    const warningText = (id: DeckOptionsWarningId): string => deckOptionsWarningText(id, l);

    /**
     * Anki's deck options advice, keyed by the field it belongs under. None of it blocks a save:
     * these are the warnings its own screen prints while happily storing the value.
     */
    const warningsByField = useMemo(
        () => deckOptionsWarningsByField({ form, validation, rescheduleOnSave, retentionScope, restoreDefaultsPending }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [form, validation.stored, rescheduleOnSave, retentionScope, restoreDefaultsPending],
    );

    /** Write the screen in one transaction; false when nothing was saved. */
    const persistForm = (includeSubdecks = false): boolean => {
        if (hasValidationErrors || validation.learningSteps === null || validation.relearningSteps === null) {
            const firstError = Object.values(validation.errors)[0];
            alert(
                l('Ayarları kontrol et', 'Check the settings'),
                firstError ?? l('Bazı alanlar geçerli değil.', 'Some fields are invalid.'),
            );
            return false;
        }

        try {
            const fsrsInputsBefore = writeDeckOptions({
                deck,
                configId,
                form,
                validation,
                learningSteps: validation.learningSteps,
                relearningSteps: validation.relearningSteps,
                settings,
                presetStaging,
                restoreDefaultsPending,
                optimizedAtMs,
                cutoffLatest,
                includeSubdecks,
            });
            presetStaging.reset();
            // What the tabs borrowed is stored now, or was dropped with its tab.
            borrowedTabValues.current.clear();

            refreshFsrsMemory(settings, form.fsrsEnabled, rescheduleOnSave, fsrsInputsBefore);

            // The transaction is already durable here. A presentation refresh must never turn a
            // successful commit into a false “nothing was saved” error.
            try {
                const savedDeck = getDeck(deck.id) ?? deck;
                const savedToday = getDeckTodayLimits(deck.id, settings.dayRolloverHour);
                const normalizedForm = formFromConfig(getDeckConfig(configId), savedDeck.description, savedDeck, savedToday);
                setForm(normalizedForm);
                setSavedSnapshot(snapshotForm(configId, normalizedForm));
                setRescheduleOnSave(false);
                setRestoreDefaultsPending(false);
                setOptimizedAtMs(null);
                setPresetRevision((value) => value + 1);
                setDeckRevision((value) => value + 1);
                refreshData();
                markSchedulingStale();
            } catch (refreshError) {
                console.warn('[DeckOptions] saved but refresh failed:', refreshError);
                setSavedSnapshot(snapshotForm(configId, formToSave));
                setRestoreDefaultsPending(false);
                markSchedulingStale();
            }
            return true;
        } catch (e) {
            console.warn('[DeckOptions] save failed:', e);
            setSaveState('error');
            setSaveMessage(l('Kayıt tamamlanamadı. Hiçbir değişiklik uygulanmadı.', 'Save failed. No changes were applied.'));
            alert(t('common.error'), l('Ayarlar kaydedilemedi.', 'Could not save the settings.'));
            return false;
        }
    };

    const handleSave = () => {
        Keyboard.dismiss();
        if (!isDirty) {
            setSaveState('saved');
            setSaveMessage(l('Tüm değişiklikler kaydedildi.', 'All changes are saved.'));
            return;
        }
        setSaveState('saving');
        if (!persistForm()) {
            if (hasValidationErrors) setSaveState('error');
            return;
        }
        const affectedDecks = getDecksUsingConfig(configId).length;
        setSaveState('saved');
        setSaveMessage(affectedDecks > 1
            ? l(`Ayarlar kaydedildi. Bu ayar grubunu kullanan ${affectedDecks} deste etkilendi.`, `Settings saved. ${affectedDecks} decks using this preset were updated.`)
            : l('Ayarlar güvenle kaydedildi.', 'Settings were saved safely.'));
    };

    const handleApplyToSubdecks = () => {
        Keyboard.dismiss();
        const subdecks = regularDecks.filter((candidate) => candidate.name.startsWith(`${deck.name}::`)).length;
        setSaveState('saving');
        if (!persistForm(true)) {
            setSaveState('error');
            return;
        }
        setSaveState('saved');
        if (subdecks === 0) {
            setSaveMessage(l('Kaydedildi. Bu destenin alt destesi yok.', 'Saved. This deck has no subdecks.'));
            alert(
                l('Kaydedildi', 'Saved'),
                l('Ayarlar kaydedildi. Bu destenin alt destesi olmadığı için başka deste değişmedi.', 'Settings were saved. This deck has no subdecks, so no other deck changed.'),
            );
            return;
        }
        // Every subdeck now has this preset and this deck's own limits, whatever it had before.
        setSaveMessage(l(`Kaydedildi; ${subdecks} alt deste de bu ayarları kullanıyor.`, `Saved; ${subdecks} subdecks now use these settings too.`));
        alert(
            l('Kaydedildi ve Uygulandı', 'Saved and Applied'),
            l(`Ayarlar kaydedildi ve ${subdecks} alt desteye uygulandı.`, `Settings were saved and applied to ${subdecks} subdecks.`),
        );
    };

    const optimizedAtHint = fsrsParamsHint(l, optimizedAtMs, restoreDefaultsPending, validation.stored);

    const cancelLabel = t('common.cancel');
    const limitLabels = {
        preset: l('Ayar grubu', 'Preset'),
        deck: l('Bu deste', 'This deck'),
        today: l('Yalnızca bugün', 'Today only'),
    };
    const optionHelp = buildOptionHelp(l);
    const {
        scopedReviewValue,
        scopedReviewPlaceholder,
        setScopedReviewValue,
        chooseReviewLimitScope,
        chooseRetentionScope,
    } = limitTabControls({
        form,
        formToSave,
        set,
        reviewLimitScope,
        setReviewLimitScope,
        retentionScope,
        setRetentionScope,
        borrowedTabValues,
    });
    const handleFsrsEnabledChange = (value: boolean) => {
        setSaveState('idle');
        setSaveMessage('');
        // Switching the scheduler off takes away the column a retrievability
        // order sorts on, so the preset moves to the nearest order that is
        // still meaningful rather than silently sorting by nothing.
        setForm((prev) => ({
            ...prev,
            fsrsEnabled: value,
            reviewSortOrder: resolveReviewSortOrderForScheduler(prev.reviewSortOrder, value),
        }));
        if (!value) setRescheduleOnSave(false);
    };
    const handleRescheduleChange = (value: boolean) => {
        setSaveState('idle');
        setSaveMessage('');
        setRescheduleOnSave(value);
    };
    const openPresetActions = () => {
        const button = presetMenuButtonRef.current;
        if (!button) {
            setPresetActionsOpen(true);
            return;
        }
        button.measureInWindow((x, y, buttonWidth, buttonHeight) => {
            setPresetMenuAnchor({
                top: y + buttonHeight + Spacing.xs - insets.top,
                right: Math.max(Spacing.sm, width - (x + buttonWidth)),
            });
            setPresetActionsOpen(true);
        });
    };
    const deckOptionsContextValue = useMemo(() => ({
        errors: validation.errors,
        warnings: warningsByField,
        warningText,
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }), [validation.errors, warningsByField, l]);
    const card = { form, set, wide: useTwoColumns, l, cancelLabel };

    return (
        <DeckOptionsContext.Provider value={deckOptionsContextValue}>
            <SafeAreaView style={[styles.container, { backgroundColor: colors.bgPrimary }]}>
            <ScreenHeader
                title={l('Deste seçenekleri', 'Deck Options')}
                subtitle={deck.name.replaceAll('::', ' › ')}
                // The deck list, the overview and the study screen all open this screen.
                backAccessibilityLabel={l('Geri dön', 'Go back')}
                onBack={() => goBackOr(router)}
                actions={(
                    <DeckOptionsHeaderActions
                        l={l}
                        saveState={saveState}
                        isDirty={isDirty}
                        onSave={handleSave}
                        presetMenuButtonRef={presetMenuButtonRef}
                        onOpenPresetActions={openPresetActions}
                        presetActionsOpen={presetActionsOpen}
                    />
                )}
            />

            <ScrollView
                contentContainerStyle={styles.content}
                contentInsetAdjustmentBehavior="never"
                automaticallyAdjustContentInsets={false}
                // Without the keyboard's inset the last fields (Advanced, the description) sit
                // under the keyboard and cannot be scrolled above it; a number pad has no return
                // key, so dragging the form down is how it goes away.
                automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
                keyboardDismissMode={KEYBOARD_DISMISS_MODE}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >

                <DeckOptionsTargetCard
                    l={l}
                    deckName={deck.name}
                    presetName={presetName}
                    usedBy={usedBy}
                    onOpenDeckPicker={() => setDeckPickerOpen(true)}
                    onOpenPresetPicker={() => setPresetPickerOpen(true)}
                />

                <DeckOptionsSaveStatus
                    l={l}
                    saveState={saveState}
                    isDirty={isDirty}
                    errorCount={Object.keys(validation.errors).length}
                    saveMessage={saveMessage}
                />

                <DailyLimitsCard
                    {...card}
                    help={optionHelp.dailyLimits}
                    reviewLimitScope={reviewLimitScope}
                    chooseReviewLimitScope={chooseReviewLimitScope}
                    limitLabels={limitLabels}
                    scopedReviewValue={scopedReviewValue}
                    scopedReviewPlaceholder={scopedReviewPlaceholder}
                    setScopedReviewValue={setScopedReviewValue}
                    reviewLimitInputRef={reviewLimitInputRef}
                />
                <NewCardsCard {...card} help={optionHelp.newCards} />
                <LapsesCard {...card} help={optionHelp.lapses} />
                <FsrsOptionsCard
                    {...card}
                    help={optionHelp.fsrs}
                    onFsrsEnabledChange={handleFsrsEnabledChange}
                    retentionScope={retentionScope}
                    chooseRetentionScope={chooseRetentionScope}
                    limitLabels={limitLabels}
                    formToSave={formToSave}
                    rescheduleOnSave={rescheduleOnSave}
                    onRescheduleChange={handleRescheduleChange}
                    optimizing={fsrsOptimizer.optimizing}
                    optimizeProgress={fsrsOptimizer.optimizeProgress}
                    onOptimize={handleOptimizeFsrs}
                    evaluatingFsrs={evaluatingFsrs}
                    onEvaluatingChange={setEvaluatingFsrs}
                    configId={configId}
                    settings={settings}
                    cutoffLatest={cutoffLatest}
                    paramsError={validation.errors.fsrsParams}
                    paramsHint={optimizedAtHint}
                    initialConfig={initialConfig}
                />
                <DisplayOrderCard {...card} help={optionHelp.displayOrder} />
                <BuryingCard {...card} help={optionHelp.burying} />
                <AudioCard {...card} help={optionHelp.audio} />
                <TimersCard {...card} help={optionHelp.timers} />
                <AutoAdvanceCard {...card} help={optionHelp.autoAdvance} />
                <EasyDaysCard {...card} help={optionHelp.easyDays} onCycleDay={cycleEasyDay} />
                <AdvancedCard {...card} help={optionHelp.advanced} />
                <DescriptionCard {...card} />

            </ScrollView>

            <PresetMenu
                actions={presetActions}
                l={l}
                menuOpen={presetActionsOpen}
                onCloseMenu={() => setPresetActionsOpen(false)}
                menuAnchor={presetMenuAnchor}
                onSaveToSubdecks={handleApplyToSubdecks}
            />

            {deckPickerOpen ? (
                <DeckOptionsDeckPicker
                    l={l}
                    cancelLabel={t('common.cancel')}
                    decks={regularDecks}
                    deckName={deck.name}
                    onClose={() => setDeckPickerOpen(false)}
                    onPick={(pickedId) => {
                        switchDeck(pickedId);
                        setDeckPickerOpen(false);
                    }}
                    onDeckCreated={() => {
                        setDeckRevision((v) => v + 1);
                        invalidateCollection();
                    }}
                />
            ) : null}

            {presetPickerOpen ? (
                <PresetPickerModal
                    presets={presetStaging.presets}
                    activePresetId={configId}
                    currentDeckId={deck.id}
                    onPick={switchPreset}
                    onClose={() => setPresetPickerOpen(false)}
                    l={l}
                    t={t}
                />
            ) : null}

            <PresetNameDialogs actions={presetActions} l={l} t={t} />
        </SafeAreaView>
        </DeckOptionsContext.Provider>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    missing: { margin: Spacing.xl },
    // One column on a phone; cards sit two abreast in a wide window.
    content: {
        width: '100%',
        maxWidth: 1180,
        alignSelf: 'center',
        padding: Spacing.lg,
        gap: Spacing.md,
        paddingBottom: 72,
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'flex-start',
    },
});
