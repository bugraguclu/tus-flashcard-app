import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Spacing, useThemeColors } from '../../constants/theme';
import type { NoteType } from '../../lib/models';
import { NoteTypeIcon } from '../NoteTypePickerModal';
import { Card, Divider } from '../ui/Card';
import { SegmentedControl } from '../ui/Choice';
import { ChevronDownIcon, ChevronUpIcon } from '../ui/icons';
import { ListRow, SelectRow } from '../ui/Rows';
import type { EditorI18n } from './types';

/** The two kinds of card the Add screen offers first; the second opens Anki's other note types. */
export interface EditorTypeChoice {
    /** The multiple-choice note type, when the collection has it. */
    multipleChoice: NoteType | null;
    /** Every other note type, in the order the picker lists them. */
    others: NoteType[];
    /** The type the note uses now. */
    selectedId: number;
    /** The other type the second segment stands for: the chosen one, or the last one used. */
    otherId: number;
    nameOf: (noteType: NoteType) => string;
    summaryOf: (noteType: NoteType) => string;
    onSelect: (id: number) => void;
    onManage: () => void;
}

interface EditorTargetRowsProps {
    typeLabel: string;
    /** An existing or built-in note keeps its type: the row then only says why when tapped. */
    typeLocked: boolean;
    onPressType: () => void;
    /** On a new note: the multiple-choice / other-types switch in place of the Type row. */
    typeChoice?: EditorTypeChoice;
    deckLabel: string;
    /** Built-in cards stay in their deck. */
    deckLocked: boolean;
    onPressDeck: () => void;
    l: EditorI18n['l'];
}

type TypeSegment = 'choice' | 'other';

/**
 * The switch between a multiple-choice card and every other note type. The second segment names
 * the other type in use (Basic until another is chosen) and carries a chevron: pressing it
 * chooses that type and lets Anki's other note types down in place under the switch; pressing it
 * again folds them away.
 */
function NoteTypeSwitch({ choice, l }: { choice: EditorTypeChoice; l: EditorI18n['l'] }) {
    const colors = useThemeColors();
    const [open, setOpen] = useState(false);
    const { multipleChoice, others, selectedId, otherId, nameOf, summaryOf, onSelect, onManage } = choice;
    const other = others.find((noteType) => noteType.id === otherId) ?? others[0] ?? null;
    const value: TypeSegment = multipleChoice && selectedId === multipleChoice.id ? 'choice' : 'other';
    const Chevron = open ? ChevronUpIcon : ChevronDownIcon;
    const otherLabel = other ? nameOf(other) : l('Diğer', 'Other');

    return (
        <View>
            <View style={styles.switchRow}>
                <SegmentedControl<TypeSegment>
                    fill
                    accessibilityLabel={l('Kart türü', 'Card type')}
                    value={value}
                    options={[
                        ...(multipleChoice ? [{ value: 'choice' as const, label: l('Çoktan seçmeli', 'Multiple choice') }] : []),
                        {
                            value: 'other' as const,
                            label: otherLabel,
                            accessibilityLabel: l(`${otherLabel}, diğer not türleri`, `${otherLabel}, other note types`),
                            expanded: open,
                            trailing: <Chevron color={value === 'other' ? colors.textPrimary : colors.textSecondary} size={14} />,
                        },
                    ]}
                    onChange={(next) => {
                        if (next === 'choice' && multipleChoice) {
                            setOpen(false);
                            onSelect(multipleChoice.id);
                        } else if (next === 'other' && other) {
                            onSelect(other.id);
                            setOpen(true);
                        }
                    }}
                    onPressSelected={(segment) => {
                        if (segment === 'other') setOpen((current) => !current);
                    }}
                />
            </View>
            {open ? (
                <View accessibilityRole="radiogroup" accessibilityLabel={l('Not türleri', 'Note types')}>
                    {others.map((noteType) => {
                        const selected = noteType.id === selectedId;
                        const name = nameOf(noteType);
                        return (
                            <React.Fragment key={noteType.id}>
                                <Divider />
                                <ListRow
                                    title={name}
                                    summary={summaryOf(noteType)}
                                    icon={<NoteTypeIcon noteType={noteType} color={selected ? colors.accent : colors.textSecondary} />}
                                    selected={selected}
                                    onPress={() => {
                                        setOpen(false);
                                        onSelect(noteType.id);
                                    }}
                                />
                            </React.Fragment>
                        );
                    })}
                    <Divider />
                    <ListRow
                        title={l('Not türlerini yönet…', 'Manage note types…')}
                        onPress={() => {
                            setOpen(false);
                            onManage();
                        }}
                    />
                </View>
            ) : null}
        </View>
    );
}

/**
 * The note's type and target deck at the top of the editor. A row that opens its list is a
 * `SelectRow`; a locked one shows the value without the chevron and still answers a press, so a
 * tap that changes nothing says why instead of reading as a broken control.
 */
export function EditorTargetRows({ typeLabel, typeLocked, onPressType, typeChoice, deckLabel, deckLocked, onPressDeck, l }: EditorTargetRowsProps) {
    const typeSpoken = l(`Not türü: ${typeLabel}`, `Note type: ${typeLabel}`);
    const deckSpoken = l('Hedef desteyi seç', 'Select target deck');
    return (
        <Card divided style={styles.card}>
            {typeLocked
                ? <ListRow title={l('Tür', 'Type')} value={typeLabel} chevron={false} onPress={onPressType} accessibilityLabel={typeSpoken} />
                : typeChoice
                ? <NoteTypeSwitch choice={typeChoice} l={l} />
                : <SelectRow label={l('Tür', 'Type')} value={typeLabel} onPress={onPressType} accessibilityLabel={typeSpoken} />}
            {deckLocked
                ? <ListRow title={l('Deste', 'Deck')} value={deckLabel} chevron={false} onPress={onPressDeck} accessibilityLabel={deckSpoken} />
                : <SelectRow label={l('Deste', 'Deck')} value={deckLabel} onPress={onPressDeck} accessibilityLabel={deckSpoken} />}
        </Card>
    );
}

interface EditorSummaryRowsProps {
    tags: string[];
    /** The names of the cards the note type makes. */
    cards: string[];
    onPressTags: () => void;
    onPressCards: () => void;
    l: EditorI18n['l'];
}

/** Under the fields: the note's tags and the cards its type makes; each row opens its editor. */
export function EditorSummaryRows({ tags, cards, onPressTags, onPressCards, l }: EditorSummaryRowsProps) {
    return (
        <Card divided style={styles.card}>
            <ListRow
                title={l('Etiketler', 'Tags')}
                summary={tags.length > 0 ? tags.join(' · ') : undefined}
                value={tags.length > 0 ? undefined : '—'}
                onPress={onPressTags}
                accessibilityLabel={l('Etiketleri düzenle', 'Edit tags')}
                accessibilityHint={l('Etiket aramak, eklemek veya seçmek için açar', 'Opens tag search, creation and selection')}
            />
            <ListRow
                title={l('Kartlar', 'Cards')}
                summary={cards.length > 0 ? cards.join(' · ') : undefined}
                value={cards.length > 0 ? undefined : '—'}
                onPress={onPressCards}
                accessibilityLabel={l('Kart şablonlarını düzenle', 'Edit card templates')}
                accessibilityHint={l('Seçili not türünün şablonlarını açar. Değişiklikler bu türdeki bütün notları etkiler.', 'Opens the templates of the selected note type. Changes affect every note of this type.')}
            />
        </Card>
    );
}

const styles = StyleSheet.create({
    card: { marginVertical: Spacing.sm },
    switchRow: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm + 2 },
});
