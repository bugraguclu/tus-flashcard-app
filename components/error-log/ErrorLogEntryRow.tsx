import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { FontSize, Spacing, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { type ErrorKind, type ErrorLogEntry, formatErrorEntry } from '../../lib/errorLog';
import { Text } from '../AppText';
import { ListRow } from '../ui/Rows';

function kindTitle(entry: ErrorLogEntry, l: (turkish: string, english: string) => string): string {
    const titles: Record<ErrorKind, string> = {
        startup: l('Uygulama açılırken hata', 'Error while the app opened'),
        render: l('Ekran gösterilemedi', 'A screen could not be shown'),
        rejection: l('Tamamlanamayan işlem', 'An operation did not finish'),
        uncaught: entry.fatal ? l('Uygulama kapandı', 'The app closed') : l('Beklenmeyen hata', 'Unexpected error'),
    };
    return titles[entry.kind];
}

/** One entry: what happened and when; pressed, it opens to exactly the text that would be shared. */
export default function ErrorLogEntryRow({ entry }: { entry: ErrorLogEntry }) {
    const colors = useThemeColors();
    const { l, locale } = useI18n();
    const [expanded, setExpanded] = useState(false);
    const time = new Date(entry.lastAt).toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });

    return (
        <View>
            <ListRow
                title={kindTitle(entry, l)}
                summary={entry.count > 1 ? `${time} • ${l(`${entry.count} kez`, `${entry.count} times`)}` : time}
                expanded={expanded}
                onPress={() => setExpanded((open) => !open)}
            />
            {expanded ? (
                <Text style={[styles.details, { color: colors.textSecondary }]} selectable>
                    {formatErrorEntry(entry)}
                </Text>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    details: {
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.md,
        fontSize: FontSize.xs,
        lineHeight: 18,
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
});
