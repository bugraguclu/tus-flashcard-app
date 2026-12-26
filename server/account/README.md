# TusAnkim hesap sunucusu

Uygulamadaki **Giriş yap / Hesap oluştur** ekranının arka ucu. Yemek Takibi'nin Django hesap
altyapısının (kayıt, giriş, oturum, e-posta doğrulama, şifre yenileme, şifre değiştirme, hesap
silme, hesap etkinliği, hız sınırları, koşul kabulü kaydı) TusAnkim'e uyarlanmış hâlidir.

İki bilinçli fark var:

- **Bağlantı yerine 6 haneli kod.** iPhone'da e-postadaki bağlantı tarayıcıda açılır, uygulamaya
  dönmez; kod ise iOS'un otomatik doldurmasıyla doğrudan alana gelir ve e-posta tarayıcılarının
  bağlantıyı "tıklayıp" tüketmesi sorunu yoktur.
- **Çerez + CSRF yerine taşıyıcı belirteç.** Uygulama oturumu iOS Anahtar Zinciri'nde tutar;
  sunucu belirtecin yalnızca SHA-256 özetini saklar.

**Kartlar, desteler ve çalışma geçmişi bu sunucuya yalnızca öğrenci iPhone–web eşitlemesini
açarsa gelir** (`docs/HESAP_SENKRON.md`). Eşitleme kapalıyken sunucunun bildiği tek şey ad,
e-posta, parola özeti, koşul kabulü sürümü ve hesap olaylarıdır (yöntem ve saat; içerik yok).
Eşitleme açıkken her hesabın verisi ayrı bir SQLite dosyasında (`collections/<hesapKimliği>.sqlite`)
alan grupları olarak tutulur; sunucu değerlerin içini okumaz. Notlardaki fotoğraf ve sesler
`media/<hesapKimliği>/` klasöründe durur. Kataloğun görselleri hiç
gelmez; metni yalnızca öğrencinin düzenlediği katalog kartlarında gelir.

## Çalıştırma (geliştirme)

```bash
npm run account-server:dev
```

`http://127.0.0.1:8787` adresinde açılır. Geliştirme modunda e-posta gönderilmez; doğrulama ve
şifre yenileme kodları sunucu konsoluna `[account dev outbox] … code=482913` olarak yazılır.
Veritabanı `server/account/.data/accounts.sqlite` (sürüm kaydına girmez).

Uygulamanın geliştirme derlemesi `EXPO_PUBLIC_ACCOUNT_API_URL` verilmezse bu adresi kullanır
(iOS Simülatörü Mac'teki `localhost`a ulaşır). Gerçek iPhone'da ya da yayın derlemesinde adres
HTTPS olmalıdır; düz HTTP yalnızca `localhost`/`127.0.0.1` için kabul edilir. Adres verilmeyen
yayın derlemesinde hesap özellikleri tamamen gizlenir ve uygulama bugünkü gibi çalışır.

## Uç noktalar

| Yöntem | Yol | Ne yapar |
| --- | --- | --- |
| GET | `/v1/health` | Sağlık denetimi |
| GET | `/v1/session` | Sunucu ayarları; belirteç varsa kullanıcı (geçersiz belirteç → 401) |
| POST | `/v1/register` | Hesap açar, koşul kabulünü kaydeder; oturum açar ya da kod ister |
| POST | `/v1/login` | Giriş; doğrulama zorunluysa ve adres doğrulanmamışsa kod gönderip 403 `unverified` |
| POST | `/v1/google` | Google ile giriş: `idToken` doğrulanır; hesap yoksa (onayla) şifresiz açılır, aynı e-postalı hesap varsa ona bağlanır |
| POST | `/v1/apple` | Apple ile giriş: `identityToken` doğrulanır, Google'daki gibi açılır ya da bağlanır; `name` (Apple adı yalnızca ilk girişte verir) ve `authorizationCode` (iptal için) birlikte gelir |
| POST | `/v1/logout` | Bu oturumu kapatır |
| POST | `/v1/email/verify` | Doğrulama kodu gönderir |
| POST | `/v1/email/verify/confirm` | Kodu doğrular (oturum yoksa oturum da açar) |
| POST | `/v1/password/reset` | Şifre yenileme kodu gönderir (hesap var mı söylemez) |
| POST | `/v1/password/reset/confirm` | Kod + yeni şifre; tüm eski oturumları kapatır, yenisini açar |
| POST | `/v1/password` | Şifre değiştirir; diğer cihazlardaki oturumları kapatır |
| PATCH | `/v1/account` | Adı günceller |
| DELETE | `/v1/account` | Şifreyle (şifresiz Google/Apple hesabında sağlayıcının yeni belirteciyle) onaylanan kalıcı hesap silme (App Store 5.1.1(v)); Apple erişimi de iptal edilir |
| GET | `/v1/account/activity` | Son 20 hesap olayı |
| GET | `/v1/sync/state?format=1` | Eşitleme: cihazı (`X-Device`) kaydeder; kısa cihaz numarası, `usn`, sunucu saati |
| POST | `/v1/sync/push` | Değişen alan grupları (≤2 MB; büyükse `batch` parçalarıyla, son parçada tek işlemde). Yanıt: yeni `usn`, kaybeden gruplar için kazananlar, kimlik çakışmaları |
| GET | `/v1/sync/pull?since=&cursor=` | `usn > since` olan nesneler, 2.000'lik sayfalar |
| GET | `/v1/sync/wait?since=` | Uzun yoklama: başka cihaz değiştirince hemen, yoksa 20 sn sonra döner |
| GET / DELETE | `/v1/sync/devices` | Cihazlarım; bir cihazı unutma |
| POST | `/v1/media/claim` | Dosya adlarını SHA-256 özetlerine bağlar; her ad için sunucudaki bayt sayısı ya da çakışma |
| GET | `/v1/media/list?since=&cursor=` | Değişen dosya adları |
| PUT / GET | `/v1/media/blob` | `X-Media: <sha256>:<konum>` ile 1 MB'lık parça gönderir / indirir |
| POST | `/v1/media/release` | Kullanılmayan adları bırakır; dosya 30 gün sonra silinir |
| POST | `/v1/gold/status` | Gold haftaları ve davet bilgisi; ilk çağrı hoş geldin haftasını başlatır; `purchased: true` satın almayı kalıcı kaydeder (`docs/DENEME_VE_DAVET.md`) |
| POST | `/v1/gold/start` | Davetle kazanılmış bir haftayı başlatır; Gold sürüyorsa hafta onun sonuna eklenir |
| POST | `/v1/gold/cards` | Haftanın 6 saatlik kart penceresini açar; çevrimdışı açılış `openedAt` ile bildirilir |
| POST | `/v1/invite/redeem` | Davet kodu kullanır; iki tarafa bekleyen hafta ekler (hesap başına saatte 5, IP başına 20) |

Hata gövdesi her zaman `{ "error": { "code", "message", "fields?", "retryAfter?" } }` biçimindedir;
uygulama metni koda göre kendi dilinde gösterir. Ortak kurallar ve tipler
`lib/accountContract.ts` dosyasındadır; uygulama ve sunucu aynı doğrulamayı çalıştırır.

## Google ile giriş

`GOOGLE_CLIENT_IDS` boşsa Google ile giriş kapalıdır ve uygulama düğmeyi göstermez. Açmak için
Google Cloud Console'da bir **iOS** ve bir **Web** OAuth istemcisi oluşturun, ikisinin kimliğini
virgülle bu değişkene yazın; uygulamanın derlemesine de `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` ve
`EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` verin. Sunucu kimlik belirtecini Google'ın yayımladığı
anahtarlarla kendisi doğrular (RS256, yayıncı, hedef kitle, süre; `google.ts`), yalnızca Google'ın
doğruladığı e-postaları kabul eder. App Store 4.8 gereği Google ile giriş sunan bir uygulama
**Sign in with Apple** da sunmalıdır: Google'ı yalnızca Apple ile birlikte açın.

## Apple ile giriş

`APPLE_CLIENT_IDS` boşsa Apple ile giriş kapalıdır. Açmak için:

1. Apple Developer → Identifiers'da uygulamanın kimliğinde (`com.tusankim.app`) **Sign in with
   Apple** yeteneğini açın. `EXPO_PUBLIC_ACCOUNT_API_URL` verilen her derleme bu yetkiyi
   (`expo-apple-authentication` eklentisi, `app.config.js`) zaten ister.
2. `APPLE_CLIENT_IDS=com.tusankim.app` yazın. Web önizlemesinde de istenirse bir **Services ID**
   oluşturun (dönüş adresi web sitesinin kökü), onu da virgülle ekleyin ve web derlemesine
   `EXPO_PUBLIC_APPLE_WEB_SERVICE_ID` olarak verin.
3. Keys bölümünde Sign in with Apple için bir anahtar (.p8) oluşturun; `APPLE_TEAM_ID`,
   `APPLE_KEY_ID` ve `APPLE_PRIVATE_KEY_FILE` verin. Apple, hesap silinince uygulamanın Apple
   erişiminin iptal edilmesini ister: sunucu girişte gelen `authorizationCode`'u bir yenileme
   belirteciyle değiştirip saklar, hesap silinince onu Apple'a iptal ettirir (`apple.ts`).
   Anahtar yoksa giriş çalışır, yalnızca iptal yapılamaz ve sunucu açılışta uyarır.

Sunucu kimlik belirtecini Google'ınkiyle aynı kontrolden geçirir (`idToken.ts`; yayıncı
`https://appleid.apple.com`). Apple, kullanıcı e-postasını gizlerse `@privaterelay.appleid.com`
uzantılı bir yönlendirme adresi verir; hesap o adresle açılır.

## Güvenlik

- Parola: scrypt (N=32768, r=8, p=1), NFC normalleştirme, sabit süreli karşılaştırma; olmayan bir
  e-posta için de sahte özet doğrulanır (zamanlamadan hesap varlığı anlaşılmaz).
- Parola kuralı: en az 8 karakter; yaygın parolalar ve ada/e-postaya dayalı parolalar reddedilir.
- Kodlar: 15 dakika geçerli, tek kullanımlık, 5 hatalı denemede geri çekilir; aynı adrese dakikada
  bir, saatte beş, günde on kod. Kodlar sunucuda HMAC-SHA256 (`ACCOUNT_SECRET`) özetiyle saklanır.
- Hız sınırları: kayıt (IP başına saatte 120), kod isteme (IP başına saatte 60), giriş (IP başına
  15 dakikada 30 **başarısız** deneme, adres başına 10), kod denemeleri (IP başına 15 dakikada 30
  başarısız deneme), şifre işlemleri (hesap başına saatte 10). Başarılı girişler IP sayacından
  düşülür ve kayıt sınırı geniştir: hastane, yurt ve mobil operatör ağlarında yüzlerce kişi aynı
  IP'den gelir. Tek bir hesabı koruyan sınırlar adres ve hesap başına olanlardır. IPv6 adresleri
  /64 ağına göre sayılır. Sınırlar bellekte tutulur; tek örnek (instance) varsayılır.
- Google ya da Apple, adresi **hiç doğrulanmamış** bir hesaba bağlanırsa o hesabın şifresi, açık
  oturumları ve bekleyen kodları geçersiz olur: hesabı adresin sahibi değil, onu bekleyen başka biri
  açmış olabilir. Adresi doğrulanmış hesap şifresini korur.
- Şifre denetlenirken hesap silinir ya da şifre değişirse süren giriş reddedilir. Bir hesap en çok 100
  oturum tutar; yenisi açılınca en uzun süredir kullanılmayan kapanır. Ad saatte en çok 30 kez değişir.
- Kod e-postasındaki selam, yazılan ad gerçekten ada benziyorsa adı taşır; bağlantı ya da cümle
  içeren ad e-postaya girmez (hesap başkasının adresiyle de açılabilir).
- Eşitleme ve medya isteklerinde oturum, gövde okunmadan önce denetlenir.
- Yanıtlar `Cache-Control: no-store`, `nosniff`, kısıtlayıcı CSP taşır; gövde 16 KB ile sınırlıdır.
  CORS yalnızca `ACCOUNT_ALLOWED_ORIGINS` adreslerine açılır (iPhone uygulamasının Origin'i yoktur).

## Üretime alma

1. `server/account/.env.example` dosyasını `server/account/.env` olarak kopyalayın;
   `ACCOUNT_SECRET` (`openssl rand -base64 48`), SMTP, `OPERATOR_NAME` ve `CONTACT_EMAIL` girin.
2. Depo kökünden: `docker compose -f server/account/compose.yaml up -d --build`
3. Önüne HTTPS veren bir ters vekil koyun (Yemek Takibi sunucusundaki Caddy kullanılabilir):

   ```
   hesap.ornek.com {
       reverse_proxy 127.0.0.1:8787
   }
   ```

4. Uygulamayı `EXPO_PUBLIC_ACCOUNT_API_URL=https://hesap.ornek.com` ile derleyin
   (EAS'ta `eas.json` içindeki ilgili profilin `env` bölümüne).
5. Yedek klasörünü kapsayıcının kullanıcısına verin:
   `sudo install -d -m 0700 -o 1000 -g 1000 /var/backups/tusankim-hesap` (başka yer için
   `ACCOUNT_BACKUP_HOST_DIR`). Sunucu bu klasöre saatte bir tutarlı kopya yazar; aşağıdaki
   **Yedekler** bölümüne bakın.

Yayından önce gizlilik politikasının hesap bölümü (`docs/privacy.html`), App Store gizlilik
etiketi (`docs/app-store/iap-and-review.md`) ve gerçek bir gelen kutusuna kod
teslimi kontrol edilmelidir. Ayrıntılar: [docs/HESAP_GIRIS.md](../../docs/HESAP_GIRIS.md).

## Testler

```bash
npx vitest run server/account
```

Servis kuralları, HTTP katmanı (yönlendirme, 404/405/413/415, CORS, taşıyıcı belirteç,
`Retry-After`) ve sahte bir SMTP sunucusuyla e-posta konuşması sınanır. `npm run quality` bu
testleri de çalıştırır.

## Eşitleme ayarları

| Değişken | Varsayılan | Ne yapar |
| --- | --- | --- |
| `ACCOUNT_SYNC` | `1` | `0` eşitleme uçlarını kapatır; uygulama eşitleme bölümünü göstermez |
| `ACCOUNT_SYNC_DIR` | veritabanının yanında `collections/` | Hesap başına koleksiyon dosyalarının klasörü |
| `ACCOUNT_SYNC_QUOTA_MB` | `512` | Bir hesabın eşitlenen koleksiyonu için üst sınır (`quota_exceeded`) |
| `ACCOUNT_SYNC_MIN_FREE_MB` | `512` | Diskte bundan az yer kalınca yeni eşitleme verisi alınmaz (`storage_full`); giriş ve hesap işlemleri sürer |
| `ACCOUNT_MEDIA` | `1` | `0` fotoğraf ve ses eşitlemesini kapatır; notlar eşitlenmeye devam eder |
| `ACCOUNT_MEDIA_DIR` | veritabanının yanında `media/` | Dosyaların klasörü |
| `ACCOUNT_MEDIA_QUOTA_MB` | `250` | Bir hesabın fotoğraf ve sesleri için üst sınır |
| `ACCOUNT_MEDIA_FILE_MB` | `25` | Tek dosyanın üst sınırı |
| `ACCOUNT_MEDIA_MIN_FREE_MB` | `2048` | Diskte bundan az yer kalınca yükleme durur (`storage_full`) |

Hesap silinince o hesabın koleksiyon dosyası ve medya klasörü de silinir. Hesabın kimliği, dosyaların
tamamı silinene kadar `deleted_accounts` tablosunda durur; süreç yarıda kapanırsa silme sonraki bakım
turunda tamamlanır (`upkeep.ts`). Hesap veritabanında **hiç görünmeyen** bir hesabın dosyaları ise
silinmez, açılışta uyarı yazılır: bu, yanlış ya da eski bir hesap veritabanının açıldığını gösterir.

**Disk hesabı.** En kötü durumda canlı medya `kota × hesap sayısı` kadar yer kaplar. `/backup` ayrı
bir bağlama noktası olduğundan dosyalar oraya kopyalanır: aynı miktar bir kez daha gerekir, yedek
aracının deposu da buna eklenir. Kotayı büyütmeden önce `df -h` ile boş yere bakın.

`push` ve `pull` yanıtları, istemci kabul ederse gzip ile gider (1 KB'tan büyükse).

## Yük ve izleme

Sunucu tek iş parçacığıdır; ölçülen kapasite ve sınırlar `docs/HESAP_SENKRON.md` §16'dadır. On
dakikada bir günlüğe tek satır yazar (`stats.ts`): hesap sayısı, bağlı cihaz, açık koleksiyon, olay
döngüsü gecikmesi, bellek, boş disk. Kimlik, adres ya da dosya yolu içermez. İki durumda satır uyarı
(`warn`) olur: boş disk 5 GB'ın altına düşerse (`LOW DISK`), bir iş herkesi yarım saniyeden uzun
bekletirse (`SLOW`).

Gerçek sunucuya karşı yük denemesi (yalnızca boş, geçici bir klasörle):

```bash
node scripts/sync-verification/server-load.mjs "$(mktemp -d)" 1000 20 25
```

## Yedekler

| Değişken | Varsayılan | Ne yapar |
| --- | --- | --- |
| `ACCOUNT_BACKUP_DIR` | boş (kapalı; `compose.yaml` `/backup` verir) | Tutarlı kopyaların klasörü. Üretimde boşsa açılışta uyarı yazılır |
| `ACCOUNT_BACKUP_MINUTES` | `60` | Kopyaların yenilenme aralığı (5–1440 dk) |

Veritabanı kopyaları ayrı bir iş parçacığında (`backupWorker.ts`), fotoğraf ve sesler bekletmeyen
dosya işlemleriyle (`mediaBackup.ts`) alınır; istekler bu sırada beklemez. Sunucu
açılışta, her `ACCOUNT_BACKUP_MINUTES` dakikada bir ve kapanırken (`backup.ts`):

- `accounts.sqlite` dosyasını `VACUUM INTO` ile `<klasör>/accounts.sqlite` olarak yazar,
- dosyası ya da WAL'ı son kopyadan sonra değişen her koleksiyonu `<klasör>/collections/<hesap>.sqlite`
  olarak yazar,
- yeni fotoğraf ve sesleri `<klasör>/media/<hesap>/` altına ekler, silinenleri kaldırır,
- silinen hesapların kopyalarını kaldırır. Yalnızca hem dosyası hem hesabı olmayan kopya silinir; biri
  duruyorsa canlı veride bir sorun vardır ve kopya gereklidir.

Her hesap veritabanının kendi numarası vardır (`PRAGMA application_id`) ve kopyası da onu taşır. Klasörde
**başka** bir veritabanının yedeği varsa (sunucu boş ya da yanlış bir birimle açıldıysa) hiçbir şey
yazılmaz ve günlüğe `backup refused` düşer. Canlı veri kayıpsa o klasörden geri yükleyin; canlı veri
doğruysa klasörü başka yere taşıyın, sunucu yenisini oluşturur.

Kapanışta dosyalara en çok 3, veritabanı kopyalarına en çok 5 saniye tanınır; yetişmeyenler açılıştaki
turda alınır.
Canlı dosyalar `/data` biriminde durduğu için bu arada veri kaybolmaz.

Canlı dosya hiç kopyalanmaz; her kopya önce `.yeni` adıyla yazılıp yerine taşınır, klasörde hep
açılabilir, bütün veritabanları durur. Klasör yalnızca **son durumu** tutar: sürümleri, şifrelemeyi ve
saklama süresini sunucunun yedek aracı üstlenir. abra'da bu `tusankim-hesap-yedek.timer`'dır: saatte
bir klasörü şifreli restic deposuna koyar (48 saatlik, 7 günlük, 4 haftalık kopya), böylece silinen
bir hesabın verisi en geç ~5 haftada yedeklerden de düşer.

**Geri yükleme.** Sunucuyu durdurun, kopyaları `/data` birimine (`accounts.sqlite`,
`collections/` ve `media/`) koyun, yeniden başlatın. Geri yüklenen bir koleksiyonun `usn`'si cihazların son
gördüğünden geride kalabilir; bu durumda ne olduğunu `docs/HESAP_SENKRON.md` §8.5 anlatır.
