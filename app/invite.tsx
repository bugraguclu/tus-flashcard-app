import React, { useEffect, useState } from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text } from '../components/AppText';
import ScreenHeader from '../components/ScreenHeader';
import { Spacing, useThemeColors } from '../constants/theme';
import { useGoldTrial } from '../contexts/GoldTrialContext';
import { useI18n } from '../hooks/useI18n';
import { Button } from '../components/ui/Button';
import { Section } from '../components/ui/Card';
import { EmptyState, Notice } from '../components/ui/Feedback';
import { TextField } from '../components/ui/Fields';
import { DISABLED_OPACITY, Type } from '../components/ui/tokens';
import GoldStatusSection from '../components/gold/GoldStatusSection';
import { accountErrorMessage } from '../lib/accountMessages';
import { isAccountRequestError } from '../lib/accountApi';
import { INVITE_CODE_LENGTH, INVITE_MAX_SUCCESSFUL, isValidInviteCode, normalizeInviteCode } from '../lib/trialContract';
import { goBackOr } from '../lib/backNavigation';
import { inviteRemainingLabel } from '../lib/goldFormat';
import { KEYBOARD_DISMISS_MODE } from '../lib/keyboardDismiss';

/**
 * Settings › Arkadaşını davet et (docs/DENEME_VE_DAVET.md): the learner's Gold weeks, their
 * personal code and link with the share sheet, and the field for a friend's code. A link
 * `tusankim://davet/<code>` opens here with the code filled in.
 */
export default function InviteScreen() {
    const router = useRouter();
    const params = useLocalSearchParams<{ code?: string }>();
    const colors = useThemeColors();
    const { l } = useI18n();
    const gold = useGoldTrial();
    const status = gold.status;
    const [code, setCode] = useState(() => normalizeInviteCode(typeof params.code === 'string' ? params.code : ''));
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState<string | null>(null);

    useEffect(() => {
        if (typeof params.code === 'string') setCode(normalizeInviteCode(params.code));
    }, [params.code]);

    const goBack = () => goBackOr(router, '/settings');
    const header = (
        <ScreenHeader
            title={l('Arkadaşlarını davet et', 'Invite your friends')}
            onBack={goBack}
            backAccessibilityLabel={l('Geri', 'Back')}
        />
    );

    if (!gold.available || !gold.signedIn) {
        return (
            <SafeAreaView style={[styles.container, { backgroundColor: colors.bgPrimary }]} edges={['top', 'left', 'right']}>
                {header}
                <EmptyState
                    title={l('Davet için giriş yap', 'Sign in to invite')}
                    body={l('Davetler hesabına bağlıdır.', 'Invitations belong to your account.')}
                    action={gold.available
                        ? <Button label={l('Giriş yap', 'Sign in')} onPress={() => router.push('/sign-in' as never)} />
                        : undefined}
                />
            </SafeAreaView>
        );
    }

    const share = async () => {
        if (!status) return;
        const message = l(
            `TusAnkim'de birlikte çalışalım. Davet kodum: ${status.invite.code}\n${status.invite.link}\nBu kodla hesap oluşturunca ikimiz de deneme paketi kazanırız.`,
            `Let's study together on TusAnkim. My invite code: ${status.invite.code}\n${status.invite.link}\nCreate an account with this code and we both get a trial pack.`,
        );
        try {
            await Share.share({ message });
        } catch {
            // The share sheet was closed, or this browser has none: nothing to undo.
        }
    };

    const redeem = async () => {
        const normalized = normalizeInviteCode(code);
        if (!isValidInviteCode(normalized)) {
            setError(l(`Kod ${INVITE_CODE_LENGTH} karakterdir.`, `The code has ${INVITE_CODE_LENGTH} characters.`));
            return;
        }
        setBusy(true);
        setError(null);
        setDone(null);
        try {
            await gold.redeemCode(normalized);
            setDone(l('Kod kullanıldı. İkiniz de deneme paketi kazandınız.', 'Code used. You both got a trial pack.'));
        } catch (caught) {
            setError(isAccountRequestError(caught)
                ? accountErrorMessage(caught.code, l, caught.retryAfter)
                : l('Kod kullanılamadı. Yeniden dene.', 'The code couldn’t be used. Try again.'));
        } finally {
            setBusy(false);
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.bgPrimary }]} edges={['top', 'left', 'right']}>
            {header}
            <ScrollView
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode={KEYBOARD_DISMISS_MODE}
                automaticallyAdjustKeyboardInsets
            >
                <GoldStatusSection />

                {status ? (
                    <Section
                        label={l('Davet kodun', 'Your invite code')}
                        footnote={l(
                            'Kodunla hesap oluşturulunca hem sen hem arkadaşın deneme paketi kazanırsınız.',
                            'When a friend creates an account with your code, you both get a trial pack.',
                        )}
                        padded
                    >
                        <Text
                            style={[styles.code, { color: colors.textPrimary }]}
                            accessibilityLabel={l(`Davet kodun ${status.invite.code.split('').join(' ')}`, `Your invite code ${status.invite.code.split('').join(' ')}`)}
                            selectable
                        >
                            {status.invite.code}
                        </Text>
                        <Text style={[Type.caption, { color: colors.textMuted }]}>
                            {inviteRemainingLabel(status.invite.remaining, l)}
                        </Text>
                        <Button
                            label={l('Paylaş', 'Share')}
                            accessibilityLabel={l('Davet kodunu paylaş', 'Share your invite code')}
                            onPress={() => { void share(); }}
                            disabled={status.invite.remaining === 0}
                        />
                    </Section>
                ) : (
                    <Notice tone="info">{gold.refreshing
                        ? l('Davet bilgilerin yükleniyor…', 'Loading your invitations…')
                        : l('Davet bilgileri için internet bağlantısı gerekiyor.', 'Your invitations need an internet connection.')}</Notice>
                )}

                {status ? (
                    <Section label={l('Davet kodu gir', 'Enter an invite code')} padded footnote={status.purchased
                        ? l('Satın aldığın için sen ödül almazsın; arkadaşın alır.', 'You bought the cards, so only your friend gets the reward.')
                        : null}
                    >
                        {status.invite.redeemedCode ? (
                            // Used once for good: the same field, faded, that takes no input and offers no copy.
                            <View
                                pointerEvents="none"
                                style={styles.used}
                                accessible
                                accessibilityLabel={l(
                                    `Davet kodu kullanıldı: ${status.invite.redeemedCode.split('').join(' ')}`,
                                    `Invite code used: ${status.invite.redeemedCode.split('').join(' ')}`,
                                )}
                                accessibilityState={{ disabled: true }}
                            >
                                <TextField
                                    label={l('Davet kodu', 'Invite code')}
                                    value={status.invite.redeemedCode}
                                    editable={false}
                                    contextMenuHidden
                                    selectTextOnFocus={false}
                                    monospace
                                />
                                <Button label={l('Kazandın', 'Earned')} variant="secondary" onPress={() => { }} disabled />
                            </View>
                        ) : (
                            <>
                                <TextField
                                    label={l('Davet kodu', 'Invite code')}
                                    value={code}
                                    onChangeText={(value) => { setCode(normalizeInviteCode(value)); setError(null); }}
                                    autoCapitalize="characters"
                                    autoCorrect={false}
                                    maxLength={INVITE_CODE_LENGTH + 2}
                                    error={error ?? undefined}
                                    returnKeyType="go"
                                    onSubmitEditing={() => { void redeem(); }}
                                    monospace
                                />
                                <Button
                                    label={l('Kodu kullan', 'Use code')}
                                    variant="secondary"
                                    onPress={() => { void redeem(); }}
                                    busy={busy}
                                    disabled={busy || code.length === 0}
                                />
                            </>
                        )}
                        {done ? <Notice tone="success">{done}</Notice> : null}
                    </Section>
                ) : null}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    content: { padding: Spacing.lg, gap: Spacing.lg, paddingBottom: Spacing.xxl },
    code: { fontSize: 28, fontWeight: '700', letterSpacing: 4, fontVariant: ['tabular-nums'] },
    used: { gap: Spacing.md, opacity: DISABLED_OPACITY, userSelect: 'none' },
});
