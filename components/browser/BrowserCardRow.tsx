import type { Dispatch, SetStateAction } from 'react';
import { View, TouchableOpacity, Platform, Pressable, StyleSheet } from 'react-native';
import { webContextMenuProps } from '../../lib/webContextMenu';
import { Text } from '../AppText';
import { useRouter } from 'expo-router';
import { FontSize, type ColorScheme } from '../../constants/theme';
import { PRESS_OPACITY } from '../../constants/motion';
import { useCrampedText } from '../../hooks/useCrampedText';
import type { StudyCard, AppSettings, Subject } from '../../lib/types';
import { FLAG_COLORS, type CardFlag, type Deck, type NoteType } from '../../lib/models';
import type { BrowserTableMode } from '../../lib/studyRepository';
import { humanizeCardText } from '../../lib/displayText';
import { extractBrowserThumbnailFilename } from '../../lib/browserThumbnail';
import { BrowserThumbnail } from './BrowserThumbnail';
import { cardFlagName, counterFor, localizeNoteTypeName, localizeTopicName, type SupportedLocale } from '../../lib/i18n';
import { formatDecimal } from '../../lib/statsPresentation';
import { expandSelectedCardsToNotes, toggleSelectedSuspend } from '../../lib/browserSelection';
import { longPressHaptic } from '../../lib/haptics';
import type { BrowserI18n } from './types';
import type { BrowserStyles } from './browserStyles';
import { formatLastReview, formatNewPosition, formatNextDue, newQueuePosition } from './browserHelpers';
import PencilGlyph from '../PencilGlyph';
import InfoCircleGlyph from '../InfoCircleGlyph';
import FlagGlyph from '../FlagGlyph';
import StarGlyph from '../StarGlyph';
import CardsGlyph from '../CardsGlyph';
import { ClockGlyph, PauseGlyph, PlayGlyph } from '../UiGlyphs';
import { Button, IconButton } from '../ui/Button';
import { focusFaceProps } from '../ui/focusFace';
import { Checkbox } from '../ui/Choice';
import { isCatalogCopyBlocked } from '../../lib/catalogProtection';
import { HOVER_CARD_DATA, ROW_PRIMARY_DATA } from '../../lib/webHover';

/** Web: the card tints and rings as a whole around the question that opens it (lib/webHover.ts). */
const CARD_PROPS = (Platform.OS === 'web' ? { dataSet: HOVER_CARD_DATA } : {}) as object;
const CARD_PRIMARY_PROPS = (Platform.OS === 'web' ? { dataSet: ROW_PRIMARY_DATA } : {}) as object;

interface BrowserCardRowProps {
    item: StudyCard;
    browserFontScale: number;
    bumpDataVersion: () => void;
    colors: ColorScheme;
    deckById: Map<number, Deck>;
    expandedCard: number | null;
    l: BrowserI18n['l'];
    locale: SupportedLocale;
    noteTypes: NoteType[];
    reload: () => void;
    router: ReturnType<typeof useRouter>;
    selectedCardIds: Set<number>;
    selectionMode: boolean;
    setExpandedCard: Dispatch<SetStateAction<number | null>>;
    setSelectionMode: Dispatch<SetStateAction<boolean>>;
    settings: AppSettings;
    showAnswerSnippet: boolean;
    showImageThumbnails?: boolean;
    onOpenImage?: (card: StudyCard) => void;
    showScheduleDetails: boolean;
    styles: BrowserStyles;
    subject: (id: string) => Subject | undefined;
    t: BrowserI18n['t'];
    tableMode: BrowserTableMode;
    toggleCardSelection: (cardId: number) => void;
    toggleSuspend: (cardId: number, isSuspended: boolean) => void;
}

/** One row of the card list: the card or note, its meta line and its expanded details. */
export function BrowserCardRow({
    item,
    browserFontScale,
    bumpDataVersion,
    colors,
    deckById,
    expandedCard,
    l,
    locale,
    noteTypes,
    reload,
    router,
    selectedCardIds,
    selectionMode,
    setExpandedCard,
    setSelectionMode,
    settings,
    showAnswerSnippet,
    showImageThumbnails = false,
    onOpenImage,
    showScheduleDetails,
    styles,
    subject,
    t,
    tableMode,
    toggleCardSelection,
    toggleSuspend,
}: BrowserCardRowProps) {
    // Large text on a narrow window: each line of the row may take a second one.
    const lines = useCrampedText() ? 2 : 1;
    const n = counterFor(l);
    const decimal = (value: number, digits: number) => formatDecimal(value, locale, digits, true);
    const isExpanded = expandedCard === item.cardId;
    const isSelected = selectedCardIds.has(item.cardId);
    const sub = subject(item.subject);
    const flag = (item.rawCard?.flags ?? 0) as CardFlag;
    const noteSummary = item.browserNoteSummary;
    const isNotesMode = tableMode === 'notes' && noteSummary !== undefined;
    const rowNoteType = item.rawNote
        ? noteTypes.find((noteType) => noteType.id === item.rawNote?.noteTypeId)
        : undefined;

    const thumbnailFilename = showImageThumbnails ? extractBrowserThumbnailFilename(item, rowNoteType) : null;

    const isNewCard = item.state.status === 'new';
    const newPosition = isNewCard ? newQueuePosition(item.rawCard) : null;
    // Anki's Deck column names the home deck of a card a filtered deck holds: "Filter (Home)".
    const deckName = deckById.get(item.deckId)?.name ?? sub?.name ?? item.subject;
    const homeDeckName = item.rawCard?.odid ? deckById.get(item.rawCard.odid)?.name : undefined;
    const cardDeckText = (homeDeckName ? `${deckName} (${homeDeckName})` : deckName).replaceAll('::', ' › ');
    const statusColor = item.state.status === 'learning' ? colors.stateLabelLearn : colors.stateLabelReview;
    const noteDeckText = isNotesMode
        ? noteSummary.deckCount > 1
            ? l(`${noteSummary.deckCount} deste`, `${noteSummary.deckCount} decks`)
            : (noteSummary.deckNames[0] ?? deckById.get(item.deckId)?.name ?? item.subject).replaceAll('::', ' › ')
        : '';
    const noteScheduleText = isNotesMode
        ? [
            l(`${n(noteSummary.cardCount)} kart`, `${n(noteSummary.cardCount)} cards`),
            noteSummary.averageIntervalDays == null
                ? null
                : l(`Ort. aralık ${decimal(noteSummary.averageIntervalDays, 1)} gün`, `Avg. interval ${decimal(noteSummary.averageIntervalDays, 1)} days`),
            l(`${n(noteSummary.totalReviews)} tekrar`, `${n(noteSummary.totalReviews)} reviews`),
        ].filter(Boolean).join(' · ')
        : '';

    const toggleRow = () => (selectionMode
        ? toggleCardSelection(item.cardId)
        : setExpandedCard(isExpanded ? null : item.cardId));
    const startSelection = () => {
        longPressHaptic();
        if (!selectionMode) setSelectionMode(true);
        toggleCardSelection(item.cardId);
    };
    // On the web the row holds the edit button, and a <button> may not hold another, so the
    // question and answer area is the button that opens the row: a keyboard and a screen reader
    // reach it as one, with its expanded state, and the edit button beside it.
    const bodyIsControl = !selectionMode;
    const bodyProps = bodyIsControl
        ? {
            onPress: toggleRow,
            onLongPress: startSelection,
            ...webContextMenuProps(startSelection),
            ...CARD_PRIMARY_PROPS,
            accessibilityRole: 'button' as const,
            accessibilityState: { expanded: isExpanded },
            'aria-expanded': isExpanded,
        }
        : null;
    const Body = bodyIsControl ? Pressable : View;
    // A free Gold-week catalog card's text cannot be selected for copying in a browser
    // (docs/DENEME_VE_DAVET.md); on iPhone a row's text is never selectable.
    const copyBlocked = Platform.OS === 'web' && isCatalogCopyBlocked(item.rawNote);

    return (
        <TouchableOpacity
            style={[
                styles.cardItem,
                // The whole row carries the state, so the tint is unbroken rather than painted
                // onto the header, the answer box and the detail block separately. Selection
                // comes last: while picking cards, what is selected matters more than why a
                // row is out of the queue.
                isSelected && styles.cardItemSelected,
                copyBlocked && webNoSelect,
            ]}
            onPress={toggleRow}
            onLongPress={startSelection}
            activeOpacity={PRESS_OPACITY.plain}
            {...(bodyIsControl ? CARD_PROPS : null)}
            // A right click starts selecting from this card, as a long press does on iPhone.
            {...webContextMenuProps(selectionMode ? null : startSelection)}
            accessibilityRole={selectionMode ? 'checkbox' : undefined}
            accessible={selectionMode}
            // On the web the body below is the Tab stop while the row is not a checkbox.
            focusable={Platform.OS === 'web' ? !bodyIsControl : undefined}
            accessibilityState={selectionMode ? { checked: isSelected } : undefined}
            aria-checked={selectionMode ? isSelected : undefined}
        >
            <View style={styles.cardItemHeader}>
                {selectionMode && <View style={styles.selectionMark}><Checkbox checked={isSelected} /></View>}
                {thumbnailFilename && onOpenImage && !selectionMode ? (
                    <BrowserThumbnail filename={thumbnailFilename} onOpen={() => onOpenImage(item)} />
                ) : null}
                <Body style={styles.cardBody} {...bodyProps}>
                    {/* The card's state as words above the question: learning or review, then
                        suspended or buried, instead of painting the whole row. */}
                    {!isNotesMode && (item.state.status !== 'new' || item.state.suspended || item.state.buried) ? (
                        <Text style={styles.stateLabel} numberOfLines={1}>
                            {item.state.status !== 'new' ? (
                                <Text style={{ color: statusColor }}>
                                    {item.state.status === 'learning' ? t('anki.learn') : t('anki.review')}
                                </Text>
                            ) : null}
                            {item.state.status !== 'new' && (item.state.suspended || item.state.buried) ? (
                                <Text style={{ color: colors.textMuted }}>{' · '}</Text>
                            ) : null}
                            {item.state.suspended ? (
                                <Text style={{ color: colors.stateLabelLearn }}>{l('Askıda', 'Suspended')}</Text>
                            ) : item.state.buried ? (
                                <Text style={{ color: colors.textMuted }}>{l('Gömülü', 'Buried')}</Text>
                            ) : null}
                        </Text>
                    ) : null}
                    <Text
                        style={[
                            styles.cardQuestion,
                            {
                                fontSize: FontSize.md * browserFontScale,
                                lineHeight: 20 * browserFontScale,
                            },
                        ]}
                        numberOfLines={isExpanded ? undefined : lines}
                    >
                        {humanizeCardText(item.question, { showAudioFilenames: settings.showBrowserAudioFilenames, showImageIcon: false }) || l('(boş)', '(empty)')}
                    </Text>
                    <View style={[styles.cardMeta]}>
                        <Text style={[styles.cardTopic]} numberOfLines={lines}>
                            {isNotesMode
                                ? `${rowNoteType ? localizeNoteTypeName(locale, rowNoteType.name) : l('Not', 'Note')} · ${noteDeckText}`
                                : `${cardDeckText}${item.topic ? ` · ${localizeTopicName(locale, item.topic)}` : ''}`}
                        </Text>
                    </View>
                    {showAnswerSnippet && !isExpanded && (
                        <Text
                            style={[
                                styles.answerSnippet,
                                { fontSize: 11 * browserFontScale, lineHeight: 15 * browserFontScale },
                            ]}
                            numberOfLines={lines}
                        >
                            {humanizeCardText(item.answer, { showAudioFilenames: settings.showBrowserAudioFilenames, showImageIcon: false }) || '—'}
                        </Text>
                    )}
                    {showScheduleDetails && (
                        <View style={local.scheduleRow}>
                            {isNotesMode
                                ? <CardsGlyph color={styles.scheduleMeta.color} size={Math.round(11 * browserFontScale)} />
                                : <ClockGlyph color={styles.scheduleMeta.color} size={Math.round(11 * browserFontScale)} />}
                            <Text
                                style={[
                                    styles.scheduleMeta,
                                    local.scheduleText,
                                    { fontSize: FontSize.xs * browserFontScale, lineHeight: 14 * browserFontScale },
                                ]}
                                numberOfLines={lines}
                            >
                                {isNotesMode
                                    ? noteScheduleText
                                    : `${l('Son:', 'Last:')} ${formatLastReview(item.state.lastReviewedAtMs, locale)} · ${l('Sonraki:', 'Next:')} ${formatNextDue(item.state, settings.dayRolloverHour, locale, newPosition)}`}
                            </Text>
                        </View>
                    )}
                </Body>
                <View style={[styles.cardActions]}>
                    {!selectionMode && (
                        // A full 44-point button; its negative margin keeps the pencil where
                        // it sat, so the row stays compact.
                        <IconButton
                            style={styles.editBtn}
                            onPress={() => router.push(`/editor?cardId=${item.cardId}`)}
                            accessibilityLabel={isNotesMode ? l('Notu düzenle', 'Edit note') : l('Kartı düzenle', 'Edit card')}
                        >
                            {/* The pencil's own 24-point slot is the face: in a browser the hover tint
                                and focus ring circle it inside the card, clear of the flag under it. */}
                            <View style={styles.editFace} {...focusFaceProps}>
                                <PencilGlyph color={colors.textSecondary} size={20} />
                            </View>
                        </IconButton>
                    )}
                    {item.noteMarked && (
                        <View style={styles.statusIcon} accessible accessibilityLabel={l('Not işaretli', 'Note is marked')}>
                            <StarGlyph color={colors.marked} size={16} />
                        </View>
                    )}
                    {!isNotesMode && flag > 0 && (
                        <View
                            style={styles.statusIcon}
                            accessible
                            accessibilityLabel={l(`Bayrak: ${cardFlagName(locale, flag)}`, `Flag: ${cardFlagName(locale, flag)}`)}
                        >
                            <FlagGlyph color={FLAG_COLORS[flag].color} size={16} filled />
                        </View>
                    )}
                </View>
            </View>

            {isExpanded && !selectionMode && (
                <View style={styles.expandedContent}>
                    <View style={styles.answerBox}>
                        <Text style={styles.answerLabel}>{isNotesMode ? l('İlk kartın cevabı', 'First card answer') : l('Cevap', 'Answer')}</Text>
                        <Text style={[styles.answerContent, { fontSize: FontSize.md * browserFontScale, lineHeight: 22 * browserFontScale }]}>{humanizeCardText(item.answer, { showAudioFilenames: settings.showBrowserAudioFilenames, showImageIcon: false }) || '—'}</Text>
                    </View>

                    <View style={styles.cardDetails}>
                        {isNotesMode ? (
                            <>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>{l('Oluşturulan kartlar', 'Generated cards')}</Text>
                                    <Text style={styles.detailValue}>{noteSummary.cardCount}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>{l('Desteler', 'Decks')}</Text>
                                    <Text style={styles.detailValue}>{noteSummary.deckCount}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>{l('Ortalama aralık', 'Average interval')}</Text>
                                    <Text style={styles.detailValue}>{noteSummary.averageIntervalDays == null ? '—' : `${decimal(noteSummary.averageIntervalDays, 1)} ${l('gün', 'days')}`}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>{l('Ortalama kolaylık', 'Average ease')}</Text>
                                    <Text style={styles.detailValue}>{noteSummary.averageEaseFactor == null ? l('Yeni', 'New') : decimal(noteSummary.averageEaseFactor, 2)}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>{l('Toplam tekrar / unutma', 'Total reviews / lapses')}</Text>
                                    <Text style={styles.detailValue}>{n(noteSummary.totalReviews)} / {n(noteSummary.totalLapses)}</Text>
                                </View>
                            </>
                        ) : (
                            <>
                                {/* A new card has no interval or ease yet, and its due is a queue
                                    position, not a date: Anki shows "(new)" and "New #12". */}
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>{l('Aralık', 'Interval')}</Text>
                                    <Text style={styles.detailValue}>{isNewCard ? l('(yeni)', '(new)') : `${n(item.state.interval)} ${l('gün', 'days')}`}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>{l('Kolaylık', 'Ease')}</Text>
                                    <Text style={styles.detailValue}>{isNewCard ? l('(yeni)', '(new)') : decimal(item.state.easeFactor, 2)}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>{l('Sonraki gösterim', 'Due')}</Text>
                                    <Text style={styles.detailValue}>
                                        {isNewCard
                                            ? newPosition !== null ? formatNewPosition(newPosition, locale) : l('Yeni', 'New')
                                            : item.state.status === 'learning' ? l('Öğrenme sırasında', 'In learning') : item.state.dueDate}
                                    </Text>
                                </View>
                            </>
                        )}
                    </View>

                    <Button
                        variant="secondary"
                        size="compact"
                        onPress={() => {
                            if (isNotesMode) {
                                toggleSelectedSuspend(expandSelectedCardsToNotes([item.cardId]), settings.dayRolloverHour);
                                bumpDataVersion();
                                reload();
                            } else {
                                toggleSuspend(item.cardId, item.state.suspended);
                            }
                        }}
                        icon={item.state.suspended
                            ? <PlayGlyph color={colors.textPrimary} size={16} />
                            : <PauseGlyph color={colors.textPrimary} size={16} />}
                        label={isNotesMode
                            ? item.state.suspended
                                ? l('Notun kartlarını askıdan çıkar', 'Unsuspend Note Cards')
                                : l('Notun kartlarını askıya al', 'Suspend Note Cards')
                            : item.state.suspended
                                ? l('Askıdan çıkar', 'Unsuspend')
                                : t('anki.suspend')}
                    />
                    <Button
                        variant="secondary"
                        size="compact"
                        style={styles.cardInfoBtn}
                        icon={<InfoCircleGlyph color={colors.textPrimary} size={16} />}
                        label={l('Kart bilgisi', 'Card info')}
                        accessibilityLabel={isNotesMode ? l('Notun ilk kartının bilgisi', "Info for the note's first card") : l('Kart bilgisi', 'Card info')}
                        onPress={() => router.push(`/card-info?cardId=${item.cardId}`)}
                    />
                </View>
            )}
        </TouchableOpacity>
    );
}

const local = StyleSheet.create({
    scheduleRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 1 },
    scheduleText: { flex: 1, minWidth: 0, marginTop: 0 },
});

const webNoSelect = { userSelect: 'none', WebkitUserSelect: 'none' } as unknown as object;
