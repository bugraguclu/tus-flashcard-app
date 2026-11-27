# Tablet içi demo doğrulaması — 28 Kasım 2026

Ana sayfa ve /kart-denemesi için Chromium/WebKit, 320/390/1440 px.

- 12 araç senaryosu geçti: deste seçimi, arama, ekleme, sayaçlar, geri alma,
  kronometre, ayarlar, yenilemede bellek verilerinin sıfırlanması.
- Uzun kart yalnız tablet gövdesinde kaydı; üst seçim ve alt dock yerinde kaldı.
  Kart sonunda fare tekerleği sayfaya aktarılmadı.
- Native araç pencereleri tablet ekranının sınırlarında kaldı. Pencere başlığı
  gövde kaydırılırken yerinde kaldı.
- 44px dokunma hedefleri, yatay taşma ve çalışma zamanı hataları kontrol edildi.
- Site build + verify, kök npm run quality: başarılı (3.938 test geçti, 5 atlandı).
- 264 kart cevap/değerlendirme kontrolü başarılı; payload değişmedi.

Fiziksel iPhone/VoiceOver testi veya canlı yayın yapılmadı.
