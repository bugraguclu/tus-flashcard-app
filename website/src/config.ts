// Shared website identity and publication settings.

/** PUBLIC=false emits noindex on every page until custom domain go-live. */
export const PUBLIC = true;

/** Show the 3-segment pricing cards (website/src/data/offer.json). */
export const SHOW_PRICING_PROMO = true;

/** Active pricing mode: 'three-segment' (Ücretsiz 0 TL, Gold 100 TL/ay, Çalışma Kartları 2.000 TL) | 'free-beta' */
export const PRICING_MODE: 'three-segment' | 'free-beta' = 'three-segment';

/** Current access and future pricing are deliberately separate. */
export const ACCESS = {
  betaDescription: 'Ücretsiz plan, ödeme ya da kart bilgisi istenmeden kullanılır. Hesap açıldığında veriler iPhone ile web arasında senkronize edilir; hesap açılmazsa veriler cihazda saklanır.',
  plannedLaunchDescription: 'Üç plan bulunmaktadır: Ücretsiz (0 TL; günde 100 kart reklamsızdır, limit aşıldığında reklam gösterilmektedir), Gold (aylık 100 TL; reklamsız ve kart limitsizdir) ve Çalışma Kartları (tek seferlik 2.000 TL; 9.575 karta ömür boyu erişim içermektedir).',
} as const;

/** Publish /gizlilik/, /kullanim-kosullari/, /destek/ routes and footer links. */
export const LEGAL_PAGES = true;

const webAppUrl = 'https://tusankim.vercel.app/uygulama/';

export const SITE = {
  name: 'TusAnkim',
  titleSuffix: 'TusAnkim — TUS Aralıklı Tekrar ve Kart Sistemi',
  domain: 'tusankim.com',
  tagline: 'TUS için günlük kart tekrarı.',
  description:
    'TUS için 9.575 hazır kart, FSRS-6 aralıklı tekrar ve çalışma takibi. TusAnkim iPhone’da ve web’de birlikte çalışır; kayıt olmadan ücretsiz başlanır.',
  disclaimer:
    'TusAnkim bağımsız bir projedir; Anki veya Ankitects ile bağlantılı değildir.',
  webAppUrl,
  // Replace with live App Store link once published; currently directs to iPhone/Web onboarding anchor.
  appStoreUrl: webAppUrl,
  email: 'destek@tusankim.com',
} as const;

export const SOCIAL = [
  {
    icon: 'instagram',
    name: 'Instagram',
    handle: '@tusankim',
    url: 'https://www.instagram.com/tusankim/',
  },
  {
    icon: 'youtube',
    name: 'YouTube',
    handle: '@tusankim',
    url: 'https://www.youtube.com/@tusankim',
  },
] as const;
