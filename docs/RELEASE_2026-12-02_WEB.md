# 2 Aralık 2026 — Seçili web yayını

Taban: `origin/master` üzerindeki `529c9816`. Yayın dalı: `codex/release-web-2026-12-02`.

## Kapsam

- Mobil açılış alanının küçük ekranlara sığması (`6ee4c051`).
- Ana sayfa ve rehber tablet demosunun uygulamayla görsel uyumu (`2dd32d3d`).
- Türkiye gece yarısında yenilenen, sıradaki iki sınava kayan geri sayım
  (`b9469e81`, `058ec326`; ikincisi `36a24a62` içindeki geri sayımın ayrılmış hâlidir).
- Puan sayfasındaki sınav takviminin yıllarını veriden üretmesi (`14d38911`, kaynak `c7d7235f`).

Kronometre/veri şeması/bildirim değişiklikleri ile ÖSYM takvim izleyicisi bu pakette yoktur;
`canliya-alinacaklar` dalında kalır. Uygulamanın ürün kodu, yerel yapılandırması ve koleksiyon
şeması bu yayında değişmez.

**Düzeltme (3 Aralık 2026):** Bu paket `0c4a04ba` ile, Kronometre ve izleyici işini taşıyan yerel
`master`'a (`6e9b75ee`) birleştirildi; aynı gün 18:53'te `a665e4d5` push edilince Kronometre
değişiklikleri (`6e9b75ee`, `study_sessions.breakSpans` sütunu dahil) ve ÖSYM takvim izleyicisi
(`36a24a62`) de canlıya çıktı. Sütun eklemelidir ve varsayılanı boştur; eski satırlar ve eski
sürümler etkilenmez. İnceleme ve düzeltmeler 3 Aralık yayınındadır.

## Doğrulama

Yayın çalışma alanında Node `24.16.0` ile:

- `npm run quality`: 4.216 test geçti, 5 test atlandı; TypeScript, yardım içeriği, iOS
  yapılandırması ve Anki kaynak kayıt denetimi geçti.
- `npm --prefix website run build`: 60 sayfa üretildi.
- `npm --prefix website run verify`: 25 test, 17 planlayıcı testi ve 60 sayfanın yapısal/içerik
  denetimleri geçti.
- Vercel'in `TUSANKIM_WEB_BASE=/uygulama` üretim komutuyla site ve uygulama web derlemesi,
  ardından `scripts/assemble-vercel.mjs` geçti.
- Birleştirilmiş üretim paketi üzerinde `verify-exam-countdown-browser.mjs`: Chromium ve
  WebKit'te 30 senaryo geçti; gece yarısı, sınav kayması, saklanan sayaç, Reduce Motion,
  engellenen depolama ve farklı ekran/metin boyutları kapsandı.
- Chromium'da 320, 390 ve 1440 px: sayfa başlangıçta kaymaz ve yatay taşmaz; kaldırılan
  ilerleme uyarısı yoktur; demo cevap açma, puanlama ve geri alma çalışır; puan düğmeleri
  en az 44 px kalır. JavaScript hatası görülmedi.
- `git diff --check` temizdir. Fiziksel iPhone/VoiceOver kontrolü yapılmadı.

Tarayıcı kontrolleri mevcut Chrome ve kurulu WebKit 2359 üzerinde çalıştı. Test betiğinin
WebKit konumunu seçmek için yalnız çalışma alanı dışındaki geçici başlatıcı kullanıldı;
test beklentileri değiştirilmedi.

## Temiz CI kurulumu

GitHub'ın temiz çalışma alanında `lib/demoDeckMovement.test.ts`, web tarafındaki TypeScript
modülünü dönüştürürken `website/tsconfig.json` dosyasının `astro/tsconfigs/strict` tabanını
bulamadı. Kök bağımlılık kurulumu Astro'yu içermez. CI artık Vercel ile aynı şekilde hem kök
hem `website/` bağımlılıklarını kurar; test beklentisi veya ürün davranışı değiştirilmedi.
