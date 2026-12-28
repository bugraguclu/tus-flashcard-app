import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { Spacing, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import {
    getStopwatchAlertPermission,
    requestStopwatchAlertPermission,
    stopwatchAlertsSupported,
    type StopwatchAlertPermission,
} from '../../lib/stopwatchNotifications';
import type { StopwatchPrefs } from '../../lib/stopwatch';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { SwitchRow } from '../ui/Rows';
import { AppSheet } from '../ui/Sheet';
import { Type } from '../ui/tokens';

interface StopwatchAlertsSheetProps {
    visible: boolean;
    prefs: StopwatchPrefs;
    onChange: (patch: Partial<StopwatchPrefs>) => void;
    onClose: () => void;
}

/**
 * The bell: whether the Kronometre reminds the learner when a study block or a break is over,
 * and what the system currently allows. Permission is asked for from the learner's own tap only:
 * here, or on starting a program with set times (`useStopwatchInAppSignal`).
 */
export default function StopwatchAlertsSheet({ visible, prefs, onChange, onClose }: StopwatchAlertsSheetProps) {
    const { l } = useI18n();
    const colors = useThemeColors();
    const toggleId = useRef(0);
    const supported = stopwatchAlertsSupported();
    const [permission, setPermission] = useState<StopwatchAlertPermission | null>(null);

    const refresh = useCallback(() => {
        if (!supported) return;
        void getStopwatchAlertPermission()
            .then(setPermission)
            .catch((error) => console.warn('[Stopwatch] permission check failed:', error));
    }, [supported]);

    useEffect(() => {
        if (!visible) return;
        refresh();
        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') refresh();
        });
        return () => subscription.remove();
    }, [visible, refresh]);

    const toggle = async (enabled: boolean) => {
        const requestId = ++toggleId.current;
        if (enabled && supported) {
            try {
                setPermission(await requestStopwatchAlertPermission());
            } catch (error) {
                console.warn('[Stopwatch] permission request failed:', error);
            }
        }
        // Reschedule after the prompt resolves; before it, permission is still undetermined.
        if (requestId === toggleId.current) onChange({ alertsEnabled: enabled });
    };

    const blocked = prefs.alertsEnabled && permission?.state === 'denied';
    const quiet = prefs.alertsEnabled && permission?.state === 'limited';
    const status = !supported
        ? l('Bu cihazda bildirim gösterilemiyor; süreler kronometre ekranında gösterilir.', 'This device cannot show notifications; the times still appear on the stopwatch screen.')
        : blocked
            ? Platform.OS === 'web'
                ? l('Bu tarayıcıda bildirim izni kapalı. Hatırlatmalar için izni tarayıcı ayarlarından aç.', 'This browser blocks notifications from the app. Allow them in the browser settings to get the reminders.')
                : l('Bildirim izni kapalı. Hatırlatmaları almak için izni Ayarlar\'dan aç.', 'Notifications are turned off for this app. Turn them on in Settings to get the reminders.')
            : quiet
                ? l('Bildirimler şu anda sessiz geliyor. Sesli uyarı ve bildirim afişleri için bildirimlere izin ver veya Ayarlar’ı aç.', 'Notifications currently arrive quietly. Allow notifications or open Settings to enable sounds and banners.')
                : Platform.OS === 'web'
                ? l('Tarayıcıda hatırlatmalar yalnızca uygulama bir sekmede açıkken gelir.', 'In a browser, reminders arrive only while the app is open in a tab.')
                : null;

    return (
        <AppSheet scrolls visible={visible} onClose={onClose} title={l('Hatırlatmalar', 'Reminders')}>
            <View style={styles.body}>
                <Card>
                    <SwitchRow
                        title={l('Ders ve mola hatırlatmaları', 'Study and break reminders')}
                        summary={l(
                            'Seçtiğin çalışma süresi dolunca mola, mola süresi dolunca derse dönüş bildirimi gelir; moladan dönmezsen 1, 3 ve 5 dakika sonra yeniden hatırlatılır. Serbest modda süre hatırlatması yoktur.',
                            'A notification when your chosen study block or break is over; if you stay on the break, again 1, 3 and 5 minutes later. Free mode has no timed reminders.',
                        )}
                        value={prefs.alertsEnabled}
                        onValueChange={(value) => void toggle(value)}
                    />
                </Card>
                {status ? <Text style={[Type.body, styles.status, { color: blocked ? colors.danger : colors.textMuted }]}>{status}</Text> : null}
                <View style={styles.footer}>
                    {prefs.alertsEnabled && (permission?.state === 'undetermined' || (quiet && permission?.canAskAgain)) ? (
                        <Button label={l('Bildirimlere izin ver', 'Allow notifications')} onPress={() => void toggle(true)} />
                    ) : null}
                    {(blocked || quiet) && Platform.OS === 'ios' ? (
                        <Button label={l('Ayarları aç', 'Open settings')} variant="secondary" onPress={() => void Linking.openSettings()} />
                    ) : null}
                </View>
            </View>
        </AppSheet>
    );
}

const styles = StyleSheet.create({
    body: { gap: Spacing.md, paddingTop: Spacing.xs },
    status: { lineHeight: 20 },
    footer: { paddingTop: Spacing.xs, gap: Spacing.sm },
});
