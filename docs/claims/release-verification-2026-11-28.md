# Commit öncesi doğrulama — 28 Kasım 2026

Europe/Istanbul. Bu kayıt web yayınına hazırlanmış dosyaların teknik kontrolleridir. [Ana iddia kaydı](../../claims.md) içindeki açık semantik/tıbbi incelemeler devam eder.

- `npm run quality`: **3.938 test başarılı, 5 atlanan**; 369 dosya geçti, 2 dosya atlandı. Test başlangıcı 00:30:32; test süresi 27,84 saniye. TypeScript ve iOS yapılandırma/kaynak sicili kontrolü geçti. [Ham kayıt](release-2026-11-28-quality.log).
- `npm --prefix website run data:build`: 9.575 kart, 7.721 not, 1.195 referans, 11 ana ve 33 tablet örneği doğrulandı. Katalog paketinin içeriği değiştirilmedi.
- `npm --prefix website run build`: **0 hata/uyarı/ipucu**, 34 sayfa, son derleme 00:33:58. [Ham kayıt](release-2026-11-28-build.log).
- `npm --prefix website run verify`: 11 Node ve 17 planlayıcı testi; 34 HTML, 33 sitemap URL’si, 72 arama girdisi ve 1.195 referans için mevcut kapılar geçti. [Ham kayıt](release-2026-11-28-verify.log).
- Son demo araç betiği Chromium/WebKit × 320/390/1440 px × ana/tablet = **12 senaryo** ile geçti. Deste seçme/arama, iptalde açık cevabı koruma, odak dönüşü, yeni deste/kart, metni HTML olarak çalıştırmama, kronometre, geri alma, istatistik, tercihler, yenilemede sıfırlama, tablet içinde pencere/scroll, sabit araç/cevap çubukları, yatay taşma ve 44 px hedefler kontrol edildi. [Sonuçlar](../../output/demo-controls-2026-11-27/verification.json), [tekrar betiği](../../website/scripts/verify-demo-controls-browser.mjs).
- `verify-demo-browser.mjs`: **264 kart** için cevap/Extra/değerlendirme ve editoryal metin aktarımı geçti; yatay taşma/JS hatası yok. [28 Kasım 00:32:31–00:32:50 sonucu](browser-demo-payload-verification.json). Önceki doğrulama belgesindeki 27 Kasım anlatımları tarihsel çalışma özetidir; bu JSON son tekrarı tutar.
- Yedi karar renderer’ının `--check` kontrolü, katalog farkı kontrolü, 21 Türkçe/21 İngilizce rehberin yapısal kontrolü ve yerel kanıt bağlantıları geçti. Bunlar yeni semantik doğruluk kararı üretmez.
- Envanterin başlangıç Git revizyonu sabit tutulur; commit atılması tek başına kanıtı değiştirmiş sayılmaz. Kaynak içerikleri güncel dosya hash’leriyle denetlenir.

Fiziksel iPhone/VoiceOver ve App Store gönderim onayı bu kontrollerin kapsamı değildir. Kalite kapısındaki yayıncı/adres/iletişim yer tutucu uyarısı korunur. Bu doğrulamada push veya deploy yapılmadı.
