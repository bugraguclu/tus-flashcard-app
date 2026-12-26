import {
    NAME_MAX_LENGTH,
    PASSWORD_MAX_LENGTH,
    PASSWORD_MIN_LENGTH,
    CODE_LENGTH,
    type AccountErrorCode,
    type AccountFieldIssue,
    type AccountFieldName,
} from './accountContract';

/*
 * Every account error and field problem in both app languages. The server sends codes, not
 * sentences, so the wording follows the learner's language setting rather than the server's.
 */

type Localize = (turkish: string, english: string) => string;

/** `1 dk 05 sn` / `45 sn`; a wait that is shown, not just stated. */
export function formatWait(seconds: number, l: Localize): string {
    const total = Math.max(0, Math.ceil(seconds));
    const minutes = Math.floor(total / 60);
    const rest = total % 60;
    if (minutes === 0) return l(`${rest} sn`, `${rest} s`);
    return l(`${minutes} dk ${String(rest).padStart(2, '0')} sn`, `${minutes} min ${String(rest).padStart(2, '0')} s`);
}

export function accountErrorMessage(code: AccountErrorCode, l: Localize, retryAfter?: number | null): string {
    switch (code) {
        case 'invalid_input':
            return l('İşaretli alanları kontrol et.', 'Check the highlighted fields.');
        case 'invalid_credentials':
            return l('E-posta veya şifre hatalı.', 'The email or password is incorrect.');
        case 'email_taken':
            return l(
                'Bu e-postayla zaten bir hesap var. Giriş yapmayı ya da şifreni yenilemeyi dene.',
                'An account already uses this email. Try signing in or resetting your password.',
            );
        case 'registration_closed':
            return l(
                'Yeni hesap oluşturma şu anda kapalı. Mevcut hesabınla giriş yapabilirsin.',
                'New accounts are closed right now. You can still sign in with an existing account.',
            );
        case 'unverified':
            return l(
                'Devam etmek için e-postana gönderdiğimiz kodu gir.',
                'Enter the code we sent to your email to continue.',
            );
        case 'email_unavailable':
            return l(
                'E-posta şu anda gönderilemiyor. Biraz sonra yeniden dene.',
                'Email can’t be sent right now. Try again in a little while.',
            );
        case 'code_invalid':
            return l('Kod hatalı. Yeniden dene.', 'That code isn’t right. Try again.');
        case 'code_expired':
            return l(
                'Kodun süresi doldu ya da çok fazla deneme yapıldı. Yeni bir kod iste.',
                'The code has expired or had too many tries. Ask for a new one.',
            );
        case 'wrong_password':
            return l('Şifre hatalı.', 'The password is incorrect.');
        case 'google_failed':
            return l('Google ile giriş tamamlanamadı. Yeniden dene.', 'Signing in with Google didn’t finish. Try again.');
        case 'apple_failed':
            return l('Apple ile giriş tamamlanamadı. Yeniden dene.', 'Signing in with Apple didn’t finish. Try again.');
        case 'unauthorized':
            return l('Oturumunun süresi doldu. Yeniden giriş yap.', 'Your session has ended. Sign in again.');
        case 'rate_limited':
            return retryAfter
                ? l(
                    `Çok fazla deneme yapıldı. ${formatWait(retryAfter, l)} sonra yeniden dene.`,
                    `Too many attempts. Try again in ${formatWait(retryAfter, l)}.`,
                )
                : l('Çok fazla deneme yapıldı. Biraz sonra yeniden dene.', 'Too many attempts. Try again in a little while.');
        case 'offline':
            return l(
                'Hesap sunucusuna ulaşılamadı. Bağlantını kontrol et; kartların ve çalışman bu cihazda kullanılmaya devam eder.',
                'Couldn’t reach the account server. Check your connection; your cards and study stay available on this device.',
            );
        case 'timeout':
            return l('Hesap sunucusu yanıt vermedi. Biraz sonra yeniden dene.', 'The account server didn’t respond. Try again in a little while.');
        case 'not_configured':
            return l('Hesaplar bu sürümde kullanılamıyor.', 'Accounts aren’t available in this version.');
        case 'format_too_old':
            return l(
                'Eşitlemeye devam etmek için uygulamayı güncelle. Çalışman bu cihazda kayıtlı kalır.',
                'Update the app to keep syncing. Your study stays saved on this device.',
            );
        case 'quota_exceeded':
            return l(
                'Hesabındaki eşitleme alanı doldu. Çalışman bu cihazda kayıtlı kalır.',
                'Your account’s sync space is full. Your study stays saved on this device.',
            );
        case 'storage_full':
            return l(
                'Sunucuda dosyalar için geçici olarak yer yok. Fotoğraf ve seslerin bu cihazda duruyor; daha sonra kendiliğinden gönderilecek.',
                'The server has no room for files right now. Your photos and audio stay on this device and will be sent later on their own.',
            );
        case 'media_corrupt':
            return l(
                'Bir dosya aktarılırken bozuldu; yeniden denenecek. Notların etkilenmedi.',
                'A file was damaged on its way; it will be tried again. Your notes are not affected.',
            );
        case 'clock_ahead':
            return l(
                'Cihazın saati yanlış görünüyor. Tarih ve saat ayarını kontrol et.',
                'This device’s clock looks wrong. Check its date and time settings.',
            );
        case 'invite_invalid':
            return l('Bu davet kodu geçerli değil. Kodu kontrol et.', 'That invite code isn’t valid. Check the code.');
        case 'invite_own_code':
            return l('Kendi davet kodunu kullanamazsın.', 'You can’t use your own invite code.');
        case 'invite_already_used':
            return l(
                'Bu hesap daha önce bir davet kodu kullandı. Her hesap tek bir kod kullanabilir.',
                'This account has already used an invite code. Each account can use one code.',
            );
        case 'invite_exhausted':
            return l('Bu davet kodunun hakları dolmuş.', 'This invite code has no invitations left.');
        case 'not_found':
        case 'payload_too_large':
        case 'server_error':
        default:
            return l(
                'Hesap sunucusunda bir sorun oluştu. Biraz sonra yeniden dene.',
                'Something went wrong on the account server. Try again in a little while.',
            );
    }
}

export function accountFieldMessage(field: AccountFieldName, issue: AccountFieldIssue, l: Localize): string {
    switch (issue) {
        case 'required':
            if (field === 'name') return l('Adını yaz.', 'Enter your name.');
            if (field === 'email') return l('E-posta adresini yaz.', 'Enter your email address.');
            if (field === 'currentPassword') return l('Mevcut şifreni yaz.', 'Enter your current password.');
            if (field === 'password') return l('Şifreni yaz.', 'Enter your password.');
            if (field === 'code') return l(`${CODE_LENGTH} haneli kodu yaz.`, `Enter the ${CODE_LENGTH}-digit code.`);
            return l('Bu alanı doldur.', 'Fill in this field.');
        case 'too_long':
            return l(`En fazla ${NAME_MAX_LENGTH} karakter kullanabilirsin.`, `Use at most ${NAME_MAX_LENGTH} characters.`);
        case 'email_invalid':
            return l('Geçerli bir e-posta adresi yaz.', 'Enter a valid email address.');
        case 'password_too_short':
            return l(`En az ${PASSWORD_MIN_LENGTH} karakter kullan.`, `Use at least ${PASSWORD_MIN_LENGTH} characters.`);
        case 'password_too_long':
            return l(`En fazla ${PASSWORD_MAX_LENGTH} karakter kullanabilirsin.`, `Use at most ${PASSWORD_MAX_LENGTH} characters.`);
        case 'password_common':
            return l('Bu şifre çok yaygın ve kolay tahmin edilir.', 'This password is too common and easy to guess.');
        case 'password_personal':
            return l('Şifren adını veya e-postanı içermesin.', 'Keep your name and email out of your password.');
        case 'password_wrong':
            return field === 'currentPassword'
                ? l('Mevcut şifre hatalı.', 'The current password is incorrect.')
                : l('Şifre hatalı.', 'The password is incorrect.');
        case 'code_invalid':
            return l(`${CODE_LENGTH} haneli kodu doğru yaz.`, `Enter the ${CODE_LENGTH}-digit code correctly.`);
        case 'consent_required':
            return l(
                'Devam etmek için kullanım koşullarını ve gizlilik politikasını kabul et.',
                'Accept the terms of use and privacy policy to continue.',
            );
        default:
            return l('Bu alanı kontrol et.', 'Check this field.');
    }
}
