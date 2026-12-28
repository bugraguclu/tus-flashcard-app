import React, { useMemo } from 'react';
import {
    View,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
    Linking,
    Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, TextScaleCap } from './AppText';
import { useThemeColors, type ColorScheme, Spacing, FontSize } from '../constants/theme';
import { PRESS_OPACITY } from '../constants/motion';
import type { Subject } from '../lib/types';
import type { DeckTreeNode } from '../lib/deckManager';
import { getDeckDisplayName } from '../lib/models';
import { localizeTopicName } from '../lib/i18n';
import { useI18n } from '../hooks/useI18n';
import { useRunningStopwatchCaption } from '../hooks/useRunningStopwatchCaption';
import InfoCircleGlyph from './InfoCircleGlyph';
import CardsGlyph from './CardsGlyph';
import StatsGlyph from './StatsGlyph';
import GearGlyph from './GearGlyph';
import CalendarGlyph from './CalendarGlyph';
import DisclosureChevron from './DisclosureChevron';
import { StopwatchIcon } from './stopwatch/StopwatchIcons';
import { Button, IconButton } from './ui/Button';
import { HIT_TARGET, Radius } from './ui/tokens';
import { BookGlyph, DeckGlyph, FolderGlyph } from './UiGlyphs';
import { HOVER_CARD_DATA, ROW_PRIMARY_DATA } from '../lib/webHover';

export const SIDEBAR_WIDTH = 292;

/** Web: a deck's row tints and rings as a whole around its name button (lib/webHover.ts). */
const DECK_ROW_PROPS = (Platform.OS === 'web' ? { dataSet: HOVER_CARD_DATA } : {}) as object;
const DECK_PRIMARY_PROPS = (Platform.OS === 'web' ? { dataSet: ROW_PRIMARY_DATA } : {}) as object;

type SidebarProps = {
    isWide: boolean;
    sidebarOpen: boolean;
    subjects: Subject[];
    selectedSubject: string | null;
    selectedTopic: string | null;
    expandedSubject: string | null;
    totalCards: number;
    getSubjectCount: (subjectId: string) => number;
    getTopicCount: (subjectId: string, topic: string) => number;
    getTopicsForSubject: (subjectId: string) => string[];
    /** When a deck is being studied, replace the course list with that deck's live subtree. */
    deckTree?: DeckTreeNode[];
    activeDeckName?: string | null;
    expandedDeckNames?: Set<string>;
    onDeckPress?: (deckName: string) => void;
    onToggleDeckExpand?: (deckName: string) => void;
    onAllPress: () => void;
    onSubjectPress: (subjectId: string) => void;
    onToggleExpand: (subjectId: string) => void;
    onTopicPress: (subjectId: string, topic: string) => void;
    navigate: (path: string) => void;
    /** Stats screen target; the layout points it at the active deck's stats when one is open. */
    statsPath?: string;
};

/** Marks the deck, course or topic being studied for screen readers on the web. */
function currentProps(current: boolean): object {
    return current ? { 'aria-current': 'true' } : {};
}

/** Web-only tooltip via HTML title attribute */
function webTitle(text: string): Record<string, string> {
    return Platform.OS === 'web' ? { title: text } : {};
}

function DeckFolderIcon({ color, root = false }: { color: string; root?: boolean }) {
    return root ? <DeckGlyph color={color} size={20} /> : <FolderGlyph color={color} size={20} />;
}

export function Sidebar(props: SidebarProps) {
    const { t, l, locale } = useI18n();
    const runningStopwatch = useRunningStopwatchCaption();
    const colors = useThemeColors();
    const styles = useMemo(() => createStyles(colors), [colors]);
    const {
        isWide,
        sidebarOpen,
        subjects,
        selectedSubject,
        selectedTopic,
        expandedSubject,
        totalCards,
        getSubjectCount,
        getTopicCount,
        getTopicsForSubject,
        deckTree = [],
        activeDeckName = null,
        expandedDeckNames = new Set<string>(),
        onDeckPress,
        onToggleDeckExpand,
        onAllPress,
        onSubjectPress,
        onToggleExpand,
        onTopicPress,
        navigate,
        statsPath = '/stats',
    } = props;
    // On an iPad the column runs under the status bar and the home indicator; a browser has neither.
    const insets = useSafeAreaInsets();
    // On narrow screens the closed drawer is only moved off-screen, so it must also leave the
    // Tab order and the screen-reader tree; otherwise focus lands on controls nobody can see.
    const hidden = !isWide && !sidebarOpen;

    const renderDeckNodes = (nodes: DeckTreeNode[], depth = 0): React.ReactNode => nodes.map((node) => {
        const { deck, children } = node;
        const hasChildren = children.length > 0;
        const isExpanded = expandedDeckNames.has(deck.name);
        const isSelected = activeDeckName === deck.name;

        return (
            <View key={deck.id}>
                <View
                    style={[
                        styles.deckRow,
                        depth === 0 && styles.deckRootRow,
                        isSelected && styles.deckRowActive,
                        { marginLeft: Math.min(depth, 4) * 14 },
                    ]}
                    {...DECK_ROW_PROPS}
                >
                    {hasChildren ? (
                        <IconButton
                            style={styles.deckExpandBtn}
                            onPress={() => onToggleDeckExpand?.(deck.name)}
                            // The row is 44 tall; the slop makes up the 32-wide column to a full target.
                            hitSlop={{ left: 6, right: 6, top: 1, bottom: 1 }}
                            accessibilityLabel={isExpanded ? t('sidebar.hideSubdecks') : t('sidebar.showSubdecks')}
                            expanded={isExpanded}
                        >
                            <DisclosureChevron
                                color={isExpanded || isSelected ? colors.accent : colors.textMuted}
                                expanded={isExpanded}
                                size={16}
                            />
                        </IconButton>
                    ) : (
                        <View style={styles.deckLeafMarker}>
                            <View style={[styles.deckLeafDot, isSelected && styles.deckLeafDotActive]} />
                        </View>
                    )}
                    <TouchableOpacity
                        activeOpacity={PRESS_OPACITY.plain}
                        style={styles.deckItem}
                        // A root deck's row spends a point of its 44 on each edge.
                        hitSlop={{ top: 1, bottom: 1 }}
                        onPress={() => onDeckPress?.(deck.name)}
                        accessibilityRole="button"
                        accessibilityLabel={deck.name.replaceAll('::', ' › ')}
                        accessibilityState={{ selected: isSelected }}
                        {...currentProps(isSelected)}
                        {...DECK_PRIMARY_PROPS}
                    >
                        <View style={[
                            styles.deckIcon,
                            depth === 0 && styles.deckRootIcon,
                            isSelected && styles.deckIconActive,
                        ]}>
                            <DeckFolderIcon
                                color={isSelected ? colors.onAccent : colors.accent}
                                root={depth === 0}
                            />
                        </View>
                        <Text
                            numberOfLines={2}
                            style={[
                                styles.deckName,
                                depth === 0 && styles.deckRootName,
                                isSelected && styles.deckNameActive,
                            ]}
                        >
                            {getDeckDisplayName(deck.name)}
                        </Text>
                        <View style={[styles.deckCount, isSelected && styles.deckCountActive]}>
                            <Text style={[styles.deckCountText, isSelected && styles.deckCountTextActive]}>
                                {node.totalCards}
                            </Text>
                        </View>
                    </TouchableOpacity>
                </View>
                {hasChildren && isExpanded ? renderDeckNodes(children, depth + 1) : null}
            </View>
        );
    });

    return (
        // A panel of a fixed width: its names and buttons stop growing where a bar's do.
        <TextScaleCap>
            <View
                style={[styles.sidebar, { paddingTop: insets.top, paddingBottom: insets.bottom }, hidden && styles.sidebarHidden, { pointerEvents: hidden ? 'none' : 'auto' }]}
                aria-hidden={hidden}
            >
                <TouchableOpacity
                    activeOpacity={PRESS_OPACITY.plain}
                    style={styles.sidebarHeader}
                    onPress={() => navigate('/decks')}
                    accessibilityRole="button"
                    accessibilityLabel={t('tabs.backToDecks')}
                    {...webTitle(t('tabs.backToDecks'))}
                >
                    <Text style={styles.sidebarTitle}>TusAnkim</Text>
                    <Text style={styles.sidebarSubtitle}>{t('sidebar.spacedRepetition')}</Text>
                </TouchableOpacity>

                <ScrollView style={styles.subjectList} showsVerticalScrollIndicator={false}>
                    {deckTree.length > 0 ? renderDeckNodes(deckTree) : <><TouchableOpacity
                        activeOpacity={PRESS_OPACITY.plain}
                        style={[styles.subjectItem, !selectedSubject && !selectedTopic && styles.subjectItemActive]}
                        onPress={onAllPress}
                    >
                        <View style={styles.subjectIconSlot}><CardsGlyph color={colors.textSecondary} size={16} /></View>
                        <Text style={[styles.subjectName, !selectedSubject && !selectedTopic && styles.subjectNameActive]}>
                            {t('sidebar.allCourses')}
                        </Text>
                        <View style={[styles.subjectCount, !selectedSubject && !selectedTopic && styles.subjectCountActive]}>
                            <Text style={[styles.subjectCountText, !selectedSubject && !selectedTopic && styles.subjectCountTextActive]}>
                                {totalCards}
                            </Text>
                        </View>
                    </TouchableOpacity>

                    {subjects.map((subject) => {
                        const isExpanded = expandedSubject === subject.id;
                        const isSelected = selectedSubject === subject.id && !selectedTopic;

                        return (
                            <View key={subject.id}>
                                <View style={[styles.subjectRow, isSelected && styles.subjectItemActive]}>
                                    <TouchableOpacity
                                        activeOpacity={PRESS_OPACITY.plain}
                                        style={styles.subjectItem}
                                        onPress={() => onSubjectPress(subject.id)}
                                        {...webTitle(`${subject.name} — ${t('common.study')}`)}
                                        accessibilityRole="button"
                                        accessibilityLabel={`${subject.name}, ${getSubjectCount(subject.id)}`}
                                        accessibilityState={{ selected: isSelected }}
                                        {...currentProps(isSelected)}
                                    >
                                        <View style={styles.subjectIconSlot}><BookGlyph color={isSelected ? colors.accent : colors.textSecondary} size={16} /></View>
                                        <Text style={[styles.subjectName, isSelected && styles.subjectNameActive]}>
                                            {subject.name}
                                        </Text>
                                        <View style={[styles.subjectCount, isSelected && styles.subjectCountActive]}>
                                            <Text style={[styles.subjectCountText, isSelected && styles.subjectCountTextActive]}>
                                                {getSubjectCount(subject.id)}
                                            </Text>
                                        </View>
                                    </TouchableOpacity>
                                    <IconButton
                                        onPress={() => onToggleExpand(subject.id)}
                                        accessibilityLabel={isExpanded ? t('sidebar.hideTopics') : t('sidebar.showTopics')}
                                        expanded={isExpanded}
                                        tooltip={isExpanded ? t('sidebar.hideTopics') : t('sidebar.showTopics')}
                                    >
                                        <DisclosureChevron
                                            color={isExpanded ? colors.accent : colors.textMuted}
                                            expanded={isExpanded}
                                            size={16}
                                        />
                                    </IconButton>
                                </View>

                                {isExpanded && getTopicsForSubject(subject.id).map((topic) => {
                                    const isTopicSelected = selectedSubject === subject.id && selectedTopic === topic;
                                    return (
                                        <TouchableOpacity
                                            activeOpacity={PRESS_OPACITY.plain}
                                            key={topic}
                                            style={[styles.topicItem, isTopicSelected && styles.topicItemActive]}
                                            onPress={() => onTopicPress(subject.id, topic)}
                                            accessibilityRole="button"
                                            accessibilityLabel={`${localizeTopicName(locale, topic)}, ${getTopicCount(subject.id, topic)}`}
                                            accessibilityState={{ selected: isTopicSelected }}
                                            {...currentProps(isTopicSelected)}
                                        >
                                            <View style={[styles.topicDot, isTopicSelected && styles.topicDotActive]} />
                                            <Text style={[styles.topicName, isTopicSelected && styles.topicNameActive]}>
                                                {localizeTopicName(locale, topic)}
                                            </Text>
                                            <Text style={[styles.topicCount, isTopicSelected && styles.topicCountActive]}>
                                                {getTopicCount(subject.id, topic)}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        );
                    })}</>}
                </ScrollView>

                <View style={styles.sidebarActions}>
                    <Button label={l('Yardım Merkezi', 'Help Center')} variant="secondary" size="compact" icon={<InfoCircleGlyph color={colors.textSecondary} size={20} />} onPress={() => navigate('/help')} style={styles.settingsBtn} />
                    <View style={styles.actionRow}>
                        <Button
                            label={t('sidebar.myCards')}
                            variant="secondary"
                            size="compact"
                            icon={<CardsGlyph color={colors.textSecondary} size={16} />}
                            onPress={() => navigate('/browser')}
                            style={styles.actionBtn}
                        />
                        <Button
                            label={t('tabs.statistics')}
                            variant="secondary"
                            size="compact"
                            icon={<StatsGlyph color={colors.textSecondary} size={16} />}
                            onPress={() => navigate(statsPath)}
                            accessibilityLabel={t('common.statistics')}
                            style={styles.actionBtn}
                        />
                    </View>

                    <Button
                        label={runningStopwatch
                            ? `${l('Kronometre', 'Stopwatch')} · ${runningStopwatch.caption}`
                            : l('Kronometre', 'Stopwatch')}
                        accessibilityLabel={runningStopwatch ? `${l('Kronometre', 'Stopwatch')}. ${runningStopwatch.spoken}` : undefined}
                        variant="secondary"
                        size="compact"
                        icon={<StopwatchIcon color={runningStopwatch ? colors.accent : colors.textSecondary} size={16} />}
                        onPress={() => navigate('/stopwatch')}
                        style={styles.settingsBtn}
                    />

                    <Button
                        label={l('Çalışma Takvimi', 'Study Calendar')}
                        variant="secondary"
                        size="compact"
                        icon={<CalendarGlyph color={colors.textSecondary} size={16} />}
                        onPress={() => navigate('/study-calendar')}
                        style={styles.settingsBtn}
                    />

                    <Button
                        label={t('tabs.decks')}
                        variant="secondary"
                        size="compact"
                        icon={<CardsGlyph color={colors.textSecondary} size={16} />}
                        onPress={() => navigate('/decks')}
                        style={styles.settingsBtn}
                    />

                    <Button
                        label={t('tabs.settings')}
                        variant="secondary"
                        size="compact"
                        icon={<GearGlyph color={colors.textSecondary} size={16} />}
                        onPress={() => navigate('/settings')}
                        style={styles.settingsBtn}
                    />

                    <TouchableOpacity
                        activeOpacity={PRESS_OPACITY.plain}
                        style={styles.creditContainer}
                        onPress={() => Linking.openURL('https://www.instagram.com/kursatguclu1/')}
                        hitSlop={{ top: 10, bottom: 10 }}
                        accessibilityRole="link"
                        accessibilityLabel="Powered by Kürşad Güçlü (Instagram)"
                    >
                        <Text style={styles.creditText}>
                            Powered by <Text style={styles.creditName}>Kürşad Güçlü</Text>
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </TextScaleCap>
    );
}

function createStyles(colors: ColorScheme) {
    return StyleSheet.create({
    sidebar: {
        width: SIDEBAR_WIDTH,
        backgroundColor: colors.bgSidebar,
        borderRightWidth: 1,
        borderRightColor: colors.border,
        ...(Platform.OS === 'web'
            ? { position: 'fixed' as any, top: 0, left: 0, bottom: 0, zIndex: 100 }
            : { position: 'absolute', top: 0, left: 0, bottom: 0, zIndex: 100 }),
    },
    sidebarHidden: {
        ...(Platform.OS === 'web'
            // Browsers skip visibility:hidden content when tabbing; aria-hidden alone would not.
            ? { transform: [{ translateX: -SIDEBAR_WIDTH }] as any, visibility: 'hidden' as any }
            : { transform: [{ translateX: -SIDEBAR_WIDTH }] }),
    },
    sidebarHeader: {
        minHeight: HIT_TARGET,
        paddingHorizontal: Spacing.lg,
        paddingVertical: 18,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    sidebarTitle: { fontSize: FontSize.lg, fontWeight: '600', color: colors.accent },
    sidebarSubtitle: { fontSize: FontSize.xs, color: colors.textMuted, marginTop: Spacing.xxs },
    subjectList: { flex: 1, paddingVertical: Spacing.sm },
    subjectRow: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: Radius.control,
        marginHorizontal: Spacing.sm,
        marginVertical: 1,
    },
    subjectItem: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: HIT_TARGET,
        paddingVertical: Spacing.xs,
        paddingHorizontal: Spacing.lg,
    },
    deckItem: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'stretch',
        minWidth: 0,
        minHeight: 42,
        paddingVertical: Spacing.s6,
        paddingRight: Spacing.sm,
    },
    deckRow: {
        minHeight: 44,
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: Spacing.sm,
        marginVertical: 1,
        borderRadius: Radius.inset,
        overflow: 'hidden',
    },
    deckRootRow: {
        marginBottom: Spacing.xs,
        backgroundColor: colors.bgSecondary,
        borderWidth: 1,
        borderColor: colors.borderLight,
    },
    deckRowActive: { backgroundColor: colors.accentLight },
    deckExpandBtn: { width: 32, height: 42 },
    deckLeafMarker: { width: 32, minHeight: 42, alignItems: 'center', justifyContent: 'center' },
    deckLeafDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.border },
    deckLeafDotActive: { backgroundColor: colors.accent },
    // The deck glyph stands alone; only the selected deck keeps a filled square.
    deckIcon: {
        width: 30,
        height: 30,
        marginRight: Spacing.sm,
        borderRadius: Radius.control,
        alignItems: 'center',
        justifyContent: 'center',
    },
    deckRootIcon: {},
    deckIconActive: { backgroundColor: colors.accent },
    deckName: {
        flex: 1,
        minWidth: 0,
        marginRight: Spacing.sm,
        fontSize: FontSize.md,
        color: colors.textSecondary,
        fontWeight: '500',
    },
    deckRootName: { color: colors.textPrimary, fontWeight: '600' },
    deckNameActive: { color: colors.accent, fontWeight: '600' },
    // Counts are plain numbers at the row's end; the selected row's count is accent text.
    deckCount: { minWidth: 38, paddingHorizontal: 7, paddingVertical: 3, alignItems: 'flex-end' },
    deckCountActive: {},
    deckCountText: { fontSize: FontSize.xs, color: colors.textMuted, fontWeight: '500', fontVariant: ['tabular-nums'] },
    deckCountTextActive: { color: colors.accent, fontWeight: '600' },
    subjectItemActive: { backgroundColor: colors.accentLight },
    subjectIconSlot: { width: 26, alignItems: 'flex-start', justifyContent: 'center' },
    subjectName: { flex: 1, fontSize: FontSize.md, color: colors.textSecondary, fontWeight: '500' },
    subjectNameActive: { color: colors.accent, fontWeight: '600' },
    subjectCount: { paddingHorizontal: 8, paddingVertical: Spacing.xxs, minWidth: 28, alignItems: 'flex-end' },
    subjectCountActive: {},
    subjectCountText: { fontSize: FontSize.xs, fontWeight: '500', color: colors.textMuted, fontVariant: ['tabular-nums'] },
    subjectCountTextActive: { color: colors.accent, fontWeight: '600' },
    topicItem: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: HIT_TARGET,
        paddingVertical: Spacing.xs,
        paddingLeft: 52,
        paddingRight: Spacing.lg,
        marginHorizontal: Spacing.sm,
        borderRadius: Radius.control,
        marginVertical: 1,
    },
    topicItemActive: { backgroundColor: colors.accentLight },
    topicDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: colors.border,
        marginRight: 8,
    },
    topicDotActive: { backgroundColor: colors.accent },
    topicName: { flex: 1, fontSize: FontSize.sm, color: colors.textMuted, fontWeight: '500' },
    topicNameActive: { color: colors.accent, fontWeight: '500' },
    topicCount: { fontSize: FontSize.xs, color: colors.textMuted, fontWeight: '500' },
    topicCountActive: { color: colors.accent, fontWeight: '600' },
    sidebarActions: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.md,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    actionRow: { flexDirection: 'row', gap: Spacing.s6, marginBottom: Spacing.sm },
    actionBtn: { flex: 1 },
    settingsBtn: { marginBottom: Spacing.sm },
    creditContainer: { alignItems: 'center', paddingVertical: Spacing.s6 },
    creditText: { fontSize: FontSize.xs, color: colors.textMuted },
    creditName: { fontWeight: '600', color: colors.accent },
    });
}
