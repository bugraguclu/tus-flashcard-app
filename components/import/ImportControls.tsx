import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Button } from '../ui/Button';
import { Divider } from '../ui/Card';
import { AppDialog } from '../ui/Dialog';
import { ListRow } from '../ui/Rows';

export interface ChoiceModalProps {
    visible: boolean;
    title: string;
    cancelLabel: string;
    options: { value: string; label: string; hint?: string; selected: boolean }[];
    onSelect: (value: string) => void;
    onClose: () => void;
}

/** The list Anki's import selects drop down into, reused by every option on this screen. */
export function ChoiceModal({ visible, title, cancelLabel, options, onSelect, onClose }: ChoiceModalProps) {
    if (!visible) return null;
    return (
        <AppDialog
            visible
            onClose={onClose}
            title={title}
            actions={<Button label={cancelLabel} variant="plain" onPress={onClose} />}
        >
            <ScrollView style={styles.list} bounces={false}>
                {options.map((option, index) => (
                    <React.Fragment key={option.value}>
                        {index > 0 ? <Divider /> : null}
                        <ListRow
                            style={styles.option}
                            title={option.label}
                            summary={option.hint}
                            selected={option.selected}
                            onPress={() => onSelect(option.value)}
                        />
                    </React.Fragment>
                ))}
            </ScrollView>
        </AppDialog>
    );
}

const styles = StyleSheet.create({
    list: { flexGrow: 0 },
    // The dialog's own padding is the row's.
    option: { paddingHorizontal: 0 },
});
