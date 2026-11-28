# Etkileşimli kart demosu — 27 Kasım 2026

Ana sayfa ve tablet demosunda uygulama tarzı deste seçicisi ve beş çalışan alt araç.
Yeni desteler/kartlar, yanıtlar ve tercihler yalnızca sayfa belleğinde tutulur.

Doğrulama:

- `npm run build --prefix website`: başarılı (0 hata / 0 uyarı; mevcut başka bir betikte 1 kullanılmayan değişken ipucu).
- `npm run verify --prefix website`: 11 Node + 17 planlayıcı testi ve 34 HTML bütünlük kontrolleri başarılı.
- `npm run quality`: 3.938 test geçti, 5 atlandı; TypeScript ve iOS hazırlık/kaynak kaydı denetimi başarılı.
- `website/scripts/verify-demo-controls-browser.mjs`: Chromium/WebKit, 320/390/1440px, ana/tablet = 12 kullanıcı senaryosu. Deste seçme/arama, iptalde cevabı koruma, odak dönüşü, Tekrar ve geri alma, istatistik, kronometre, yeni deste, iki kişisel kart oluşturma, metni HTML olarak çalıştırmama, kart arama, tercihler, yenilemede sıfırlama, taşma ve 44px hedef kontrolleri başarılı.
- `website/scripts/verify-demo-browser.mjs`: aynı iki motor ve üç genişlikte mevcut 11 ana ve 33 tablet örneği = 264 cevap/Extra/değerlendirme kontrolü başarılı.

Test betikleri mevcut Playwright kurulumu için `PLAYWRIGHT_MODULE_PATH` ortam değişkenini kabul eder. Araç betiği varsayılan `http://127.0.0.1:4321` üretim önizlemesini kullanır; farklı adres `DEMO_ORIGIN` ile verilir.

`verification.json` araç sonuçlarını, `card-payload-verification.json` kart veri hash'lerini tutar. `*-initial-*.png` ilk görünüm; `*-picker-*.png` deste seçici; diğer görseller eklenen kişisel kartları gösterir.

Fiziksel iPhone/VoiceOver veya klinik doğruluk testi değildir. Uygulama koleksiyonu açılmadı; commit/push/deploy yapılmadı.
