import { useMemo, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Text, TextInput, useLayoutTextScale } from '../AppText';
import { fieldRowProps } from '../ui/fieldRow';
import { Shadow, Type, Radius } from '../ui/tokens';
import { FontSize, Spacing, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { useKeyboardVisible } from '../../hooks/useKeyboardVisible';
import {
    LISTED_STUDY_PASSES,
    MAX_SUBJECT_LENGTH,
    TUS_STUDY_SUBJECTS,
    normalizeSubjectName,
    studySubjectKey,
    type StudyKind,
} from '../../lib/stopwatch';
import { CheckIcon, SearchIcon } from './StopwatchIcons';
import { listedStudyKinds, studyTypeLabel } from './StudyTypeChips';
import { useCustomStudyKinds } from '../../hooks/useCustomStudyKinds';
import { subjectArtName } from '../../lib/subjectArt';
import { longestCaptionWord, subjectGridFit } from '../../lib/captionFit';
import { SubjectArt } from './SubjectArt';

/**
 * The grid starts with the TUSBuddy courses, "Karışık" first. Histology and medical biology
 * follow, then the extra TUS Kartları decks in the order defined by TUS_STUDY_SUBJECTS.
 */
const TUSBUDDY_GRID_ORDER: readonly string[] = [
    'Karışık',
    'Anatomi',
    'Biyokimya',
    'Dahiliye',
    'Farmakoloji',
    'Fizyoloji',
    'Mikrobiyoloji',
    'Patoloji',
    'Genel Cerrahi',
    'Kadın Hastalıkları ve Doğum',
    'Pediatri',
    'Küçük Stajlar',
];
const GRID_SUBJECTS: readonly string[] = [
    ...TUSBUDDY_GRID_ORDER.filter((subject) => TUS_STUDY_SUBJECTS.includes(subject)),
    ...TUS_STUDY_SUBJECTS.filter((subject) => !TUSBUDDY_GRID_ORDER.includes(subject)),
];
/** A tile's caption where the course's full name does not fit; the subject keeps its full name. */
const GRID_CAPTIONS: Readonly<Record<string, string>> = { 'Kadın Hastalıkları ve Doğum': 'Kadın Doğum' };
/** The course name that must stay whole on a tile's line ("Mikrobiyoloji"). */
const LONGEST_GRID_WORD = longestCaptionWord(GRID_SUBJECTS.map((subject) => GRID_CAPTIONS[subject] ?? subject));
const TILE_LABEL_SIZE = FontSize.sm;
const TILE_LABEL_LINE_HEIGHT = 15;

interface SubjectGridPickerProps {
    selected: string;
    /** Subjects of recent sessions; those outside the course list get tiles of their own. */
    recentSubjects: string[];
    onSelect: (subject: string) => void;
    onClose: () => void;
}

/**
 * "Ders Seç": the TUS courses as a grid of tiles, the chosen one ticked, as TUSBuddy draws it.
 * A subject outside the list — one used before, or a new one typed under the grid — can be chosen
 * too, so a learner is never limited to the built-in courses.
 */
export function SubjectGridPicker({ selected, recentSubjects, onSelect, onClose }: SubjectGridPickerProps) {
    const { l } = useI18n();
    const colors = useThemeColors();
    const { height } = useWindowDimensions();
    // Three columns as TUSBuddy draws them, the captions a little smaller on a narrow phone; two at
    // the larger text sizes or when even that is not enough, so that a course's name
    // ("Mikrobiyoloji") stays whole on its line instead of breaking inside the word.
    const textScale = useLayoutTextScale();
    const [gridWidth, setGridWidth] = useState(0);
    const fit = subjectGridFit(gridWidth, LONGEST_GRID_WORD, TILE_LABEL_SIZE, textScale);
    const twoColumns = fit.columns === 2;
    const labelSize = { fontSize: fit.fontSize, lineHeight: Math.round((fit.fontSize * TILE_LABEL_LINE_HEIGHT) / TILE_LABEL_SIZE) };
    const [custom, setCustom] = useState('');
    // While a new subject is typed on the software keyboard the grid steps aside, so the field stays
    // above it. Without a keyboard on screen (a browser, a hardware keyboard) the grid stays: taking
    // it away and bringing it back as focus moves would slide Kapat and Seç from under the pointer
    // that pressed them, and a browser then drops the click.
    const [fieldFocused, setFieldFocused] = useState(false);
    const typing = useKeyboardVisible() && fieldFocused;
    const typed = normalizeSubjectName(custom);

    const subjects = useMemo(() => {
        const seen = new Set<string>();
        const list: string[] = [];
        for (const subject of [...GRID_SUBJECTS, ...recentSubjects, selected]) {
            const name = normalizeSubjectName(subject);
            const key = studySubjectKey(name);
            if (!name || seen.has(key)) continue;
            seen.add(key);
            list.push(name);
        }
        return list;
    }, [recentSubjects, selected]);

    const selectedKey = studySubjectKey(selected);
    const addTyped = () => {
        if (!typed) return;
        onSelect(subjects.find((subject) => studySubjectKey(subject) === studySubjectKey(typed)) ?? typed);
        setCustom('');
        // The grid comes back with the new subject ticked in it.
        Keyboard.dismiss();
    };

    return (
        <>
            <Pressable
                style={StyleSheet.absoluteFill}
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel={l('Ders seçimini kapat', 'Close the subject picker')}
            />
            <View style={[styles.layer, styles.card, { backgroundColor: colors.bgCard, maxHeight: height * 0.86 }]}>
                {/* Two columns at the largest text sizes outgrow a small iPhone: the courses scroll
                    and Kapat stays pinned under them, so closing never needs a scroll first. */}
                <ScrollView style={styles.gridScroll} contentContainerStyle={styles.gridContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                    <Text style={[styles.title, { color: colors.textPrimary }]} accessibilityRole="header">{l('Ders seç', 'Choose a subject')}</Text>
                    <View
                        style={[styles.grid, typing && styles.hidden]}
                        onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)}
                        accessibilityRole="radiogroup"
                        accessibilityLabel={l('Ders', 'Subject')}
                    >
                        {subjects.map((subject) => {
                            const isSelected = studySubjectKey(subject) === selectedKey;
                            return (
                                <TouchableOpacity
                                    key={subject}
                                    style={[
                                        styles.tile,
                                        twoColumns && styles.tileWide,
                                        isSelected
                                            ? { backgroundColor: colors.accentLight, borderColor: colors.accent }
                                            : { backgroundColor: colors.bgInput, borderColor: colors.border },
                                    ]}
                                    onPress={() => onSelect(subject)}
                                    accessibilityRole="radio"
                                    accessibilityState={{ checked: isSelected }}
                                    aria-checked={isSelected}
                                    accessibilityLabel={subject}
                                    accessibilityHint={subject === 'FHE'
                                        ? l('Fizyoloji, Histoloji ve Embriyoloji', 'Physiology, Histology and Embryology')
                                        : undefined}
                                >
                                    <View
                                        style={[
                                            styles.radio,
                                            isSelected
                                                ? { borderColor: colors.accent, backgroundColor: colors.accent }
                                                : { borderColor: colors.border },
                                        ]}
                                    >
                                        {isSelected ? <CheckIcon color={colors.white} size={16} /> : null}
                                    </View>
                                    {subjectArtName(subject) ? (
                                        <SubjectArt subject={subject} size={30} />
                                    ) : (
                                        <View style={[styles.initialDot, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
                                            <Text style={[styles.initialText, { color: colors.accent }]}>{subject.charAt(0).toLocaleUpperCase('tr')}</Text>
                                        </View>
                                    )}
                                    <Text style={[styles.tileLabel, labelSize, { color: colors.textPrimary }]} numberOfLines={2}>{GRID_CAPTIONS[subject] ?? subject}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                    <View style={[styles.customRow, { borderColor: colors.border, backgroundColor: colors.bgInput }]} {...fieldRowProps}>
                        <TextInput
                            style={[styles.customInput, { color: colors.textPrimary }]}
                            value={custom}
                            onChangeText={setCustom}
                            placeholder={l('Listede olmayan bir ders yaz', 'Type a subject not in the list')}
                            placeholderTextColor={colors.textMuted}
                            maxLength={MAX_SUBJECT_LENGTH}
                            autoCorrect={false}
                            returnKeyType="done"
                            onFocus={() => setFieldFocused(true)}
                            onBlur={() => setFieldFocused(false)}
                            onSubmitEditing={addTyped}
                            accessibilityLabel={l('Yeni ders adı', 'New subject name')}
                        />
                        {typed ? (
                            <TouchableOpacity
                                style={[styles.customButton, { backgroundColor: colors.accent }]}
                                onPress={addTyped}
                                accessibilityRole="button"
                                accessibilityLabel={l(`${typed} dersini seç`, `Choose ${typed}`)}
                            >
                                <Text style={[styles.customButtonText, { color: colors.onAccent }]}>{l('Seç', 'Choose')}</Text>
                            </TouchableOpacity>
                        ) : null}
                    </View>
                </ScrollView>
                <View style={styles.gridFooter}>
                    <TouchableOpacity
                        style={[styles.closeButton, { backgroundColor: colors.accent }]}
                        onPress={onClose}
                        accessibilityRole="button"
                        accessibilityLabel={l('Kapat', 'Close')}
                    >
                        <Text style={[styles.closeText, { color: colors.onAccent }]}>{l('Kapat', 'Close')}</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </>
    );
}

interface StudyTypePickerProps {
    kind: StudyKind;
    pass: number;
    /** A pass is chosen with its number; any other type keeps the pass the caller decides. */
    onSelect: (kind: StudyKind, pass: number | null) => void;
    onClose: () => void;
}

const foldQuery = (value: string) => value.toLocaleLowerCase('tr').trim();

/**
 * "Tür Seç": every type of study in one list with a search field above it — "1. Tekrar" to
 * "8. Tekrar" and the five other kinds — as TUSBuddy lists them. Choosing one closes the list.
 */
export function StudyTypePicker({ kind, pass, onSelect, onClose }: StudyTypePickerProps) {
    const { l } = useI18n();
    const colors = useThemeColors();
    const { height } = useWindowDimensions();
    const [query, setQuery] = useState('');
    // The learner's own types follow the built-in ones; they are named from a plan form's ＋.
    const own = useCustomStudyKinds().kinds;

    const options = useMemo(() => {
        const passes = Math.max(LISTED_STUDY_PASSES, kind === 'pass' ? pass : 0);
        return [
            ...Array.from({ length: passes }, (_, index) => ({ kind: 'pass' as StudyKind, pass: index + 1 })),
            ...listedStudyKinds(own, kind).filter((item) => item !== 'pass').map((item) => ({ kind: item, pass: null as number | null })),
        ].map((option) => ({ ...option, label: studyTypeLabel(l, option.kind, option.pass ?? 1) }));
    }, [kind, pass, l, own]);

    const needle = foldQuery(query);
    const visible = needle ? options.filter((option) => foldQuery(option.label).includes(needle)) : options;

    return (
        <>
            <Pressable
                style={StyleSheet.absoluteFill}
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel={l('Tür seçimini kapat', 'Close the type picker')}
            />
            <View style={[styles.layer, styles.typeLayer, { maxHeight: height * 0.9 }]}>
                <View style={[styles.search, { backgroundColor: colors.bgCard }]} {...fieldRowProps}>
                    <SearchIcon color={colors.textMuted} size={20} />
                    <TextInput
                        style={[styles.searchInput, { color: colors.textPrimary }]}
                        value={query}
                        onChangeText={setQuery}
                        placeholder={l('Ara', 'Search')}
                        placeholderTextColor={colors.textMuted}
                        autoCorrect={false}
                        accessibilityLabel={l('Tür ara', 'Search types')}
                    />
                </View>
                <View style={[styles.listCard, { backgroundColor: colors.bgCard }]}>
                    <ScrollView keyboardShouldPersistTaps="handled" accessibilityRole="radiogroup" accessibilityLabel={l('Tür', 'Type')}>
                        {visible.map((option) => {
                            const isSelected = option.kind === kind && (option.kind !== 'pass' || option.pass === pass);
                            return (
                                <TouchableOpacity
                                    key={option.label}
                                    style={[styles.typeRow, { borderBottomColor: colors.borderLight }]}
                                    onPress={() => onSelect(option.kind, option.pass)}
                                    accessibilityRole="radio"
                                    accessibilityState={{ checked: isSelected }}
                                    aria-checked={isSelected}
                                    accessibilityLabel={option.label}
                                >
                                    <Text style={[styles.typeText, { color: isSelected ? colors.accent : colors.textSecondary }, isSelected && styles.typeTextSelected]}>
                                        {option.label}
                                    </Text>
                                    {isSelected ? <CheckIcon color={colors.accent} size={20} /> : null}
                                </TouchableOpacity>
                            );
                        })}
                        {visible.length === 0 ? (
                            <Text style={[styles.empty, { color: colors.textMuted }]}>{l('Eşleşen tür yok', 'No matching type')}</Text>
                        ) : null}
                    </ScrollView>
                </View>
                <TouchableOpacity
                    style={[styles.closeWide, { backgroundColor: colors.accent }]}
                    onPress={onClose}
                    accessibilityRole="button"
                    accessibilityLabel={l('Kapat', 'Close')}
                >
                    <Text style={[styles.closeText, { color: colors.onAccent }]}>{l('Kapat', 'Close')}</Text>
                </TouchableOpacity>
            </View>
        </>
    );
}

const styles = StyleSheet.create({
    layer: { width: '100%', maxWidth: 480, alignSelf: 'center' },
    // Shrinks into the room the keyboard leaves; its content scrolls.
    card: { flexShrink: 1, borderRadius: Radius.card, ...Shadow.floating },
    hidden: { display: 'none' },
    gridScroll: { flexGrow: 0, flexShrink: 1 },
    gridContent: { alignItems: 'center', paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, gap: Spacing.md },
    gridFooter: { alignItems: 'center', paddingTop: Spacing.md, paddingBottom: Spacing.lg },
    title: { fontSize: FontSize.lg, fontWeight: '600' },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Spacing.sm, alignSelf: 'stretch' },
    // The widths, padding and border are SUBJECT_TILE_SHARE and SUBJECT_TILE_INSET in lib/captionFit.
    tile: {
        width: '31%',
        minHeight: 74,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: Radius.inset,
        borderWidth: 1,
        paddingHorizontal: 4,
        paddingTop: Spacing.sm,
        paddingBottom: Spacing.s6,
        gap: 4,
    },
    tileWide: { width: '48%' },
    initialDot: {
        width: 30,
        height: 30,
        borderRadius: 15,
        borderWidth: StyleSheet.hairlineWidth,
        alignItems: 'center',
        justifyContent: 'center',
    },
    initialText: { fontSize: FontSize.lg, fontWeight: '600' },
    radio: {
        position: 'absolute',
        top: 5,
        right: 5,
        width: 14,
        height: 14,
        borderRadius: 7,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tileLabel: { fontSize: TILE_LABEL_SIZE, fontWeight: '600', textAlign: 'center', lineHeight: TILE_LABEL_LINE_HEIGHT },
    customRow: {
        alignSelf: 'stretch',
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: StyleSheet.hairlineWidth,
        borderRadius: Radius.inset,
        paddingLeft: Spacing.md,
        paddingRight: 4,
        minHeight: 44,
    },
    customInput: { flex: 1, fontSize: FontSize.md, paddingVertical: Spacing.sm },
    customButton: { borderRadius: Radius.control, paddingHorizontal: Spacing.md, paddingVertical: 7 },
    customButtonText: { ...Type.button },
    closeButton: { minWidth: 120, alignItems: 'center', borderRadius: Radius.inset, paddingVertical: 10, paddingHorizontal: Spacing.xl },
    closeText: { ...Type.button },
    typeLayer: { flexShrink: 1, gap: Spacing.sm },
    search: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        minHeight: 48,
        borderRadius: Radius.inset,
        paddingHorizontal: Spacing.md,
    },
    searchInput: { flex: 1, fontSize: FontSize.lg, paddingVertical: Spacing.sm },
    listCard: { flexShrink: 1, borderRadius: Radius.inset, paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs },
    typeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 46,
        paddingHorizontal: Spacing.sm,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    typeText: { flex: 1, fontSize: FontSize.lg },
    typeTextSelected: { fontWeight: '600' },
    empty: { textAlign: 'center', paddingVertical: Spacing.lg, fontSize: FontSize.md },
    closeWide: { alignItems: 'center', borderRadius: Radius.inset, paddingVertical: 12 },
});
