---
id: note-types
title: Not türleri ve kart şablonları
summary: Hazır not türleri, alanlar, kart şablonları, şablon söz dizimi, stil ve bir notun türünü değiştirme.
order: 9
web_path: /yardim/not-turleri
app_help: help?article=note-types
app_screens:
  - "Not türleri — app/note-types.tsx"
  - "Not türünü düzenle — app/note-type.tsx"
  - "Not türü seçici — components/NoteTypePickerModal.tsx"
  - "Not türünü değiştir (Kartlarım) — components/browser/BrowserDialogs.tsx"
verified_against: master c6108e6 (2026-10-25)
---

# Not türleri ve kart şablonları

Bir **not türü**, notun hangi alanlardan oluştuğunu ve bu alanlardan hangi kartların hangi
görünümle üretileceğini belirlemektedir (bkz. [Temel kavramlar](02-key-concepts.md#note-types)).
Not türleri **Not türleri** ekranında yönetilmektedir.

<a id="note-types-list"></a>
## Not türleri ekranı
<!-- Uygulamada: Not türleri başlığının sağındaki ⓘ (yeni, app/_layout.tsx:765-776 headerRight) bilgi sayfasının "Daha fazla bilgi" bağlantısı → bu bölüm -->

Ekran, kart ekleme ekranında **Tür:** satırına dokunulup **Not türlerini yönet…** seçilerek
açılmaktadır. Seçili türün düzenleyicisine doğrudan gitmek için aynı ekrandaki **Kartlar:** satırı
kullanılmaktadır.

Her satırda türün adı, not sayısı, alan sayısı, şablon sayısı ve türü (standart veya boşluk
doldurma) yazmaktadır. Bir satıra dokunulduğunda **Not türünü düzenle** ekranı açılmaktadır.
iPhone'da ekran aşağı kaydırılarak kapatılmaktadır.

<a id="add-note-type"></a>
**+ Yeni not türü**, başlangıç noktasını sormaktadır: **Ekle: Temel**, **Ekle:
Boşluklu** gibi hazır bir tür (uygulamayla geldiği hâliyle) veya **Kopyala: …** ile kullanıcının
kendi türlerinden biri (alanları, şablonları ve stiliyle) seçilebilmektedir. Ardından yeni türe bir
ad verilir ve **Oluştur** düğmesine dokunulur; aynı adda bir tür varsa ad kabul edilmemektedir. Yeni
tür hemen düzenlemeye açılmaktadır.

<a id="delete-note-type"></a>
Kullanıcının oluşturduğu veya içe aktardığı bir tür, düzenleyicinin en altındaki **Not türünü sil**
ile silinmektedir. Onay penceresi türle birlikte kaç not ve kartın silineceğini göstermekte, tekrar
geçmişi ise korunmaktadır. Silmeden önce geri yüklenebilir bir güvenlik yedeği alınmaktadır;
silme işlemi bu yedeğin **Yedekler**'den geri yüklenmesiyle geri alınabilmektedir. Hazır türler ve
TUS Kartları paketinin türleri silinememektedir.

<a id="stock-types"></a>
## Hazır not türleri

| Tür | Alanlar | Ürettiği kartlar |
| --- | --- | --- |
| **Temel** | Ön, Arka | 1 kart: ön → arka |
| **Temel (ve ters kart)** | Ön, Arka | 2 kart: ön → arka ve arka → ön |
| **Temel (seçimli ters kart)** | Ön, Arka, Tersini Ekle | Ön → arka; **Tersini Ekle** doluysa ters kart da |
| **Temel (yanıtı yazarak)** | Ön, Arka | 1 kart; çalışma sırasında **Arka** yazılarak cevaplanır |
| **Boşluklu** | Metin, Arka Ek | Her boşluk numarası (`c1`, `c2`…) için 1 kart |
| **Çoktan Seçmeli** | Soru, A, B, C, D, E, Doğru şık, Açıklama | 1 kart: soru ve şıklar → doğru şık ve açıklama (bkz. [5 şıklı soru](08-adding-and-editing.md#multiple-choice)) |

Türkçe arayüzde alan adları çevrilmiş olarak görünmektedir (**Ön**, **Arka**, **Metin**).
Şablonlarda ise alanların gerçek adları kullanılmaktadır: `Front`, `Back`, `Text`, `Back Extra`,
`Add Reverse`; çoktan seçmeli türde `Question`, `A`–`E`, `Answer` ve `Explanation`. Not türü düzenleyicisi bu gerçek adları göstermektedir.

<a id="fields"></a>
## Alanlar

**ALANLAR** bölümünde her alanın adı, ↑ ↓ ile sırası ve ✕ ile silme düğmesi bulunmaktadır.

- **Ad değiştirmek:** Ad yazıldıktan sonra kutudan çıkılır veya Return'e dokunulur. Şablonlardaki
  bütün başvurular yeni ada çevrilmekte ve değişiklik **Kaydet** ile saklanmaktadır.
- **Eklemek, taşımak, silmek:** **+ Alan ekle**, ↑ ↓ ve ✕ **hemen** uygulanmakta ve bu türdeki
  bütün notlar o anda güncellenmektedir. **Kapat** bu değişiklikleri geri almamaktadır ve geri alma
  olanağı bulunmamaktadır. Silinen alanın her nottaki içeriği de silinmektedir; silmeden önce onay
  istenmektedir.
- **Kurallar:** Ad `#`, `^` veya `/` ile başlayamaz; `:`, `{`, `}` veya `"` içeremez. İki alan
  (büyük/küçük harf farkı gözetilmeden) aynı adı taşıyamaz. Her türde en az bir alan
  bulunmaktadır.
- **Boşluklu türler:** Alanlar eklenmekte, taşınmakta ve silinmektedir. Kartlar,
  şablonun `cloze:` ile okuduğu alandaki boşluklardan oluşmaktadır; bu alan silinirken onay
  penceresi kartların boş kalacağını belirtmektedir.
- **Görüntü Örtme ve TUS Kartları paketinin türleri:** Alan eklenemez, taşınamaz ve silinemez.

Bir alanın her yeni notta son değerini koruması için kart ekleme ekranındaki 📌 düğmesi
kullanılmaktadır (bkz. [Sabitlenen alanlar](08-adding-and-editing.md#sticky-fields)).

<a id="card-types"></a>
## Kart türleri

Bir türün her **kart türü** (şablonu) nottan ayrı bir kart üretmektedir. Birden fazla şablon varsa
**KART TÜRLERİ** başlığının altında `1: Card 1`, `2: Card 2` gibi düğmeler görünmekte ve düzenlenecek
şablon buradan seçilmektedir. Bir şablon, ön yüzünde en az bir dolu alan gösterdiğinde kart
üretmektedir. Boşluk doldurma türlerinde tek şablon bulunmakta, kart sayısını metindeki boşluk
numaraları belirlemektedir.

<a id="templates"></a>
## Ön yüz ve arka yüz şablonları
<!-- Uygulamada: Not türünü düzenle başlığının sağındaki ⓘ (yeni, app/_layout.tsx:777-785 headerRight) bilgi sayfasının "Daha fazla bilgi" bağlantısı → bu bölüm -->

**ÖN YÜZ (SORU)** kartın soru tarafını, **ARKA YÜZ (CEVAP)** cevap tarafını tanımlamaktadır. İkisi de
HTML ve süslü parantezli yer tutuculardan oluşmaktadır. **ÖNİZLEME** yapılan değişikliği örnek
metinle hemen göstermektedir. **Temel** türün şablonları şu şekildedir:

```
Ön yüz:   {{Front}}
Arka yüz: {{FrontSide}}
          <hr id=answer>
          {{Back}}
```

`{{FrontSide}}` soru tarafını cevabın üstünde yeniden göstermektedir. `<hr id=answer>` iki tarafı
ayıran çizgidir ve cevap açıldığında sayfa bu çizgiye kaydırılmaktadır. Şablon değişiklikleri bu
türdeki **bütün notları** etkilemekte ve **Kaydet** ile saklanmaktadır.

<a id="field-replacements"></a>
## Alan yerleştirme
<!-- Uygulamada: ÖN YÜZ (SORU) etiketinin altındaki "Şablon söz dizimi" bağlantısı (yeni, app/note-type.tsx:250) → bu bölüm -->

`{{Alan adı}}` alanın içeriğini yerleştirmektedir. Uygulamanın kendisinin doldurduğu özel alanlar da
bulunmaktadır:

| Yazım | Gösterdiği |
| --- | --- |
| `{{Tags}}` | Notun etiketleri |
| `{{Deck}}`, `{{Subdeck}}` | Destenin tam adı, en alttaki deste adı |
| `{{Type}}`, `{{Card}}` | Not türünün adı, kart türünün adı |
| `{{CardFlag}}` | Kartın bayrağı (`flag0`…`flag7`); stil için kullanılır |
| `{{CardID}}` | Kartın numarası |

Alanın önüne bir süzgeç yazılabilmektedir:

- `{{text:Front}}` HTML biçimini atmakta ve düz metni göstermektedir.
- `{{hint:Back}}` alanı bir bağlantının arkasına saklamaktadır; alan dokunulunca açılmaktadır.
- `{{furigana:Front}}`, `{{kana:Front}}`, `{{kanji:Front}}` `kelime[okunuş]` yazımını
  işlemektedir.
- `{{nc:Front}}` aksan işaretlerini kaldırmaktadır.

Tanınmayan bir süzgeç (örneğin bir Anki eklentisine ait olan) yok sayılmakta ve alan olduğu gibi
gösterilmektedir.

<a id="conditionals"></a>
## Koşullu bölümler

- `{{#Alan}} … {{/Alan}}` arasındaki kısım yalnızca alan doluysa gösterilmektedir.
- `{{^Alan}} … {{/Alan}}` arasındaki kısım yalnızca alan boşsa gösterilmektedir.

Yalnızca boşluk ve satır sonu içeren alan boş sayılmaktadır. **Temel (seçimli ters kart)** türünün
ikinci şablonu bu yolla çalışmaktadır: `{{#Add Reverse}}{{Back}}{{/Add Reverse}}`. **Tersini Ekle**
boşken ön yüzde hiçbir dolu alan kalmadığı için ters kart üretilmemektedir. Boşluk doldurma
türlerinde `{{#c1}} … {{/c1}}` yalnızca 1 numaralı boşluğun kartında gösterilmektedir.

<a id="cloze-templates"></a>
## Boşluk doldurma şablonları

Boşluklu türün şablonları `{{cloze:Text}}` (ön yüz) ve `{{cloze:Text}}<br>{{Back Extra}}` (arka
yüz) biçimindedir. `cloze:` süzgeci o kartın numarasındaki boşluğu soru yüzünde `[...]` (veya ipucu)
olarak gizlemekte, cevap yüzünde göstermektedir. `{{cloze-only:Text}}` yalnızca gizlenen kısımları
göstermektedir. Bir türde birden fazla alan `cloze:` ile kullanılabilmekte ve kartlar bütün bu
alanlardaki numaralardan üretilmektedir. Gizlenen kısmın görünümü stilde `.cloze` sınıfıyla
değiştirilmektedir.

<a id="typed-answer"></a>
## Yazarak cevap

Ön yüze `{{type:Back}}` eklendiğinde çalışma sırasında bir yazı kutusu çıkmakta, arka yüzdeki aynı
`{{type:Back}}` ise yazılan cevapla doğru cevabın karşılaştırmasını göstermektedir. **Temel (yanıtı
yazarak)** türü buna örnektir. Diğer biçimler şunlardır:

- `{{type:cloze:Text}}`: Boşluk doldurma kartında gizlenen kısmı yazdırır.
- `{{type:nc:Back}}`: Karşılaştırmada aksan işaretlerini dikkate almaz.

Bir kartta tek yazı kutusu bulunabilmektedir. Kutunun çalışma sırasındaki görünümü ve ilgili ayarlar
[Çalışma ekranı](05-studying.md#typed-answer) bölümünde anlatılmaktadır.

<a id="tts"></a>
## Sesli okuma (TTS)

`{{tts tr_TR:Front}}` alanı karta yazmadan sesli okutmaktadır. Dil kodu `tr_TR`, `en_US` gibi
yazılmaktadır. `{{tts en_US speed=1.2:Back}}` örneğindeki `speed=` hızı ayarlar; `voices=` ise
tercih edilen sesleri sıralamaktadır. Birden fazla alanı ve sabit metni birlikte okutmak için
`[anki:tts lang=tr_TR]{{Front}} — {{Back}}[/anki:tts]` yazılabilmektedir. Okuma iPhone'da yüklü
seslerle yapılmaktadır. Okumanın çalışma sırasındaki davranışı için bkz.
[Çalışma ekranı](05-studying.md#audio-and-tts).

<a id="styling"></a>
## Stil (CSS)

**STİL (CSS)** kutusu bu türün bütün kartlarına uygulanmaktadır. Kullanılabilecek sınıflar
şunlardır:

- `.card`: Kartın tamamı; yazı tipi, boyut, renk ve zemin buraya yazılır.
- `.card1`, `.card2`: Yalnızca o kart türü.
- `.nightMode`: Uygulama karanlık temadayken. Örnek: `.nightMode .cloze { color: lightblue; }`
- `.iphone`: Kart iPhone'da gösterilirken.

Şablonun içine `<style>` bloğu da yazılabilmektedir. Güvenlik nedeniyle internetten yüklenen
dosyalar (`@import`, uzak `url(...)`) kaldırılmaktadır; arka plan resmi gibi dosyaların
koleksiyondaki medyadan gelmesi gerekmektedir.

<a id="validation"></a>
## Kaydederken yapılan denetimler

**Kaydet**, sorun varsa türü kaydetmemekte ve **Not türü kaydedilemedi** başlığıyla her sorunu bir
satırda göstermektedir. Örnekler:

- **“Back” adı birden fazla alanda kullanılıyor.**
- Bir şablonun türde olmayan bir alanı kullanması.
- `{{#Alan}}` veya `{{^Alan}}` açılıp `{{/Alan}}` ile kapatılmaması ya da açılmamış bir `{{/Alan}}`.
- Ön yüzün hiçbir alan kullanmaması (bu şablondan kart üretilemez).
- Boşluk doldurma türünde ön yüzde `{{cloze:...}}` olmaması.

Hata düzeltildikten sonra yeniden **Kaydet** düğmesine dokunulmaktadır. Kaydetmeden çıkılırken
**Değişiklikler atılsın mı?** sorusu gelmektedir.

<a id="change-note-type"></a>
## Bir notun türünü değiştirme

Var olan bir notun türü kart ekleme ekranından değil, **Kartlarım** ekranından değiştirilmektedir
(seçim için bkz. [Kartlarım ve arama](10-browser-and-search.md)):

1. Bir satıra basılı tutularak seçim başlatılır ve değiştirilecek notlar seçilir.
2. Alttaki **Diğer** düğmesine, ardından **Not türünü değiştir**'e dokunulur.
3. Yeni tür seçilir.

Alanlar önce adlarına, sonra sıralarına göre eşleştirilmektedir; şablonlar da aynı şekilde
eşleştirilmektedir. Yeni türde karşılığı olan kartlar çalışma geçmişini ve zamanlamasını
korumaktadır. Karşılığı olmayan kartlar varsa **Kartlar silinsin mi?** penceresi kaç kartın
silineceğini sormakta, bu kartların tekrar geçmişi ise saklanmaktadır. Boşluk doldurma türüne
geçişte bütün kartlar korunmaktadır. İşlem bittiğinde gelen penceredeki **Geri al** değişikliği bir
kez geri almaktadır. TUS Kartları paketindeki notların türü değiştirilememektedir.

<a id="not-supported"></a>
## Bu sürümde olmayanlar

- Bir türe kart türü (şablon) eklemek, silmek veya adını değiştirmek.
- Sıralama alanını ve alan seçeneklerini (yazı tipi, boyut, sağdan sola, açıklama) değiştirmek.
  İçe aktarılan türlerin yazı tipi, boyut ve sağdan sola ayarı kart ekleme ekranında
  kullanılmaktadır.
- Şablona tanımlanmış farklı deste (deste geçersiz kılma); yeni kartlar seçilen desteye
  eklenmektedir.

> **Anki'den farkı:** Şablonlardaki betikler (JavaScript) güvenlik nedeniyle çalıştırılmamaktadır;
> bu nedenle bu tür kartlar sade görünebilmekte ve MathJax'i kart içi betikle özelleştirmek de
> çalışmamaktadır. Görüntü örtme (Image Occlusion) maskelerinin renkleri kısa bir paletten
> seçilmektedir. Eklentilere ait süzgeçler yok sayılmaktadır.

## İlgili konular

- [Kart ekleme ve düzenleme](08-adding-and-editing.md)
- [Kartlarım ve arama](10-browser-and-search.md)
- [Çalışma ekranı](05-studying.md)
- [Anki ile birlikte kullanma](19-using-with-anki.md)
