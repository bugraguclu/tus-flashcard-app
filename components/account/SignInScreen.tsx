import React, { useEffect } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../AppText';
import { FontSize, Spacing, useThemeColors } from '../../constants/theme';
import { useAccount } from '../../contexts/AccountContext';
import { useI18n } from '../../hooks/useI18n';
import { alert } from '../../lib/confirm';
import { accountFieldMessage } from '../../lib/accountMessages';
import { PRIVACY_URL, TERMS_URL } from '../../lib/legalLinks';
import { CODE_LENGTH, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, normalizeCode, type AccountFieldName } from '../../lib/accountContract';
import { Button, CloseButton, IconButton } from '../ui/Button';
import { PasswordField, TextField } from '../ui/Fields';
import { Notice } from '../ui/Feedback';
import { BackIcon } from '../ui/icons';
import { Divider } from '../ui/Card';
import { Type } from '../ui/tokens';
import AppleGlyph from '../AppleGlyph';
import GoogleGlyph from '../GoogleGlyph';
import { appleSignInAvailable } from '../../lib/appleSignIn';
import { googleSignInAvailable } from '../../lib/googleSignIn';
import { useSignInFlow, type SignInMode } from './useSignInFlow';
import { GOLD_CARD_WINDOW_MS } from '../../lib/trialContract';
import { KEYBOARD_DISMISS_MODE } from '../../lib/keyboardDismiss';

const GOLD_CARD_HOURS = GOLD_CARD_WINDOW_MS / 3_600_000;

interface SignInScreenProps {
    /** 'welcome' is the one-time first-run screen; 'modal' is opened from Settings. */
    variant: 'welcome' | 'modal';
    initialMode?: SignInMode;
    sendCodeOnOpen?: boolean;
    /** "Continue without an account" on the welcome screen, the close button otherwise. */
    onClose: () => void;
    /** Signed in, registered or verified. */
    onFinished: () => void;
    /**
     * Opened from the TUS cards: the first step offers the free trial (docs/DENEME_VE_DAVET.md),
     * and the cards open by themselves once the account is ready.
     */
    trialOffer?: boolean;
}

/**
 * Sign in, create an account, recover a password and verify an address: one plain form whose steps
 * are local state. Kept to what a sign-in needs (sources in docs/HESAP_GIRIS.md): e-mail and
 * password on one page, a password asked once with a show button, one code field iOS can fill
 * from Mail, specific button labels, and on first run a full-width way past it that needs no
 * network. When the build and the server both allow them, "Continue with Apple" and "Continue
 * with Google" come first: one tap, no password, and they sign in or create the account alike.
 * Both are the same outlined button with the brand's mark (Apple's "white with outline" style),
 * Apple's first, as App Review asks for it wherever Google is offered.
 */
export default function SignInScreen({ variant, initialMode, sendCodeOnOpen, onClose, onFinished, trialOffer = false }: SignInScreenProps) {
    const { l, locale } = useI18n();
    const colors = useThemeColors();
    const insets = useSafeAreaInsets();
    const account = useAccount();
    const flow = useSignInFlow({
        initialMode: initialMode ?? (variant === 'welcome' ? 'register' : 'login'),
        sendCodeOnOpen,
        skipOptionalVerify: trialOffer,
        onFinished,
    });
    const { mode, values, fields, busy, refs } = flow;
    const signedIn = account.status === 'signedIn';
    const registrationClosed = mode === 'register' && account.config?.registrationOpen === false;
    const emailClosed = mode === 'forgot' && account.config?.emailReady === false;
    const welcome = variant === 'welcome';
    const firstStep = mode === 'login' || mode === 'register';
    const apple = firstStep && account.config?.appleSignIn === true && appleSignInAvailable();
    const google = firstStep && account.config?.googleSignIn === true && googleSignInAvailable();
    const providers = apple || google;

    // What the server offers can change while the app is open; ask again for this screen.
    const { refresh } = account;
    useEffect(() => {
        void refresh();
    }, [refresh]);

    const fieldError = (field: AccountFieldName) => {
        const issue = fields[field];
        return issue ? accountFieldMessage(field, issue, l) : null;
    };

    const openPage = (url: string) => {
        Linking.openURL(url).catch(() => {
            alert(
                l('Sayfa açılamadı', 'Could Not Open Page'),
                l(`Bağlantı açılamadı. Tarayıcıda şu adresi aç: ${url}`, `The link could not be opened. Open this address in a browser: ${url}`),
            );
        });
    };

    const email = values.email.trim();
    const title: Record<SignInMode, string> = {
        login: l('Giriş yap', 'Sign in'),
        register: trialOffer
            ? l('Ücretsiz dene', 'Try it free')
            : welcome ? l('TusAnkim’e hoş geldin', 'Welcome to TusAnkim') : l('Hesap oluştur', 'Create an account'),
        forgot: l('Şifreni yenile', 'Reset your password'),
        reset: l('Yeni şifre belirle', 'Choose a new password'),
        verify: l('E-postanı doğrula', 'Verify your email'),
    };
    const subtitle: Record<SignInMode, string> = {
        login: trialOffer
            ? l(
                'Deneme hakkın varsa TUS Kartları hemen açılır.',
                'Sign in; if you have free trial time left, the TUS cards open right away.',
            )
            : l('Kartların ve çalışma geçmişin bu cihazda kalır.', 'Your cards and study history stay on this device.'),
        register: trialOffer
            ? l(
                `Hesap aç, TUS Kartları ${GOLD_CARD_HOURS} saat ücretsiz açılsın.`,
                `Create an account and the TUS cards open free for ${GOLD_CARD_HOURS} hours.`,
            )
            : welcome
            ? l(
                'Hesap isteğe bağlıdır. Eşitlemeyi açmadıkça kartların ve çalışma geçmişin yalnızca bu cihazda kalır.',
                'An account is optional. Unless you turn on sync, your cards and study history stay only on this device.',
            )
            : l('Kartların ve çalışma geçmişin yine bu cihazda kalır.', 'Your cards and study history still stay on this device.'),
        forgot: l('E-postana 6 haneli bir kod gönderelim.', 'We’ll email you a 6-digit code.'),
        reset: l(`${email} adresine gönderdiğimiz kodu ve yeni şifreni gir.`, `Enter the code we sent to ${email} and your new password.`),
        verify: l(`${email} adresine 6 haneli bir kod gönderdik.`, `We sent a 6-digit code to ${email}.`),
    };
    const primaryLabel: Record<SignInMode, string> = {
        login: l('Giriş yap', 'Sign in'),
        register: l('Hesap oluştur', 'Create account'),
        forgot: l('Kod gönder', 'Send code'),
        reset: l('Şifreyi yenile', 'Reset password'),
        verify: l('Doğrula', 'Verify'),
    };
    const backTarget: SignInMode | null = mode === 'forgot' || mode === 'reset' || (mode === 'verify' && !signedIn)
        ? 'login'
        : null;
    const showPassword = l('Şifreyi göster', 'Show password');
    const hidePassword = l('Şifreyi gizle', 'Hide password');

    // A link inside the sentence keeps the sentence's weight: only its colour (and, under a mouse,
    // an underline) marks it, so the sentence does not shout two bold phrases.
    const linkStyle = { color: colors.accent };
    const terms = (
        <Text style={linkStyle} onPress={() => openPage(TERMS_URL)} accessibilityRole="link">
            {l('kullanım koşullarını', 'Terms of Use')}
        </Text>
    );
    const privacy = (
        <Text style={linkStyle} onPress={() => openPage(PRIVACY_URL)} accessibilityRole="link">
            {l('gizlilik politikasını', 'Privacy Policy')}
        </Text>
    );

    return (
        <ScrollView
            style={{ flex: 1, backgroundColor: colors.bgCard }}
            contentContainerStyle={[
                styles.content,
                { paddingTop: insets.top + Spacing.sm, paddingBottom: Math.max(insets.bottom, Spacing.md) + Spacing.sm },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={KEYBOARD_DISMISS_MODE}
            automaticallyAdjustKeyboardInsets
            showsVerticalScrollIndicator={false}
        >
            <View style={styles.column}>
                <View style={styles.topBar}>
                    {backTarget ? (
                        <IconButton
                            accessibilityLabel={l('Girişe dön', 'Back to sign in')}
                            onPress={() => flow.switchMode(backTarget)}
                            disabled={busy}
                        >
                            <BackIcon color={colors.textPrimary} />
                        </IconButton>
                    ) : <View />}
                    {!welcome ? <CloseButton accessibilityLabel={l('Kapat', 'Close')} onPress={onClose} /> : null}
                </View>

                <View style={styles.heading}>
                    <Text style={[styles.title, { color: colors.textPrimary }]} accessibilityRole="header">{title[mode]}</Text>
                    <Text style={[Type.body, styles.subtitle, { color: colors.textSecondary }]}>{subtitle[mode]}</Text>
                </View>

                {flow.notice ? (
                    <Notice tone={flow.notice.tone === 'error' ? 'danger' : flow.notice.tone === 'warn' ? 'warning' : 'info'}>
                        {flow.notice.text}
                    </Notice>
                ) : null}
                {registrationClosed ? (
                    <Notice tone="warning">
                        {l(
                            'Yeni hesap oluşturma şu anda kapalı. Mevcut hesabınla giriş yapabilirsin.',
                            'New accounts are closed right now. You can still sign in with an existing account.',
                        )}
                    </Notice>
                ) : null}
                {emailClosed ? (
                    <Notice tone="warning">
                        {l(
                            'E-posta gönderimi henüz açılmadı; şifre yenileme şu anda yapılamıyor.',
                            'Email isn’t set up yet, so passwords can’t be reset right now.',
                        )}
                    </Notice>
                ) : null}

                {providers ? (
                    <>
                        {apple ? (
                            <Button
                                variant="secondary"
                                icon={<AppleGlyph color={colors.textPrimary} />}
                                label={l('Apple ile devam et', 'Continue with Apple')}
                                onPress={flow.continueWithApple}
                                disabled={busy}
                            />
                        ) : null}
                        {google ? (
                            <Button
                                variant="secondary"
                                icon={<GoogleGlyph />}
                                label={l('Google ile devam et', 'Continue with Google')}
                                onPress={flow.continueWithGoogle}
                                disabled={busy}
                            />
                        ) : null}
                        <View style={styles.or} accessible={false}>
                            <Divider style={styles.orLine} />
                            <Text style={[Type.caption, { color: colors.textSecondary }]}>{l('veya e-postayla', 'or with email')}</Text>
                            <Divider style={styles.orLine} />
                        </View>
                    </>
                ) : null}

                <View style={styles.form}>
                    {mode === 'login' || mode === 'register' || mode === 'forgot' ? (
                        <TextField
                            ref={refs.emailRef}
                            label={l('E-posta', 'Email')}
                            value={values.email}
                            onChangeText={(text) => flow.update('email', text)}
                            error={fieldError('email')}
                            keyboardType="email-address"
                            inputMode="email"
                            autoCapitalize="none"
                            autoCorrect={false}
                            spellCheck={false}
                            autoComplete="email"
                            textContentType="username"
                            returnKeyType={mode === 'forgot' ? 'send' : 'next'}
                            submitBehavior={mode === 'forgot' ? 'blurAndSubmit' : 'submit'}
                            onSubmitEditing={() => (mode === 'forgot' ? flow.submit() : refs.passwordRef.current?.focus())}
                            editable={!busy}
                            maxLength={254}
                        />
                    ) : null}
                    {mode === 'reset' || mode === 'verify' ? (
                        <TextField
                            ref={refs.codeRef}
                            label={l('6 haneli kod', '6-digit code')}
                            value={values.code}
                            onChangeText={(text) => {
                                const code = normalizeCode(text);
                                flow.update('code', code);
                                if (code.length === CODE_LENGTH && code !== values.code) {
                                    if (mode === 'verify') flow.submit({ code });
                                    else refs.passwordRef.current?.focus();
                                }
                            }}
                            error={fieldError('code')}
                            monospace
                            keyboardType="number-pad"
                            inputMode="numeric"
                            textContentType="oneTimeCode"
                            autoComplete="one-time-code"
                            autoCorrect={false}
                            autoFocus
                            editable={!busy}
                        />
                    ) : null}
                    {mode === 'login' || mode === 'register' || mode === 'reset' ? (
                        <PasswordField
                            ref={refs.passwordRef}
                            label={mode === 'reset' ? l('Yeni şifre', 'New password') : l('Şifre', 'Password')}
                            value={values.password}
                            onChangeText={(text) => flow.update('password', text)}
                            error={fieldError('password')}
                            hint={mode === 'login' ? null : l(`En az ${PASSWORD_MIN_LENGTH} karakter`, `At least ${PASSWORD_MIN_LENGTH} characters`)}
                            isNew={mode !== 'login'}
                            passwordRules={mode === 'login' ? undefined : `minlength: ${PASSWORD_MIN_LENGTH}; maxlength: ${PASSWORD_MAX_LENGTH};`}
                            showLabel={showPassword}
                            hideLabel={hidePassword}
                            returnKeyType="go"
                            submitBehavior="blurAndSubmit"
                            onSubmitEditing={() => flow.submit()}
                            editable={!busy}
                        />
                    ) : null}
                    {mode === 'login' ? (
                        <Button
                            variant="plain"
                            size="compact"
                            label={l('Şifremi unuttum', 'Forgot password?')}
                            onPress={() => flow.switchMode('forgot')}
                            disabled={busy}
                            style={styles.forgot}
                        />
                    ) : null}
                </View>

                <Button
                    label={primaryLabel[mode]}
                    onPress={() => flow.submit()}
                    busy={busy}
                    disabled={registrationClosed || emailClosed}
                />

                {mode === 'register' || providers ? (
                    // Going on under this sentence is the agreement (Apple and Google can create
                    // an account from the sign-in step too); there is no checkbox.
                    <Text style={[Type.caption, styles.centred, { color: colors.textSecondary }]}>
                        {locale === 'tr' ? (
                            <>
                                {'Devam ederek '}{terms}{' ve '}{privacy}{' kabul etmiş olursun.'}
                            </>
                        ) : (
                            <>
                                {'By continuing you accept the '}{terms}{' and the '}{privacy}{'.'}
                            </>
                        )}
                    </Text>
                ) : null}

                {mode === 'login' || mode === 'register' ? (
                    <Button
                        variant="plain"
                        label={mode === 'login'
                            ? l('Hesabın yok mu? Hesap oluştur', 'No account? Create one')
                            : l('Hesabın var mı? Giriş yap', 'Have an account? Sign in')}
                        onPress={() => flow.switchMode(mode === 'login' ? 'register' : 'login')}
                        disabled={busy}
                    />
                ) : null}

                {mode === 'reset' || mode === 'verify' ? (
                    <View>
                        <Button
                            variant="plain"
                            label={flow.resendIn > 0
                                ? l(`Kodu yeniden gönder (${flow.resendIn} sn)`, `Resend code (${flow.resendIn} s)`)
                                : l('Kodu yeniden gönder', 'Resend code')}
                            onPress={flow.resend}
                            disabled={busy || flow.resendIn > 0}
                        />
                        {mode === 'reset' ? (
                            <Button
                                variant="plain"
                                tone="muted"
                                label={l('Farklı bir e-posta kullan', 'Use a different email')}
                                onPress={() => flow.switchMode('forgot')}
                                disabled={busy}
                            />
                        ) : null}
                        {mode === 'verify' && signedIn ? (
                            <Button
                                variant="plain"
                                tone="muted"
                                label={l('Daha sonra doğrula', 'Verify later')}
                                onPress={onFinished}
                                disabled={busy}
                            />
                        ) : null}
                    </View>
                ) : null}

                {welcome && !signedIn ? (
                    <View style={styles.skip}>
                        <Button
                            variant="secondary"
                            label={l('Hesapsız devam et', 'Continue without an account')}
                            onPress={onClose}
                            disabled={busy}
                        />
                        <Text style={[Type.caption, styles.centred, { color: colors.textSecondary }]}>
                            {l('Hesabı daha sonra Ayarlar’dan açabilirsin.', 'You can create one later in Settings.')}
                        </Text>
                    </View>
                ) : null}
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    content: { flexGrow: 1, paddingHorizontal: Spacing.xxl },
    column: { flexGrow: 1, width: '100%', maxWidth: 420, alignSelf: 'center', gap: Spacing.lg },
    topBar: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    heading: { gap: Spacing.sm, marginBottom: Spacing.sm },
    title: { fontSize: FontSize.xxxl, lineHeight: 34, fontWeight: '700' },
    subtitle: { fontSize: FontSize.lg, lineHeight: 22 },
    form: { gap: Spacing.lg },
    forgot: { alignSelf: 'flex-end', marginTop: -Spacing.sm },
    centred: { textAlign: 'center' },
    or: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
    // A divider stretches across its parent by default; here it is a short rule beside the word.
    orLine: { flex: 1, alignSelf: 'center' },
    // The way past an account sits at the bottom, apart from the form, so it is never mistaken
    // for one of its steps.
    skip: { marginTop: 'auto', paddingTop: Spacing.xxl, gap: Spacing.sm },
});
