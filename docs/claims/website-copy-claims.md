# SSS ve Hakkımızda: ifade bazında kaynak karşılaştırması

99 JSON metin alanı; 164 ayrı iddia/beyan/öneri birimi; 19 kanıt grubu. 93 kod ve odaklı test kapsamı; 8 belirli sürüm sayımı; 21 tarihsel ön değerlendirme kaydı; 14 yayıncı beyanı; 24 öneri veya yönlendirme; 4 operasyonel kanıt eksik.

Bu kayıt iki kaynak dosyasının alanlarını kapsar; bütün web sayfalarının veya her cihazın onayı değildir. Kod/test kaydı, tarihsel yapay zekâ ön değerlendirmesi, yayıncı beyanı ve öneri farklı kanıt türleridir. Özgün tam alan metinleri ve hash’ler [JSONL kaydında](website-copy-reviewed.jsonl), kaynak konumu/kapsamı [kanıt kaydında](website-copy-evidence.jsonl). Alan eşleşmesi semantik karar üretmez. Ana dosya: [claims.md](../../claims.md).

## Bu karşılaştırmada değişen ifadeler

[Düzeltme öncesi tam JSON alanları ve dosya hash’i](website-copy-before-faq-review.json). Bu yakalama, daha önce yapılmış bütün web değişikliklerinin başlangıcı değildir.

- `website/src/data/faqs.json/items/7/a`: Önce (bağlantı etiketleriyle): “Koleksiyonun yeni sürümleri uygulamaya eklenir. Paket güncellendiğinde tekrar geçmişin ve çalışma durumun korunur; metnini değiştirdiğin notlar kendi hâlinde kalır ve o sürümdeki içerik düzeltmesini almaz. Hazır paket kartlarındaki kişisel metin değişiklikleri yedeklere ve dışa aktarılan dosyalara girmez. Ayrıntılar TUS Kartları rehberinde.” Sonra: “Uygulamaya eklenen yeni katalog paketi kurulurken kimliği eşleşen kartların çalışma durumu aktarılır. Tam paket güncellemesinde notun kimliği ve türü aynı kalmışsa kişisel alan değişikliklerin korunur; bu notlar paketin yeni alan metinlerini almaz. Hazır paket kartlarındaki kişisel metin değişiklikleri yedeklere ve dışa aktarılan dosyalara girmez. Ayrıntılar TUS Kartları rehberinde.”

- `website/src/data/faqs.json/items/8/a`: Önce (bağlantı etiketleriyle): “FSRS-6, verdiğin yanıtlara göre kartların tekrar zamanını belirler. Her gün zamanı gelen kartlara döner, yeni kartları kendi tempona göre eklersin. Hedef hatırlama oranını ve öğrenme adımlarını FSRS rehberinden öğrenebilirsin.” Sonra: “Deste seçeneklerinden FSRS-6’yı açtığında, verdiğin yanıtlara göre kartların tekrar zamanı hesaplanır. Her gün zamanı gelen kartlara döner, yeni kartları kendi tempona göre eklersin. Hedef hatırlama oranını ve öğrenme adımlarını FSRS rehberinden öğrenebilirsin.”

- `website/src/data/faqs.json/items/13/a`: Önce (bağlantı etiketleriyle): “TusAnkiM iPhone için geliştiriliyor. Mac, Windows, iPad ve Android tarayıcılarda web önizlemesini deneyebilirsin. Yerel Android uygulaması ve otomatik bulut eşitleme şu anda yok; her cihazdaki veriler ayrı tutulur. Cihaz değiştirmeden önce taşıma sınırlarını incele.” Sonra: “TusAnkiM iPhone için geliştiriliyor. Mac, Windows, iPad ve Android’de uyumlu bir tarayıcıyla web önizlemesini deneyebilirsin. Yerel Android sürümü sunmuyoruz; otomatik bulut eşitleme yok ve her cihazdaki veriler ayrı tutulur. Cihaz değiştirmeden önce taşıma sınırlarını incele.”

## COPY-FAQ-14a6f324aa5b

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/page/metaTitle`.

- **FAQ-page-metaTitle-01 — Ücretsiz deneme başlığı beta erişim akışına dayanır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-PACK](#copy-pack).

## COPY-FAQ-a9b2b51c9822

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/page/metaDescription`.

- **FAQ-page-metaDescription-01 — 9.575 hazır kart sunulur.** **Belirli sürüm sayımı.** Paket/manifest sayımıyla eşleşir; öğrenme başarısı ölçüsü değildir. [COPY-NUM](#copy-num).

- **FAQ-page-metaDescription-02 — Beta erişimi ücretsizdir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-PACK](#copy-pack).

- **FAQ-page-metaDescription-03 — Kart/referans/tekrar/takip/fiyat/cihaz başlıklarında SSS metni vardır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-GUIDE](#copy-guide).

## COPY-FAQ-ecc4245d0e3a

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/0/a`.

- **FAQ-items-0-a-01 — 9.575 hazır kart vardır.** **Belirli sürüm sayımı.** Paket/manifest sayımıyla eşleşir; öğrenme başarısı ölçüsü değildir. [COPY-NUM](#copy-num).

- **FAQ-items-0-a-02 — Kullanıcı kendi kartlarını oluşturabilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-NOTES](#copy-notes).

- **FAQ-items-0-a-03 — Çalışma süresi takip edilebilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-TIME](#copy-time).

- **FAQ-items-0-a-04 — FSRS-6 açıldığında yanıtlarla tekrar zamanı hesaplanır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-FSRS](#copy-fsrs).

- **FAQ-items-0-a-05 — Kronometre çalışma kayıtlarını gösterir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-TIME](#copy-time).

- **FAQ-items-0-a-06 — Çalışma Takvimi çalışma kayıtlarını gösterir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-TIME](#copy-time).

- **FAQ-items-0-a-07 — TusAnkiM bağımsızdır; Anki/Ankitects ile resmî bağlantı beyan etmez.** **Yayıncı beyanı.** Proje bu durumu/niyeti beyan ediyor; bağımsız dış onay veya gelecekte gerçekleşme kanıtı yok. [COPY-PUBLISHER](#copy-publisher).

## COPY-FAQ-48218f9bd25e

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/1/a`.

- **FAQ-items-1-a-01 — Ana demo cevabı açılabilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-DEMO](#copy-demo).

- **FAQ-items-1-a-02 — Demo referans kaydına bağlanır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-DEMO](#copy-demo), [COPY-REF-UI](#copy-ref-ui).

- **FAQ-items-1-a-03 — Ana demoda 11 kart vardır.** **Belirli sürüm sayımı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-DEMO](#copy-demo).

- **FAQ-items-1-a-04 — Metinler güncel katalogdan uyarlanmıştır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-DEMO](#copy-demo).

- **FAQ-items-1-a-05 — Bu örneklerdeki bilgi ön değerlendirmede sınav öncesi sürümde de var diye işaretlidir.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **FAQ-items-1-a-06 — Referans sayfasında kart/bilgi ilişkisi incelenebilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-REF-UI](#copy-ref-ui).

- **FAQ-items-1-a-07 — Referanslar yapay zekâ destekli ön değerlendirmedir.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **FAQ-items-1-a-08 — Bağımsız hekim editör onayı tamamlanmış olarak sunulmuyor.** **Yayıncı beyanı.** Proje bu durumu/niyeti beyan ediyor; bağımsız dış onay veya gelecekte gerçekleşme kanıtı yok. [COPY-PUBLISHER](#copy-publisher).

## COPY-FAQ-0c0c2c4bb4a4

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/2/a`.

- **FAQ-items-2-a-01 — Kartlar yerel cihaz depolamasındadır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-LOCAL](#copy-local).

- **FAQ-items-2-a-02 — Tekrar geçmişi yerel depolanır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-LOCAL](#copy-local).

- **FAQ-items-2-a-03 — Kronometre kayıtları yerel depolanır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-LOCAL](#copy-local), [COPY-TIME](#copy-time).

- **FAQ-items-2-a-04 — iPhone yerel kart çalışması ağ gerektirmez.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-LOCAL](#copy-local), [COPY-PACK](#copy-pack).

- **FAQ-items-2-a-05 — iPhone hazır paketi uygulamaya gömülüdür ve yerel kurulabilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-PACK](#copy-pack).

- **FAQ-items-2-a-06 — Tarayıcı önizlemesinin ilk yüklemesi ağ gerektirir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-LOCAL](#copy-local), [COPY-PLATFORM](#copy-platform).

- **FAQ-items-2-a-07 — Veriyi korumak için yedekleme rehberine yönlendirilir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

## COPY-FAQ-921d48a938b6

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/3/a`.

- **FAQ-items-3-a-01 — Destek sayfasındaki kanallardan kurulum/kullanım/iş birliği için yazılabilir.** **Operasyonel kanıt eksik.** İletişim bağlantısı var; DNS/e-posta teslimi/yanıt alınması onaylanmadı. [COPY-SUPPORT](#copy-support).

- **FAQ-items-3-a-02 — Kart düzeltmesi için kart kimliği ve ilgili bilgi paylaşılması istenir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

- **FAQ-items-3-a-03 — Teknik sorunda karşılaşılan adımların paylaşılması istenir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

## COPY-FAQ-059c9115a26a

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/4/a`.

- **FAQ-items-4-a-01 — İnceleme 2024/1–2026/2 altı TUS dönemine aittir.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **FAQ-items-4-a-02 — 1.195 tekil kayıt vardır.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **FAQ-items-4-a-03 — 521 kayıtta çözüm desteği sınıflanmıştır.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **FAQ-items-4-a-04 — 333 kayıt doğrudandır.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **FAQ-items-4-a-05 — 188 kayıt dolaylıdır.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **FAQ-items-4-a-06 — 1.108 kayıtta konu kapsamı vardır.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **FAQ-items-4-a-07 — Konu kapsamı çözüm desteğiyle aynı sayı değildir.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **FAQ-items-4-a-08 — Yöntem ve kayıt açıklamaları referans sayfasındadır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-REF-UI](#copy-ref-ui).

- **FAQ-items-4-a-09 — Sayılar 26 Ekim 2026 fbd7d94 ön değerlendirmesine aittir.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **FAQ-items-4-a-10 — Bugünkü paket farklıdır; bütün eşleşmeler tekrar onaylanmış değildir.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **FAQ-items-4-a-11 — Bağımsız hekim editör onayı tamamlanmış olarak sunulmuyor.** **Yayıncı beyanı.** Proje bu durumu/niyeti beyan ediyor; bağımsız dış onay veya gelecekte gerçekleşme kanıtı yok. [COPY-PUBLISHER](#copy-publisher).

## COPY-FAQ-c3e0fa069629

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/5/a`.

- **FAQ-items-5-a-01 — 2026/2 döneminde 200 kayıt vardır.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **FAQ-items-5-a-02 — 76 kayıtta destekleyen bilgi sınav öncesi katalogda da var diye işaretlidir.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **FAQ-items-5-a-03 — Sınav öncesi kaynak a78ae1f, 21 Ağustos 2026 sürümüdür.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **FAQ-items-5-a-04 — 26 Ekim analizinde çözüm desteği sayısı 82’dir.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **FAQ-items-5-a-05 — Sınav sonrası değişen altı kayıt ayrılır.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **FAQ-items-5-a-06 — Sınav öncesi/sonrası işaretleri referans sayfasında görülebilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-REF-UI](#copy-ref-ui).

- **FAQ-items-5-a-07 — Ön değerlendirme bağımsız hekim onayı olarak sunulmaz.** **Yayıncı beyanı.** Proje bu durumu/niyeti beyan ediyor; bağımsız dış onay veya gelecekte gerçekleşme kanıtı yok. [COPY-PUBLISHER](#copy-publisher).

## COPY-FAQ-97bf4823b08d

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/6/a`.

- **FAQ-items-6-a-01 — Sınav ve soru numaraları görülebilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-REF-UI](#copy-ref-ui).

- **FAQ-items-6-a-02 — Ölçülen bilginin kısa özeti görülebilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-REF-UI](#copy-ref-ui).

- **FAQ-items-6-a-03 — İlişkili kart özeti görülebilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-REF-UI](#copy-ref-ui).

- **FAQ-items-6-a-04 — Eşleşmenin gerekçesi görülebilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-REF-UI](#copy-ref-ui).

- **FAQ-items-6-a-05 — Public veri kaynak soru kökü/şıkları yerine özet alanlarını içerir.** **Kod ve odaklı test kapsamı.** Public şemada soru kökü/şık alanları bulunmaz, özet alanları taşınır. Bütün özetlerin resmî soru cümleleriyle sözcük düzeyi benzerliği veya telif uygunluğu ayrıca onaylanmadı. [COPY-REF-UI](#copy-ref-ui).

- **FAQ-items-6-a-06 — Resmî ÖSYM arşiv bağlantıları verilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-REF-UI](#copy-ref-ui).

- **FAQ-items-6-a-07 — Kullanıcıdan ilişkiyi kendisinin incelemesi istenir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

## COPY-FAQ-067c211e7e9c

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/7/a`.

- **FAQ-items-7-a-01 — Yeni katalog paketi kurulurken eşleşen kart durumu taşınır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-UPGRADE](#copy-upgrade).

- **FAQ-items-7-a-02 — Tam paket güncellemesinde aynı kimlik/türdeki kişisel alan düzenlemeleri korunur.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-UPGRADE](#copy-upgrade).

- **FAQ-items-7-a-03 — Korunan kişisel alanlar yeni paket alan metniyle değiştirilmez.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-UPGRADE](#copy-upgrade).

- **FAQ-items-7-a-04 — Katalogdaki kişisel alan metinleri yedeğe girmez.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-BACKUP](#copy-backup).

- **FAQ-items-7-a-05 — Katalogdaki kişisel alan metinleri dışa aktarmaya girmez.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-BACKUP](#copy-backup).

- **FAQ-items-7-a-06 — Ayrıntı için paket rehberine yönlendirilir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

## COPY-FAQ-62a3bd07c0fb

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/8/a`.

- **FAQ-items-8-a-01 — FSRS-6 açılınca yanıtlarla tekrar zamanı hesaplanır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-FSRS](#copy-fsrs).

- **FAQ-items-8-a-02 — Önce zamanı gelen tekrarların yapılması önerilir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

- **FAQ-items-8-a-03 — Yeni kart ekleme temposu kullanıcıya bırakılır.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

- **FAQ-items-8-a-04 — Hedef hatırlama ve adımlar için FSRS rehberine yönlendirilir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

## COPY-FAQ-d3f647233c23

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/9/a`.

- **FAQ-items-9-a-01 — Hazır paket 12 ders içerir.** **Belirli sürüm sayımı.** Paket/manifest sayımıyla eşleşir; öğrenme başarısı ölçüsü değildir. [COPY-NUM](#copy-num).

- **FAQ-items-9-a-02 — Hazır paket 9.575 kart içerir.** **Belirli sürüm sayımı.** Paket/manifest sayımıyla eşleşir; öğrenme başarısı ölçüsü değildir. [COPY-NUM](#copy-num).

- **FAQ-items-9-a-03 — Ders veya alt deste seçilerek çalışılabilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-PACK](#copy-pack).

- **FAQ-items-9-a-04 — Kendi not ve kişisel desteleri paketin yanında tutulabilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-NOTES](#copy-notes), [COPY-PACK](#copy-pack).

## COPY-FAQ-5dc8c5ab4be4

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/10/a`.

- **FAQ-items-10-a-01 — Kronometre konu çalışmalarının süresini ölçer.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-TIME](#copy-time).

- **FAQ-items-10-a-02 — Kronometre deneme çalışmalarının süresini ölçer.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-TIME](#copy-time).

- **FAQ-items-10-a-03 — Takvimde kronometre ve kart oturumları birlikte gösterilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-TIME](#copy-time).

- **FAQ-items-10-a-04 — Planlama hedef tarihe ve haftalık kapasiteye göre blok üretir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-TIME](#copy-time).

- **FAQ-items-10-a-05 — Başlangıç için Kronometre rehberine yönlendirilir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

## COPY-FAQ-725aef028689

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/11/a`.

- **FAQ-items-11-a-01 — TUS paketi 9.575 karttır.** **Belirli sürüm sayımı.** Paket/manifest sayımıyla eşleşir; öğrenme başarısı ölçüsü değildir. [COPY-NUM](#copy-num).

- **FAQ-items-11-a-02 — Ödeme kapalı beta yapılandırmasında paket ücretsiz açılır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-PACK](#copy-pack).

- **FAQ-items-11-a-03 — Bu yerel erişim akışı ödeme/kredi kartı bilgisi istemez.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-PACK](#copy-pack).

- **FAQ-items-11-a-04 — Kendi kartları oluşturulabilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-NOTES](#copy-notes).

- **FAQ-items-11-a-05 — Kişisel Anki paketleri aktarılabilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-TRANSFER](#copy-transfer).

- **FAQ-items-11-a-06 — Çalışma araçları kullanılabilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-TIME](#copy-time).

## COPY-FAQ-9a17ba68f2aa

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/12/a`.

- **FAQ-items-12-a-01 — ₺50/ay ve 200 kart/gün planı henüz başlamamış diye beyan edilir.** **Yayıncı beyanı.** Proje bu durumu/niyeti beyan ediyor; bağımsız dış onay veya gelecekte gerçekleşme kanıtı yok. [COPY-PUBLISHER](#copy-publisher).

- **FAQ-items-12-a-02 — 200 kart/gün ücretsiz, sınırsız erişim ₺50/ay planlanan modeldir.** **Yayıncı beyanı.** Proje bu durumu/niyeti beyan ediyor; bağımsız dış onay veya gelecekte gerçekleşme kanıtı yok. [COPY-PUBLISHER](#copy-publisher).

- **FAQ-items-12-a-03 — Ödeme kapalı beta paketi ücretsiz açar.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-PACK](#copy-pack).

- **FAQ-items-12-a-04 — Ücretli kapsam ve sınırların devreye girmeden duyurulması planlanır.** **Yayıncı beyanı.** Proje bu durumu/niyeti beyan ediyor; bağımsız dış onay veya gelecekte gerçekleşme kanıtı yok. [COPY-PUBLISHER](#copy-publisher).

## COPY-FAQ-7f4e395322de

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/13/a`.

- **FAQ-items-13-a-01 — iPhone tek yayın hedefidir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-PLATFORM](#copy-platform).

- **FAQ-items-13-a-02 — Uyumlu tarayıcılarda web önizlemesi bulunur; sayfa Mac/Windows/iPad/Android örneklerini verir.** **Kod ve odaklı test kapsamı.** Web kodu/önizleme hedefidir; bu işletim sistemlerinin tüm sürümleri ayrı cihazlarda sınanmadı. [COPY-PLATFORM](#copy-platform).

- **FAQ-items-13-a-03 — Yerel Android sürümü sunulmuyor olarak beyan edilir.** **Yayıncı beyanı.** Proje bu durumu/niyeti beyan ediyor; bağımsız dış onay veya gelecekte gerçekleşme kanıtı yok. [COPY-PUBLISHER](#copy-publisher).

- **FAQ-items-13-a-04 — Otomatik koleksiyon bulut eşitlemesi uygulanmış değildir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-LOCAL](#copy-local), [COPY-PLATFORM](#copy-platform).

- **FAQ-items-13-a-05 — Cihazların koleksiyon verileri ayrı yerel depolarda tutulur.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-LOCAL](#copy-local).

- **FAQ-items-13-a-06 — Cihaz değiştirmeden taşıma sınırlarının okunması istenir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

## COPY-FAQ-17bd2fa9cf6b

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/14/a`.

- **FAQ-items-14-a-01 — Kişisel .apkg içe aktarımı uygulanır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-TRANSFER](#copy-transfer).

- **FAQ-items-14-a-02 — Kişisel .colpkg içe aktarımı uygulanır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-TRANSFER](#copy-transfer).

- **FAQ-items-14-a-03 — Kişisel .apkg dışa aktarımı uygulanır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-TRANSFER](#copy-transfer).

- **FAQ-items-14-a-04 — Kişisel .colpkg dışa aktarımı uygulanır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-TRANSFER](#copy-transfer).

- **FAQ-items-14-a-05 — Desteklenen alt küme/farklar için uyumluluk rehberine yönlendirilir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

- **FAQ-items-14-a-06 — Hazır TUS paketinin içeriği dışa aktarılmaz.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-BACKUP](#copy-backup).

- **FAQ-items-14-a-07 — Hazır paket ilerlemesi Anki paketine dışa aktarılmaz.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-BACKUP](#copy-backup).

## COPY-FAQ-7b67470f2cd9

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/15/a`.

- **FAQ-items-15-a-01 — Hakkımızda sayfası hazırlama yaklaşımının proje anlatımıdır.** **Yayıncı beyanı.** Proje bu durumu/niyeti beyan ediyor; bağımsız dış onay veya gelecekte gerçekleşme kanıtı yok. [COPY-PUBLISHER](#copy-publisher).

- **FAQ-items-15-a-02 — Demo ve referansların birlikte incelenmesi önerilir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

- **FAQ-items-15-a-03 — Bağımsız hekim editör onayı tamamlanmış olarak sunulmaz.** **Yayıncı beyanı.** Proje bu durumu/niyeti beyan ediyor; bağımsız dış onay veya gelecekte gerçekleşme kanıtı yok. [COPY-PUBLISHER](#copy-publisher).

## COPY-FAQ-1f94c160e654

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/16/a`.

- **FAQ-items-16-a-01 — Önce zamanı gelen tekrarların tamamlanması önerilir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

- **FAQ-items-16-a-02 — Yeni kart sayısının ayrılabilen süreye göre seçilmesi önerilir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

- **FAQ-items-16-a-03 — Tekrar yükü arttığında yeni kart sayısının azaltılması önerilir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

- **FAQ-items-16-a-04 — Kronometre ve İstatistikler kişisel takip sağlar.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-TIME](#copy-time), [COPY-STATS](#copy-stats).

- **FAQ-items-16-a-05 — Tek evrensel kart sayısı verilmez; kişisel düzen önerilir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

## COPY-FAQ-405473af353b

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/17/a`.

- **FAQ-items-17-a-01 — İstatistikler tekrar sayılarını gösterir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-STATS](#copy-stats).

- **FAQ-items-17-a-02 — Kart cevaplarına harcanan süre gösterilir.** **Kod ve odaklı test kapsamı.** Kayıtlı cevap süresidir; kesintisiz dikkat veya tüm konu çalışma süresi değildir. [COPY-STATS](#copy-stats).

- **FAQ-items-17-a-03 — Cevap/puan dağılımları gösterilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-STATS](#copy-stats).

- **FAQ-items-17-a-04 — Yaklaşan tekrarlar gösterilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-STATS](#copy-stats).

- **FAQ-items-17-a-05 — Deste kapsamı seçilebilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-STATS](#copy-stats).

- **FAQ-items-17-a-06 — Dönem/tarih kapsamı seçilebilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-STATS](#copy-stats).

- **FAQ-items-17-a-07 — Grafiklerden zaman ayırma kararı çıkarılması kişisel yorumdur.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

## COPY-FAQ-46038e5a6334

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/18/a`.

- **FAQ-items-18-a-01 — Not alanlarının metni değiştirilebilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-NOTES](#copy-notes).

- **FAQ-items-18-a-02 — Not alanına görsel eklenebilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-MEDIA](#copy-media).

- **FAQ-items-18-a-03 — Not alanına ses eklenebilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-MEDIA](#copy-media).

- **FAQ-items-18-a-04 — Görseller düzenlenebilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-MEDIA](#copy-media).

- **FAQ-items-18-a-05 — Hazır pakette kişisel alan değişiklikleri yedeklenmez.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-BACKUP](#copy-backup).

- **FAQ-items-18-a-06 — Hazır pakette kişisel alan değişiklikleri dışa aktarılmaz.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-BACKUP](#copy-backup).

## COPY-FAQ-f2877f164ef0

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/19/a`.

- **FAQ-items-19-a-01 — Klasik zamanlama yanıta göre aralığı değiştirir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-CLASSIC](#copy-classic).

- **FAQ-items-19-a-02 — Klasik zamanlama yanıta göre kolaylığı değiştirir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-CLASSIC](#copy-classic).

- **FAQ-items-19-a-03 — FSRS-6 kart zorluğu için durum tahmini kullanır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-FSRS](#copy-fsrs).

- **FAQ-items-19-a-04 — FSRS-6 kalıcılık için durum tahmini kullanır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-FSRS](#copy-fsrs).

- **FAQ-items-19-a-05 — FSRS-6 hatırlanabilirliği tahmin eder.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-FSRS](#copy-fsrs).

- **FAQ-items-19-a-06 — FSRS-6 hedef hatırlama oranına göre aralık hesaplar.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-FSRS](#copy-fsrs).

- **FAQ-items-19-a-07 — Kullanıcının cevabını doğru değerlendirmesi önerilir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

- **FAQ-items-19-a-08 — Açma/hedef/farklar için rehbere yönlendirilir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

## COPY-FAQ-d85f8128d91c

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/20/a`.

- **FAQ-items-20-a-01 — Ödeme kapalı beta yapılandırmasında ödeme alınmaz.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-PACK](#copy-pack).

- **FAQ-items-20-a-02 — Duyurulan lansman modeli aylıktır; tek seferlik/ömür boyu olarak sunulmaz.** **Yayıncı beyanı.** Proje bu durumu/niyeti beyan ediyor; bağımsız dış onay veya gelecekte gerçekleşme kanıtı yok. [COPY-PUBLISHER](#copy-publisher).

- **FAQ-items-20-a-03 — Beta ücretsiz erişim akışına sahiptir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-PACK](#copy-pack).

## COPY-FAQ-96c36f54ae44

Kaynak: [website/src/data/faqs.json](../../website/src/data/faqs.json) · `/items/21/a`.

- **FAQ-items-21-a-01 — Topluluk ve içerik üreticileri için destek kanalı üzerinden iş birliği çağrısı var.** **Operasyonel kanıt eksik.** İletişim bağlantısı var; DNS/e-posta teslimi/yanıt alınması onaylanmadı. [COPY-SUPPORT](#copy-support).

- **FAQ-items-21-a-02 — Topluluk/kapsam/iletişim bilgisinin paylaşılması istenir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

- **FAQ-items-21-a-03 — Ücretsiz erişim talepleri için koşulların iletişimde netleştirilmesi önerilir; erişim garantisi değildir.** **Yayıncı beyanı.** Proje bu durumu/niyeti beyan ediyor; bağımsız dış onay veya gelecekte gerçekleşme kanıtı yok. [COPY-PUBLISHER](#copy-publisher).

## COPY-ABOUT-168fda262031

Kaynak: [website/src/data/founder.json](../../website/src/data/founder.json) · `/quote`.

- **ABOUT-quote-01 — Kartları görme, yaklaşımı tanıma ve düzen kurma çağrısıdır; başarı sonucu vaat etmez.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

## COPY-ABOUT-97413bde05c5

Kaynak: [website/src/data/founder.json](../../website/src/data/founder.json) · `/letterParagraphs/0`.

- **ABOUT-letterParagraphs-0-01 — Proje TUS tekrarını ve çalışma takibini bir araya getirdiğini beyan eder.** **Yayıncı beyanı.** Proje bu durumu/niyeti beyan ediyor; bağımsız dış onay veya gelecekte gerçekleşme kanıtı yok. [COPY-PUBLISHER](#copy-publisher).

- **ABOUT-letterParagraphs-0-02 — Hazır katalog çalışılabilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-PACK](#copy-pack).

- **ABOUT-letterParagraphs-0-03 — Kendi kartları oluşturulabilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-NOTES](#copy-notes).

- **ABOUT-letterParagraphs-0-04 — Kişisel Anki desteleri aktarılabilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-TRANSFER](#copy-transfer).

## COPY-ABOUT-c8efadfcaba5

Kaynak: [website/src/data/founder.json](../../website/src/data/founder.json) · `/letterParagraphs/1`.

- **ABOUT-letterParagraphs-1-01 — iPhone yayın hedefidir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-PLATFORM](#copy-platform).

- **ABOUT-letterParagraphs-1-02 — Tarayıcı önizlemesi bulunur.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-PLATFORM](#copy-platform).

- **ABOUT-letterParagraphs-1-03 — Kartlar yerel depolanır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-LOCAL](#copy-local).

- **ABOUT-letterParagraphs-1-04 — Çalışma geçmişi yerel depolanır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-LOCAL](#copy-local).

- **ABOUT-letterParagraphs-1-05 — Kronometre kayıtları yerel depolanır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-LOCAL](#copy-local), [COPY-TIME](#copy-time).

- **ABOUT-letterParagraphs-1-06 — FSRS-6 deste seçeneklerinden açılır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-FSRS](#copy-fsrs).

- **ABOUT-letterParagraphs-1-07 — Kronometre süre takibi sağlar.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-TIME](#copy-time).

- **ABOUT-letterParagraphs-1-08 — Çalışma Takvimi kayıtları gösterir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-TIME](#copy-time).

## COPY-ABOUT-3d6596840b92

Kaynak: [website/src/data/founder.json](../../website/src/data/founder.json) · `/letterParagraphs/2`.

- **ABOUT-letterParagraphs-2-01 — Referans kayıtları yayımlanır.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-REF-UI](#copy-ref-ui).

- **ABOUT-letterParagraphs-2-02 — Doğrudan/dolaylı çözüm desteği konu kapsamından ayrılır.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **ABOUT-letterParagraphs-2-03 — Kayıtlar yapay zekâ destekli ön değerlendirmedir.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **ABOUT-letterParagraphs-2-04 — Bağımsız hekim editör onayı tamamlanmış olarak sunulmaz.** **Yayıncı beyanı.** Proje bu durumu/niyeti beyan ediyor; bağımsız dış onay veya gelecekte gerçekleşme kanıtı yok. [COPY-PUBLISHER](#copy-publisher).

## COPY-ABOUT-834cc3aef46f

Kaynak: [website/src/data/founder.json](../../website/src/data/founder.json) · `/letterParagraphs/3`.

- **ABOUT-letterParagraphs-3-01 — Kullanmadan önce demo incelemesi önerilir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

- **ABOUT-letterParagraphs-3-02 — Eksik/hata kart kimliği ve açıklamayla bildirilebilir.** **Operasyonel kanıt eksik.** İletişim bağlantısı var; DNS/e-posta teslimi/yanıt alınması onaylanmadı. [COPY-SUPPORT](#copy-support).

- **ABOUT-letterParagraphs-3-03 — Bildirimde somut kart kaydı paylaşılması istenir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

## COPY-ABOUT-40dee943538f

Kaynak: [website/src/data/founder.json](../../website/src/data/founder.json) · `/editorialPillars/0/body`.

- **ABOUT-editorialPillars-0-body-01 — Hazır paket 12 derstir.** **Belirli sürüm sayımı.** Paket/manifest sayımıyla eşleşir; öğrenme başarısı ölçüsü değildir. [COPY-NUM](#copy-num).

- **ABOUT-editorialPillars-0-body-02 — Hazır paket 9.575 karttır.** **Belirli sürüm sayımı.** Paket/manifest sayımıyla eşleşir; öğrenme başarısı ölçüsü değildir. [COPY-NUM](#copy-num).

- **ABOUT-editorialPillars-0-body-03 — Kişisel çalışma temposu önerilir.** **Öneri veya yönlendirme.** Öneri veya başvuru yönergesidir; etkinliği kanıtlanmış evrensel protokol diye değerlendirilmez. [COPY-GUIDE](#copy-guide).

- **ABOUT-editorialPillars-0-body-04 — Katalog kartlarına kişisel not alanı değişiklikleri eklenebilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-NOTES](#copy-notes), [COPY-UPGRADE](#copy-upgrade).

## COPY-ABOUT-d287565ce0b9

Kaynak: [website/src/data/founder.json](../../website/src/data/founder.json) · `/editorialPillars/1/body`.

- **ABOUT-editorialPillars-1-body-01 — 2026/2 öncesi bilgi var işaretli destek sayısı 76/200’dür.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **ABOUT-editorialPillars-1-body-02 — 26 Ekim 2026 analizindeki destek sayısı 82/200’dür.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

- **ABOUT-editorialPillars-1-body-03 — Sonradan güncellenen altı kayıt ayrıdır.** **Tarihsel ön değerlendirme kaydı.** Tarihsel ön değerlendirme kaydı/sayımıyla eşleşir; klinik doğruluk yeniden onaylanmadı. [COPY-REF](#copy-ref).

## COPY-ABOUT-c6f44309c2b5

Kaynak: [website/src/data/founder.json](../../website/src/data/founder.json) · `/editorialPillars/2/body`.

- **ABOUT-editorialPillars-2-body-01 — Referans sayfasında sınav alanı gösterilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-REF-UI](#copy-ref-ui).

- **ABOUT-editorialPillars-2-body-02 — Ders alanı gösterilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-REF-UI](#copy-ref-ui).

- **ABOUT-editorialPillars-2-body-03 — Ölçülen bilgi özeti gösterilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-REF-UI](#copy-ref-ui).

- **ABOUT-editorialPillars-2-body-04 — Kart özeti gösterilir.** **Kod ve odaklı test kapsamı.** Kaynakta belirtilen işlev veya koşul görüldü; kanıtın kapsamı kaynak kaydındadır. [COPY-REF-UI](#copy-ref-ui).

- **ABOUT-editorialPillars-2-body-05 — Public veri özgün ÖSYM kök/şıkları yerine özetleri taşır.** **Kod ve odaklı test kapsamı.** Public şemada soru kökü/şık alanları bulunmaz, özet alanları taşınır. Bütün özetlerin resmî soru cümleleriyle sözcük düzeyi benzerliği veya telif uygunluğu ayrıca onaylanmadı. [COPY-REF-UI](#copy-ref-ui).

## COPY-ABOUT-d6c80e197630

Kaynak: [website/src/data/founder.json](../../website/src/data/founder.json) · `/editorialPillars/3/body`.

- **ABOUT-editorialPillars-3-body-01 — Kart kimliğiyle geri bildirim için kanal verilir.** **Operasyonel kanıt eksik.** İletişim bağlantısı var; DNS/e-posta teslimi/yanıt alınması onaylanmadı. [COPY-SUPPORT](#copy-support).

## Başlık, soru, kategori ve kimlik alanları

Aşağıdakiler olgu doğrulaması diye sayılmaz; rolü aşağıda ve özgün metni JSONL kaydında korunur.

- `website/src/data/faqs.json/page/kicker` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/page/title` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/page/lead` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/page/searchPlaceholder` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/tabs/0/key` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/tabs/0/label` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/tabs/1/key` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/tabs/1/label` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/tabs/2/key` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/tabs/2/label` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/tabs/3/key` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/tabs/3/label` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/tabs/4/key` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/tabs/4/label` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/0/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/0/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/1/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/1/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/2/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/2/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/3/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/3/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/4/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/4/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/5/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/5/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/6/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/6/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/7/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/7/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/8/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/8/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/9/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/9/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/10/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/10/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/11/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/11/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/12/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/12/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/13/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/13/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/14/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/14/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/15/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/15/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/16/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/16/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/17/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/17/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/18/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/18/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/19/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/19/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/20/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/20/q` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/21/cat` — heading-label-question-category-or-identity.
- `website/src/data/faqs.json/items/21/q` — heading-label-question-category-or-identity.
- `website/src/data/founder.json/kicker` — heading-label-question-category-or-identity.
- `website/src/data/founder.json/name` — heading-label-question-category-or-identity.
- `website/src/data/founder.json/role` — heading-label-question-category-or-identity.
- `website/src/data/founder.json/letterTitle` — heading-label-question-category-or-identity.
- `website/src/data/founder.json/editorialPillars/0/title` — heading-label-question-category-or-identity.
- `website/src/data/founder.json/editorialPillars/1/title` — heading-label-question-category-or-identity.
- `website/src/data/founder.json/editorialPillars/2/title` — heading-label-question-category-or-identity.
- `website/src/data/founder.json/editorialPillars/3/title` — heading-label-question-category-or-identity.

## Kanıt grupları

### COPY-NUM

[website/src/data/generated/catalog.json](../../website/src/data/generated/catalog.json), [assets/catalog/bka-manifest.json](../../assets/catalog/bka-manifest.json). Konum: Catalog totals; manifest expected counts. Kapsam: Sayı ve paket sürümü; tıbbi doğruluk veya sınav başarısı değil. Erişim: `current-source-and-test-locations-recorded; focused-sections-compared-not-every-line`.

### COPY-NOTES

[lib/tusCards.ts](../../lib/tusCards.ts), [lib/catalogEditing.test.ts](../../lib/catalogEditing.test.ts), [app/editor.tsx](../../app/editor.tsx). Konum: createTusCard/updateTusCardByCardId; editor save path. Kapsam: Kişisel not oluşturma/düzenleme yolu ve odaklı testler; bütün native klavyeler değil. Erişim: `current-source-and-test-locations-recorded; focused-sections-compared-not-every-line`.

### COPY-TIME

[lib/stopwatchStore.ts](../../lib/stopwatchStore.ts), [lib/studyCalendar.ts](../../lib/studyCalendar.ts), [lib/studyCalendar.test.ts](../../lib/studyCalendar.test.ts), [lib/studyPlans.ts](../../lib/studyPlans.ts). Konum: study_sessions; aggregateStudyCalendar; generateDetailedPlan. Kapsam: Yerel süre kayıtları ve plan üretimi; çalışmanın öğrenme etkinliği ölçülmez. Erişim: `current-source-and-test-locations-recorded; focused-sections-compared-not-every-line`.

### COPY-FSRS

[lib/fsrs.ts](../../lib/fsrs.ts), [lib/fsrsScheduler.ts](../../lib/fsrsScheduler.ts), [lib/settingsStore.ts](../../lib/settingsStore.ts), [lib/fsrsAnkiParity.test.ts](../../lib/fsrsAnkiParity.test.ts). Konum: FSRS-6 state, target retention; fsrsEnabled default false. Kapsam: Açık FSRS ve kayıtlı bellek durumu; her kullanıcı için gerçekleşecek başarı olasılığı değil. Erişim: `current-source-and-test-locations-recorded; focused-sections-compared-not-every-line`.

### COPY-CLASSIC

[lib/scheduler.ts](../../lib/scheduler.ts), [lib/sm2AnkiParity.test.ts](../../lib/sm2AnkiParity.test.ts). Konum: classic answer interval/ease and recorded Anki parity probes. Kapsam: Testli klasik alt küme; bütün Anki istemcileriyle tam eşitlik değil. Erişim: `current-source-and-test-locations-recorded; focused-sections-compared-not-every-line`.

### COPY-LOCAL

[lib/db.ts](../../lib/db.ts), [lib/webDb.ts](../../lib/webDb.ts), [lib/stopwatchStore.ts](../../lib/stopwatchStore.ts), [lib/webAppContentSecurityPolicy.ts](../../lib/webAppContentSecurityPolicy.ts). Konum: native SQLite / web IndexedDB / local study sessions. Kapsam: Depo mimarisi; bütün dağıtımların ağ trafiği bağımsız ölçülmedi. Erişim: `current-source-and-test-locations-recorded; focused-sections-compared-not-every-line`.

### COPY-PACK

[lib/bkaCatalogAsset.ts](../../lib/bkaCatalogAsset.ts), [lib/bkaCatalog.ts](../../lib/bkaCatalog.ts), [lib/bkaCatalog.install.test.ts](../../lib/bkaCatalog.install.test.ts), [lib/catalogPurchases.ts](../../lib/catalogPurchases.ts). Konum: bundled asset, install transaction, payment-required build switch. Kapsam: iPhone yerel paket; web ilk paket indirmesi ağ ister. Beta erişimi varsayılan ödeme-kapalı yapılandırmasıdır. Erişim: `current-source-and-test-locations-recorded; focused-sections-compared-not-every-line`.

### COPY-UPGRADE

[lib/bkaCatalog.ts](../../lib/bkaCatalog.ts), [lib/catalogNoteEdits.ts](../../lib/catalogNoteEdits.ts), [lib/catalogLearnerState.ts](../../lib/catalogLearnerState.ts), [lib/bkaCatalog.install.test.ts](../../lib/bkaCatalog.install.test.ts). Konum: replaceInstalledCatalog; preserveCatalogNoteEdits; carryCatalogLearnerState; refresh fixture. Kapsam: Tamdan tama güncelleme; alan koruması id/GUID/not türü, kart durumu id/noteId/ordinal eşleşmesine bağlı. Erişim: `current-source-and-test-locations-recorded; focused-sections-compared-not-every-line`.

### COPY-BACKUP

[lib/backupSnapshot.ts](../../lib/backupSnapshot.ts), [lib/exportNotes.ts](../../lib/exportNotes.ts), [lib/exportAnkiPackage.ts](../../lib/exportAnkiPackage.ts), [lib/catalogProtection.ts](../../lib/catalogProtection.ts). Konum: catalog notes omitted; catalog export guards. Kapsam: Katalog alan metinleri yedek/dışa aktarmaya girmez; kendi kartları ve katalog ilerleme yedeği ayrı konulardır. Erişim: `current-source-and-test-locations-recorded; focused-sections-compared-not-every-line`.

### COPY-TRANSFER

[lib/importApkg.ts](../../lib/importApkg.ts), [lib/exportAnkiPackage.ts](../../lib/exportAnkiPackage.ts), [lib/ankiPackageRoundtrip.test.ts](../../lib/ankiPackageRoundtrip.test.ts), [docs/ANKI_COMPATIBILITY.md](../../docs/ANKI_COMPATIBILITY.md). Konum: personal apkg/colpkg transfer; current documented subset. Kapsam: Kişisel paketler ve uyum matrisi sınırları; bütün Anki paketleri/eklentileri garantisi değil. Erişim: `current-source-and-test-locations-recorded; focused-sections-compared-not-every-line`.

### COPY-REF

[docs/kartlar/referans-sistemi-2026-10-26/referanslar.json](../../docs/kartlar/referans-sistemi-2026-10-26/referanslar.json), [website/src/data/generated/references-summary.json](../../website/src/data/generated/references-summary.json), [docs/claims/catalog-provenance.json](../../docs/claims/catalog-provenance.json), [docs/claims/reference-note-diffs.jsonl](../../docs/claims/reference-note-diffs.jsonl). Konum: fbd7d94 historical preassessment counts; a78ae1f pre-exam flags; current package difference. Kapsam: Önceki içerik kararlarının kaydı ve aritmetiği. Soru/kart klinik eşleşmeleri bu sayımla yeniden onaylanmaz. Erişim: `current-source-and-test-locations-recorded; focused-sections-compared-not-every-line`.

### COPY-DEMO

[website/src/data/generated/demo-cards.json](../../website/src/data/generated/demo-cards.json), [website/scripts/build-data.mjs](../../website/scripts/build-data.mjs), [website/scripts/demo-editorial.mjs](../../website/scripts/demo-editorial.mjs), [docs/claims/browser-demo-payload-verification.json](../../docs/claims/browser-demo-payload-verification.json). Konum: 11 home samples; source adaptations; actual reveal/grade payload checks. Kapsam: Güncel uyarlanmış örnekler; eski paketin birebir metni veya bağımsız hekim onayı değil. Erişim: `current-source-and-test-locations-recorded; focused-sections-compared-not-every-line`.

### COPY-REF-UI

[website/src/pages/referanslar.astro](../../website/src/pages/referanslar.astro), [website/public/data/references.json](../../website/public/data/references.json), [website/scripts/verify-search-output.mjs](../../website/scripts/verify-search-output.mjs). Konum: public projection fields and official archive links. Kapsam: Yayımlanan özet alanları; kaynak ÖSYM sorusunun tıbbi çözümünü yeniden doğrulamaz. Erişim: `current-source-and-test-locations-recorded; focused-sections-compared-not-every-line`.

### COPY-STATS

[app/stats.tsx](../../app/stats.tsx), [lib/ankiStats.ts](../../lib/ankiStats.ts), [lib/reviewLogger.ts](../../lib/reviewLogger.ts), [lib/statsScreen.test.ts](../../lib/statsScreen.test.ts). Konum: review-time queries, answerButtons/futureDue, local deck/range scope. Kapsam: Kart cevapları ve kayıtlara dayalı istatistikler. Saat ölçümü genel dikkat veya konu hâkimiyeti ölçümü değildir. Erişim: `current-source-and-test-locations-recorded; focused-sections-compared-not-every-line`.

### COPY-MEDIA

[app/editor.tsx](../../app/editor.tsx), [components/MediaAttachButton.tsx](../../components/MediaAttachButton.tsx), [lib/catalogEditing.test.ts](../../lib/catalogEditing.test.ts), [lib/photoEdit.test.ts](../../lib/photoEdit.test.ts). Konum: MediaAttachButton photo/recorder/editor handoff; saved HTML media fields. Kapsam: Kod ve deterministik medya/alan testleri; bu tur kamera/mikrofon fiziksel cihaz smoke’u yapılmadı. Erişim: `current-source-and-test-locations-recorded; focused-sections-compared-not-every-line`.

### COPY-PLATFORM

[AGENTS.md](../../AGENTS.md), [app.json](../../app.json), [lib/accountConfig.ts](../../lib/accountConfig.ts), [docs/ANKI_COMPATIBILITY.md](../../docs/ANKI_COMPATIBILITY.md). Konum: iPhone release target; web preview; optional account without collection synchronization. Kapsam: Yayın hedefi ve uygulanan kod. Her Mac/Windows/iPad/Android tarayıcı sürümü canlı sınanmadı. Erişim: `current-source-and-test-locations-recorded; focused-sections-compared-not-every-line`.

### COPY-SUPPORT

[website/src/pages/destek.astro](../../website/src/pages/destek.astro), [website/src/config.ts](../../website/src/config.ts). Konum: Support-page mailto and GitHub destinations only; operational delivery not confirmed. Kapsam: Sayfada kanal bulunur; tusankim.com DNS/e-posta teslimi ve yanıt süresi doğrulanmış değil. Erişim: `current-source-and-test-locations-recorded; focused-sections-compared-not-every-line`.

### COPY-PUBLISHER

[website/src/data/faqs.json](../../website/src/data/faqs.json), [website/src/data/founder.json](../../website/src/data/founder.json), [website/src/config.ts](../../website/src/config.ts). Konum: publisher identity, pricing plan, editorial-status and invitation wording. Kapsam: Yayıncının güncel beyanı/niyeti; dışarıdan bağımsız onay veya gelecekteki sözün gerçekleşme kanıtı değil. Erişim: `current-source-and-test-locations-recorded; focused-sections-compared-not-every-line`.

### COPY-GUIDE

[website/src/pages/sss.astro](../../website/src/pages/sss.astro), [website/src/pages/kurucu.astro](../../website/src/pages/kurucu.astro), [docs/user-guide/README.md](../../docs/user-guide/README.md). Konum: linked guide, FAQPage schema and AboutPage source. Kapsam: İçerik/yönlendirme varlığı; her kılavuz cümlesinin bu tur yeniden onayı değil. Erişim: `current-source-and-test-locations-recorded; focused-sections-compared-not-every-line`.
