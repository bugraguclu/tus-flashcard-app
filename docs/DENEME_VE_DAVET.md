# Ücretsiz Gold haftası ve Arkadaşını davet et · 2 Aralık 2026

Hesabı olan her öğrenci bir kez 1 haftalık ücretsiz **Gold** kazanır. Gold haftası boyunca ücretli
TUS Kartları (BKA kataloğu) **6 saat** açık kalır. Öğrenci arkadaşlarını davet ederek yeni haftalar
kazanabilir. Ödeme yine yalnızca StoreKit/RevenueCat üzerinden yapılır (`lib/catalogPurchases.ts`).
Gold bir satın alma ya da abonelik değildir; sunucunun verdiği, süresi sınırlı bir haktır.

## Kurallar

| Kural | Nerede uygulanır |
| --- | --- |
| Hafta 168 saattir; hoş geldin haftası hesap sunucuya ilk bağlandığında kendiliğinden başlar | `server/account/trial.ts` `ensureWelcome`, `lib/trialContract.ts` `GOLD_DURATION_MS` |
| Hoş geldin haftası e-posta başına bir kezdir; hesabı silip yeniden açmak ya da uygulamayı yeniden yüklemek yenisini vermez | `welcome_claims` (e-postanın HMAC özeti) |
| Her hafta 6 saat kart hakkı getirir. Kartlar açıldığında, başlamış ve henüz kart saatini kullanmamış her haftanın 6 saati art arda açılır; kart süresi Gold'un sonunu geçemez | `openCardWindows`, `goldAccessAt`, `TrialService.openCards` |
| Haklar üst üste biner: Gold sürerken başlatılan hafta, başlamış haftaların bittiği anda başlar, yani Gold'a 7 gün ekler. Kartlar o sırada açıksa haftanın 6 saati de kart süresinin sonuna hemen eklenir | `nextWeekStart`, `TrialService.start` |
| 6 saat ya da hafta bitince kartlar kilitlenir ve öğrenciye TUS Kartları ekranı önerilir | `contexts/GoldTrialContext.tsx` (kilit izleyici), `contexts/AppContext.tsx` (katman kaldırma) |
| Çalışma geçmişi kaybolmaz; satın alınca kalınan yerden devam edilir | `bkaCatalog` kaldırırken öğrenci ilerlemesini saklar, `full` kurulumu geri yükler |
| Gold sürerken ücretli özellikler sınırsızdır, ancak düzenleme ve dışa aktarma satın almaya bağlı kalır | Kurulum katmanı `gold`: `isCatalogStudyAvailable` evet, `isPaidCatalogUnlocked` hayır |
| Satın alan öğrencide Gold'un hiçbir sınırı ve kopya engeli kalmaz | `combineCatalogAccess` (`purchased` her zaman kazanır), katman `full` |

`CatalogAccessState.access` artık `'none' | 'gold' | 'purchased'` değerlerinden birini alır.
`gold` alanında hafta sonu, kart penceresinin sonu ve kalan kart dakikası bulunur. Bu bilgilerin
tek kaynağı `AppContext`'tir.

## Davet

- Her hesabın 8 karakterlik kişisel bir kodu (`ABCDEFGHJKMNPQRSTUVWXYZ23456789` alfabesi) ve
  `tusankim://davet/<kod>` biçiminde bir bağlantısı vardır. Kod ve bağlantı Ayarlar › Arkadaşını
  davet et ekranında (`app/invite.tsx`) iOS paylaşım sayfasıyla gönderilir.
- Ayarlar'daki satırın adı "Arkadaşlarını davet et"tir ve kalan hakkı "3 davet hakkın kaldı" diye
  gösterir. Davet ekranında arkadaşın kodu "Davet kodu gir" bölümüne yazılır; bir kod
  kullanıldıktan sonra alan soluk görünür, düzenlenemez ve kopyalanamaz.
- Davet edilen kişi kodu girdiğinde ya da bağlantıyı açtığında (`app/davet/[code].tsx`, ekranı
  kod dolu açar) hem kendisi hem davet eden 1 hafta Gold ve 6 saat kart hakkı kazanır.
- Davetle kazanılan haftalar ("deneme paketi": 1 hafta Gold ve 6 saat kart erişimi) kendiliğinden
  **başlamaz**. Öğrenci "Kullan"a bastığında başlar.
  Haftalar üst üste biner: Gold sürerken her "Kullan" Gold
  süresine 7 gün, kart süresine 6 saat ekler. Kazanılan haftalar istenen sırayla başlatılabilir.
- En fazla 3 başarılı davet ödüllendirilir. Ekran kalan davet sayısını gösterir; dolduğunda sunucu
  `invite_exhausted` döndürür.
- Öğrenci kendi kodunu kullanamaz (`invite_own_code`). Bir hesap ömrü boyunca yalnızca bir kod
  kullanabilir; bu kural e-posta özetine de bakar, yani yeniden açılan hesap için de geçerlidir
  (`invite_already_used`).
- Satın almış öğrenci ödül almaz ama davet gönderebilir; arkadaşı ödülünü yine kazanır.
- Kod denemeleri hesap başına saatte 5, IP başına saatte 20 ile sınırlıdır (`rateLimit.ts`).

## Kopya ve ekran görüntüsü

Bu engeller **yalnızca Gold haftasıyla açılan katalog kartlarında** çalışır. Satın alan öğrencide
ve öğrencinin kendi kartlarında davranış değişmez.

- **Veri katmanı:** `isCatalogCopyRestricted` (kurulum katmanı `gold`), `isCatalogCopyBlocked`,
  `assertCatalogCopyAllowed` ve `catalogExportBlockedError` (`lib/catalogProtection.ts`).
  `.apkg` ve metin dışa aktarımı Gold kartlarında telif uyarısıyla reddedilir. Kart Bilgisi kart
  metni göstermez. Gold haftasındaki katalog kartı düzenleyicide açılmaz
  (`components/gold/GoldEditorBlocked.tsx`). Panoya kart metni yazan başka bir yol yoktur; yeni
  bir yol eklenirse `assertCatalogCopyAllowed` çağrılmalıdır.
- **Kart görünümü:** iPhone'da metin seçimi, uzun basma menüsü, kopyalama ve paylaşma kapalıdır
  (`textInteractionEnabled={false}`, `suppressMenuItems`). Bunlara ek olarak kart belgesine
  enjekte edilen koruma (`nativeCopyGuardScript`) seçim, kopyalama ve bağlam menüsü olaylarını
  iptal eder. Web'de aynı koruma (`attachWebCopyGuard`) iframe belgesine bağlanır ve ⌘/Ctrl+C,
  X ve A kısayollarını da engeller. Kart Tarayıcısı satırlarında web'de metin seçilemez.
- **Ekran görüntüsü:** iOS ekran görüntüsünü tamamen engellemeye izin vermez. Bu nedenle şunlar
  yapılır:
  - `expo-screen-capture` `preventScreenCaptureAsync` iOS 13 ve üzerinde, Gold kartı açıkken
    **tüm pencereyi** güvenli bir katmana taşır. Bunun sonucunda ekran kaydında ve ekran
    görüntüsünde pencere boş görünür. Yalnızca kart alanını karartmak mümkün değildir; boşalan
    şey bütün penceredir.
  - Uygulama değiştiricideki anlık görüntü bulanıklaştırılır.
  - Ekran görüntüsü alındıktan sonra algılanır ve uyarı gösterilir. Görüntü alınmadan önce
    engellenemez.
  - Başka bir cihazla ekranın fotoğrafını çekmek engellenemez.
- **Uyarı:** "Ücretsiz deneme sürümünde telif hakkı nedeniyle kopyalamaya ve ekran görüntüsü
  almaya izin verilmemektedir." (`gold.copyBlocked`, İngilizcesi ile). Bir girişim birkaç olay
  tetiklediği için uyarı 4 saniyede en fazla bir kez gösterilir.

## Sunucu ve çevrimdışı

- Haklar hesap sunucusunda tutulur (`server/account/store.ts` göç 5: `gold_grants`, `invites`,
  `welcome_claims`, `users.invite_code`, `users.purchased_at`). Uygulamayı yeniden yüklemek
  hakları sıfırlamaz.
- Uç noktalar: `POST /v1/gold/status`, `/v1/gold/start`, `/v1/gold/cards`, `/v1/invite/redeem`.
  Tel biçimi `lib/trialContract.ts` dosyasındadır; bu dosya hiçbir şey içe aktarmaz ve sunucuyla
  istemci tarafından ortak kullanılır.
- Gold ve davet için hesap gerekir. Hesabı olmayan öğrenci TUS Kartları ekranında "6 saat ücretsiz
  dene" düğmesini görür. Düğme hesap oluşturma ekranını (`/sign-in?offer=gold`) "Ücretsiz dene"
  başlığıyla açar. Hesap oluşturulunca ya da giriş yapılınca hoş geldin haftası başlar, kartlar
  kendiliğinden açılır ve öğrenci deste listesine götürülür (`GoldTrialContext`
  `openCardsAfterSignIn`). Giriş yapan hesabın deneme süresi kalmadıysa öğrenci TUS Kartları
  ekranında kalır. Ekran hesap açılmadan kapatılırsa istek düşer.
  `EXPO_PUBLIC_ACCOUNT_API_URL` tanımlı olmayan derlemede Gold ve davet tamamen gizlenir.
- Yerel çalışma asla engellenmez. Öğrencinin kendi desteleri her durumda açıktır.
- Süreleri sunucu saati belirler. Cihaz, sunucu saatiyle arasındaki farkı ve gördüğü en son sunucu
  anını (`highWater`) saklar (`lib/goldTrial.ts`). Okunan saat geri gitmez. Cihaz saati
  5 dakikadan fazla geri alınırsa önbellek **şüpheli** sayılır ve sunucu yeniden yanıt verene kadar
  kartlar kapanır. Saati geri almak süreyi uzatmaz.
- Ağ yokken sayaç yerel olarak işler. Kartlar çevrimdışıyken de açılabilir; açılış anı
  (`pendingCardOpen`) ilk bağlantıda `openedAt` ile bildirilir. Sunucu bu anı
  `[hafta başı, şimdi]` aralığına sıkıştırır, böylece cihaz geleceğe ya da geçmişe tarih atamaz.
  Önbellek yoksa ya da okunamıyorsa erişim kapalıdır.

## Varsayımlar

1. **Satın alma bilgisini istemci bildirir.** Sunucu RevenueCat'e bağlı değildir. Uygulama
   `purchased: true` gönderdiğinde sunucu bunu kalıcı olarak kaydeder ve bu tek yönlüdür:
   satın alma bildirildikten sonra Gold ödülü bir daha verilmez. Sahte bir `purchased: false`
   yalnızca o hesabın zaten sahip olduğu hakları gösterir; yeni hak açmaz.
2. **Evrensel bağlantı (universal link) yoktur.** Davet bağlantısı `tusankim://` şemasını kullanır.
   Uygulaması olmayan bir alıcıda bağlantı açılmaz; bu yüzden paylaşılan mesajda kod ayrıca düz
   metin olarak da yer alır. `https://tusankim.vercel.app/uygulama/davet/<kod>` biçimini
   `inviteCodeFromUrl` tanır, ancak site bu yolu henüz sunmaz.
3. **Kart süresi Gold'un sonunu geçemez.** Gold'un son 2 saatinde açılan kartlar 2 saat açık
   kalır; kalan saatler kaybolur. Kart saatleri, ileride başlayacak bir haftaya saklanmaz: açılışta
   başlamış bütün haftaların saatleri birlikte açılır.
4. **Davet ödülü, kod girildiği anda verilir.** "Katılmak" hesabın kodu kullanması olarak kabul
   edilir; ayrıca bir çalışma şartı aranmaz.
5. Bellekteki hız sınırları tek sunucu örneği varsayar (hesap sunucusunun genel varsayımı).

## Testler

- Sunucu: `server/account/trial.test.ts` (hoş geldin haftası, 168 saat, yeniden kurulum, 6 saat,
  Gold sonunda kesme, üst üste binen haftalar ve kart saatleri, çevrimdışı `openedAt`, satın alma, kendi kodu, ikinci kod, 3 davet, hız
  sınırı, HTTP).
- İstemci: `lib/goldTrial.test.ts` (kurallar, önbellek, saat geri alma, çevrimdışı uzlaşma,
  `combineCatalogAccess`), `lib/cardCopyGuard.test.ts` (veri katmanı kopya engeli, satın alanda
  serbestlik, belge koruması, uyarı), `lib/exportNotes.test.ts` (Gold kartı dışa aktarılamaz).
- Cihaz: `docs/IOS_RELEASE_CHECKLIST.md` › Gold haftası ve davet.
