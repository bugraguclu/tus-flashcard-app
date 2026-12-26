import type { AccountErrorCode, AccountFieldIssues } from '../../lib/accountContract.ts';

/* The account service's errors: a code the app localizes, an HTTP status and optional details. */

/** Turkish defaults; the app shows its own localized text for each code. */
export const ERROR_MESSAGES: Record<AccountErrorCode, string> = {
    invalid_input: 'Bilgileri kontrol edip tekrar dene.',
    invalid_credentials: 'E-posta veya şifre hatalı.',
    email_taken: 'Bu e-posta adresiyle bir hesap zaten var. Giriş yapmayı veya şifreni yenilemeyi dene.',
    registration_closed: 'Yeni hesap oluşturma şu anda kapalı.',
    unverified: 'Önce e-posta adresini doğrula. Doğrulama kodunu e-postana gönderdik.',
    email_unavailable: 'E-posta şu anda gönderilemiyor. Biraz sonra tekrar dene.',
    code_invalid: 'Kod hatalı. Kontrol edip tekrar dene.',
    code_expired: 'Kodun süresi doldu veya çok fazla deneme yapıldı. Yeni bir kod iste.',
    wrong_password: 'Şifre hatalı.',
    unauthorized: 'Oturumun sona erdi. Tekrar giriş yap.',
    rate_limited: 'Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.',
    not_found: 'İstenen işlem bulunamadı.',
    payload_too_large: 'İstek çok büyük.',
    server_error: 'Beklenmeyen bir sorun oluştu. Biraz sonra tekrar dene.',
    offline: 'Hesap sunucusuna ulaşılamıyor.',
    timeout: 'Hesap sunucusu zamanında yanıt vermedi.',
    not_configured: 'Hesap hizmeti yapılandırılmamış.',
    google_failed: 'Google ile giriş doğrulanamadı. Yeniden dene.',
    apple_failed: 'Apple ile giriş doğrulanamadı. Yeniden dene.',
    clock_ahead: 'Cihaz saati sunucunun saatinden çok ileride.',
    format_too_old: 'Eşitleme için uygulamayı güncelle.',
    device_unknown: 'Cihaz tanınmadı; yeniden kaydedilecek.',
    quota_exceeded: 'Hesabındaki eşitleme alanı doldu.',
    batch_expired: 'Gönderimin parçaları eksik; yeniden gönderilecek.',
    media_corrupt: 'Dosya eksik ya da bozuk ulaştı; yeniden gönderilecek.',
    storage_full: 'Sunucuda dosya alanı kalmadı.',
    invite_invalid: 'Bu davet kodu geçerli değil.',
    invite_own_code: 'Kendi davet kodunu kullanamazsın.',
    invite_already_used: 'Bu hesap daha önce bir davet kodu kullandı.',
    invite_exhausted: 'Bu davet kodunun hakları dolmuş.',
};

export interface AccountErrorDetails {
    fields?: AccountFieldIssues;
    retryAfter?: number;
    email?: string;
}

export class AccountError extends Error {
    readonly code: AccountErrorCode;
    readonly status: number;
    readonly details: AccountErrorDetails;

    constructor(code: AccountErrorCode, status: number, message: string = ERROR_MESSAGES[code], details: AccountErrorDetails = {}) {
        super(message);
        this.name = 'AccountError';
        this.code = code;
        this.status = status;
        this.details = details;
    }
}
