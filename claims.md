# TusAnkiM — İddialar, kanıt bağlantıları ve açık doğrulamalar

Kontrol: **26–28 Kasım 2026 (Europe/Istanbul)**. Ana dizin: `claims.md`. Ayrıntılı kayıtlar bu dosyadan bağlantılıdır; web `public/` dizinine yayımlanmaz.

**Durum:** Webdeki puan hesabı, sürüm ve çalışma önerileriyle ilgili saptanan sorunlar düzeltildi; metin/veri kaynakları için izlenebilir envanter çıkarıldı. Tıbbi karşılaştırma sürüyor ve yeni bulunan sorunlar aşağıda açık tutuluyor. **Bütün proje önermelerinin veya 9.575 kartın tıbbi doğruluğu onaylanmış değildir.** “Taranmış”, “HTTP erişilebilir”, “test geçti” ve “hekim onaylı” farklı durumlardır. İncelemesi bitmeyen kayıtlar açıkça bekliyor olarak saklanır.

28 Kasım commit hazırlığı: [son kalite, web ve demo doğrulamaları](docs/claims/release-verification-2026-11-28.md). Bu kayıt teknik doğrulamadır; açık içerik incelemelerini kapatmaz.

## Kapsam ve bütün kayıtlara erişim

- 34 yerel HTML sayfası; 5.327 görünür/gizli metin ve metadata adayı. Ayrıntılar: [web envanteri](docs/claims/README.md#website-5327-kayıt).
- 67 tarihsel HTML dosyasından 14.456 metin/metadata adayı; [ayrı tarihsel envanter](docs/claims/README.md#historical-html-14456-kayıt), [dosya hash ve düz metinleri](docs/claims/historical-html-files.jsonl). Tarihsel beyanlar güncel web iddiası sayılmaz.
- 4.815 belge paragrafı ve 44.155 yapısal metin değeri: [belge ve JSON envanterleri](docs/claims/README.md).
- **1.195** referansın her biri; orijinal ölçülen bilgi, rozet, not kimlikleri, eksik adım, sınav öncesi durumu ve public izdüşümü: [referans envanteri](docs/claims/README.md#references-1195-kayıt).
- **7.721 notun tamamı / 9.575 kart:** not kimliği, GUID, alanların okunabilir metni, özgün alan hash’i ve not içindeki kaynaklar saklandı: [katalog notları](docs/claims/README.md#catalog-notes-7721-kayıt). Bir not birden fazla tıbbi önerme içerir; not sayısı atomik claim sayısı değildir.
- Kaynak taramasında **1.896 URL** için erişim izi: [kaynak kayıtları](docs/claims/README.md). [HTTP sonuçları](docs/claims/link-checks.jsonl). Her kaynak kaydında geldiği dosyalar var; yerel test adresleri dış kanıt sayılmaz ve HTTP taramasına gönderilmez.
- [Dosya hash’leri](docs/claims/files.jsonl), [sayfa hash’leri](docs/claims/pages.jsonl), [sürüm farkı](docs/claims/catalog-provenance.json), [44 eski demo örneğinin tek tek kararı](docs/claims/medical-demo.jsonl), [incelenen ana iddialar](docs/claims/reviewed-claims.jsonl).
- Anki davranışı için kanonik sicil: [docs/anki-reference-sources.json](docs/anki-reference-sources.json). Bu dosya sicilin yerine geçmez; kaynakları ve kapsam sınırlarını bir araya getirir.

Envanterde kendi yazdığımız Markdown/TXT/HTML belgeleri, `docs/` JSON metinleri, ürün SSS/kurucu/takvim verileri, bütün katalog notları ve üretilmiş web metinleri var. Ham araştırma arama önbellekleri kaynak URL’si olarak indekslenir; üçüncü taraf makale tam metinleri bu rapora kopyalanmaz. Bağımlılıklar, üretilmiş native ağaçlar ve ikili görsel/PDF/Office dosyalarındaki bütün görsel yazılar için OCR yapılmadı. Test raporları tarihsel beyan olarak saklanır; bugünün otomatik doğruluk onayı sayılmaz.

İki tarihsel HTML kaydındaki “±1,5 puan” doğruluk aralığı ayrıca incelendi: kalibrasyon kanıtı gösterilmemiş, güncel webden kaldırılmış beyanlardır. Bu karar, eski modelin her tahmininin yanlış olduğunun kanıtı değildir. [Özgün paragraf, dosya ve karar](docs/claims/historical-reviewed.jsonl).

## Bu tur düzeltilen somut sorunlar

1. **Yanlış T/K ağırlıkları:** %70/%30 ve %50/%50 yerine 2026/2 kılavuzundaki standart puan katsayıları yazıldı. Yanlış bilgi içeren `website/AGENTS.md` kuralı ve bunu zorlayan eski doğrulama da kaynak bağlantısıyla düzeltildi.
2. **Dayanaksız puan modeli:** `28,5 + 0,28 × net` ve “±1,5 puan doğruluk” kaldırıldı. Araç neti ve bilinen puana kesintiyi hesaplar; popülasyon istatistiği olmadan puan/net dönüşümü üretmez. Negatif netler artık sıfıra kırpılmaz; geçersiz oturumda sonuç verilmez.
3. **Kesinti zamanı:** Eğitime devam etme ile istifa/başlamama kuralları ayrıldı. “Adayın yeniden başvurduğu ilk sınav” şeklinde yanlış yorum engellendi.
4. **Resmî branş iddiası:** 6+5 dağılımının projenin çalışma alanı sınıflaması olduğu belirtildi; ÖSYM’nin Tablo 1B gruplarıyla karıştırılmadı. FHE, resmî histoloji/embriyoloji ve fizyoloji satırlarının birleşimidir.
5. **Günlük yeni kart kotası:** Uygulamada çalışmayan “yeni kart sınırını 0’a getir” önerisi yerine kullanıcının yeni kart açmaya ara vermesi anlatıldı.
6. **Simülasyonun kesin sonuç gibi sunulması:** “Tahmin değil”, evrensel 60–125 dk reçetesi ve %90’ın bütün TUS adayları için en iyi hedef olduğu iddiaları düzeltildi. Bitmeyen planın SSR metninde bitmiş gibi görünmesi düzeltildi.
7. **Kaynaksız başarı/üstünlük:** “En hızlı net artışı”, “en çok zorlanılan yedi alan”, “altın 30 gün”, kanıtlanmış plato ve geliştirme/yakında vaatleri öneri veya mevcut durum olarak yeniden yazıldı.
8. **Demo ön yüz/Extra çatışmaları:** 11 eski tablet örneği karantinaya alındı. 33 örnek kaldı; yerlerine otomatik yeni aday eklenmez. Uygulama paketindeki tıbbi metin bu tur değiştirilmedi.
9. **Demo sürümünün yanlış anlatımı:** Gösterilen güncel metin ile sınav öncesi bilgi var işareti ayrıldı; mevcut metinler sınav öncesi paketin birebir kopyası gibi sunulmaz.
10. **Referans sayılarının sürümü:** 521/1.195 ve 82/200 güncel paketin yeniden onaylı sonucu olarak sunulmaz; 26 Ekim 2026 `fbd7d94` analizine bağlandı. Dağıtılan paketin farklı olduğu görünür kılındı.
11. **Kaynak bağlantısı:** Eski erişilemeyen ÖSYM arşiv bağlantıları güncel TUS grubuna yönlendirildi; mevzuat/puan için genel arşiv yerine doğrudan kılavuz verildi.
12. **Takvim saatleri:** Resmî takvimde doğrulanmayan 2027 sınav/sonuç saatleri metadata içinden çıkarıldı; doğrulanan günler korundu.
13. **Çevrimdışı ve FSRS açıklığı:** Webde ilk yükleme/kurulum koşulu eklendi; FSRS’nin açılabilir seçenek olduğu belirtildi; sabit demo aralıkları gerçek FSRS hesabı olarak anlatılmaz.
14. **BRAF listesinin sayısı:** `2026/1-T095` web örneğinde “inhibitörleri (2)” başlığı “inhibitörlerine örnekler” oldu; iki örneğin sınıfın toplamı olmadığı netleştirildi. FDA’nın 27 Haziran 2018 enkorafenib onayı ve mevcut Extra açıklaması korunur. Uygulama kataloğundaki başlık henüz düzeltilmedi.
15. **Anatomi/fizyoloji kapsamı ve üs gösterimi:** S2 düzeyi erişkin/tipik ve değişken olarak nitelendi; tibialis posteriordaki kanıtsız “en önemli” sıralaması ve omuz bağındaki trapezoid önceliği webden çıkarıldı. P2 açıklamasına pulmoner empedans eklendi. Poiseuille formülündeki `r4`, `r⁴` olarak düzeltildi ve laminer ideal model koşulu eklendi. Bu düzeltmeler ana/tablet örneklerinde ortak `demo-editorial.mjs` üzerinden uygulanır; katalog paketi değişmedi.

16. **Biyokimya/mikrobiyoloji kapsamı:** Pirimidin ürünleri çok basamaklı yol özeti olarak açıklanır. Alport cilt boyanması seçilmiş X’e bağlı olgularla sınırlandı; normal boyanmanın dışlamadığı belirtildi. Vernal konjonktivitte sistemik test ile lokal IgE ayrıldı. C. perfringens özellikleri suş/test koşuluna bağlandı. Isırıklarda antibiyotik endikasyonu, erişkin/oral tedavi ve alerji koşulu eklendi; her ısırıkta profilaksi gerekmediği yazıldı. Özgün katalog metni, kaynaklar ve kararlar aşağıda ayrı kayıtlıdır.

17. **Patoloji sınıflaması ve Wells sınırları:** GCNIS dışı tümörler üç örnek olarak sunulur; WHO grubunun toplamı denmez. Otoimmün hepatit antikor eşlemeleri tarihsel bağlama alındı; erişkin için EASL 2025 alt tipleme sınırı eklendi. Wells puanlarında süre/kanser aktivitesi koşulları ve görüntüleme istisnaları yazıldı; >4 değeri prognostik “yüksek risk” sınıfı gibi sunulmaz.

18. **Bruton ve prolaktinoma genellemeleri:** Bruton bulguları tek başına kesin tanı yerine şüphe uyandıran bulgular olarak yazıldı; CD19/CD20 ifadesinin B hücre sayımı olduğu açıklandı. Kabergolin “tercih edilen medikal tedavi” olarak sunulur; seçilmiş hastadaki cerrahi seçeneği dışlanmaz. LAST örneğinin mevcut erken %20 lipid ifadesi ASRA’nın yayımladığı 2020 v1.1 kontrol listesiyle karşılaştırıldı.

19. **EoE ve ERCP tanı/korunma kapsamı:** Eozinofilik özofajitte halkalanma olasılık ipucu olarak anlatılır; biyopsi gerekliliği ve PPI yanıtsızlığının tanı şartı olmadığı eklenir. ERCP örneğinde pankreatik enjeksiyon, genişlememiş ekstrahepatik kanal, kesin/olası risk ayrımı ve profilaksi seçim koşulları yazılır. Ana demo JSON uç noktasının editoryal düzeltme işaretini düşürmesi de giderildi. Sekestrasyonda sistemik beslenme, aorta dışı damarlar ve belirtisiz olgu olasılığı açıklandı. Berry bölgesindeki cerrahi yaralanma iddiası AHNS uzlaşısıyla karşılaştırıldı.

20. **Kadın doğum kaynak/sürüm ayrımı:** PALM-COEIN başlığı FIGO 2018 üreme çağı/gebelik dışı kapsamıyla sunulur; N ad değişikliği doğrulandı. β-hCG için araştırma yerine kullanılan Journal Club bağlantısının yanına doğrudan Connolly kaydı, 2023 karşılaştırması ve NICE klinik izlem kaynağı eklendi. Webde kaynak karşılaştırması tamamlanmayan klasik 1500–2000 satırı yerine çalışmaya göre değişen eşik açıklanır.

21. **Son üç web örneği ve README:** Antibiyotik listesi örnek olarak yazıldı; gentamisin ve polimiksin B istisnaları belirtildi. Silikoziste fungal risk akut/hızlanmış hastalık bağlamına alındı. Stauffer bulguları ve ameliyat sonrası düzelme koşullu yazıldı. README’de hesap/sunucu, gizlilik manifesti, yeni kart kotası, sıra sayısı, Anki eşitliği, yayımlama ve iOS korumasıyla ilgili yedi karar aşağıda ayrı kaynaklıdır.

22. **SSS kapsam koşulları:** Katalog güncellemesinde kişisel metin korumasının tam paket ve aynı not kimliği/türü koşulu yazıldı. FSRS yanıtına açma koşulu, cihaz yanıtına uyumlu tarayıcı ve yerel Android sürümünün sunulmadığı açıklaması eklendi. SSS/Hakkımızda alanları ayrı kararlara bağlandı; öneri, beyan ve operasyonel kanıt eksikliği doğrulanmış özellik gibi sayılmadı.

23. **Çalışma rehberinin kalan genellemeleri:** 15 konu alt destesi 15 tıp dalı gibi sunulmuyor. “Sağlam net zemini”, çok kaynakla hiçbirini bitirememe ve en çok zorlanılan alanlar iddiaları daraltıldı. FSRS modeli/gerçek hatırlama, süre/öğrenme sonucu ve profil simülasyonu/kişisel sürdürülebilirlik ayrıldı. [28 ayrı karar ve önce/sonra metinleri](docs/claims/guide-claims.md).

24. **FSRS yardım metni:** Boş adımlarda gün içi FSRS olasılığı, optimizasyonda hata artışına izin veren özel kabul koşulu ve geçmiş hatırlama oranının eğitim girdisi olmaması açıklandı. “Parametreler zaten en iyi” yerine dört ondalık eşitlik anlatılır. Türkçe/İngilizce rehber, ilgili uygulama açıklamaları ve sözlük satırı eşleştirildi; algoritma değiştirilmedi. [118 metin birimi ve kanıtları](docs/claims/fsrs-help-claims.md).

25. **Başlangıç rehberleri:** İlk açılışta isteğe bağlı hesap ekranı, çevrimdışı kullanım koşulları, kişisel dışa aktarım/yerel yedek farkı, kart durumları, iki düğmeli mod ve Kaydet davranışı düzeltildi. Katalog 11 tıp alanı ile Deneme ve Soru grubundan oluşur; 12 tıp dalı değildir. [226 ayrı metin birimi ve kanıtı](docs/claims/start-help-claims.md), [altı sözlük satırı düzeltmesi](docs/claims/start-help-corrections.jsonl).

26. **Desteler rehberi:** İki dilde 242 birim incelendi; 102 birim değişti. Tam-yol yeniden adlandırma, ad çakışmasında `+`, biçimli açıklama, mevcut menü eylemleri, uygun kart sayımı, ilk açılış ve kısayol başarı koşulları düzeltildi. [Önce/sonra, her karar ve kanıtı](docs/claims/decks-help-claims.md).

## Ana iddia kararları ve kanıtları

### TUS-01 — Her test: 100 soru, 135 dakika.

**DIŞ KAYNAKLA KARŞILAŞTIRILDI.** Kanıt: [ÖSYM 2026/2 kılavuzu](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) §1.3, PDF s.4.

### TUS-02 — Net = doğru − yanlış/4; negatif net mümkündür.

**DIŞ KAYNAKLA KARŞILAŞTIRILDI.** Kanıt: [ÖSYM 2026/2 kılavuzu](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) §4.2; [website/scripts/tusScore.test.ts](website/scripts/tusScore.test.ts).

### TUS-03 — Tıp mezunları için ağırlıklı K: standart Temel %40, Klinik %60.

**DIŞ KAYNAKLA KARŞILAŞTIRILDI.** Kanıt: [ÖSYM 2026/2 kılavuzu](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) §4.2, PDF s.28.

### TUS-04 — Tıp mezunları için ağırlıklı T: standart Temel %60, Klinik %40.

**DIŞ KAYNAKLA KARŞILAŞTIRILDI.** Kanıt: [ÖSYM 2026/2 kılavuzu](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) §4.2, PDF s.28.

### TUS-05 — Standart puan ve nihai dönüşüm için dönem dağılımı gerekir.

**DIŞ KAYNAKLA KARŞILAŞTIRILDI.** Kanıt: [ÖSYM 2026/2 kılavuzu](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) §4.2.

### TUS-06 — İlgili mesleki bilgi puanı en az 45 olmalı.

**DIŞ KAYNAKLA KARŞILAŞTIRILDI.** Kanıt: [ÖSYM 2026/2 kılavuzu](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) §5.5.

### TUS-07 — Kabul edilen dil sonucu: en az 50; geçerlilik başvurunun ilk gününe göre beş yıl.

**DIŞ KAYNAKLA KARŞILAŞTIRILDI.** Kanıt: [ÖSYM 2026/2 kılavuzu](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) §1.4.

### TUS-08 — Eğitime devam ederken girilen sınavda %5 kesinti uygulanır.

**DIŞ KAYNAKLA KARŞILAŞTIRILDI.** Kanıt: [ÖSYM 2026/2 kılavuzu](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) §1.5.

### TUS-09 — İstifa/yerleşip başlamama sonrası ilk ÖSYM sınavı esas alınır; ilk yeniden başvuru değildir.

**DIŞ KAYNAKLA KARŞILAŞTIRILDI.** Kanıt: [ÖSYM 2026/2 kılavuzu](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) §1.5.

### TUS-10 — Klinik yaklaşık gruplar: Dahiliye 35, Pediatri 25, Cerrahi 30, Kadın Doğum 10.

**DIŞ KAYNAKLA KARŞILAŞTIRILDI.** Kanıt: [ÖSYM 2026/2 kılavuzu](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) Tablo 1B, PDF s.43.

### TUS-11 — 2027/1: sınav 27 Mart, başvuru 2–10 Şubat, sonuç 22 Nisan.

**DIŞ KAYNAKLA KARŞILAŞTIRILDI.** Kanıt: [ÖSYM takvimi](https://www.osym.gov.tr/Sayfa/SinavTakvimi).

### TUS-12 — 2027/2: sınav 22 Ağustos, başvuru 5–13 Temmuz, sonuç 16 Eylül.

**DIŞ KAYNAKLA KARŞILAŞTIRILDI.** Kanıt: [ÖSYM takvimi](https://www.osym.gov.tr/Sayfa/SinavTakvimi). Sınır: 2027 tarihleri değişebilir. Mevzuat açıklamaları 2026/2 kılavuzunun belirtilen kapsamıdır; 2027 kılavuzu ayrıca kontrol edilmeli.

### NUM-01 — 9.575 kart; 7.721 not; 12 ders; 106 konu alt destesi.

**SAYIM / KAYNAK İZİ DOĞRULANDI.** Kanıt: [website/src/data/generated/catalog.json](website/src/data/generated/catalog.json); [assets/catalog/bka-manifest.json](assets/catalog/bka-manifest.json). Sınır: APKG SQLite satırları ve veri üretim betiğiyle yeniden sayıldı; sayı tıbbi doğruluk ölçüsü değildir.

### NUM-02 — Temel 3.957; Klinik 4.812; karma 806 kart.

**SAYIM / KAYNAK İZİ DOĞRULANDI.** Kanıt: [website/src/data/generated/catalog.json](website/src/data/generated/catalog.json). Sınır: Gruplar projenin katalog sınıflamasıdır.

### REF-01 — 1.195 tekil kayıt: 333 Doğrudan, 188 Dolaylı, 587 Konu, 87 Yok.

**SAYIM / KAYNAK İZİ DOĞRULANDI.** Kanıt: [docs/kartlar/referans-sistemi-2026-10-26/referanslar.json](docs/kartlar/referans-sistemi-2026-10-26/referanslar.json). Sınır: Bütün kayıtların public JSON izdüşümü tek tek karşılaştırıldı. Rozetlerin tıbbi doğruluğu ayrıca onaylanmadı.

### REF-02 — Çözüm desteği 521/1.195 = %43,6; konu kapsamı 1.108/1.195 = %92,7.

**SAYIM / KAYNAK İZİ DOĞRULANDI.** Kanıt: [website/src/data/generated/references-summary.json](website/src/data/generated/references-summary.json). Sınır: 26 Ekim 2026 tarihli yapay zekâ ön değerlendirmesinin aritmetiğidir; aday başarısı değildir.

### REF-03 — 2026/2: analizde 82/200; sınav öncesi bilgi var işareti 76/200; konu 192/200.

**SAYIM / KAYNAK İZİ DOĞRULANDI.** Kanıt: [docs/kartlar/referans-sistemi-2026-10-26/referanslar.json](docs/kartlar/referans-sistemi-2026-10-26/referanslar.json). Sınır: 76/82 ayrımı korundu. 76 ifadesi de önceki yapay zekâ içerik kararına dayanır; bu tur bağımsız uzman onayı değildir.

### REF-04 — Sınav sonrası altı kayıt: T018, K039, K043, K050, K057, K078.

**SAYIM / KAYNAK İZİ DOĞRULANDI.** Kanıt: [website/src/data/generated/references-summary.json](website/src/data/generated/references-summary.json). Sınır: Dört kısmen / iki yok sınıflaması kaynak çalışmanın kararıdır.

### REF-05 — Analiz SHA-256 794bf7…; bugünkü paket 7030ad…; aynı dosya değiller.

**SAYIM / KAYNAK İZİ DOĞRULANDI.** Kanıt: [docs/claims/catalog-provenance.json](docs/claims/catalog-provenance.json). Sınır: Git fbd7d94 blobunun hash’i eski analizdeki hash ile eşleşiyor.

### REF-06 — Analizden beri 160 notun alan baytları farklı; 72 referans bunlara dokunuyor.

**SAYIM / KAYNAK İZİ DOĞRULANDI.** Kanıt: [paket kaynak izi](docs/claims/catalog-provenance.json), [alan alan 160 not farkı](docs/claims/catalog-note-diffs.jsonl), [72 referansın değişiklik kapsamı](docs/claims/reference-note-diffs.jsonl), [özet](docs/claims/catalog-diff-summary.json). Cloze sarmalayıcıları ve ipuçları çıkarılarak karşılaştırıldığında **66 notun cevap metni ve medya işaretlemesi korunmuş; 94 notta cevap veya Extra metni değişmiş**. Etkilenen referansların **36’sında yalnız korunmuş cevaplı notlar**, diğer **36’sında en az bir cevap/Extra değişikliği** var. Sınır: Bu ayrım tıbbi doğruluğu, ipucu anlamını veya soru–not eşleşmesini onaylamaz; 72 kaydın yanlış olduğu sonucu çıkarılmaz.

### DEMO-01 — Ana sayfada 11; tablet demosunda 33 kart örneği, 11 çalışma alanı var.

**SAYIM / KAYNAK İZİ DOĞRULANDI.** Kanıt: [website/src/data/generated/demo-cards.json](website/src/data/generated/demo-cards.json); [website/src/data/generated/demo-decks.json](website/src/data/generated/demo-decks.json). Sınır: Ön yüz/Extra çelişkisi veya kritik kapsam sorunu olan 11 eski örnek çıkarıldı. Diğerleri bağımsız hekim onayı sayılmaz.

### DEMO-02 — Demo yanıtları saklanmaz; aralık etiketleri sabit örnektir.

**SAYIM / KAYNAK İZİ DOĞRULANDI.** Kanıt: [website/src/components/LiveCardDemo.astro](website/src/components/LiveCardDemo.astro); [website/src/scripts/demoSimulator.ts](website/src/scripts/demoSimulator.ts). Sınır: Örnek aralıkların gerçek/varsayılan FSRS hesapları olduğu iddiası kaldırıldı.

### DEMO-03 — Gösterilen demo metinleri bugünkü katalogdan gelir.

**SAYIM / KAYNAK İZİ DOĞRULANDI.** Kanıt: [veri üretimi](website/scripts/build-data.mjs), [kaynaklı web düzeltmeleri](website/scripts/demo-editorial.mjs). Sınır: Güncel katalogdan türetilir; 24 tablet örneğinde kapsam/başlık/notasyon düzeltmesi uygulanır; S2, pirimidin, C. perfringens, GCNIS, Bruton, EoE, sekestrasyon, β-hCG, antibiyotik spektrumu ve silikozis düzeltmeleri ana demoda da bulunur. Bu yüzden webde “katalogdan uyarlanmış” diye belirtilir. a78ae1f ile ön yüzler bayt düzeyinde aynı değil. Sınav öncesi bilgi var işareti, metinlerin o sürümden birebir kopyalandığı anlamına gelmez.

### APP-01 — Kart ve çalışma verisi yerel saklanır; AnkiWeb eşitleme uygulanmamış.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [lib/db.ts](lib/db.ts); [lib/webDb.ts](lib/webDb.ts); [docs/ANKI_COMPATIBILITY.md](docs/ANKI_COMPATIBILITY.md). Sınır: Kaynak kodu mimarisi ve test kanıtıdır; her dağıtımın ağ/altyapı denetimi değildir.

### APP-02 — FSRS-6 desteklenir; ilk kurulumda FSRS varsayılanı kapalıdır.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [lib/settingsStore.ts](lib/settingsStore.ts); [lib/fsrsAnkiParity.test.ts](lib/fsrsAnkiParity.test.ts). Sınır: Site FSRS’yi açılabilir seçenek olarak anlatır; bütün yeni kullanıcılarda zaten açık olduğu söylenmez.

### APP-03 — FSRS-6: 21 parametre; S/D durumundan hatırlanabilirlik hesaplanır.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [FSRS-6 şartnamesi](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm#fsrs-6); [lib/fsrs.ts](lib/fsrs.ts). Sınır: Belirli sürüm iddiasıdır; FSRS’nin her zaman en yeni sürümü olduğu iddia edilmez.

### APP-04 — %90 hedef varsayılandır; belirli bir TUS başarı oranı değildir.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [Anki FSRS seçenekleri](https://docs.ankiweb.net/manual/deck-options#fsrs); [docs/user-guide/tr/07-fsrs.md](docs/user-guide/tr/07-fsrs.md). Sınır: Hedef hatırlama, gerçek kişi sonucu veya puan garantisi değildir.

### APP-05 — Yeni kartlar günlük kotayla sınırlandırılmaz.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [docs/ANKI_COMPATIBILITY_NOTES.md](docs/ANKI_COMPATIBILITY_NOTES.md) §Daily limits; [lib/studyQueue.dailyLimits.test.ts](lib/studyQueue.dailyLimits.test.ts). Sınır: “Sınırı 0’a indir” önerisi kaldırıldı; yeni karta ara verme kullanıcı kararıdır.

### APP-06 — Kişisel .apkg/.colpkg aktarımı uygulanmış bir alt kümedir.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [docs/ANKI_COMPATIBILITY.md](docs/ANKI_COMPATIBILITY.md); [lib/ankiPackageRoundtrip.test.ts](lib/ankiPackageRoundtrip.test.ts). Sınır: Tam Anki eşdeğerliği değildir. Filtrelenmiş desteler, eklentiler ve bilinen farklar rehberde ayrıca belirtilir.

### APP-07 — Hazır katalog metni ve katalog ilerlemesi Anki paketine dışa aktarılmaz.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [lib/catalogProtection.ts](lib/catalogProtection.ts); [docs/user-guide/tr/17-tus-card-pack.md](docs/user-guide/tr/17-tus-card-pack.md). Sınır: Yerel yedekte korunan öğrenen metaverisi ile cihazlar arası taşınabilir paket aynı şey değildir.

### APP-08 — Katalog notundaki kişisel metin değişiklikleri yedek/dışa aktarmaya girmez.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [docs/user-guide/tr/17-tus-card-pack.md](docs/user-guide/tr/17-tus-card-pack.md); [lib/backupSafety.test.ts](lib/backupSafety.test.ts). Sınır: Bu kayıp sınırı SSS ve rehberde korunur.

### APP-09 — Kronometre, takvim, planlama ve analiz ekranları var.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [lib/stopwatchStore.ts](lib/stopwatchStore.ts); [lib/studyCalendar.ts](lib/studyCalendar.ts); [lib/studyPlans.ts](lib/studyPlans.ts). Sınır: Cihazda arka plan bildirimi/teslimi bu tur denenmedi.

### APP-10 — Çevrimdışı web kullanımı ön yükleme/kurulum ve tarayıcı depolamasına bağlı.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [docs/IOS_RELEASE_CHECKLIST.md](docs/IOS_RELEASE_CHECKLIST.md) §Web regression; [lib/webServiceWorker.ts](lib/webServiceWorker.ts). Sınır: Tarayıcı tahliyesi, özel mod veya hiç ziyaret edilmemiş ilk kurulum için garanti yoktur.

### APP-11 — Güncel beta TUS paketi ücretsiz; 50 TL/ay ve 200/gün geleceğe dönük plan.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [website/src/config.ts](website/src/config.ts); [lib/catalogPurchases.ts](lib/catalogPurchases.ts); [app/catalog.tsx](app/catalog.tsx). Sınır: Fiyat planı bir ürün beyanıdır. Aktif ücretli erişim/otomatik tahsilat olarak sunulmaz.

### APP-12 — iPhone hedefi; tarayıcı önizlemesi var; yerel Android ve eşitleme sunulmuyor.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [AGENTS.md](AGENTS.md); [docs/ANKI_COMPATIBILITY.md](docs/ANKI_COMPATIBILITY.md). Sınır: “Geliştiriliyor/yakında” teslim vaadi için kanıt yok; metin “şu anda sunulmuyor” oldu.

### APP-13 — Bağımsız ürün; Anki/Ankitects resmî bağlantısı beyan edilmiyor.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [website/src/config.ts](website/src/config.ts); [website/src/components/Footer.astro](website/src/components/Footer.astro). Sınır: Bağımsız ürün beyanı korundu; marka/lisans hukuku için kapsamlı hukuk görüşü değildir.

### PLAN-01 — Planlayıcı değerleri FSRS-6 simülasyon tahminidir.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [website/src/lib/studyPlanner.ts](website/src/lib/studyPlanner.ts); [website/scripts/precompute-fsrs.mjs](website/scripts/precompute-fsrs.mjs); [website/scripts/test-study-planner.mjs](website/scripts/test-study-planner.mjs). Sınır: Tohum, varsayılan parametre ve kohort varsayımları var; bireysel veriyle kalibre edilmiş ölçüm değil.

### PLAN-02 — 9.575 kart, her gün 60 yeni kartla 160. günde tanıtılır.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [website/src/lib/studyPlanner.ts](website/src/lib/studyPlanner.ts). Sınır: Her gün tanıtım varsayımıyla aritmetik; kartları kalıcı öğrenme/puan artışı sonucu değil.

### PLAN-03 — 34/45/60/91 tempoları örnek profil girdileridir.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [website/src/lib/studyPlanner.ts](website/src/lib/studyPlanner.ts) PLANNER_PRESETS. Sınır: Kişi grupları için klinik/öğrenme araştırmasıyla doğrulanmış evrensel reçete değiller.

### PLAN-04 — 27.341 kart karşılaştırması tarihsel snapshot hacmidir.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [docs/kartlar/ankitus-karsilastirma-2026-10-22/RAPOR.md](docs/kartlar/ankitus-karsilastirma-2026-10-22/RAPOR.md); [website/src/data/generated/fsrs-planner.json](website/src/data/generated/fsrs-planner.json). Sınır: Güncel rakip ürün hacmi/kalitesi veya eşit içerik üstünlüğü ölçümü değil.

### EDU-01 — Pratik test ve zamana yayılmış çalışma için genel araştırma desteği var.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [Dunlosky ve ark., 2013](https://doi.org/10.1177/1529100612453266). Sınır: Belirli TUS puan artışı, kesin günlük dakika veya FSRS’nin özel başarı garantisi çıkarılamaz.

### EDU-02 — 14–30 gün tampon, 50/10 blok ve 5–6 yeni kart günü örnek öneridir.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [website/src/data/studyGuide.ts](website/src/data/studyGuide.ts). Sınır: Evrensel kural/sağlık eşiği/kanıtlanmış optimum diye sunulmaz.

### EDU-03 — Yedi zorluk ve 55–65 plato bir aday sıklığı araştırması değildir.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [website/src/components/guide/GuideStruggles.astro](website/src/components/guide/GuideStruggles.astro). Sınır: “En çok”, “en hızlı net”, “en sağlıklı hedef” gibi kaynaksız üstünlük ifadeleri düzeltildi.

### WEB-01 — 34 yerel HTML sayfası üretildi; 33 sitemap URL’si var.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [docs/claims/pages.jsonl](docs/claims/pages.jsonl). Sınır: 404 sayfası indekslenmez. Statik bütünlük, tıbbi/fonksiyonel her önermenin doğruluğu değildir.

### WEB-02 — Vercel’de denetlenen 34 yol HTTP 200 döndürdü.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [docs/claims/live-checks.jsonl](docs/claims/live-checks.jsonl). Sınır: 404.html /404 adresine yöneliyor. HTTP 200, doğru sayfa içeriği veya yeni düzeltmenin yayında olduğu anlamına gelmez.

### WEB-03 — tusankim.com ve www.tusankim.com bu ortamda DNS ile çözümlenemedi.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [docs/claims/verification.md](docs/claims/verification.md). Sınır: DNS/hosting için dış işlem yapılmadı. Canlı referans verilen e-posta kutusunun teslim testi yapılmadı.

### LEGAL-01 — KVKK hak ve süre anlatımı politika beyanıdır.

**DEPO / BELİRLİ KAYNAK KAPSAMINDA.** Kanıt: [website/src/pages/gizlilik.astro](website/src/pages/gizlilik.astro); [KVKK resmî silme yönetmeliği](https://www.kvkk.gov.tr/Icerik/5441/KISISEL-VERILERIN-SILINMESI-YOK-EDILMESI-VEYA-ANONIM-HALE-GETIRILMESI-HAKKINDA-YONETMELIK). Sınır: Bazı doğrudan kanun sayfalarına bu tur erişilemedi. Veri sorumlusu kimliği, sağlayıcılar ve fiilî yanıt performansı için tam hukuk/operasyon onayı verilmez.

## 44 eski demo örneği: ayrı ayrı karar

Buradaki “kısmi kaynak karşılaştırması”, kaynak kartın tüm cümleleri için bağımsız hekim onayı değildir. Özgün ön yüz ve Extra metninin tamamı [medical-demo.jsonl](docs/claims/medical-demo.jsonl) içinde saklanır. Uygulamanın bütün kataloğundaki iddialar için [not envanteri](docs/claims/README.md#catalog-notes-7721-kayıt) kullanılır.

- **2026/2-T005 · BKA-317207 · Anatomi:** **Kısmi inceleme / uzman onayı bekliyor**. Erişkin MR serileri S2’nin tipik olduğunu ve bireysel değişkenliği destekler. Ana ve tablet demosu erişkin/tipik bağlamıyla düzeltildi; evrensel sabit seviye iddiası yok. [Kaynak](https://pubmed.ncbi.nlm.nih.gov/23515954/). [Kaynak](https://pmc.ncbi.nlm.nih.gov/articles/PMC9751387/).
- **2025/2-T002 · BKA-867303 · Anatomi:** **Kısmi inceleme / uzman onayı bekliyor**. CC kopması şiddetli AC yaralanmasında olabilir. El üzerine düşme mekanizması tek başına trapezoid önceliğini göstermez; bu kanıtsız vurgu web Extra’sından çıkarıldı. Asıl katalog değişmedi. [Kaynak](https://www.orthoinfo.org/bodypart/shoulder/shoulder-separation/). [Kaynak](https://www.wsh.nhs.uk/CMS-Documents/Patient-leaflets/Physiotherapy/6855-1-Acromioclavicular-joint-ACJ-stabilisation-physiotherapy-advice.docx.pdf). [Kaynak](https://pubmed.ncbi.nlm.nih.gov/11568197/).
- **2026/1-T001 · BKA-223238 · Anatomi:** **Kısmi inceleme / uzman onayı bekliyor**. Medial longitudinal arkın dinamik desteği birincil kadavra çalışmasıyla desteklenir. Evrensel “en önemli kas” sıralaması kanıtlanmadı; web başlığı “önemli bir kas” oldu. [Kaynak](https://pubmed.ncbi.nlm.nih.gov/22749639/). [Kaynak](https://pubmed.ncbi.nlm.nih.gov/34955405/).
- **2026/1-T004 · BKA-248301 · Anatomi:** **Kısmi inceleme / uzman onayı bekliyor**. MAL/çölyak bası ilişkisi birincil anjiyografi çalışmasıyla desteklenir; asemptomatik bası da mümkündür, tek başına sendrom tanısı değildir. [Kaynak](https://pubmed.ncbi.nlm.nih.gov/20658331/).
- **2026/2-T016 · BKA-173708 · Fizyoloji-Histoloji-Embriyoloji:** **Kısmi inceleme / uzman onayı bekliyor**. Birincil IF/immunoEM çalışması hemidesmozom ilişkisini; EADV tanı bölümü lineer IgG/C3 paternini destekler. Boyanma tek başına BP tanısı değildir. [Kaynak](https://pubmed.ncbi.nlm.nih.gov/2645368/). [Kaynak](https://onlinelibrary.wiley.com/doi/full/10.1111/jdv.18220).
- **2026/2-T025 · BKA-551042 · Fizyoloji-Histoloji-Embriyoloji:** **Kısmi inceleme / uzman onayı bekliyor**. Normal inspiryumda P2 gecikmesi ve S2 çiftleşmesinin genişlemesi desteklenir. Web Extra’sına pulmoner empedans/venöz dönüş etkileşimi eklendi; yalnız venöz hacim açıklaması genişletildi. [Kaynak](https://www.ncbi.nlm.nih.gov/sites/books/NBK341/?report=reader).
- **2026/1-T028 · BKA-308351 · Fizyoloji-Histoloji-Embriyoloji:** **Kısmi inceleme / uzman onayı bekliyor**. 8ηL/(πr⁴) formülü ve simgeler OpenStax ile karşılaştırıldı. Webde kaybolan üs r⁴ olarak düzeltildi; laminer ideal model koşulu eklendi. [Kaynak](https://openstax.org/books/college-physics-2e/pages/12-4-viscosity-and-laminar-flow-poiseuilles-law).
- **2026/1-T019 · BKA-477330 · Fizyoloji-Histoloji-Embriyoloji:** **Webden çıkarıldı**. Reaktif oksijen ürünleri sitokin değildir; karışık aktivatör listesinin sınıflaması düzeltilmeli. Kaynak eşleştirmesi tamamlanmadı; doğrulandı işareti yok.
- **2026/2-T033 · BKA-912037 · Biyokimya:** **Kısmi inceleme / uzman onayı bekliyor**. Üç ürün/yol önermesi karşılaştırıldı; sitozin eşlemesi nükleozit basamakları üzerinden açıklanır. Web Extra çok basamaklı yolu belirtir. [Kaynak](https://reactome.org/content/detail/R-HSA-73621). [Kaynak](https://reactome.org/content/detail/R-HSA-73608).
- **2026/2-T041 · BKA-919272 · Biyokimya:** **Kısmi inceleme / uzman onayı bekliyor**. Dört önerme ayrıldı. XLAS’ta boyanma kaybı ve kadınlarda mozaik boyanma mutlak değildir; web metni seçilmiş olgu ve test koşullarıyla düzeltildi. [Kaynak](https://www.ncbi.nlm.nih.gov/sites/books/NBK1207/).
- **2025/2-T040 · BKA-680362 · Biyokimya:** **Webden çıkarıldı**. Ön yüzde AFP eşiği tanıya yeterliymiş gibi; kaynak ve Extra ile uyumsuz. Kalsitonin kısmı ayrıca onaylanmadı. [Kaynak](https://doi.org/10.1097/hep.0000000000000466).
- **2025/1-T032 · BKA-428084 · Biyokimya:** **Kısmi inceleme / uzman onayı bekliyor**. Üç önerme karşılaştırıldı. Yaklaşık yarı oranı test yöntemine bağlıdır; negatif sistemik test lokal IgE’yi dışlamaz. Webde tip IV eşitlemesi ve kesin yarı ifadesi kaldırıldı. [Kaynak](https://pmc.ncbi.nlm.nih.gov/articles/PMC10300397/). [Kaynak](https://pubmed.ncbi.nlm.nih.gov/11972484/). [Kaynak](https://pubmed.ncbi.nlm.nih.gov/35848379/).
- **2026/2-T050 · BKA-319660 · Mikrobiyoloji:** **Kısmi inceleme / uzman onayı bekliyor**. Üç laboratuvar özelliği kaynaklarıyla karşılaştırıldı; suş/test koşulları ve doğrulama sınırı web Extra’ya eklendi. [Kaynak](https://iris.who.int/bitstream/10665/42696/1/9241545453.pdf). [Kaynak](https://www.fda.gov/media/183342/download). [Kaynak](https://journals.asm.org/doi/epdf/10.1128/jcm.12.4.617-619.1980).
- **2026/2-T056 · BKA-097210 · Mikrobiyoloji:** **Kısmi inceleme / uzman onayı bekliyor**. Altı ailenin genom polaritesi ICTV aile bölümleriyle ayrı ayrı karşılaştırıldı; liste eksiksiz bütün pozitif RNA aileleri listesi değildir. Retrovirüslerde ayrı ters transkripsiyon stratejisi desteklenir; VI numarasının tarihsel kaynağı ayrıca incelenmeli. [Kaynak](https://ictv.global/report/chapter/picornaviridae/picornaviridae). [Kaynak](https://ictv.global/report/chapter/caliciviridae/caliciviridae). [Kaynak](https://ictv.global/report/chapter/flaviviridae/flaviviridae). [Kaynak](https://ictv.global/report/chapter/togaviridae/togaviridae). [Kaynak](https://ictv.global/report/chapter/coronaviridae/coronaviridae). [Kaynak](https://ictv.global/report/chapter/retroviridae/retroviridae). [Kaynak](https://ictv.global/report/genome).
- **2025/2-T056 · BKA-383853 · Mikrobiyoloji:** **Webden çıkarıldı**. Favipiravir ve plekonaril ön yüzde tedavi seçeneği gibi; Extra onay/etkinlik sınırını değiştiriyor. Kaynak eşleştirmesi tamamlanmadı; doğrulandı işareti yok.
- **2024/2-T054 · BKA-517177 · Mikrobiyoloji:** **Kısmi inceleme / uzman onayı bekliyor**. Dört önerme ayrıldı; ilk seçenek oral tedavi erişkin/endikasyon/alerji koşuluyla yazıldı. Her ısırıkta otomatik profilaksi yoktur; etken listesi kapsamlı değildir. [Kaynak](https://www.nice.org.uk/guidance/ng184/chapter/Recommendations). [Kaynak](https://www.idsociety.org/practice-guideline/skin-and-soft-tissue-infections/).
- **2026/2-T067 · BKA-032901 · Patoloji:** **Kısmi inceleme / uzman onayı bekliyor**. Üç eşleme desteklenir; liste WHO’nun bütün grubunu kapsamaz. Web başlığı “örnekler” oldu, ek başlıklar Extra’da açıklandı. [Kaynak](https://whobluebooks.iarc.who.int/structures/urinary-and-male-genital-tumours/).
- **2024/2-T068 · BKA-301595 · Patoloji:** **Kısmi inceleme / uzman onayı bekliyor**. Yedi puan bileşeni ve üç karar önermesi ayrıldı. Cerrahi/immobilizasyon ve kanser kapsamı eklendi; >4 “yüksek risk” etiketi kaldırıldı, görüntüleme istisnaları belirtildi. [Kaynak](https://www.nice.org.uk/guidance/ng158/chapter/Recommendations).
- **2024/1-T065 · BKA-096954 · Patoloji:** **Kısmi inceleme / uzman onayı bekliyor**. Antikor eşlemeleri tarihsel bağlamda desteklenir. Erişkinde serolojik alt tipleme EASL 2025’te önerilmez; webde tarihsel olduğu ve tek antikorla tanı konmayacağı yazıldı. [Kaynak](https://easlcampus.eu/sites/default/files/2025-05/EASL_CPGs_on_the_management_of_AIH.pdf).
- **2026/2-T079 · BKA-175223 · Patoloji:** **Kısmi inceleme / uzman onayı bekliyor**. SCC/hiperkalsemi ilişkisi birincil olgu özetiyle desteklenir. Fibrosarkom/hipoglisemi kaydının yalnız başlık ve bibliyografyası okundu; tam ilişki doğrulaması tamamlanmadı. [Kaynak](https://pubmed.ncbi.nlm.nih.gov/13493728/). [Kaynak](https://pubmed.ncbi.nlm.nih.gov/1935311/).
- **2026/2-T094 · BKA-706413 · Farmakoloji:** **Kısmi inceleme / uzman onayı bekliyor**. Üç ilaç/sınıf eşlemesi etiketlerle dar kapsamda karşılaştırıldı. Liste webde örnekler olarak yazılır; duyarlılık, polimiksin B Proteus istisnası ve gentamisinin Gram pozitif aktivitesi açıklanır. Bütün sınıf üyeleri/etkenler yeniden onaylanmadı. [Kaynak](https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=c6cf7e13-a04e-47e2-9cec-44a278ee6bec). [Kaynak](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b56f18c0-ef5e-4ed9-a5af-f79f3cd189b6). [Kaynak](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5113bfad-42ca-4bb8-9343-0b08c6cd03f0).
- **2026/2-T091 · BKA-051160 · Farmakoloji:** **Webden çıkarıldı**. ACR 2020 Tablo 8 uygun endikasyonlu düşük doz aspirini bırakmaya koşullu olarak karşıdır. Ön yüzdeki genel “önerilmez” ifadesi kapsam gerektirir; diğer üç ilacın bütün iddiaları bu kayıtla onaylanmaz. [Kaynak](https://acrjournals.onlinelibrary.wiley.com/doi/10.1002/acr.24180).
- **2026/2-T090 · BKA-815433 · Farmakoloji:** **Kısmi inceleme / uzman onayı bekliyor**. İlaçlar ve hedefleri FDA/DailyMed etiketleriyle ayrıldı. Apremilastın IL-23 üretimini baskılaması birincil preklinik çalışmada desteklenir; seçici IL-23 antagonisti anlamına gelmez. Hasta seçimi/yerel ruhsat genellenmez. [Kaynak](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/761044s020lbl.pdf). [Kaynak](https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/125521s032lbl.pdf). [Kaynak](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/125504s099lbl.pdf). [Kaynak](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/761032s020lbl.pdf). [Kaynak](https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/761151s010lbl.pdf). [Kaynak](https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/205437s016lbl.pdf). [Kaynak](https://pubmed.ncbi.nlm.nih.gov/20050849/). [Kaynak](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=26756ac7-a80c-49db-97bb-351f76ad8a71).
- **2026/1-T095 · BKA-396027 · Farmakoloji:** **Kısmi inceleme / uzman onayı bekliyor**. Vemurafenib/dabrafenib kimlikleri ve enkorafenibin 27 Haziran 2018 FDA onayı desteklenir. Web başlığı “inhibitörlerine örnekler” olarak düzeltildi; katalogdaki (2) toplamı genel sınıf sayısı olarak hâlâ eksiktir. [Kaynak](https://www.accessdata.fda.gov/drugsatfda_docs/nda/2011/202429Orig1s000Lbl.pdf). [Kaynak](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/217514Orig1s011lbl.pdf). [Kaynak](https://www.accessdata.fda.gov/drugsatfda_docs/nda/2018/210496Orig1s000Approv.pdf).
- **2026/2-K004 · BKA-745353 · Dahiliye:** **Kısmi inceleme / uzman onayı bekliyor**. TB riski CDC ile desteklenir. Fungal süperenfeksiyon için OSHA özellikle akut/hızlanmış silikozisi belirtir; web açıklaması bu kapsama alındı. Bütün mantar türlerinde nicel sıklık artışı iddiası verilmez. [Kaynak](https://www.cdc.gov/niosh/silica/symptoms/). [Kaynak](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1053AppB).
- **2026/1-K017 · BKA-341804 · Dahiliye:** **Webden çıkarıldı**. Fetal B19 ile kardiyak blok genellemesi için yeterli dar kanıt gösterilemedi. Kaynak eşleştirmesi tamamlanmadı; doğrulandı işareti yok.
- **2026/1-K007 · BKA-711079 · Dahiliye:** **Webden çıkarıldı**. Birincil 74 olguluk seride Doppler yapılan 69 hastanın tümünde TR; pulmoner değerlendirilen 47 hastada %53 darlık. Genel cerrahiye ayrı “en sık” yanıtı desteklenmedi; paydalar farklıdır. [Kaynak](https://pubmed.ncbi.nlm.nih.gov/7681733/).
- **2025/2-K019 · BKA-590624 · Dahiliye:** **Kısmi inceleme / uzman onayı bekliyor**. AAO altitudinal defekt, GCA ve HT/DM ilişkilerini destekler. SLE/AION için birincil nadir olgu bulundu; bütün SLE olgularını arteritik tipe genellemek doğrulanmadı. [Kaynak](https://www.aao.org/Assets/6e2a5d1d-682e-4a10-84cd-6aa891befd03/638994942281830000/december-2025-ophthalmic-pearls-pdf). [Kaynak](https://pubmed.ncbi.nlm.nih.gov/37558521/).
- **2026/2-K037 · BKA-859586 · Pediatri:** **Kısmi inceleme / uzman onayı bekliyor**. Beş önerme ayrıldı. Tonsil/lenfoid doku azlığı ve düşük B hücre sayısı desteklenir; tek başına kesin tanı ve mutlak LAP/splenomegali yokluğu genellenemez. Web metni bu kapsamla düzeltildi. [Kaynak](https://www.ncbi.nlm.nih.gov/sites/books/NBK1453/). [Kaynak](https://www.ncbi.nlm.nih.gov/sites/books/NBK549865/?report=reader).
- **2026/2-K036 · BKA-960615 · Pediatri:** **Webden çıkarıldı**. Prematürede CMV riski bireysel değerlendirilir; mutlak kontrendikasyon ifadesi uygun değil. [Kaynak](https://www.cdc.gov/cytomegalovirus/hcp/clinical-overview/index.html).
- **2026/2-K057 · BKA-124347 · Pediatri:** **Webden çıkarıldı**. Yenidoğan bağlamı ve sendrom listesi uzman kontrolü gerektiriyor. Kaynak eşleştirmesi tamamlanmadı; doğrulandı işareti yok.
- **2026/2-K043 · BKA-414234 · Pediatri:** **Webden çıkarıldı**. Yaş tek başına VariZIG endikasyonu değildir; yüksek risk koşulları ve 10 günlük pencere gerekir. [Kaynak](https://www.cdc.gov/chickenpox/hcp/clinical-guidance/).
- **2026/2-K075 · BKA-395749 · Genel Cerrahi:** **Kısmi inceleme / uzman onayı bekliyor**. Halkalanma olasılık ipucudur; PPI yanıtsızlığı zorunlu değildir. ACG 2025 belirti, biyopsi ve alternatif neden değerlendirmesini ister. Web örneği bu koşullarla düzeltildi; katalog değişmedi. [Kaynak](https://gi.org/wp-content/uploads/2024/12/EOE-highlights.pdf). [Kaynak](https://gi.org/journals-publications/ebgi/eluri_feb2025/). [Kaynak](https://pmc.ncbi.nlm.nih.gov/articles/PMC4972850/).
- **2026/2-K080 · BKA-414754 · Genel Cerrahi:** **Kısmi inceleme / uzman onayı bekliyor**. ESGE 2020 Tablo 3: kadın/pankreatik enjeksiyon kesin, genç yaş/genişlememiş ekstrahepatik kanal olası faktörlerdir. NSAİİ kontrendikasyonu ve seçilmiş yüksek riskli stent kapsamı webde açıklandı. ASGE 2026 adverse-events belgesi bulundu; tam metni 403 olduğundan içeriği onaylanmadı. [Kaynak](https://www.esge.com/assets/downloads/pdfs/guidelines/2019_a_1075_4080.pdf).
- **2026/1-K065 · BKA-776742 · Genel Cerrahi:** **Webden çıkarıldı**. ABA eşiği ≥%10; bölgeye ilişkin ölçüt derin parsiyel/tam kat ayrımı içerir. Ön yüzde >%10 ve tüm derinlikler sorunlu. [Kaynak](https://www.ameriburn.org/burn-care-team/resources/guidelines-for-burn-patient-referral).
- **2024/2-K072 · BKA-411919 · Genel Cerrahi:** **Kısmi inceleme / uzman onayı bekliyor**. Asıcı ligaman adı anatomi kaynağıyla; yaralanma yeri AHNS 2018 §2.2.1 ile desteklenir. En sık ifadesi tiroit/paratiroit cerrahisi kapsamındadır; bütün RLN hasar nedenlerine genellenmez. [Kaynak](https://openbooks.uct.ac.za/uct/catalog/download/1/1/36?inline=1). [Kaynak](https://onlinelibrary.wiley.com/doi/10.1002/hed.24928).
- **2026/2-K083 · BKA-937273 · Küçük Stajlar:** **Kısmi inceleme / uzman onayı bekliyor**. Sistemik arter beslenmesi ve normal hava yoluyla bağlantısızlık desteklenir. Her zaman doğrudan aorta ve zorunlu enfeksiyon genellemeleri webde daraltıldı. İntralobar/ekstralobar ve belirtisiz olgu ayrımı eklendi; katalog değişmedi. [Kaynak](https://www.ncbi.nlm.nih.gov/sites/books/NBK532314/).
- **2026/1-K030 · BKA-895124 · Küçük Stajlar:** **Kısmi inceleme / uzman onayı bekliyor**. Dört tanım/yöntem önermesi WHO ile karşılaştırıldı; aynı dönem, 42 gün/neden sınırı ve ratio–rate payda farkı desteklenir. [Kaynak](https://www.who.int/data/gho/data/indicators/indicator-details/GHO/maternal-mortality-ratio-(per-100-000-live-births)). [Kaynak](https://pmnch.who.int/docs/librariesprovider9/meeting-reports/mm-report-update.pdf?download=true).
- **2026/1-K032 · BKA-690157 · Küçük Stajlar:** **Kısmi inceleme / uzman onayı bekliyor**. Dört önerme ASRA’nın yayımladığı 2020 v1.1 PDF’siyle karşılaştırıldı. Erken %20 lipid ve eşlik eden LAST yönetimi desteklenir; tek satır bütün algoritma değildir. [Kaynak](https://asra.com/docs/default-source/guidelines-articles/local-anesthetic-systemic-toxicity-rgb.pdf?sfvrsn=33b348e_2).
- **2026/1-K035 · BKA-300437 · Küçük Stajlar:** **Kısmi inceleme / uzman onayı bekliyor**. RCC/metastazsız karaciğer bozukluğu, ALP/PT ve hepatosplenomegali özgün olgu kayıtlarıyla karşılaştırıldı; zorunlu bulgular diye sunulmaz. Nefrektomi sonrası düzelme koşullu yazıldı. 2025 corrigendum yalnız kimliğiyle kaydedildi; tam içeriği okunmadı ve klinik kanıt sayılmaz. [Kaynak](https://pubmed.ncbi.nlm.nih.gov/1265934/). [Kaynak](https://pmc.ncbi.nlm.nih.gov/articles/PMC1924715/). [Kaynak](https://pubmed.ncbi.nlm.nih.gov/41068011/).
- **2026/2-K095 · BKA-047662 · Kadın Doğum:** **Kısmi inceleme / uzman onayı bekliyor**. 3510, Connolly 2013 canlı gebelik modelinin %99 eşiğidir; Park 2023 başka eşik bulur. Yer/klinik durum tek hCG ile belirlenmez. Önceki Journal Club bağlantısı asıl araştırma değildir; doğrudan PubMed kaydı eklendi. Webde değişken eşik ve belirtilerle acil değerlendirme kapsamı açıklandı. Katalogdaki klasik 1500–2000 satırı ayrıca tarihsel bağlamda duruyor; burada bu aralığın tam kaynak doğrulaması verilmedi. [Kaynak](https://pubmed.ncbi.nlm.nih.gov/23262929/). [Kaynak](https://pubmed.ncbi.nlm.nih.gov/37563479/). [Kaynak](https://www.nice.org.uk/guidance/NG126/chapter/diagnosis-of-viable-intrauterine-pregnancy-and-of-tubal-ectopic-pregnancy).
- **2026/1-K094 · BKA-400145 · Kadın Doğum:** **Kısmi inceleme / uzman onayı bekliyor**. FIGO 2018 kategorileri ve N ad değişikliği karşılaştırıldı. Corrigendum yalnız Şekil 1 sıklık/düzenlilik değerlerini düzeltir; kategori listesini değiştirmez. Webde üreme çağı/gebelik dışı kapsamı ve birlikte kategori olasılığı eklendi. [Kaynak](https://obgyn.onlinelibrary.wiley.com/doi/full/10.1002/ijgo.12666). [Kaynak](https://obgyn.onlinelibrary.wiley.com/doi/10.1002/ijgo.12709).
- **2025/2-K097 · BKA-700448 · Kadın Doğum:** **Kısmi inceleme / uzman onayı bekliyor**. Kabergolin primer medikal seçenek olarak desteklenir; seçilmiş hastada cerrahi de ilk seçenek olabilir. Web başlığı “tercih edilen medikal tedavi” olarak daraltıldı. [Kaynak](https://www.nature.com/articles/s41574-023-00886-5). [Kaynak](https://www.nature.com/articles/s41574-023-00916-2.pdf).
- **2025/2-K093 · BKA-200280 · Kadın Doğum:** **Webden çıkarıldı**. ACOG 2026 kamuya indekslenmiş önerisinde danışmanlık ve tanısal testi kabul/ret hakkı var; otomatik amniyosentez zorunluluğu desteklenmez. Tam sayfa 402 döndü; hafta/belirteçler henüz bütünüyle kontrol edilmedi. [Kaynak](https://www.acog.org/clinical/clinical-guidance/practice-advisory/articles/2026/01/screening-for-fetal-chromosomal-abnormalities).

<!-- medical-atomic:start -->
## Önerme bazında tıbbi kaynak karşılaştırması

156 ayrı önerme, 41 kart, 86 kaynak kaydı. 91 belirtilen kapsamda destekli; 47 koşul/kapsam gerekiyor; 12 genelleme kaynakla çelişiyor; 6 tam iddia için kanıt yetersiz.

Her önerme, karar, kapsam ve kaynak bağlantısı [ayrı tıbbi raporda](docs/claims/medical-claims.md). [Özgün karar/hash kayıtları](docs/claims/medical-atomic.jsonl), [kaynak kimliği ve erişim düzeyi](docs/claims/medical-sources.jsonl). Bu kararlar bütün kartı, kataloğu veya bağımsız hekim onayını temsil etmez.

<!-- medical-atomic:end -->

## Referans hesabının sınavlara dağılımı

Ana sayfa pazarlama özeti yıl belirtmeden **“%96’ya varan konu kapsamı”** der. Bu, altı sınav içindeki en yüksek tek sınav sonucudur: 2026/2 için 192/200. Genel ortalama (%92,7), çözüm desteği (%43,6) veya öğrenci başarısı değildir. Başlık ve açıklamada AI destekli ön değerlendirme olduğu belirtilir; ayrıntılı referans sayfası dönemleri, analiz sürümünü ve 76/200 sınav öncesi–82/200 analiz ayrımını korur.

Her satır kaynak JSON’dan yeniden sayılan tarihsel analizdir. ÖSYM’nin bütün soru metinlerinin bu tur yeniden okunduğu veya hekim tarafından eşleştirildiği iddia edilmez.

- **2026/2:** 200 kayıt; 51 doğrudan + 31 dolaylı = 82 destek; konu kapsamı 192. [Kaynak](website/src/data/generated/references-summary.json).
- **2026/1:** 200 kayıt; 61 doğrudan + 29 dolaylı = 90 destek; konu kapsamı 189. [Kaynak](website/src/data/generated/references-summary.json).
- **2025/2:** 198 kayıt; 58 doğrudan + 33 dolaylı = 91 destek; konu kapsamı 180. [Kaynak](website/src/data/generated/references-summary.json).
- **2025/1:** 200 kayıt; 57 doğrudan + 34 dolaylı = 91 destek; konu kapsamı 182. [Kaynak](website/src/data/generated/references-summary.json).
- **2024/2:** 199 kayıt; 59 doğrudan + 33 dolaylı = 92 destek; konu kapsamı 181. [Kaynak](website/src/data/generated/references-summary.json).
- **2024/1:** 198 kayıt; 47 doğrudan + 28 dolaylı = 75 destek; konu kapsamı 184. [Kaynak](website/src/data/generated/references-summary.json).

## Ders sayıları

Bunlar güncel APKG/manifest sayımlarıdır; referans analiziyle farklı sürümde olabilir.

- **Pediatri:** 1506 kart, 1169 not, 15 konu alt destesi. [Kaynak](website/src/data/generated/catalog.json).
- **Dahiliye:** 1183 kart, 995 not, 8 konu alt destesi. [Kaynak](website/src/data/generated/catalog.json).
- **Farmakoloji:** 827 kart, 669 not, 9 konu alt destesi. [Kaynak](website/src/data/generated/catalog.json).
- **Deneme ve Soru:** 806 kart, 745 not, 4 konu alt destesi. [Kaynak](website/src/data/generated/catalog.json).
- **Kadın Doğum:** 755 kart, 524 not, 7 konu alt destesi. [Kaynak](website/src/data/generated/catalog.json).
- **Genel Cerrahi:** 742 kart, 564 not, 9 konu alt destesi. [Kaynak](website/src/data/generated/catalog.json).
- **Mikrobiyoloji:** 730 kart, 587 not, 6 konu alt destesi. [Kaynak](website/src/data/generated/catalog.json).
- **Patoloji:** 724 kart, 609 not, 10 konu alt destesi. [Kaynak](website/src/data/generated/catalog.json).
- **Küçük Stajlar:** 626 kart, 484 not, 15 konu alt destesi. [Kaynak](website/src/data/generated/catalog.json).
- **Biyokimya:** 602 kart, 484 not, 5 konu alt destesi. [Kaynak](website/src/data/generated/catalog.json).
- **FHE:** 597 kart, 510 not, 10 konu alt destesi. [Kaynak](website/src/data/generated/catalog.json).
- **Anatomi:** 477 kart, 381 not, 8 konu alt destesi. [Kaynak](website/src/data/generated/catalog.json).

## Sayfa sayfa kontrol izi

Aşağıdaki bütün sayfalar metin/metadata envanterine alındı. “Envantere alındı” içindeki her paragrafın ayrı semantik onaylandığı anlamına gelmez. Ürün özellikleri için ilgili rehber + uyumluluk matrisi + test kanıtı; tıbbi ifadeler için ayrı kaynak/uzman değerlendirmesi gerekir.

- [/404.html](https://tusankim.vercel.app/404.html): 5 metin/metadata adayı. [Kaynak haritası](website/src/data/pages.ts).
- [/calisma-plani/](https://tusankim.vercel.app/calisma-plani/): 220 metin/metadata adayı. [Kaynak haritası](website/src/data/pages.ts).
- [/destek/](https://tusankim.vercel.app/destek/): 27 metin/metadata adayı. [Kaynak haritası](website/src/data/pages.ts).
- [/gizlilik/](https://tusankim.vercel.app/gizlilik/): 40 metin/metadata adayı. [Kaynak haritası](website/src/data/pages.ts).
- [/](https://tusankim.vercel.app/): 208 metin/metadata adayı. [Kaynak haritası](website/src/data/pages.ts).
- [/kart-denemesi/](https://tusankim.vercel.app/kart-denemesi/): 76 metin/metadata adayı. [Kaynak haritası](website/src/data/pages.ts).
- [/kullanim-kosullari/](https://tusankim.vercel.app/kullanim-kosullari/): 32 metin/metadata adayı. [Kaynak haritası](website/src/data/pages.ts).
- [/kurucu/](https://tusankim.vercel.app/kurucu/): 33 metin/metadata adayı. [Kaynak haritası](website/src/data/pages.ts).
- [/puan-hesapla/](https://tusankim.vercel.app/puan-hesapla/): 42 metin/metadata adayı. [Kaynak haritası](website/src/data/pages.ts).
- [/referanslar/](https://tusankim.vercel.app/referanslar/): 174 metin/metadata adayı. [Kaynak haritası](website/src/data/pages.ts).
- [/sss/](https://tusankim.vercel.app/sss/): 73 metin/metadata adayı. [Kaynak haritası](website/src/data/pages.ts).
- [/tus-calisma-rehberi/](https://tusankim.vercel.app/tus-calisma-rehberi/): 431 metin/metadata adayı. [Kaynak haritası](website/src/data/pages.ts).
- [/yardim/anki-ile-kullanma/](https://tusankim.vercel.app/yardim/anki-ile-kullanma/): 129 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/19-using-with-anki.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/ayarlar/](https://tusankim.vercel.app/yardim/ayarlar/): 282 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/16-settings.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/calisma-ekrani/](https://tusankim.vercel.app/yardim/calisma-ekrani/): 250 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/05-studying.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/deste-secenekleri/](https://tusankim.vercel.app/yardim/deste-secenekleri/): 223 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/06-deck-options.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/desteler/](https://tusankim.vercel.app/yardim/desteler/): 212 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/04-decks.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/filtrelenmis-deste/](https://tusankim.vercel.app/yardim/filtrelenmis-deste/): 188 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/11-filtered-decks.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/fsrs/](https://tusankim.vercel.app/yardim/fsrs/): 110 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/07-fsrs.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/hizli-baslangic/](https://tusankim.vercel.app/yardim/hizli-baslangic/): 87 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/03-quick-start.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/ice-disa-aktarma/](https://tusankim.vercel.app/yardim/ice-disa-aktarma/): 230 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/14-import-export.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/](https://tusankim.vercel.app/yardim/): 83 metin/metadata adayı. [Kaynak haritası](website/src/data/pages.ts).
- [/yardim/istatistikler/](https://tusankim.vercel.app/yardim/istatistikler/): 180 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/12-statistics.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/kart-ekleme/](https://tusankim.vercel.app/yardim/kart-ekleme/): 127 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/08-adding-and-editing.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/kartlarim-ve-arama/](https://tusankim.vercel.app/yardim/kartlarim-ve-arama/): 390 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/10-browser-and-search.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/kisayollar/](https://tusankim.vercel.app/yardim/kisayollar/): 144 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/18-shortcuts-and-automation.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/kronometre/](https://tusankim.vercel.app/yardim/kronometre/): 136 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/13-stopwatch-and-calendar.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/not-turleri/](https://tusankim.vercel.app/yardim/not-turleri/): 146 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/09-note-types.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/sozluk/](https://tusankim.vercel.app/yardim/sozluk/): 399 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/21-glossary.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/sss/](https://tusankim.vercel.app/yardim/sss/): 117 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/20-faq.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/temel-kavramlar/](https://tusankim.vercel.app/yardim/temel-kavramlar/): 120 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/02-key-concepts.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/tus-kartlari/](https://tusankim.vercel.app/yardim/tus-kartlari/): 179 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/17-tus-card-pack.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/tusankim-nedir/](https://tusankim.vercel.app/yardim/tusankim-nedir/): 71 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/01-welcome.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).
- [/yardim/yedekler/](https://tusankim.vercel.app/yardim/yedekler/): 163 metin/metadata adayı. [Kaynak makale](docs/user-guide/tr/15-backups-and-maintenance.md) ve [uyumluluk matrisi](docs/ANKI_COMPATIBILITY.md).

## Proje belgelerinin kaynak haritası

[Her belgeye ayrı bağlantı ve inceleme durumu](docs/claims/project-document-map.md). Ayrıntılı paragraf, yapısal veri ve hash kayıtları [envanterde](docs/claims/README.md). Dosyanın listelenmesi içeriğinin doğrulandığı anlamına gelmez.

<!-- website-copy-reviewed:start -->
## SSS ve Hakkımızda: ayrı ifade kararları

İki JSON dosyasındaki 99 metin alanı ayrı kaydedildi; 164 iddia/beyan/öneri birimi 19 kanıt grubuna bağlandı. 93 kod ve odaklı test kapsamı; 8 belirli sürüm sayımı; 21 tarihsel ön değerlendirme kaydı; 14 yayıncı beyanı; 24 öneri veya yönlendirme; 4 operasyonel kanıt eksik.

[Her ifade ve kanıt bağlantısı](docs/claims/website-copy-claims.md), [özgün alanlar, kararlar ve hash’ler](docs/claims/website-copy-reviewed.jsonl), [kaynak konumu/kapsamı](docs/claims/website-copy-evidence.jsonl). 3 alanın düzeltme öncesi metni [ayrı yakalamada](docs/claims/website-copy-before-faq-review.json). Bu iki dosyanın alan kapsamı bütün web içeriğinin doğruluk onayı değildir. Destek e-postası ve iş birliği kanallarında teslim/yanıt kanıtı açık kalır.

<!-- website-copy-reviewed:end -->

<!-- project-reviewed:start -->
## Proje belgelerinde ayrıca incelenen iddialar

7 ayrı karar. Özgün ve düzeltilmiş ifadeler, dosya hash’leri ve kanıt kapsamı [makine kaydında](docs/claims/project-reviewed.jsonl). Kaynak kodunda bulunma veya bir testin geçmesi bütün cihazlarda çalıştığını kanıtlamaz.

- **PROJ-README-01 — README.md: Koşul/kapsam gerekiyor.** Önce: “It schedules reviews the way Anki does, reads and writes Anki packages, and keeps the whole collection on the device.” Sonra: “It implements an Anki-compatible scheduling and package subset, described in the [compatibility matrix](docs/ANKI_COMPATIBILITY.md), and keeps the collection on the device.” Genel davranış eşitliği yerine testli alt küme ve bilinen farklar belirtilir. Kanıt: [docs/ANKI_COMPATIBILITY.md](docs/ANKI_COMPATIBILITY.md); [docs/ANKI_COMPATIBILITY_NOTES.md](docs/ANKI_COMPATIBILITY_NOTES.md).  Kapsam: Kaynak kodu ve belgelerle karşılaştırma; uzaktaki deploy, fiziksel iPhone veya bütün ağ trafiği için onay değildir.

- **PROJ-README-02 — README.md: Kodla çelişen genelleme düzeltildi.** Önce: “There is no account and no server, and it works fully offline.” Sonra: “Local study works without an account or network connection; the browser needs an initial online load. Optional accounts are available in builds configured with an account server; they do not synchronize the collection. See [account setup and boundaries](docs/HESAP_GIRIS.md).” Hesap/sunucu uygulaması var; sunucu adresi olmayan release build hesapları gizler. Kanıt: [lib/accountConfig.ts](lib/accountConfig.ts); [lib/accountConfig.test.ts](lib/accountConfig.test.ts); [lib/accountApi.ts](lib/accountApi.ts); [contexts/AccountContext.tsx](contexts/AccountContext.tsx); [docs/HESAP_GIRIS.md](docs/HESAP_GIRIS.md).  Kapsam: Kaynak kodu ve belgelerle karşılaştırma; uzaktaki deploy, fiziksel iPhone veya bütün ağ trafiği için onay değildir.

- **PROJ-README-03 — README.md: Yayımlama kapsamı daraltıldı.** Önce: “Both are built from `master` on every push.” Sonra: “The repository’s Vercel build configuration assembles both into one deployment; automatic publication depends on the hosting project’s Git integration.” Yerel Vercel build/assembly ayarı görüldü; uzak Git integration ayarı ve her push sonucu doğrulanmadı. Kanıt: [vercel.json](vercel.json); [scripts/assemble-vercel.mjs](scripts/assemble-vercel.mjs); [.github/workflows/ci.yml](.github/workflows/ci.yml).  Kapsam: Kaynak kodu ve belgelerle karşılaştırma; uzaktaki deploy, fiziksel iPhone veya bütün ağ trafiği için onay değildir.

- **PROJ-README-04 — README.md: Koşul/kapsam gerekiyor.** Önce: “leeches, sibling burying, daily limits and learn-ahead” Sonra: “leeches, sibling burying, daily review limits and learn-ahead; new cards have no daily quota” Review limitleri var; günlük yeni kart limiti yalnız içe/dışa aktarma metadata’sı olarak tutulur. Kanıt: [docs/ANKI_COMPATIBILITY_NOTES.md](docs/ANKI_COMPATIBILITY_NOTES.md); [lib/studyQueue.dailyLimits.test.ts](lib/studyQueue.dailyLimits.test.ts); [lib/deckOptionsRules.ts](lib/deckOptionsRules.ts).  Kapsam: Kaynak kodu ve belgelerle karşılaştırma; uzaktaki deploy, fiziksel iPhone veya bütün ağ trafiği için onay değildir.

- **PROJ-README-05 — README.md: Koşul/kapsam gerekiyor.** Önce: “Anki's classic scheduler or FSRS-6, all thirteen review orders, filtered decks and Custom Study” Sonra: “Anki's classic scheduler or FSRS-6, review ordering (13 choices with FSRS, 11 with classic scheduling), filtered decks and Custom Study” İki hatırlanabilirlik sırası yalnız FSRS açıkken listelenir. Kanıt: [lib/deckOptionsRules.ts](lib/deckOptionsRules.ts); [lib/deckOptionsRules.test.ts](lib/deckOptionsRules.test.ts).  Kapsam: Kaynak kodu ve belgelerle karşılaştırma; uzaktaki deploy, fiziksel iPhone veya bütün ağ trafiği için onay değildir.

- **PROJ-README-06 — README.md: Yapılandırma doğrulandı; cihaz sonucu açık.** Önce: “The collection is encrypted at rest with `NSFileProtectionComplete`.” Sonra: “The iPhone project requests `NSFileProtectionComplete` as its default file protection. Verification on a passcode-protected release device is listed in the [iOS checklist](docs/IOS_RELEASE_CHECKLIST.md).” Entitlement kodda var; her gerçek dosyanın koruma sınıfı ve kilitli cihazdaki sonuç bu denetimde ölçülmedi. Kanıt: [app.json](app.json); [ios/TusAnkiM/TusAnkiM.entitlements](ios/TusAnkiM/TusAnkiM.entitlements); [scripts/verify-ios-readiness.mjs](scripts/verify-ios-readiness.mjs); [docs/IOS_RELEASE_CHECKLIST.md](docs/IOS_RELEASE_CHECKLIST.md). [Dış kaynak](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.default-data-protection). [Dış kaynak](https://developer.apple.com/documentation/uikit/encrypting-your-app-s-files). Kapsam: Kaynak kodu ve belgelerle karşılaştırma; uzaktaki deploy, fiziksel iPhone veya bütün ağ trafiği için onay değildir.

- **PROJ-README-07 — README.md: Kodla çelişen manifest beyanı düzeltildi.** Önce: “Study data stays on the device. There is no account, analytics or tracking, and the iOS privacy manifest declares no collected data; see the [privacy policy](docs/privacy.html).” Sonra: “Study data stays on the device. Optional accounts send account information to the configured account server; cards and study history are not synchronized. The iOS privacy manifest declares name, email address and user ID for app functionality, with tracking set to false; see the [privacy policy](docs/privacy.html) and [account boundaries](docs/HESAP_GIRIS.md).” Manifest üç hesap verisi türü bildirir; takip bayraklarının false olması bütün akışların bağımsız trafik denetimi değildir. Kanıt: [app.json](app.json); [lib/accountContract.ts](lib/accountContract.ts); [lib/accountApi.ts](lib/accountApi.ts); [docs/privacy.html](docs/privacy.html); [docs/HESAP_GIRIS.md](docs/HESAP_GIRIS.md).  Kapsam: Kaynak kodu ve belgelerle karşılaştırma; uzaktaki deploy, fiziksel iPhone veya bütün ağ trafiği için onay değildir.

<!-- project-reviewed:end -->

<!-- guide-reviewed:start -->
## Çalışma rehberinde ayrıca incelenen iddialar

28 ayrı karar: öğrenme araştırmaları, FSRS modeli, hedef hatırlama, çalışma önerileri ve katalog sayımı. [Önce/sonra ve her kanıt bağlantısı](docs/claims/guide-claims.md), [karar/hash kayıtları](docs/claims/guide-reviewed.jsonl), [dış kaynak erişimi](docs/claims/guide-sources.jsonl). Bu alt inceleme rehberin kalan bütün ifadelerini onaylamaz.

<!-- guide-reviewed:end -->

<!-- fsrs-help-reviewed:start -->
## FSRS yardım metninin ayrı incelemesi

118 paragraf/liste maddesi (59 Türkçe, 59 İngilizce) ayrı karara bağlandı. [Her metin ve kanıtı](docs/claims/fsrs-help-claims.md), [karar/hash kayıtları](docs/claims/fsrs-help-reviewed.jsonl), [ilişkili dosyalardaki önce/sonra düzeltmeleri](docs/claims/fsrs-help-corrections.jsonl). Birimler atomik önerme sayısı değildir. Kısa süreli zamanlama, optimizasyon kabulü, geçmiş hatırlama girdisi ve model/gerçek sonuç ayrımları düzeltildi.

<!-- fsrs-help-reviewed:end -->

<!-- start-help-reviewed:start -->
## Başlangıç rehberlerinin ayrı incelemesi

226 Türkçe/İngilizce paragraf, liste maddesi ve tablo satırı ayrı karara bağlandı. [Üç rehberin bütün birimleri](docs/claims/start-help-claims.md), [kanıtların erişim/kapsamı](docs/claims/start-help-evidence.md), [özgün/düzeltilmiş metin ve hash’ler](docs/claims/start-help-reviewed.jsonl). Çevrimdışı kullanım, hesap, dışa aktarım/yedek, kart durumları, iki düğmeli mod ve ilk açılış koşulları düzeltildi.

<!-- start-help-reviewed:end -->

<!-- decks-help-reviewed:start -->
## Desteler rehberinin ayrı incelemesi

242 Türkçe/İngilizce metin birimi, 19 kanıt grubu. Tam-yol yeniden adlandırma, `+` ad eki, biçimli açıklama, olmayan Yardım menüsü ve uygun kart sayımı düzeltildi. [Her metin ve önce/sonra kararı](docs/claims/decks-help-claims.md), [kaynaklar](docs/claims/decks-help-evidence.md).

<!-- decks-help-reviewed:end -->

## Açık kalan işler ve kanıt sınırları

- **Yardım metinleri:** 01/02/03/04/07 makalelerinin toplam 586 Türkçe/İngilizce metin birimi ayrı incelendi. Kalan 16 Türkçe rehberin, İngilizce karşılıklarının ve uygulama içi içerik planlarının bütün önermeleri henüz ayrı kararla kapanmadı. Sözlükte yalnız FSRS, Yeni, Review ve Buried satırları düzeltildi; bütün sözlük onaylanmadı. İngilizce `web_path` ve planlanan `app_help` metadata’sı mevcut rota/Help Center kanıtı sayılmaz.
- **Tıbbi doğruluk:** 7.721 nottaki bütün önermeler için bağımsız hekim editör kararı yok. Ön yüz/Extra çatışmaları olan katalog notları uygulamada hâlâ mevcut; yalnız web örnekleri sınırlandı. “Bütün bilgiler doğrudur” denemez.
- **Web örnekleri:** 33 tablet örneğinin tamamında en az bir atomik kaynak karşılaştırması var; bu, 33 kartın bütün cümlelerinin veya kaynaklardaki bütün sınıf/etken istisnalarının onayı değildir. Stauffer 2025 corrigendum tam metni ve katalogdaki klasik β-hCG aralığı ayrıca açık kalır. Webden çıkarılan 11 örneğin yalnız üçünün atomik incelemesi var; diğerlerinin ilk kararları `medical-demo.jsonl` içinde açık tutulur.
- **Kalan dosya kapsamı:** `output/` altındaki 67 tarihsel HTML dosyasının metin envanteri çıkarıldı; 14.456 adayın semantik/sürüm incelemesi bitmedi. PDF/Word/görsel gibi ikili dosyaların iç metinleri ve HTML içindeki SVG grafik yazıları ayrıca incelenmeyi bekliyor. Rapor bütün dosya türlerinin tek tek onaylandığını iddia etmez.
- **Referansların yeni pakete yeniden bağlanması:** `fbd7d94` sonrası alanı değişmiş 160 notun etkilediği 72 kaydı uzmanla tekrar incelemek gerekir. Alan değişikliği = yanlış eşleşme değildir.
- **BRAF katalog başlığı:** Webde “örnekler” olarak düzeltildi; `BKA-396027` notunun katalogdaki “(2)” başlığı için ayrıca düzeltme gerekir. Ek açıklamada üçüncü ajan zaten vardır. [FDA onayı](https://www.accessdata.fda.gov/drugsatfda_docs/nda/2018/210496Orig1s000Approv.pdf).
- **Erişilemeyen kaynaklar:** HTTP 403, DNS/timeout ve 404 dönenler doğrulanmış sayılmadı. Başlığı/özeti görülen kaynağın bütün metni okunmuş gibi kaydedilmedi.
- **Canlı yayın:** Kod değişiklikleri yereldir; site yayımlanmadı. Vercel kontrolü eski yayını ölçer. `tusankim.com` DNS’i ve destek e-postası operasyonel doğrulama bekler.
- **iPhone:** Fiziksel iPhone, VoiceOver, arka plan bildirimi, satın alma ve gerçek Files hand-off smoke’u bu içerik denetiminde yapılmadı. Geçmiş test raporları bu tur yapılmış test olarak sayılmaz.
- **Hukuk/işletmeci:** Gizlilik/koşul metinlerinin tam hukuk uygunluğu ve fiilî saklama/iletişim süreçleri onaylanmış değildir. `quality` içindeki yayıncı/adres/iletişim placeholder uyarısı korunur.

## Çalıştırma ve doğrulama

1. `npm --prefix website run data:build` — APKG, katalog toplamları, 1.195 referans izdüşümü ve örnek kart sayıları.
2. `npm --prefix website run build` — Astro/TypeScript ve statik üretim.
3. `npm --prefix website run verify` — mevcut bütünlük kontrolleri, planlayıcı testleri ve yeni net/kesinti regresyonları.
4. `npm run quality` — uygulama tip/test/iOS yapılandırma kapısı; sonuç ve saat [doğrulama kaydında](docs/claims/verification.md).
5. `python3 scripts/audit-claims.py` — ayrıntılı envanteri yeniden üretir; derleme bittikten sonra çalıştırılır.
6. `python3 scripts/audit-claims.py --check` — kayıtların kaynaklara karşı güncelliğini denetler; semantik doğruluk testi değildir.
7. `python3 scripts/audit-claims.py --links` — public HTTP erişimi; mevcut denetim cache’ini korur. Yeni semantik onay üretmez. Taze tam tarama için önce eski `link-checks.jsonl` dosyasını arşivleyip kaldır.
8. `python3 scripts/audit-catalog-claim-diffs.py --check` — 160 not / 72 referans farkının iki gerçek paketle güncelliğini karşılaştırır. İlk üretimde `--check` olmadan çalıştırılır; tıbbi doğruluk onayı değildir.
9. `node website/scripts/verify-demo-browser.mjs` — mevcut Playwright kurulumu ile 11 ana/33 tablet kartının gerçek aç/değerlendir akışını, metin aktarımını ve yatay taşmayı kontrol eder. Gerekirse `PLAYWRIGHT_MODULE_PATH` mevcut paketin `index.mjs` yoludur; tıbbi karar üretmez.
10. `python3 scripts/render-medical-claims.py --check` — yazılmış tıbbi kararların not GUID/hash ve kaynak eşlemesini, bu raporla tutarlılığını denetler. Karar üretmez; ilk üretimde `--check` olmadan çalıştırılır. Güncel APKG için ayrıca 6. adım gerekir.

11. `python3 scripts/render-project-claims.py --check` — proje belgeleri için yazılmış kararların güncel metin/hash/kanıt ve rapor tutarlılığı; yeni doğruluk kararı üretmez.

12. `python3 scripts/render-website-copy-claims.py --check` — SSS/Hakkımızda alan kapsamı, yazılmış kararlar, kanıt hash’leri ve rapor tutarlılığı; semantik karar üretmez.
13. `node website/scripts/verify-copy-browser.mjs` — 22 açılmış SSS yanıtı ve schema, 15 yanıt bağlantısı/hedef fragmenti, arama/temizleme, dört Hakkımızda paragrafı ve dört ilkesi için Chromium/WebKit kontrolü. Mevcut Playwright paketi `PLAYWRIGHT_MODULE_PATH` ile gösterilebilir.
14. `python3 scripts/render-guide-claims.py --check` — rehber için yazılmış kararların güncel metin, önceki dosya yakalaması, kanıt hash’i ve rapor tutarlılığını kontrol eder; yeni semantik karar üretmez.
15. `node website/scripts/verify-guide-browser.mjs` — Chromium/WebKit × 320/390/1440 px: rehberin 8 SSS ve 4 çalışma adımının görünür metin/schema eşitliği, kapsam koşulları, kaynak bağlantılarının aktarımı, yerel fragmentler ve aç/kapat etkileşimi. Mevcut Playwright paketi `PLAYWRIGHT_MODULE_PATH` ile gösterilebilir.
16. `python3 scripts/render-fsrs-help-claims.py --check` — iki FSRS makalesinin bütün paragraf/liste maddelerini yazılmış kararlarla eşler; kaynak, önce/sonra ve kanıt hash’lerini kontrol eder. Semantik karar üretmez.
17. `node website/scripts/verify-fsrs-help-browser.mjs` — iki motor × üç genişlikte 59 Türkçe metin biriminin aktarımı, 9 bağlantı, 9 bölüm fragmenti ve sözlüğün ilgili satırı. Mevcut Playwright paketi `PLAYWRIGHT_MODULE_PATH` ile gösterilebilir.
18. `node scripts/check-user-guide.mjs` — 21 Türkçe/21 İngilizce makalenin metadata, kimlik, bağlantı ve yazım tutarlılığı. İçerik doğruluğu veya İngilizce rotaların yayımlandığı anlamına gelmez.
19. `python3 -B scripts/render-start-help-claims.py --check` — altı başlangıç rehberinin bütün paragraf/liste/tablo satırları, yazılmış kararlar, önceki metin ve kanıt hash’leri. Yeni semantik karar üretmez.
20. `node website/scripts/verify-start-help-browser.mjs` — Chromium/WebKit × 320/390/1440 px: 113 Türkçe birimin toplam 678 metin aktarımı, yerel bağlantılar, bölüm fragmentleri ve üç sözlük satırı. Sonuç: [ham kayıt](docs/claims/browser-start-help-verification.json).
21. `python3 -B scripts/render-decks-help-claims.py --check` — iki Desteler makalesinin bütün paragraf/liste/tablo satırları, yazılmış kararlar, önceki metin ve kanıt hash’leri; semantik karar üretmez.
22. `node website/scripts/verify-decks-help-browser.mjs` — iki motor × üç genişlikte 121 Türkçe birimin toplam 726 aktarımı, yerel bağlantı ve bölüm fragmentleri. [Ham sonuç](docs/claims/browser-decks-help-verification.json).

İçerik, paket veya kaynak değiştiğinde ilgili iddia ve sürüm hash’i birlikte güncellenmeli. Bir iddiaya “doğrulandı” demek için kaynağın doğru kimliği, ilgili cümleyi doğrudan destekleyen bölümü, kapsamı ve tarih/sürümü kaydedilmeli.
