import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Spacing, useIsDarkTheme, useThemeColors } from '../../constants/theme';
import { Button } from '../ui/Button';
import { DismissLayer } from '../ui/DismissLayer';
import { Shadow, Radius } from '../ui/tokens';
import { useI18n } from '../../hooks/useI18n';

const MINUTE_MS = 60_000;

interface TimePickerPanelProps {
    /** The field's time, which the wheels start from. */
    value: number;
    /** What the panel is for, read out with it: "Çalışma Başlangıcı". */
    label: string;
    /** Earliest time the wheels offer; the date wheel starts on its day. */
    minimumMs?: number;
    onCancel: () => void;
    /** The chosen time, at the start of its minute. */
    onConfirm: (ms: number) => void;
}

/**
 * A session time chosen as TUSBuddy's forms take it: a panel at the bottom of the screen with
 * "İptal" and "Tamam" over the date and time wheels. Turning the wheels changes nothing until
 * "Tamam"; "İptal" or a tap outside leaves the field as it was.
 */
export default function TimePickerPanel({ value, label, minimumMs, onCancel, onConfirm }: TimePickerPanelProps) {
    const { l, localeTag } = useI18n();
    const colors = useThemeColors();
    const isDark = useIsDarkTheme();
    const insets = useSafeAreaInsets();
    const [draft, setDraft] = useState(() => Math.floor(value / MINUTE_MS) * MINUTE_MS);

    return (
        <>
            <DismissLayer onPress={onCancel} accessibilityLabel={l('Saat seçimini kapat', 'Close the time picker')} />
            <View
                style={[styles.panel, { backgroundColor: colors.bgCard, paddingBottom: Math.max(insets.bottom, Spacing.md) }]}
                accessibilityLabel={label}
            >
                <View style={[styles.header, { borderBottomColor: colors.borderLight }]}>
                    <Button variant="plain" tone="muted" label={l('İptal', 'Cancel')} onPress={onCancel} />
                    <Button
                        variant="plain"
                        label={l('Tamam', 'Done')}
                        onPress={() => onConfirm(draft)}
                        accessibilityLabel={l(`${label} için seçilen saati kaydet`, `Use the chosen time for ${label}`)}
                    />
                </View>
                <View style={styles.wheels}>
                    <DateTimePicker
                        value={new Date(draft)}
                        mode={Platform.OS === 'android' ? 'time' : 'datetime'}
                        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                        maximumDate={new Date()}
                        minimumDate={minimumMs === undefined ? undefined : new Date(minimumMs)}
                        locale={localeTag}
                        themeVariant={isDark ? 'dark' : 'light'}
                        onChange={(_event, next) => {
                            if (next) setDraft(Math.floor(next.getTime() / MINUTE_MS) * MINUTE_MS);
                        }}
                    />
                </View>
            </View>
        </>
    );
}

const styles = StyleSheet.create({
    panel: {
        borderTopLeftRadius: Radius.card,
        borderTopRightRadius: Radius.card,
        paddingTop: Spacing.sm,
        ...Shadow.floating,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        // A text button brings 12 points of its own, so its label starts 16 points in.
        paddingHorizontal: Spacing.xs,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    wheels: { alignItems: 'center', paddingVertical: Spacing.sm },
});
