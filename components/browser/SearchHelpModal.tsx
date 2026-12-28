import { useState } from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import { literalSearchNameTerm } from '../../lib/searchQuery';
import { useHelpHandoff } from '../../hooks/useHelpHandoff';
import { CONTEXTUAL_HELP_TARGETS } from '../../lib/helpSearch';
import { Text } from '../AppText';
import { Button } from '../ui/Button';
import { SectionLabel } from '../ui/Card';
import { AppDialog } from '../ui/Dialog';
import { TextField } from '../ui/Fields';
import type { BrowserStyles } from './browserStyles';
import { buildSearchHelpGroups, type SearchHelpItem } from './searchHelpGroups';
import type { BrowserI18n } from './types';
import { PRESS_OPACITY } from '../../constants/motion';
import { useCrampedText } from '../../hooks/useCrampedText';

interface SearchHelpModalProps {
    l: BrowserI18n['l'];
    onAdd: (term: string) => void;
    onClose: () => void;
    styles: BrowserStyles;
    visible: boolean;
}

export function SearchHelpModal({ l, onAdd, onClose, styles, visible }: SearchHelpModalProps) {
    const [item, setItem] = useState<SearchHelpItem | null>(null);
    const [value, setValue] = useState('');
    const helpLink = useHelpHandoff(visible, onClose, CONTEXTUAL_HELP_TARGETS.browserSearch);
    const cramped = useCrampedText();
    const valueInput = item?.value;
    const name = value.trim();

    function clearValue() {
        setItem(null);
        setValue('');
    }

    function close() {
        clearValue();
        onClose();
    }

    function submitValue() {
        if (!item || !name) return;
        onAdd(literalSearchNameTerm(item.term, name));
        clearValue();
    }

    return (
        <AppDialog
            visible={visible}
            onDismiss={helpLink.onDismiss}
            onClose={close}
            closeButton
            title={valueInput?.label ?? l('Arama nasıl çalışır?', 'How search works')}
            actions={valueInput ? (
                <>
                    <Button label={l('Geri', 'Back')} variant="plain" onPress={clearValue} />
                    <Button label={l('Aramaya ekle', 'Add to search')} disabled={!name} onPress={submitValue} />
                </>
            ) : <Button variant="plain" label={l('Daha fazla bilgi', 'Learn more')} onPress={helpLink.open} />}
        >
            {valueInput ? (
                <TextField
                    accessibilityLabel={valueInput.label}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoFocus
                    onChangeText={setValue}
                    onSubmitEditing={submitValue}
                    placeholder={valueInput.example}
                    returnKeyType="search"
                    value={value}
                />
            ) : (
                <ScrollView style={styles.searchHelpList} keyboardShouldPersistTaps="handled">
                    <Text style={styles.searchHelpIntro}>{l(
                        'Yazılan kelimeler not alanlarında aranmaktadır. Türkçe harfler metindeki gibi eşleşmektedir; aksanların yok sayılması için nc:bobrek gibi bir sorgu kullanılmaktadır. Aşağıdaki terimlerden birine dokunulduğunda terim aramaya eklenmektedir.',
                        'Words search the note fields. Match accented letters as written, or use a query like nc:bobrek to ignore accents. Tap a term to add it to your search.',
                    )}</Text>
                    {buildSearchHelpGroups(l).map((group) => (
                        <View key={group.title}>
                            <SectionLabel style={styles.searchHelpGroupTitle}>{group.title}</SectionLabel>
                            {group.items.map((entry, index) => (
                                <TouchableOpacity
                                    activeOpacity={PRESS_OPACITY.plain}
                                    key={entry.term}
                                    style={[styles.searchHelpRow, cramped && styles.searchHelpRowWrapped, index > 0 && styles.searchHelpRowDivided]}
                                    onPress={() => entry.value ? setItem(entry) : onAdd(entry.term)}
                                    accessibilityRole="button"
                                    accessibilityLabel={`${entry.term} ${entry.hint}`}
                                >
                                    <Text style={styles.searchHelpTerm}>{entry.term}</Text>
                                    <Text style={[styles.searchHelpHint, cramped && styles.searchHelpHintBelow]}>{entry.hint}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    ))}
                </ScrollView>
            )}
        </AppDialog>
    );
}
