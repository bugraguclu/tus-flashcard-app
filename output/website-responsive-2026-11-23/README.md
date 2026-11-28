# Duyarlı görünüm doğrulaması

24 Kasım 2026, yerel Astro önizlemesi `http://127.0.0.1:4323/`.

- Chromium: 33 rota × 320 / 390 / 768 / 1024 / 1440 / 2560px = **198 başarılı kontrol**.
- Chromium, %200 yazı boyutu (`html` 32px): 33 rota × 320 / 1024 / 1440px = **99 başarılı kontrol**.
- WebKit: 8 temel sayfa × 10 görünüm = **80 başarılı kontrol**. Mobil, 844×390 yatay, tablet, geniş masaüstü ve %200 yazı boyutu kapsandı.
- Gerçek Chromium masaüstü zoom: 8 sayfa × %67 / 80 / 100 / 125 / 150 / 200 / 300 / 400 = **64 başarılı kontrol**. `chrome.tabs.setZoom()` kullanıldı; 1440px pencerenin CSS görünümü 2149–360px arasında değişti, `visualViewport.scale` 1 kaldı. Bu test pinch zoom veya yalnız CSS ölçekleme değildir.
- Tüm sayfa kontrollerinde ayrıntılar açıldı; ertelenmiş ekran dışı içerik çizdirildi. Sayfa taşması, içerik/kontrol kırpılması ve JS hatası bulunmadı. Menü/arama diyalogları dar ve kısa ekranlarda taşmadan çalıştı; uzun menü kendi içinde kaydırıldı.
- Yerel yatay kaydırmalı veri tabloları sayfa taşması sayılmaz. Mobil ana sayfa referans verisi etiketli satırlara dönüştüğü için dar kolonlara sıkışmaz; görsel olarak da incelendi.

Toplam **441 sayfa/görünüm kontrolü**, **0 sorun**, **0 JS hatası**.

`verified-*.json` son raporlardır. `baseline-*` ve `final-chromium-font32.json` ara bulguları içerir; son durum için kullanılmaz.

Bütün son raporlar başlangıç ve bitişte tüm `website/src/` dosyalarının SHA-256 kimliklerini kaydeder. Kararlı kaynak özeti:

`53d40f2211265e8add5fad2001421c2751c881953593cda0e99c7e900ad10f16`

Görseller: `verified-mobile-390.png`, `verified-desktop-1440.png`, `verified-reference-mobile-390.png`, `verified-reference-text200-390.png`, `verified-guide-faq-text200-1024.png`. Bölüm görsellerinde yapışkan header yalnız ekran yakalama sırasında gizlenir; üretim kodu değiştirilmez.

Tekrar çalıştırma yardımcıları `qa/` içinde saklanır. Betikler bu bilgisayardaki kurulu Playwright paketinin mutlak yolunu kullanır. Zoom denetimi, yalnız yerel önizlemeye erişen geçici bir Chromium profili ve eklentisi kullanır; kullanıcının tarayıcı profili değiştirilmez.

## Üretim çıktısı ve depo denetimleri

- `npm run build --prefix website`: 84 Astro dosyası, 0 hata/uyarı/ipucu; 34 sayfa üretildi (`build.log`).
- `npm run verify --prefix website`: 9 okuma/arama/tarih testi, 17 planlayıcı testi; 34 HTML, 33 sitemap URL'si, 72 arama girdisi, 1.195 referans kaydı geçti (`verify.log`).
- Kök `npm run quality`: TypeScript temiz; 355 test dosyası, 3.836 test geçti; 2 dosya / 5 test atlandı; iOS yapılandırması ve kaynak kayıtları doğrulandı (`quality.log`). Mevcut App Store yayıncı/adres yer tutucusu bildirimi bu web değişikliğinin kapsamı dışındadır.
- Üretim önizlemesi `4324`: Chromium ve WebKit'te 10'ar görünüm + menü, arama, kart cevabı/değerlendirmesi/ders seçimi, referans filtreleri, puan/%5 kesinti ve tablet demosu başarılı (`production-{chromium,webkit}.json`).
- Üretim planlayıcısının profil, tarih, kapsam, haftalık düzen, hatırlama, grafik birimi ve ders sırası iki motorda başarılı (`production-planner.log`).
- Menüde odağın geri gelmesi, %200 yazıda genişletilen menünün korunması, normal yazıda masaüstü menüsüne geçerken kapanması; 390×300/390 ekranlarda %100/%200 yazıyla arama ve 320/1440px 404 sayfası: iki motorda 14 ek kontrol geçti (`production-dialog-focus-and-404.json`). Koşullu bekleme, yerleşim hesaplandıktan sonraki gerçek durumu doğrular.

Bu kayıt fiziksel iPhone, gerçek Safari uygulaması, VoiceOver veya pinch zoom denetimi yapıldığını iddia etmez. Geçici önizleme sunucuları doğrulama sonunda kapatılır; raporlardaki adresler test kaydıdır.
