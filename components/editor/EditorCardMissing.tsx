import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import ScreenHeader from '../ScreenHeader';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/Feedback';
import { useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { goBackOr } from '../../lib/backNavigation';

/**
 * What the editor shows for a card that is gone, e.g. deleted on another device: an empty form
 * under "Edit card" took an edit it could only refuse to save.
 */
export default function EditorCardMissing() {
    const router = useRouter();
    const colors = useThemeColors();
    const { l } = useI18n();
    // As the editor itself does: in its full-screen modal a SafeAreaView left the header, and with
    // it the only way back, under the iPhone's status bar.
    const insets = useSafeAreaInsets();
    return (
        <View style={[styles.container, { backgroundColor: colors.bgPrimary, paddingTop: insets.top, paddingBottom: insets.bottom }]}>
            <ScreenHeader title={l('Kartı düzenle', 'Edit card')} backAccessibilityLabel={l('Geri', 'Back')} onBack={() => goBackOr(router)} />
            <EmptyState
                style={styles.body}
                title={l('Kart bulunamadı', 'Card not found')}
                body={l('Bu kart silinmiş olabilir.', 'This card may have been deleted.')}
                action={<Button label={l('Destelere dön', 'Back to decks')} onPress={() => router.replace('/decks')} />}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    body: { flex: 1 },
});
