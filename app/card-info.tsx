import { useMemo, type ReactNode } from 'react';
import {
    View,
    ScrollView,
    StyleSheet,
} from 'react-native';
import { Text, useLayoutTextScale } from '../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Spacing, FontSize, useThemeColors, type ColorScheme } from '../constants/theme';
import ScreenHeader from '../components/ScreenHeader';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Choice';
import { EmptyState } from '../components/ui/Feedback';
import { FLAG_COLORS } from '../lib/models';
import { getAnkiCard, getNote, getNoteType } from '../lib/noteManager';
import { getDeck } from '../lib/deckManager';
import { getReviewsForCard } from '../lib/reviewLogger';
import { goBackOr } from '../lib/backNavigation';
import { useI18n } from '../hooks/useI18n';
import { useSystemSheetHasGrabber } from '../hooks/useSheetPresentation';
import { fsrsRetrievabilityAfterSeconds } from '../lib/fsrs';
import { fsrsLastReviewTimeMs, withFsrsInputs } from '../lib/fsrsCardInputs';
import { recordedDecayFor } from '../lib/fsrsScheduler';
import { resolveSettingsForDeck } from '../lib/studyCardRows';
import { memoryStateFromCardData, parseAnkiCardData } from '../lib/fsrsCardData';
import { cardFlagName, localizeCardTemplateName, localizeNoteTypeName } from '../lib/i18n';
import { ankiCardToCardState, dayNumberToYmd, localDayNumber } from '../lib/ankiState';
import { useAppSettings } from '../contexts/AppContext';
import { formatPercent } from '../lib/statsPresentation';
import LeechExplainer from '../components/LeechExplainer';
import { answeredEntries, cardCreatedAt, lastAnsweredAt, revlogFactorText, revlogKind, scheduleShownFor } from '../lib/cardInfo';

function parseCardId(raw: string | string[] | undefined): number {
    const value = Array.isArray(raw) ? raw[0] : raw;
    const parsed = Number(value || 0);
    return Number.isFinite(parsed) ? parsed : 0;
}

export default function CardInfoScreen() {
    const { t, l, locale, localeTag } = useI18n();
    const router = useRouter();
    // On iPhone this screen is a sheet pulled down to close, so it needs no back control there.
    const hasGrabber = useSystemSheetHasGrabber();
    const { settings } = useAppSettings();
    const params = useLocalSearchParams();
    const colors = useThemeColors();
    const styles = useMemo(() => createStyles(colors), [colors]);
    const cardId = parseCardId(params.cardId);
    const stackedHistory = useLayoutTextScale() >= 1.15;

    const payload = useMemo(() => {
        const card = getAnkiCard(cardId);
        if (!card) return null;

        const note = getNote(card.noteId);
        const noteType = note ? getNoteType(note.noteTypeId) : null;
        const deck = getDeck(card.deckId);
        // A card sitting in an imported filtered deck is described by its home deck and schedule.
        const homeDeck = card.odid > 0 ? getDeck(card.odid) : null;
        const reviews = getReviewsForCard(card.id);

        const createdAt = cardCreatedAt(card.id);
        const modifiedAt = card.mod ? new Date(card.mod * 1000) : null;

        return {
            card,
            note,
            noteType,
            deck,
            homeDeck,
            reviews,
            createdAt,
            modifiedAt,
        };
    }, [cardId]);

    // Card Info is presented as a sheet over the reviewer or the browser. On iPhone that sheet is
    // pulled down to close and the title sits clear of its grabber; elsewhere (an iPad, the web) it
    // closes with ×.
    const header = (
        <View style={hasGrabber && [styles.headerUnderGrabber, { backgroundColor: colors.bgCard }]}>
            <ScreenHeader
                leading={hasGrabber ? 'none' : 'close'}
                title={t('root.cardInfo')}
                backAccessibilityLabel={t('common.close')}
                onBack={() => goBackOr(router)}
            />
        </View>
    );

    if (!payload) {
        return (
            <SafeAreaView style={styles.container}>
                {header}
                <EmptyState style={styles.emptyState} body={l('Kart bulunamadı.', 'Card not found.')} />
            </SafeAreaView>
        );
    }

    const { card, note, noteType, deck, homeDeck, reviews, createdAt, modifiedAt } = payload;
    // In an imported filtered deck `due` is the deck's gather position; the home schedule is in `odue`.
    const shown = scheduleShownFor(card);
    const deckPath = (name: string) => name.replaceAll('::', ' › ');
    const deckLabel = homeDeck && deck ? `${deckPath(homeDeck.name)} (${deckPath(deck.name)})` : deck ? deckPath(deck.name) : '—';
    const template = noteType?.kind === 'cloze'
        ? noteType.templates[0] ? `${noteType.templates[0].name} ${card.ord + 1}` : null
        : noteType?.templates.find((entry) => entry.ord === card.ord)?.name ?? null;

    // Card Info projects a missing memory state from history with the home preset, without
    // persisting it. Reuse the read-only inputs path used before answering, so cutoff dates and
    // SM-2 fallback stay consistent. Opening this screen must never reschedule a card.
    const nowMs = Date.now();
    const cardData = parseAnkiCardData(card.ankiData);
    const storedMemory = memoryStateFromCardData(cardData);
    const deckSettings = resolveSettingsForDeck(card.odid || card.deckId, settings);
    const memory = storedMemory ?? (settings.fsrsEnabled && card.type !== 0
        ? withFsrsInputs(ankiCardToCardState(card, deckSettings, nowMs), card, deckSettings, nowMs).memoryState
        : null);
    const lastReviewMs = memory ? fsrsLastReviewTimeMs(card) : 0;
    const decay = storedMemory ? cardData.decay : recordedDecayFor(deckSettings);
    const retrievability = memory
        ? fsrsRetrievabilityAfterSeconds(
            memory,
            Math.floor(nowMs / 1000) - Math.floor(lastReviewMs / 1000),
            decay,
        )
        : null;

    const typeLabel = shown.type === 0 ? t('anki.new') : shown.type === 1 ? t('anki.learn') : shown.type === 2 ? t('anki.review') : t('anki.relearn');
    // Anki's queue constants: -2 is SchedBuried (a sibling the scheduler set aside) and -3 is
    // UserBuried (the learner's own "Bury card"). Naming them the other way round reported every
    // manual bury as the scheduler's doing.
    const queueLabel = shown.queue === -1
        ? l('Askıda', 'Suspended')
        : shown.queue === -2
            ? l('Zamanlayıcı tarafından gömüldü', 'Buried by scheduler')
            : shown.queue === -3
                ? l('Kullanıcı tarafından gömüldü', 'Buried manually')
                : shown.queue === 0
                    ? t('anki.new')
                    : shown.queue === 1 || shown.queue === 3
                        ? t('anki.learn')
                        : t('anki.review');

    const formatDate = (value: Date | null) => (value ? value.toLocaleDateString(localeTag) : '—');
    const formatClock = (value: Date) => value.toLocaleTimeString(localeTag, { hour: '2-digit', minute: '2-digit' });
    const formatDateTime = (value: Date | null) => (value ? `${value.toLocaleDateString(localeTag)} ${formatClock(value)}` : '—');

    const formatRelativeDays = (days: number) => {
        if (days === 0) return l('bugün', 'today');
        if (days === 1) return l('yarın', 'tomorrow');
        if (days === -1) return l('dün', 'yesterday');
        if (days < 0) return l(`${Math.abs(days)} gün gecikmiş`, `${Math.abs(days)} days overdue`);
        return l(`${days} gün sonra`, `in ${days} days`);
    };

    /**
     * `due` is overloaded in Anki's schema: a queue position for new cards, a timestamp for
     * intraday learning and a day number for everything else. Printing it raw is meaningless,
     * so each case is decoded into what the user actually wants to know.
     */
    const dueLabel = (() => {
        if (shown.queue === -1) return l('Askıya alındı', 'Suspended');
        if (shown.queue < 0) return l('Gömüldü (yarına kadar)', 'Buried (until tomorrow)');
        if (shown.queue === 0) return l(`Sırada · ${shown.due}. kart`, `Queued · position ${shown.due}`);
        if (shown.queue === 1) {
            const remainingMs = (shown.due || 0) - Date.now();
            if (remainingMs <= 0) return l('Şimdi', 'Now');
            if (remainingMs < 3_600_000) return l(`${Math.ceil(remainingMs / 60_000)} dk. sonra`, `in ${Math.ceil(remainingMs / 60_000)}m`);
            return formatDateTime(new Date(shown.due));
        }
        const today = localDayNumber(Date.now(), settings.dayRolloverHour);
        const dueDay = shown.due || today;
        const [year, month, day] = dayNumberToYmd(dueDay, settings.dayRolloverHour).split('-').map(Number);
        const dueDate = new Date(year, (month || 1) - 1, day || 1);
        return `${dueDate.toLocaleDateString(localeTag)} · ${formatRelativeDays(dueDay - today)}`;
    })();

    const formatIvl = (ivl: number) => {
        // Negative intervals are (re)learning steps stored in seconds.
        if (ivl < 0) {
            const sec = Math.abs(ivl);
            return sec < 60 ? l(`${sec} sn.`, `${sec}s`) : l(`${Math.round(sec / 60)} dk.`, `${Math.round(sec / 60)}m`);
        }
        if (ivl < 30) return l(`${ivl} gün`, `${ivl} days`);
        // Turkish writes the decimal mark as a comma: "1,5 ay".
        if (ivl < 365) return l(`${(ivl / 30).toFixed(1).replace('.', ',')} ay`, `${(ivl / 30).toFixed(1)} months`);
        return l(`${(ivl / 365).toFixed(1).replace('.', ',')} yıl`, `${(ivl / 365).toFixed(1)} years`);
    };

    const formatTime = (ms: number) => {
        const sec = Math.round(ms / 1000);
        if (sec < 60) return l(`${sec} sn.`, `${sec}s`);
        return l(`${Math.floor(sec / 60)} dk. ${sec % 60} sn.`, `${Math.floor(sec / 60)}m ${sec % 60}s`);
    };

    const easeLabel = (ease: number) => {
        switch (ease) {
            case 1: return { text: t('anki.again'), color: colors.btnAgain };
            case 2: return { text: t('anki.hard'), color: colors.btnHard };
            case 3: return { text: t('anki.good'), color: colors.btnGood };
            case 4: return { text: t('anki.easy'), color: colors.btnEasy };
            default: return { text: String(ease), color: colors.textMuted };
        }
    };

    /**
     * Anki's Card Info counts only answers, never the rating-less rows Set Due Date and Forget
     * leave behind — `ease = 0` is exactly the marker that separates the two (rslib counts
     * entries with `button_chosen > 0`).
     */
    const answeredReviews = answeredEntries(reviews);
    const totalReviewMs = answeredReviews.reduce((sum, entry) => sum + entry.time, 0);
    const firstReviewAt = answeredReviews.length > 0 ? new Date(answeredReviews[0].id) : null;
    const lastAnswered = lastAnsweredAt(reviews, card);
    // Anki lists the newest answer first.
    const history = [...reviews].reverse();

    const reviewTypeLabel = (type: number) => {
        switch (revlogKind(type)) {
            case 'learn': return t('anki.learn');
            case 'review': return t('anki.review');
            case 'relearn': return t('anki.relearn');
            case 'filtered': return l('Filtrelenmiş', 'Filtered');
            case 'rescheduled': return l('Yeniden zamanlandı', 'Rescheduled');
            default: return l('El ile', 'Manual');
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            {header}

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {note?.tags.includes('leech') ? <LeechExplainer context="card" /> : null}

                <InfoSection title={l('Genel bilgi', 'General Information')}>
                    <InfoRow label={t('common.deck')} value={deckLabel} />
                    <InfoRow label={l('Not türü', 'Note type')} value={noteType ? localizeNoteTypeName(locale, noteType.name) : '—'} />
                    <InfoRow label={l('Oluşturulma', 'Created')} value={formatDate(createdAt)} />
                    <InfoRow label={l('Değiştirilme', 'Modified')} value={formatDate(modifiedAt)} />
                    <InfoRow label={l('Kart ID', 'Card ID')} value={`#${card.id}`} />
                    <InfoRow label={l('Not ID', 'Note ID')} value={`#${card.noteId}`} />
                </InfoSection>

                <InfoSection title={l('Etiketler ve bayrak', 'Tags & Flag')}>
                    {note?.tags.length ? (
                        <View style={styles.tagsRow}>
                            {note.tags.map((tag) => (
                                <Badge key={tag} tone="accent" label={tag === 'leech' ? l('Sürekli Unutulan Kart', 'Leech') : tag} />
                            ))}
                        </View>
                    ) : (
                        <Text style={styles.emptyHint}>{l('Bu notta etiket yok.', 'This note has no tags.')}</Text>
                    )}
                    <InfoRow
                        label={l('Bayrak', 'Flag')}
                        value={card.flags ? cardFlagName(locale, card.flags) : l('Bayrak yok', 'No flag')}
                        dotColor={card.flags ? FLAG_COLORS[card.flags]?.color : undefined}
                    />
                </InfoSection>

                <InfoSection title={l('Zamanlama', 'Scheduling')}>
                    <InfoRow label={l('Kart durumu', 'Card state')} value={typeLabel} />
                    <InfoRow label={l('Sıra', 'Queue')} value={queueLabel} />
                    <InfoRow label={l('Sonraki gösterim', 'Due')} value={dueLabel} />
                    <InfoRow label={l('Aralık', 'Interval')} value={card.ivl ? formatIvl(card.ivl) : '—'} />
                    {!settings.fsrsEnabled && (
                        <InfoRow label={l('Kolaylık', 'Ease')} value={card.factor > 0 ? formatPercent(card.factor / 10, locale) : '—'} />
                    )}
                    <InfoRow label={l('Tekrar sayısı', 'Reviews')} value={String(card.reps)} />
                    <InfoRow label={l('Unutma sayısı', 'Lapses')} value={String(card.lapses)} highlight={card.lapses > 0} />
                </InfoSection>

                {memory ? (
                    <InfoSection title={l('FSRS hafıza durumu', 'FSRS Memory State')}>
                        <InfoRow
                            label={l('Hafıza gücü (stability)', 'Stability')}
                            value={l(`${memory.stability.toFixed(2).replace('.', ',')} gün`, `${memory.stability.toFixed(2)} days`)}
                        />
                        <InfoRow
                            label={l('Zorluk', 'Difficulty')}
                            value={formatPercent(((memory.difficulty - 1) / 9) * 100, locale)}
                        />
                        {retrievability !== null && (
                            <InfoRow
                                label={l('Hatırlanabilirlik', 'Retrievability')}
                                value={formatPercent(retrievability * 100, locale)}
                            />
                        )}
                        {cardData.desiredRetention !== undefined && (
                            <InfoRow
                                label={l('Hedeflenen hatırlama', 'Desired retention')}
                                value={formatPercent(cardData.desiredRetention * 100, locale)}
                            />
                        )}
                    </InfoSection>
                ) : null}

                <InfoSection title={l('Teknik bilgi', 'Technical Information')}>
                    <InfoRow
                        label={l('İlk çalışma', 'First review')}
                        value={firstReviewAt ? formatDateTime(firstReviewAt) : l('Hiç çalışılmadı', 'Never studied')}
                    />
                    <InfoRow
                        label={l('Son çalışma', 'Last review')}
                        value={lastAnswered ? formatDateTime(new Date(lastAnswered)) : l('Hiç çalışılmadı', 'Never studied')}
                    />
                    <InfoRow
                        label={l('Ortalama süre', 'Average time')}
                        value={answeredReviews.length > 0 ? formatTime(totalReviewMs / answeredReviews.length) : '—'}
                    />
                    <InfoRow
                        label={l('Toplam süre', 'Total time')}
                        value={answeredReviews.length > 0 ? formatTime(totalReviewMs) : '—'}
                    />
                    <InfoRow label={l('Kart şablonu', 'Card template')} value={template ? localizeCardTemplateName(locale, template) : `#${card.ord + 1}`} />
                </InfoSection>

                <InfoSection title={`${l('Çalışma geçmişi', 'Review History')} (${reviews.length})`}>
                    {reviews.length === 0 && (
                        <Text style={styles.emptyHint}>{l('Bu kart henüz hiç çalışılmadı.', 'This card has not been reviewed yet.')}</Text>
                    )}

                    {reviews.length > 0 && !stackedHistory ? (
                        <View style={styles.tableHeader}>
                            <Text style={[styles.th, styles.colDate]}>{l('Tarih', 'Date')}</Text>
                            <Text style={[styles.th, styles.colAnswer]}>{l('Yanıt', 'Answer')}</Text>
                            <Text style={[styles.th, styles.colInterval]}>{l('Aralık', 'Interval')}</Text>
                            <Text style={[styles.th, styles.colEase]}>{l('Kolaylık', 'Ease')}</Text>
                            <Text style={[styles.th, styles.colTime]}>{l('Süre', 'Time')}</Text>
                            <Text style={[styles.th, styles.colType]}>{l('Tür', 'Type')}</Text>
                        </View>
                    ) : null}

                    {history.map((rev, index) => {
                        const ease = easeLabel(rev.ease);
                        const date = new Date(rev.id);
                        const rowStyle = [styles.tableRow, index % 2 === 0 && styles.tableRowEven];
                        // Large text leaves no room for six columns: the answer keeps a line of its
                        // own and the figures run on under it.
                        if (stackedHistory) {
                            return (
                                <View key={rev.id} style={[...rowStyle, styles.stackedRow]}>
                                    <View style={styles.stackedTop}>
                                        <Text style={[styles.td, styles.answer, { color: ease.color }]}>{ease.text}</Text>
                                        <Text style={styles.td}>{formatDateTime(date)}</Text>
                                    </View>
                                    <Text style={styles.tdMuted}>
                                        {[formatIvl(rev.ivl), revlogFactorText(rev.factor, locale), formatTime(rev.time), reviewTypeLabel(rev.type)].filter(Boolean).join(' · ')}
                                    </Text>
                                </View>
                            );
                        }
                        return (
                            <View key={rev.id} style={rowStyle}>
                                <View style={styles.colDate}>
                                    <Text style={styles.td}>{formatDate(date)}</Text>
                                    <Text style={styles.tdMuted}>{formatClock(date)}</Text>
                                </View>
                                <Text style={[styles.td, styles.answer, styles.colAnswer, { color: ease.color }]}>{ease.text}</Text>
                                <Text style={[styles.td, styles.colInterval]}>{formatIvl(rev.ivl)}</Text>
                                <Text style={[styles.td, styles.colEase]}>{revlogFactorText(rev.factor, locale)}</Text>
                                <Text style={[styles.td, styles.colTime]}>{formatTime(rev.time)}</Text>
                                <Text style={[styles.td, styles.colType]}>{reviewTypeLabel(rev.type)}</Text>
                            </View>
                        );
                    })}
                </InfoSection>

                <View style={{ height: 40 }} />
            </ScrollView>
        </SafeAreaView>
    );
}

/** A titled card of Card Info's figures; its rows sit close together, as a table's do. */
function InfoSection({ title, children }: { title: string; children: ReactNode }) {
    return (
        <Card padded title={title} style={sectionStyles.card}>
            <View>{children}</View>
        </Card>
    );
}

const sectionStyles = StyleSheet.create({
    card: { marginBottom: Spacing.md },
});

function InfoRow({ label, value, highlight, dotColor }: {
    label: string;
    value: string;
    highlight?: boolean;
    dotColor?: string;
}) {
    const colors = useThemeColors();
    const infoStyles = useMemo(() => createInfoStyles(colors), [colors]);
    return (
        <View style={infoStyles.row}>
            <Text style={infoStyles.label}>{label}</Text>
            <View style={infoStyles.valueGroup}>
                {dotColor ? <View style={[infoStyles.valueDot, { backgroundColor: dotColor }]} /> : null}
                <Text style={[infoStyles.value, highlight && infoStyles.valueHighlight]}>{value}</Text>
            </View>
        </View>
    );
}

function createInfoStyles(colors: ColorScheme) {
    return StyleSheet.create({
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.s6 },
    label: { fontSize: FontSize.sm, color: colors.textMuted, flexShrink: 0 },
    valueGroup: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: Spacing.s6 },
    valueDot: { width: 10, height: 10, borderRadius: 5 },
    value: { flexShrink: 1, textAlign: 'right', fontSize: FontSize.sm, fontWeight: '500', color: colors.textPrimary },
    // A lapse count above zero is the figure that says the card is in trouble.
    valueHighlight: { color: colors.danger },
    });
}

function createStyles(colors: ColorScheme) {
    return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.bgPrimary },
    content: { flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center', padding: Spacing.lg },

    tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.s6 },

    emptyHint: { fontSize: FontSize.sm, color: colors.textMuted, paddingVertical: Spacing.s6 },

    // The columns keep a gap, and the date and its hour take a line each: side by side they ran
    // into the answer ("08:31İyi") on some rows and wrapped on others.
    colDate: { flex: 1.5 },
    colAnswer: { flex: 0.95 },
    colInterval: { flex: 0.95 },
    colEase: { flex: 1.15 },
    colTime: { flex: 0.9 },
    colType: { flex: 1.2 },
    answer: { fontWeight: '600' },
    stackedRow: { flexDirection: 'column', gap: Spacing.xxs },
    stackedTop: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.md },
    tableHeader: {
        flexDirection: 'row',
        gap: Spacing.s6,
        paddingVertical: Spacing.s6,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    th: {
        fontSize: FontSize.xs,
        fontWeight: '600',
        color: colors.textMuted,
    },
    tableRow: { flexDirection: 'row', gap: Spacing.s6, paddingVertical: Spacing.s6 },
    tableRowEven: { backgroundColor: colors.bgSecondary },
    td: { fontSize: FontSize.xs, color: colors.textSecondary },
    tdMuted: { fontSize: FontSize.xs, color: colors.textMuted },

    // Clear of the native sheet's grabber.
    headerUnderGrabber: { paddingTop: Spacing.md },
    emptyState: { flex: 1 },
    });
}
