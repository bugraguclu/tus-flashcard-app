# Marka: logo, ikon ve renkler

Yeni logo 2026-11-30'da EKG'li kart destesinin yerine geçti. Bu sayfa logonun ne olduğunu, hangi
dosyanın nerede kullanıldığını ve logo değişirse neyin yeniden üretileceğini anlatır.

## Logo

Steteskoplu bir çalışma kartı ve arkasında eğik duran ikinci bir kart. Yazı, **TUS** (Outfit
700) ve **ANKİM** (Outfit 400) olarak iki satırdır. Yazılar SVG dosyalarında vektöre
çevrilmiştir; font kurmadan açılır.

| Kullanım | Biçim |
| --- | --- |
| Uygulama ikonu, favicon, profil fotoğrafı | Yalnızca sembol, yazı yok |
| Site üst menüsü, paylaşım görselleri, e-posta | Yatay logo: sembol solda, TUS/ANKİM sağda iki satır |
| Afiş, sunum kapağı | Dikey logo: yazı sembolün altında |

## Renkler

| Ad | Değer | Nerede |
| --- | --- | --- |
| Marka yeşili | `#2A8466` | İkon zemininin üstü; beyaz yazıyla 4,57:1 (WCAG AA) |
| Koyu yeşil | `#185E50` | İkon zemininin altı; açık zeminde TUS yazısı ve ön kart |
| Nane | `#83D8BB` | Koyu zeminde arka kart ve ANKİM |
| Açık zeminde ANKİM / arka kart | logo kitinde otomatik koyulaşır (yazı ≥ 4,5:1, çizim ≥ 3:1) | |

İkon zemini yukarıdan aşağı doğrusal gradyandır (`#2A8466` → `#185E50`).

Not: Uygulamanın arayüz vurgusu hâlâ turkuaz (`#14998a`, `constants/theme.ts`). Logo bilerek ona
3° yakın seçildi ama aynı değil. Arayüzü marka yeşiline geçirmek ayrı bir karar.

## Ölçüler (1024 birimlik ikon ızgarasında)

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
- **Zemin:** Açık zeminde “renkli”, koyu zeminde “koyu-zemin”, fotoğraf üstünde beyaz sürüm.
- **Yapma:** Logoyu esnetme, döndürme, gölge/çerçeve ekleme, renkleri değiştirme, yazıyı başka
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
| `website/public/favicon.svg` | Sitenin favicon'u; `npm run assets:build` diğer favicon boyutlarını bundan üretir |
| `assets/brand/svg/` | Tüm logo sürümleri (yatay, dikey, sembol, yazı × renkli, koyu-zemin, beyaz, siyah), ikon ve profil SVG'leri |
| `assets/brand/tus-ankim.logoproje.json` | Logo Stüdyosu proje dosyası: tasarımın tüm ayarları |

## Logo değişirse

1. **Logo Stüdyosu**'nu aç (repo dışında, sahibin bilgisayarında: Masaüstü → tool → logo tasarım
   → `index.html`). “TUS ANKİM · Ana şablon” projesi ya da Proje aç →
   `assets/brand/tus-ankim.logoproje.json`.
2. Değişikliği yap, ⌘E → Tam paket (.zip). Paket iOS, Android, web, logo kiti ve `sosyal/`
   (profil fotoğrafları 1080/800/400, X/LinkedIn/YouTube/Facebook kapakları, og 1200×630) içerir.
3. Paketten bu dosyaları kopyala: `ios/AppIcon.appiconset/AppIcon-1024.png` → `assets/icon-appstore.png`,
   `AppIcon-Dark-1024.png` → `assets/icon-dark.png`, `AppIcon-Tinted-1024.png` → `assets/icon-tinted.png`,
   `web/favicon-48.png` → `assets/favicon.png`, `web/apple-touch-icon.png` → `public/icons/`,
   `web/favicon.svg` → `website/public/favicon.svg`, `logo/svg/*` → `assets/brand/svg/`.
   `assets/app-mark*.png` (sembol, kare, şeffaf), `public/icons/icon-192/512.png` (maskeli güvenli alan)
   ve `website/public/images/logo-yatay.svg` (yatay, kenar boşluksuz) stüdyoda `pad: 0` ile üretildi.
4. `cd website && npm run assets:build`: site favicon'ları, apple-touch ikonu ve tüm paylaşım
   görselleri (`images/og/`) yeniden üretilir.
5. Uygulama ikonu ve açılış ekranı yerel derlemeyle gelir: yeni bir iOS derlemesi gerekir.

## Geçmiş

- 2026-11-30: Steteskoplu kart logosu (bu sayfa). Seçim sırasında 72 steteskop karşılaştırıldı;
  seçilen “Dar, derin U · Kalın” (Phosphor `stethoscope`, MIT, yeniden çizildi).
- Öncesi: Turkuaz zemin üstünde EKG çizgili kart destesi ve turuncu yıldız.
