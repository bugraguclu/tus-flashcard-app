# App Store inceleme ve uygulama içi satın alma teslimi

> Güncel ürün kararı: ödeme akışı kapalıdır. Preview ve production profilleri
> `EXPO_PUBLIC_BKA_CATALOG_PAYMENT_REQUIRED=false` ile derlenir; “Kartları ücretsiz aç” Apple veya
> RevenueCat’e bağlanmadan tam paketi kurar. Aşağıdaki IAP yapılandırması gelecekte yeniden
> etkinleştirme için saklanan plandır ve mevcut build ile gönderilmemelidir.

## Non-consumable ürün

- Reference Name: `BKA TUS Complete Lifetime`
- Product ID: `com.tusankim.bka.complete.lifetime`
- Type: `Non-Consumable`
- Türkiye temel fiyatı: App Store Connect’te `₺2.000` fiyat noktası (mevcutsa; son tutarı Apple belirler)
- Display Name (TR): `BKA TUS Tam Koleksiyon`
- Description (TR): `12 dersi kapsayan 9.575 hazır TUS kartı`
- Display Name (EN): `BKA TUS Complete Catalog`
- Description (EN): `9,575 ready-made TUS cards across 12 courses`
- RevenueCat entitlement: `bka_tus_complete`
- RevenueCat offering: `default`

Bu ürün yalnız ödeme yeniden etkinleştirilecek gelecekteki bir sürüm içindir. Mevcut ücretsiz build ile
App Store Connect incelemesine eklenmemeli, metadata veya ekran görüntülerinde tanıtılmamalıdır. Gelecekte
etkinleştirilirse ilk non-consumable ürün ilgili uygulama sürümüyle aynı inceleme gönderimine eklenmeli ve
gerçek fiyatı gösteren ayrı IAP inceleme görseli sağlanmalıdır.

## App Review notu

TusAnkim is a free, Anki-style spaced-repetition flashcard app that works without an account. Every study feature is free and there is no launch paywall: the app opens straight into the deck list, where the user can create decks, import/export Anki packages, review, and see statistics without paying anything.

The current build contains no active purchase flow. To open the optional pre-made card pack: launch the app → Desteler (Decks) → tap “BKA TUS” → tap “Kartları ücretsiz aç” (Unlock cards for free). The full pack is installed locally without contacting Apple or RevenueCat.

The dormant product ID is com.tusankim.bka.complete.lifetime. It must not be submitted or advertised while payment is disabled. Installing the 9,575 cards does not modify anything the user created.

No account, review credentials or sandbox purchase is required to use the app. An optional account (Settings → Account) adds iPhone and web sync, which stays off until the user turns it on; only then are cards, study history and the photos and audio in notes stored on our server. The account and its synced data can be deleted in Settings → Account → Delete account.

The app is for medical exam education only. It does not diagnose, treat, monitor, or provide clinical decision support.

## App Privacy yanıtları

Bu yanıtlar hesap sunucusuyla derlenen sürüm (`EXPO_PUBLIC_ACCOUNT_API_URL`) içindir. App Store
Connect'te **Data Collection: Yes** seçilir ve aşağıdaki türler işaretlenir. Hepsi **Linked to the
user: Yes**, **Tracking: No**, tek amaç **App Functionality**.

| App Store Connect | `app.json` › `NSPrivacyCollectedDataTypes` | Ne gider | Ne zaman |
| --- | --- | --- | --- |
| Contact Info › Name | `NSPrivacyCollectedDataTypeName` | Hesap adı | Hesap açılınca |
| Contact Info › Email Address | `NSPrivacyCollectedDataTypeEmailAddress` | E-posta adresi; deneme haftasının bir kez verilmesi için adresin anahtarlı özeti | Hesap açılınca |
| Identifiers › User ID | `NSPrivacyCollectedDataTypeUserID` | Hesap kimliği, davet kodu, Google/Apple hesap kimliği | Hesap açılınca |
| Usage Data › Product Interaction | `NSPrivacyCollectedDataTypeProductInteraction` | Cevap kaydı ve cevap süreleri, kart zamanlaması, Kronometre oturumları; hesapta Gold haftasının ve kartların açılma saati | Eşitleme açılınca; Gold bilgisi hesap açılınca |
| User Content › Other User Content | `NSPrivacyCollectedDataTypeOtherUserContent` | Notlar, kartlar, desteler, etiketler, not tipleri, deste ve öğrenme ayarları, dersler, çalışma planları, Kronometre notları ve tercihleri (sınav tarihi, çalışma arkadaşı) | Eşitleme açılınca |
| User Content › Photos or Videos | `NSPrivacyCollectedDataTypePhotosorVideos` | Notların kullandığı görseller | Eşitleme açılınca |
| User Content › Audio Data | `NSPrivacyCollectedDataTypeAudioData` | Notların kullandığı ses kayıtları ve dosyaları | Eşitleme açılınca |
| Identifiers › Device ID | `NSPrivacyCollectedDataTypeDeviceID` | Cihaz için rastgele üretilen eşitleme kimliği (reklam kimliği değildir) | Eşitleme açılınca |

- **Neden isteğe bağlı olduğu hâlde beyan ediliyor:** Apple'ın beyan dışı bırakma koşulu, verinin
  her seferinde kullanıcı tarafından ayrıca gönderilmesidir. Eşitleme bir kez açılınca sürekli
  gönderir; Apple bu durumda beyan ister.
- **Beyan edilmeyenler:** Oturum açılmamışken ya da eşitleme kapalıyken kart içeriği ve çalışma
  geçmişi sunucuya gitmez. BKA TUS paketinin görselleri
  hiç gitmez; metni yalnızca öğrencinin düzenlediği kartlarda gider (Other User Content). Hesap
  sunucusu IP adresini yalnızca bellekte, hız sınırı için tutar; önündeki ters vekil erişim kaydı
  tutuyorsa bu yanıt yeniden değerlendirilir. Uygulamada analitik, reklam ya da çökme raporlama SDK'sı yoktur.
- **Hata kaydı:** Uygulamanın tuttuğu hata kaydı cihazda durur ve kendiliğinden hiçbir yere
  gönderilmez; yalnızca öğrenci onu paylaşma sayfasından kendi seçtiği yere yollar. Bu yüzden
  Diagnostics › Crash Data beyan edilmez. Kayıt bir gün otomatik gönderilirse beyan eklenmelidir.
- **Satın alma:** Mevcut ücretsiz erişim Apple veya RevenueCat'i çağırmaz. Ödeme yeniden
  etkinleştirilirse RevenueCat ve hesap sunucusu satın almayı öğrenir: Purchases › Purchase History,
  RevenueCat gizlilik bildirimi ve bu yanıtlar aynı sürümde eklenir.
- **Hesapsız derleme:** Adres verilmeden derlenen sürüm bu verilerin hiçbirini toplamaz.

Tanımlar: [App privacy details](https://developer.apple.com/app-store/app-privacy-details/),
[NSPrivacyCollectedDataType](https://developer.apple.com/documentation/bundleresources/app-privacy-configuration/nsprivacycollecteddatatypes/nsprivacycollecteddatatype)
(26 Aralık 2026'da okundu; `PhotosorVideos` Apple'ın kendi yazımıdır). Beyan, `scripts/privacyManifest.ts`
içinde koda bağlıdır: `npm run verify:ios` ve `lib/privacyManifest.test.ts`, eşitleme dururken beyan
silinirse ya da sınıflandırılmamış yeni bir veri türü eşitlenirse hata verir.

### Google ile giriş açık derlemede ek yanıtlar

App Store Connect yanıtları SDK'ların topladığını da kapsar. Google Sign-In 10.1.0 kendi gizlilik
bildiriminde şunları beyan eder; hepsi kullanıcıya bağlı, izleme yok. Bunlar SDK'nın kendi bildiriminde
bulunduğu için `app.json`'a eklenmez, ama App Store Connect'te işaretlenir:

| App Store Connect | Amaç |
| --- | --- |
| Contact Info › Name, Email Address, Phone Number | App Functionality |
| Location › Coarse Location (IP adresinden, sahteciliği önlemek için) | App Functionality |
| Identifiers › User ID | App Functionality, Analytics |
| Identifiers › Device ID | Analytics (uygulamanın App Functionality amacına eklenir) |
| Usage Data › Other Usage Data | Analytics |
| Other Data › Other Data Types | App Functionality, Analytics |

Kaynak: [Google Sign-In app privacy](https://developers.google.com/identity/sign-in/ios/app-privacy)
ve `Pods/GoogleSignIn/GoogleSignIn/Sources/Resources/PrivacyInfo.xcprivacy`. Gönderimden önce Xcode'da
**Product › Archive › Generate Privacy Report** çıktısı bu iki tabloyla karşılaştırılır.

Uygulama içi hesap silme Ayarlar › Hesap › Hesabı sil yolundadır (Guideline 5.1.1(v)).

## Mevcut ücretsiz sürüm için inceleme öncesi kontroller

- [ ] Production build `EXPO_PUBLIC_BKA_CATALOG_PAYMENT_REQUIRED=false` ile alındı.
- [ ] App Store metadata ve ekran görüntüleri yalnız ücretsiz açma akışını anlatıyor.
- [ ] Dormant non-consumable ürün bu sürümün inceleme gönderimine eklenmedi.
- [ ] Paket ağ, Apple hesabı veya RevenueCat olmadan kurulabiliyor.
- [ ] 6,9 inç iPhone ekran görüntüleri alfa kanalsız yüklendi.
- [ ] 13 inç iPad ekran görüntüleri alfa kanalsız yüklendi.
- [ ] Gizlilik, destek ve koşullar URL’leri herkese açık ve HTTPS üzerinden erişilebilir.
- [ ] App Privacy yanıtları yukarıdaki tablolarla ve arşivin gizlilik raporuyla aynı.
- [ ] Güncel yaş derecelendirme soruları yanıtlandı.
- [ ] İçerik hakları beyanı yalnızca gerekli dağıtım lisansı doğrulandıktan sonra onaylandı.

## Uygulamayı puanla satırı

- [ ] App Store Connect › Uygulama Bilgileri › Apple ID (yalnızca rakam) EAS production environment
      içinde `EXPO_PUBLIC_APP_STORE_ID` olarak tanımlandı. Tanımlanmayan derlemede Ayarlar ›
      Hakkında › **Uygulamayı puanla** satırı görünmez (`lib/appStoreLink.ts`).
- [ ] Satır görünür olduğunda kullanım kılavuzunun Hakkında bölümüne (tr ve en) eklendi.

## Gelecekte ödeme yeniden etkinleştirilirse

- [ ] Paid Apps Agreement kabul edildi; banka ve vergi bilgileri tamamlandı.
- [ ] Non-consumable fiyat ve Türkiye kullanılabilirliği ayarlandı.
- [ ] Ürün `default` offering’e, ürün de `bka_tus_complete` entitlement’a bağlandı.
- [ ] EAS production environment içinde `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY` tanımlandı.
- [ ] Sandbox’ta başarı, kullanıcı iptali, Ask to Buy/deferred, ağ hatası ve restore sınandı.
- [ ] İlk IAP, 1.0.0 uygulama sürümüyle aynı gönderime eklendi.
- [ ] App Review screenshot yüklendi.
