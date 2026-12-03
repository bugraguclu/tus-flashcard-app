import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import ScreenHeader from '../ScreenHeader';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Feedback';
import { Spacing, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { goBackOr } from '../../lib/backNavigation';

/** What the editor shows for a free Gold-week catalog card: the reason, and the way to buy. */
export default function GoldEditorBlocked() {
    const router = useRouter();
    const colors = useThemeColors();
    const { t, l } = useI18n();
    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.bgPrimary }]}>
            <ScreenHeader title={l('Notu düzenle', 'Edit note')} backAccessibilityLabel={l('Geri', 'Back')} onBack={() => goBackOr(router)} />
            <View style={styles.body}>
                <Notice tone="info" title={t('gold.copyBlockedTitle')}>
                    {l(
                        'Ücretsiz deneme sürümünde TUS Kartları düzenleyicide açılamaz; kartları çalışma ekranında okuyabilirsin. ',
                        'In the free trial the TUS cards do not open in the editor; you can read them on the study screen. ',
                    )}
                    {t('gold.copyBlocked')}
                </Notice>
                <Button label={l('TUS Kartları', 'TUS cards')} variant="secondary" onPress={() => router.push('/catalog')} />
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    body: { padding: Spacing.lg, gap: Spacing.md },
});
