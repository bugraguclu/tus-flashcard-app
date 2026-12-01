# BKA TUS kart düzeltmeleri

## 1 Aralık 2026 — not türleri TusAnkim'in kendi türleri oldu

Paket bugüne kadar üçüncü taraf bir boşluk doldurma not türünün üzerinde duruyordu: türün adı,
logosu, bağlantıları, stil dosyası ve hiçbir notta kullanılmayan sekiz kaynak alanı pakette
taşınıyordu. `scripts/rebrand-catalog-note-types.py` bunları paketten çıkardı. Kart içeriğine
dokunulmadı.

- Not türleri: `Cloze-AnKingMaster` → **`TusAnkim Boşluk Doldurma`**,
  `Basic (type in the answer)-26ee6` → **`TusAnkim Temel (cevap yazmalı)`** (şablonu `{{type:Geri}}`
  ile cevap yazdırır). Not türü kimlikleri aynı kaldı; kurulu kataloglar öksüz kalmaz.
- Boşluk doldurma türünün alanları: on alandan `Text` ve `Extra` kaldı. Kaldırılan sekiz alan
  7.638 notun tamamında boştu (betik boş olmayan tek alan bulsa durur). Alan adları `Text`/`Extra`
  olarak bırakıldı: bu dizindeki yamalar alanları bu adlarla gösterir.
- Şablon ve stil TusAnkim için baştan yazıldı: ön yüzde boşluklu metin; arka yüzde metin ve,
  yalnız `Extra` doluysa, bir çizgi ile ek açıklama. Bağlantı, logo, betik, uzak istek, sayaç,
  etiket çubuğu ve ipucu düğmesi yoktur. Ortalı 28 px metin, kalın boşluk, daha küçük italik ek
  açıklama ve gece modu korunur; satır yüksekliği birimsizdir.
- Medya: `_AnKingRound.png` arşivden ve medya listesinden çıktı (49 → 48 dosya). Hiçbir not bu
  dosyaya başvurmuyordu.
- Değişmeyenler (betik her çalıştırmada denetler): not kimlikleri, GUID'ler, etiketler, `sfld`,
  `csum`, `mod`, `Text` ve `Extra` içerikleri, bütün kart satırları, desteler, ön ayarlar,
  koleksiyon ayarları ve temel notlar. Eski satırlar boş sayfalarda okunur kalmasın diye
  veritabanı dosyası yeniden kuruldu (`VACUUM`); ham baytlarda eski adlar aranır.
  `PRAGMA integrity_check = ok`. Betik yeniden çalıştırılabilir: hedef durumdaki pakette hiçbir
  şey yazmaz.
- Manifest ve `.tuspack` yeni paketten üretildi (paket SHA-256
  `d85710115b2463ce47e25c262c893beb33fd45ca3d49efda21cd2ce670386db6`; 9.575 kart / 12 ders /
  106 konu / 48 medya).
- Kurulu koleksiyonlar: paket hash'i değiştiği için bir sonraki erişim denetiminde katalog
  yenilenir. Çalışma ilerlemesi, etiketler, deste/ön ayar seçimleri ve öğrencinin düzenlediği
  alanlar korunur; öğrencinin kaldırılan alanlardan birine yazdığı metin kesilmez, `Extra`'nın
  altına taşınır (`lib/catalogFieldFit.ts`). Logo dosyası, yalnız paketin dosyasıyla bayt bayt
  aynıysa ve hiçbir not türü ona başvurmuyorsa medya klasöründen silinir
  (`lib/catalogRetiredMedia.ts`). Öğrencinin aynı kimlikle içe aktardığı kendi not türü ve
  notları olduğu gibi kalır (`lib/bkaCatalog.rebrand.test.ts`).
- Bu dizindeki `*.patch.json` dosyalarının `noteType` alanı ve eski raporlardaki 49 medya
  sayıları, yazıldıkları günkü paketi anlatan tarihsel kayıtlardır; değiştirilmedi.
- Sitenin üretilmiş verisi yeniden üretilemedi: `website/scripts/build-data.mjs` bu değişiklikten
  bağımsız olarak, hCG demo kartının `Extra` beklentisinde duruyor (pakette bu notun `Extra`
  alanı boş).

## 26 Kasım 2026 — kalan yedi dersin editoryal sadeleştirmesi pakette

Pediatri (364), Dahiliye (331), Deneme ve Soru (290), FHE (47), Genel Cerrahi (173), Kadın Doğum
(121) ve Küçük Stajlar (124) — toplam **1.450 not, 1.748 alan** — pakete alındı. İlk tur
(17 Ekim, `kartlar` dalı f3266d5) özgün BKA kartlarıyla yan yana ikinci kez denetlendi: sonradan
eklenen arka yüz açıklamaları, eş ad ve açıklama parantezleri, liste üyeleri, kılavuz ve kaynak
atıfları kaldırıldı; yeniden yazımda kaybolan özgün bilgiler geri geldi. Önce/sonra tablosu ders
sahibince satır satır onaylandı.

- Alan kayıtları: `<ders>-editorial.json` (`notes` önce/sonra, `scope`, sınır özetleri,
  `noteRowsBefore`, `needsExpert`). Dersler bu sırayla uygulandı; her dersin sınır özeti kendi
  öncesindeki pakete göredir.
- Deneme ve Soru'da `Ön`/`Geri` alanlı temel notlar da vardır; betik cloze ordinalini yalnız
  cloze notlarında denetler.
- `needsExpert` listesindeki 39 not uzman kararı bekler; değişiklik önerilmeyenler (19) olduğu
  gibi bırakıldı.
- Bu tur önceki bazı içerik düzeltmelerini özgün kart hükmüne döndürdü (örnekler: Hextend,
  3H, diyabette LDL hedefi, cerrahi steroid dozu); `catalogContentCorrections.test.ts` bu
  kartlarda artık yeni kaydı izler.
- Ders yamalarının `after` alanları ve `editorialHistory` kayıtları, manifest (konu alt destesi
  dışında kalan kart sayısı 2.625'ten 2.682'ye çıkar), `.tuspack` ve sitenin üretilmiş verisi yeni paketten
  yeniden üretildi.

## 25 Kasım 2026 — beş dersin editoryal sadeleştirmesi pakette

17 Ekim'de hazırlanan beş ders turu (Farmakoloji 122, Patoloji 124, Anatomi 97,
Mikrobiyoloji 70, Biyokimya 29 — toplam **442 not**) dağıtılan pakete alındı. Kartlara
sonradan eklenmiş açıklamalar ve kaynak/tarih notları kaldırıldı, gereken düzeltmeler
kartın kendi metnine işlendi. Yalnız bu 442 notun `Text`/`Extra` alanları (ve `sfld`,
`csum`, `mod`) değişti; kartlar, kimlikler, medya, `col` ve diğer 7.279 not eski paketle
bayt bayt aynıdır. Metin değişince 25 kart başka konu alt destesine düşer (manifestteki
konu sayıları).

- Alan kayıtları: `<ders>-editorial.json` (önce/sonra, kapsam ve sınır özetleri);
  `scripts/apply-catalog-editorial.py` bunları sırayla uygular ve kimlik, medya, cloze
  ordinali ile diğer dersleri doğrular.
- Ders yamalarının (`biyokimya`, `mikrobiyoloji`, `patoloji`, `anatomi` ve Farmakoloji
  JSON'u) `after` alanları paketle eşleşir.
- Paket güncellenince kurulu katalog yenilenir: çalışma ilerlemesi ve öğrencinin kendi
  düzenlediği alanlar korunur (`lib/bkaCatalog.install.test.ts`).
- Ders Excel çalışma kitapları bu değişikliğe alınmadı (dosya meta verisi kişisel bilgi
  taşıyor); depodaki Farmakoloji Excel'i eski alanları gösterir. `*-editorial.md`
  dosyalarındaki Excel ve "tüm dersler önce/sonra" bağlantıları depoda olmayan çalışma
  dosyalarını gösterir; güncel kaynak JSON kayıtlarıdır.
- Kalan yedi ders 26 Kasım 2026'da pakete alındı (aşağıda).

Bu dizin, paketle gelen BKA TUS kataloğunun (`assets/catalog/bka-tus-complete.apkg`) ders ders
önerilen kart düzeltmelerini tutar. Dosyalar `scripts/apply-all-catalog-patches.py` ile özgün pakete
(`package.sha256`) uygulanır; ardından `.tuspack` ve `bka-manifest.json` yeniden üretilir.

Yöntem, Farmakoloji için hazırlanan "BKA TUS · Farmakoloji — kart düzeltmeleri (önce / sonra)"
çalışma kitabının birebir aynısıdır: AI Rehberi'nin değişmez kuralları, öncelik sırası, dört
kritiklik düzeyi, kural kodları (YP1–BÇ1), Kısaltma Sözlüğü ve Yazım Birliği tablosu. Farmakoloji
o çalışma kitabında olduğu için burada yer almaz.

## Dosyalar

Her ders kendi dosyasındadır: `<ders>.patch.json` (`kadin-dogum`, `kucuk-stajlar`,
`genel-cerrahi`, `pediatri`, `dahiliye`, `patoloji`, `mikrobiyoloji`, `biyokimya`, `fhe`,
`anatomi`, `deneme-ve-soru`). Dersler katalog sırasının sonundan başlanarak hazırlanır ve
hazırlandıkça eklenir.

## Durum

9 Ekim son takipte **12 dersin tamamı** ön yüz sızıntıları ve soru–açıklama
çelişkileri için tarandı; **141 not / 328 mevcut kart** düzeltildi. APKG,
`.tuspack`, manifest ve her dersin güncel `after` alanları eşleşiyor.
[Tüm dersler takip raporu](all-course-front-followup.md) ve
[alan bazlı kayıt](all-course-front-followup.json) bu turun kapsamını kaydeder.
Aşağıdaki önceki denetim sayıları güncel kalan hata sayısı değildir; bu takip
önceki açık kaynak incelemelerinin tamamına onay vermez.

<!-- status:start -->
| Ders | Dosya | Not | Durum | Açık soru (`Doğrulama gerekli`) |
| --- | --- | ---: | --- | ---: |
| Kadın Doğum | `kadin-dogum.patch.json` | 524 | Tamam | 17 |
| Küçük Stajlar | `kucuk-stajlar.patch.json` | 484 | Tamam | 14 |
| Genel Cerrahi | `genel-cerrahi.patch.json` | 564 | Tamam | 27 |
| Pediatri | `pediatri.patch.json` | 1169 | Tamam | 40 |
| Dahiliye | `dahiliye.patch.json` | 995 | Düzenleme tamam; Kritik/Yüksek kalemlerin bağımsız kontrolü yapılmadı | 20 |
| Patoloji | `patoloji.patch.json` | 609 | Takip düzeltmeleri uygulandı; kaynak kapsam kontrolü bekliyor | Bkz. takip raporu |
| Biyokimya | `biyokimya.patch.json` | 484 | Takip düzeltmeleri uygulandı; kaynak kapsam kontrolü bekliyor | Bkz. takip raporu |
| Mikrobiyoloji | `mikrobiyoloji.patch.json` | 587 | Tamam | — |
| Deneme ve Soru | `deneme-ve-soru.patch.json` | 745 | Tamam | — |
| FHE | `fhe.patch.json` | 510 | Tamam | — |
| Anatomi | `anatomi.patch.json` | 381 | Tamam | — |
<!-- status:end -->

`reviewStage` alanı dosyanın aşamasını söyler:

- `complete`: düzenleme, bağımsız tıbbi kontrol, yazım birliği ve son okuma tamam. `Doğrulama
  gerekli` kalemleri editör kararı bekler; bu kalemlerin kart içeriği değiştirilmedi.
- `content-corrections-applied-source-review-pending`: takipteki somut kart düzeltmeleri pakete
  uygulanmıştır; kaynağı hatalı denetim kararlarının tüm tıbbi iddialara göre yeniden kapanması
  beklenir. Uygulanmış düzeltmeler geri alınmış değildir.
- `redo-in-progress`: ikinci tur kısmen tamamlandığında kullanılan geçici aşama. Bu yayındaki
  tüm derslerin ikinci turu tamamlandı.


## Dosya biçimi (`tusankim.catalog-corrections/v1`)

```jsonc
{
  "schema": "tusankim.catalog-corrections/v1",
  "course": "Kadın Doğum",
  "sourceDeck": "Kadın Doğum BKA",
  "package": { "path": "assets/catalog/bka-tus-complete.apkg", "sha256": "…" }, // düzeltmelerin dayandığı paket
  "noteType": "Cloze-AnKingMaster",
  "fieldNames": { "Text": "Metin", "Extra": "Ek bilgi (arka yüz)" },
  "applied": false,
  "summary": { "reviewedNotes": 524, "changedNotes": 0, "notesBySeverity": {}, "itemsByCategory": {}, "secondReview": {} }, // secondReview: ikinci okumadaki onay/düzelt/geri al sayıları
  "notes": [
    {
      "order": 1,                       // Excel'deki "Sıra": kritikliğe, sonra konuya göre
      "noteId": 1622730134243,          // Anki not kimliği
      "guid": "…",                      // Anki not GUID'i
      "topic": "Obstetri",              // uygulamadaki alt deste
      "severity": "Kritik",             // notun en yüksek kalem düzeyi
      "status": "changed",              // changed | html_only (yalnız görünmez HTML temizliği)
      "changedFields": "Metin",
      "fields": { "Text": { "before": "<ham HTML>", "after": "<ham HTML>" } },
      "changes": [                      // Excel'deki "Değişiklik Kalemleri"
        { "severity": "Kritik", "category": "Tıbbi doğruluk", "text": "\"MCP2\" → \"MCP-1\"", "rationale": "…" }
      ],
      "aiNote": "Ne: …\nNeden: …\nNasıl: [TD1, YP1] …\nKaynak: …",
      "decision": null,                 // editör: "Kabul" | "Ret" | "Düzeltilecek"
      "editorNote": null
    }
  ],
  "checkedUnchanged": [ { "noteId": 0, "topic": "…", "aiNote": "…" } ], // değişmeyen ama şüphesi araştırılan notlar
  "spelling": [ { "yazim": "…", "kural": "…" } ],       // dersin Yazım Birliği tablosu
  "abbreviations": [ { "kisaltma": "…", "acilim": "…" } ] // derste açılan kişisel kısaltmalar
}
```

- `before`, paketteki alanın birebir değeridir. Bir düzeltme yalnız `before` paketteki değerle
  hâlâ aynıysa uygulanmalıdır; değilse not o arada değişmiştir ve yeniden incelenir.
- Cloze numara kümeleri korunur (YP1). Yanlış tıbbi ifadeler kaldırıldığında bunlara bağlı
  bazı cloze parçaları da gerekçesi belirtilerek çıkarılmıştır; kart kimlikleri ve çalışma
  geçmişi korunur. Görseller, renkler ve kodlama harfleri korunmuştur (YP3).
- `Doğrulama gerekli` kategorisindeki kalemlerde içerik değiştirilmedi; şüphe gerekçede yazılıdır
  ve editörün kararını bekler.

## Doğrulama

Her ders dosyası teslimden önce makineyle denetlendi: her notun tam bir kez yer alması, cloze
numara kümesinin aynen kalması, HTML'in dengeli olması, görsel ve ses referanslarının
değişmemesi, `-->` oklarının ve yapıştırma artıklarının kalmaması, kritiklik–kategori uyumu
(AI Rehberi §5), Kritik ve Yüksek kalemlerde gerekçe ve her notta Ne / Neden / Nasıl biçiminde
AI notu. Kritik ve Yüksek düzeyli düzeltmeler ayrıca düzenleyiciden bağımsız ikinci bir okumayla
kaynaklara karşı denetlendi.

Patoloji/Biyokimya takip düzeltmeleri ve kaynak onay sınırı: [9 Ekim 2026 raporu](gemini-followup.md).

Son yayın kontrolündeki 11 odak notu ve iki ilişkili CVLM notu güncel pakette
düzeltildi: [13 not / 21 kart yüzü takip kaydı](publish-front-followup.md).
Alan bazlı önce/sonra, GUID, ordinal ve kaynak kanıtları
[`publish-front-followup.json`](publish-front-followup.json) içindedir. Bu dosya
yeni bir ders yaması değildir; mevcut ders yamalarının güncel `after` alanlarıyla
birlikte son uygulamanın dar kapsamını kaydeder. Açık ders denetimleri ayrıca sürer.

Ardından tüm derslere genişletilen takipte 141 not / 328 kart daha düzeltildi:
[son rapor](all-course-front-followup.md). Farmakoloji çalışma kitabındaki güncel
alanlar ve mevcut takip sekmelerinin ilgili kayıtları eşitlendi; önceki denetim
metinleri tarihsel kanıt olarak korundu. `npm run quality`: 156 dosya / 1.659 test.

## Kaynak bağlantıları ve kimlik kontrolü — 27 Kasım 2026

`npm run verify:catalog-citations`, bu dizindeki güncel JSON atıflarını NCBI ESummary ile
kontrol eder; tarihsel `before` alanlarını güncel onay saymaz. Kontrol edilen 234 PubMed ve
120 PMC kimliğinin tamamında yayın/kitap başlığı bulundu. `gemini-followup-sources.json`
içindeki 25 PubMed değiştirme kaydının başlıkları NCBI kayıtlarıyla eşleşti. Yayın varlığı ve
başlık eşleşmesi, bütün kart iddialarına tıbbi onay veya tam metnin okunmuş olduğu anlamına gelmez;
yukarıdaki açık kaynak incelemeleri sürer. Bazı yayıncılar otomatik erişimi 403/robot kontrolüyle
engellediğinden bu adreslerin tam metin erişimi doğrulanmış sayılmaz.

`deneme-ve-soru.patch.json` içindeki iki 404 kaynak düzeltildi:

- Not `1622361536939`: sıtma profilaksisi için CDC Yellow Book'un Malaria bölümü
  (`Prevention` / `Chemoprophylaxis`); tedavi sayfası profilaksi kaynağı yerine kullanılmadı.
- Not `1621108922950`: aynı Helena QuickGel CK Vis prosedürünün `Pro134Rev5.pdf`
  belgesi, üreticinin güncel `wp-content/uploads/2025/12/` adresine taşındı.

Her iki hedef HTTP 200 döndürüyor; CDC bölümü ve CK prosedürünün kimliği kontrol edildi.
Bu değişiklikler yalnız denetim atıflarını günceller; dağıtılan katalog alanları aynı kalır.
