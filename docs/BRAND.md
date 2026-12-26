# Marka: logo, ikon ve renkler

Steteskoplu kart logosu 2026-11-30'da EKG'li kart destesinin yerine geçti. 2026-12-09'da uygulama
ikonu, 2026-12-22'de de logodaki sembol aynı fikrin dolu, katmanlı sürümüne çevrildi: çizgi (kontur)
yerine gölgeli iki dolu kart. Bu sayfa logonun ne olduğunu, hangi dosyanın nerede kullanıldığını ve
logo değişirse neyin yeniden üretileceğini anlatır.

## Logo

Beyaz, gölgeli bir çalışma kartı, üstünde siyah steteskop ve arkasında eğik duran nane yeşili
ikinci kart. Yazı, **TUS** (Outfit
700) ve **ANKİM** (Outfit 400) olarak iki satırdır. Yazılar SVG dosyalarında vektöre
çevrilmiştir; font kurmadan açılır.

| Kullanım | Biçim |
| --- | --- |
| Uygulama ikonu, favicon, profil fotoğrafı | Yalnızca sembol, yazı yok |
| Site üst menüsü, paylaşım görselleri, e-posta | Yatay logo: sembol solda, TUS/ANKİM sağda iki satır |
| Afiş, sunum kapağı | Dikey logo: yazı sembolün altında |

## Uygulama ikonu

Yeşil zeminde iki dolu kart: arkada 7° eğik nane kart, önde beyaz kart ve üstünde siyah steteskop.
Kartların altında yumuşak gölge, zeminde sol üstten hafif ışık vardır. Çizgi (kontur) değil dolu
nesne olması bilinçlidir: çizgi sembol ana ekranda arayüz simgesi gibi görünüyordu.

| Ayar (1024 ızgarada) | Değer |
| --- | --- |
| Zemin | `#35B98C` → `#12705A` doğrusal gradyan + sol üstte %16 beyaz ışık |
| Ön kart | 600×452, köşe 88, `#FFFFFF` → `#E6F3EE`; gölge 16 aşağı, bulanıklık 20, `#06281F` %36 |
| Arka kart | Aynı ölçü, (−80, −70) kaydırılmış, −7° eğik, `#A5E8CF` → `#6FCBAB`; gölge 9 / 13 / %26 |
| Steteskop | `#1F1F21` → `#000000`, kartın içinde 1,18 ölçek, çizgi 29 |
| Kartların genişliği | ikonun %69'u (maskeli PWA ikonunda %58, profil fotoğrafında %56) |
| Konum | Ön kart merkezi × 0,62 + sınır kutusu merkezi × 0,38, (512, 506) noktasına oturur |
| Favicon (16–48 px) | Arka kartsız: tek kart %76, steteskop 1,3 ölçek, çizgi 36 |
| Koyu ikon | Zemin şeffaf (iOS kendi koyu zeminini koyar), kartlar aynı |
| Renklendirilmiş ikon | Siyah zemin, arka kart `#9A9A9A` → `#7A7A7A`, ön kart `#FFFFFF` → `#E4E4E4` |

## Logodaki sembol (zeminsiz kartlar)

Yazılı logolarda, açılış ekranında ve karşılama ekranında ikonun kartları yeşil zemin olmadan durur.
Kart ölçüleri, eğim ve steteskop ikonla aynıdır; yalnızca renk ve gölge zemine göre değişir.

| Sürüm | Arka kart | Ön kart | Gölge (ön / arka) |
| --- | --- | --- | --- |
| Açık zemin (`-renkli`, `app-mark.png`) | `#8FDDBF` → `#55BC97` | `#FFFFFF` → `#EEF7F3` | 16 / 22 / %30 · 9 / 13 / %18 |
| Koyu zemin (`-koyu-zemin`, `app-mark-dark.png`) | `#A5E8CF` → `#6FCBAB` | `#FFFFFF` → `#E6F3EE` | 16 / 20 / %36 · 9 / 13 / %26 |

Beyaz zeminde ön kartı zeminden ayıran şey gölgedir; gölgeyi kaldırma. Tek renkli `-beyaz` ve
`-siyah` sürümler (baskı, tek renk zorunlu yerler) dolu çizilemediği için çizgi sembolle kalır.

## Renkler

| Ad | Değer | Nerede |
| --- | --- | --- |
| Marka yeşili | `#2A8466` | İkon zemininin üstü; beyaz yazıyla 4,57:1 (WCAG AA) |
| Koyu yeşil | `#185E50` | İkon zemininin altı; açık zeminde TUS yazısı ve ön kart |
| Nane | `#83D8BB` | Koyu zeminde arka kart ve ANKİM |
| Açık zeminde ANKİM | `#2A8465` (yazı ≥ 4,5:1) | |

Bu tablo yazı ve tek renkli çizgi sembol içindir. Uygulama ikonunun zemini daha canlıdır
(`#35B98C` → `#12705A`, “Uygulama ikonu”).

Not: Uygulamanın arayüz vurgusu hâlâ turkuaz (`#14998a`, `constants/theme.ts`). Logo bilerek ona
3° yakın seçildi ama aynı değil. Arayüzü marka yeşiline geçirmek ayrı bir karar.

## Çizgi sembolün ölçüleri (yalnızca tek renkli sürümler; 1024 birimlik ızgarada)

| Ayar | Değer | Neden |
| --- | --- | --- |
| Çizgi kalınlığı | 32 px (%3,1) | 29 pt Ayarlar ikonunda 1,8 px kalır; daha incesi bulanıklaşır |
| Sembol genişliği | ikonun %63'ü | Kenarlarda en az %15 boşluk; Android/maskeli ikonlarda kesilmez |
| Kartlar arası boşluk | 1,25 çizgi | Arka kart tek parça L kalır; 0,75–1,0'da ön kartın üstünde kopuk kıymık oluşuyordu |
| Dikey konum | merkezin 8 birim üstü | Optik merkez |
| Harf aralığı | %4 | Büyük harf yazı küçükte sıkışmasın |
| Steteskop | kartın içinde %100 | Üstte/altta ~1 çizgi boşluk var; büyütmek kartın kenarına değdiriyor |

## Kullanım kuralları

- **Boşluk:** Logonun çevresinde en az TUS yazısının büyük harf yüksekliği kadar boşluk bırak.
- **En küçük boyut:** Yatay logo en az 32 px yükseklik (ANKİM'in 7 px altına inmemesi için). Daha
  küçük yerde yalnızca sembol kullan. Sembol 16–48 px'de arka kartsız favicon sürümüyle gösterilir.
- **Zemin:** Açık zeminde “renkli”, koyu zeminde “koyu-zemin”, fotoğraf üstünde ya da tek renk
  gereken yerde beyaz/siyah çizgi sürüm.
- **Yapma:** Logoyu esnetme, döndürme, ek gölge/çerçeve ekleme, renkleri değiştirme, yazıyı başka
  fontla yeniden yazma, sembolü yazısız uygulama ikonu dışında tek başına renksiz kare içine koyma.
- **Profil fotoğrafı:** Daire kırpılır; içerik dairenin %78'lik iç halkasında kalmalı. Önerilen
  sürüm yazısız sembol (`profil-sembol`): 110 px'lik profil dairesinde yazı ~7 px'e düşer.

## Dosyalar

| Dosya | Ne için |
| --- | --- |
| `assets/icon-appstore.png` | iOS ikonu (1024, alfa kanalı yok); `app.json` `ios.icon.light` ve üst düzey `icon` |
| `assets/icon-dark.png`, `assets/icon-tinted.png` | iOS 18 koyu ve renklendirilmiş ikon (`ios.icon.dark` / `tinted`) |
| `assets/app-mark.png`, `assets/app-mark-dark.png` | Açılış ekranı (açık/koyu) ve web yükleme ekranındaki sembol |
| `assets/favicon.png` | Web uygulamasının favicon'u (48) |
| `public/icons/*.png` | Web uygulamasının PWA ve apple-touch ikonları (içerik maskeli güvenli alanda) |
| `website/public/images/logo-yatay.svg` | Site üst menüsü ve paylaşım görsellerindeki yatay logo |
| `website/public/images/logo-yatay-koyu.svg` | Koyu zeminde yatay logo: site alt bölümü ve ana sayfada fotoğraf üstündeki menü. Logo renkli çizildiği için CSS filtresiyle beyaza çevrilmez |
| `website/public/favicon.svg` | Sitenin favicon'u; `npm run assets:build` diğer favicon boyutlarını bundan üretir |
| `website/public/favicon-32.png`, `favicon.png`, `favicon.ico`, `apple-touch-icon.png` | Sitenin diğer favicon boyutları ve ana ekran ikonu |
| `assets/brand/svg/` | Tüm logo sürümleri (yatay, dikey, sembol, yazı × renkli, koyu-zemin, beyaz, siyah) |
| `assets/brand/svg/tus-ankim-ikon*.svg`, `profil-sembol.svg` | Uygulama ikonunun kaynakları: `-ikon` (yuvarlak köşeli), `-ikon-kare` (App Store), `-ikon-koyu`, `-ikon-renklendirilmis`, profil fotoğrafı |
| `assets/brand/tus-ankim.logoproje.json` | Logo Stüdyosu proje dosyası: tasarımın tüm ayarları |

## Uygulama ikonu değişirse

İkon Logo Stüdyosu'nda değil, `assets/brand/svg/tus-ankim-ikon*.svg` dosyalarında durur (stüdyo
dolu kart ve gölge çizmez; proje dosyası eski çizgi ikonu üretir).

1. SVG'leri düzenle ve 1024 px PNG'ye çevir: `-ikon-kare` → `assets/icon-appstore.png` (alfa
   kanalı olmadan), `-ikon-koyu` → `assets/icon-dark.png` (şeffaf zeminli),
   `-ikon-renklendirilmis` → `assets/icon-tinted.png` (alfa kanalı olmadan).
2. `-ikon-kare`'yi 180 px'e küçült → `public/icons/apple-touch-icon.png`; kartları %58'e küçültülmüş
   sürümü 192 ve 512 px'e → `public/icons/icon-192.png`, `icon-512.png`.
3. Favicon: `website/public/favicon.svg`'yi düzenle, 48 px → `assets/favicon.png`; ardından
   `cd website && npm run assets:build`.
4. Yeni bir iOS derlemesi gerekir.

## Logodaki sembol ya da yazı değişirse

Renkli ve koyu zemin logoları da artık Logo Stüdyosu'ndan gelmez (stüdyo dolu kart ve gölge
çizmez). Kaynak `assets/brand/svg/` altındaki SVG'lerdir; her dosyada sembol tek bir `<g>` grubudur.

1. `tus-ankim-sembol-`, `-yatay-`, `-dikey-` dosyalarının `-renkli` ve `-koyu-zemin` sürümlerinde ve
   `profil-yazili.svg`'de sembol grubunu düzenle.
2. `tus-ankim-yatay-renkli-dar.svg` → `website/public/images/logo-yatay.svg` (aynı dosya);
   `tus-ankim-yatay-koyu-zemin-dar.svg` → `website/public/images/logo-yatay-koyu.svg`.
3. Sembolü 1024 px kare, şeffaf zeminli PNG'ye çevir (gölge dahil ~940 px genişlik):
   açık sürüm → `assets/app-mark.png`, koyu sürüm → `assets/app-mark-dark.png`.
4. `cd website && npm run assets:build`: sitedeki sembol (`images/app-mark.png`), favicon'lar,
   apple-touch ikonu ve tüm paylaşım görselleri (`images/og/`) yeniden üretilir.
5. Açılış ekranı yerel derlemeyle gelir: yeni bir iOS derlemesi gerekir.

Logo Stüdyosu (repo dışında: Masaüstü → tool → logo tasarım → `index.html`, proje dosyası
`assets/brand/tus-ankim.logoproje.json`) yalnızca yazıyı, tek renkli çizgi sürümleri ve `sosyal/`
kapak şablonlarını üretmek için kullanılır. Paketindeki ikon, favicon ve renkli logo dosyalarını
ALMA: eski çizgi tasarımdır ve yukarıdakilerin üstüne yazar.

## Geçmiş

- 2026-12-22: Logodaki sembol de dolu kartlara çevrildi (site logosu, açılış ve karşılama ekranı,
  paylaşım görselleri; seçilen öneri “C · Beyaz kart”). Tek renkli sürümler çizgi kaldı.
- 2026-12-09: Uygulama ikonu, favicon'lar ve profil fotoğrafı dolu, katmanlı kartlara çevrildi
  (30 App Store ikonuyla karşılaştırma sonrası; seçilen düzen “B2”, siyah steteskop).
- 2026-11-30: Steteskoplu kart logosu (bu sayfa). Seçim sırasında 72 steteskop karşılaştırıldı;
  seçilen “Dar, derin U · Kalın” (Phosphor `stethoscope`, MIT, yeniden çizildi).
- Öncesi: Turkuaz zemin üstünde EKG çizgili kart destesi ve turuncu yıldız.
