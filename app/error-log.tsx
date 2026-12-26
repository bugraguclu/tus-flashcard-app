import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../components/AppText';
import ErrorLogEntryRow from '../components/error-log/ErrorLogEntryRow';
import ScreenHeader from '../components/ScreenHeader';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/Feedback';
import { type ColorScheme, FontSize, Spacing, useThemeColors } from '../constants/theme';
import { useI18n } from '../hooks/useI18n';
import { alert, confirm } from '../lib/confirm';
import type { ErrorLogEntry } from '../lib/errorLog';
import { errorLog } from '../lib/errorReporter';
import { shareErrorLog } from '../lib/errorLogShare';

/** What broke on this device, for the learner to read, share by hand or clear. */
export default function ErrorLogScreen() {
    const { t, l } = useI18n();
    const router = useRouter();
    const colors = useThemeColors();
    const styles = useMemo(() => createStyles(colors), [colors]);
    const [entries, setEntries] = useState<ErrorLogEntry[]>([]);
    const [sharing, setSharing] = useState(false);
    useFocusEffect(useCallback(() => { setEntries(errorLog.entries()); }, []));

    const share = async () => {
        setSharing(true);
        try {
            await shareErrorLog(entries);
        } catch {
            alert(t('common.error'), l('Hata kayıtları paylaşılamadı. Tekrar dene.', 'The error log could not be shared. Try again.'));
        } finally {
            setSharing(false);
        }
    };

    const clear = () => confirm(
        l('Hata kayıtlarını temizle', 'Clear Error Log'),
        l('Bütün hata kayıtları bu cihazdan silinir. Kartların ve çalışma geçmişin etkilenmez.', 'Every entry is deleted from this device. Your cards and study history are not affected.'),
        () => {
            if (errorLog.clear()) setEntries([]);
            else alert(t('common.error'), l('Hata kayıtları silinemedi. Tekrar dene.', 'The error log could not be cleared. Try again.'));
        },
        { destructive: true, confirmLabel: l('Temizle', 'Clear') },
    );

    return (
        <SafeAreaView style={styles.container}>
            <ScreenHeader
                title={l('Hata kayıtları', 'Error Log')}
                onBack={() => router.canGoBack() ? router.back() : router.replace('/settings/data')}
                backAccessibilityLabel={l('Geri dön', 'Go back')}
            />
            <ScrollView contentContainerStyle={styles.content}>
                <Text style={styles.help}>
                    {l(
                        'Bu kayıtlar yalnızca bu cihazda durur; sen paylaşmadıkça hiçbir yere gönderilmez. Kart içeriği ve arama metni kaydedilmez.',
                        'These entries stay on this device; nothing is sent anywhere unless you share it. Card content and search text are not recorded.',
                    )}
                </Text>
                {entries.length === 0 ? (
                    <EmptyState title={l('Hata kaydı yok', 'No errors recorded')} />
                ) : (
                    <>
                        <Button label={l('Paylaş', 'Share')} onPress={() => { void share(); }} busy={sharing} />
                        <Card divided>
                            {entries.map((entry) => (
                                <ErrorLogEntryRow key={`${entry.firstAt} ${entry.kind} ${entry.name} ${entry.message} ${entry.stack[0] ?? ''}`} entry={entry} />
                            ))}
                        </Card>
                        <Button label={l('Temizle', 'Clear')} variant="plain" tone="danger" onPress={clear} disabled={sharing} />
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

function createStyles(colors: ColorScheme) {
    return StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.bgPrimary },
        content: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: Spacing.lg, gap: Spacing.md },
        help: { fontSize: FontSize.sm, color: colors.textMuted, lineHeight: 20 },
    });
}
