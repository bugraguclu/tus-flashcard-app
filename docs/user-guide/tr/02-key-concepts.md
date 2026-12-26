---
id: concepts
title: Temel kavramlar
summary: Aralıklı tekrar, not, kart, deste, not türü, kart durumları ve cevap düğmeleri kısaca.
order: 2
web_path: /yardim/temel-kavramlar
app_help: help?article=concepts
app_screens:
  - "Yardım merkezi — app/help.tsx (yeni)"
  - "İlk açılış tanıtımı — help.firstRun.* (bkz. in-app/01-decks.md)"
verified_against: local d6b3cf3 (2026-11-27; içerik denetimi, docs/claims/start-help-claims.md)
---

# Temel kavramlar

Bu sayfada uygulamanın genelinde kullanılan terimler açıklanmaktadır. Kavramların çoğu Anki'deki
karşılıklarıyla aynıdır; farklı olan yerler ayrıca belirtilmiştir.

<a id="spaced-repetition"></a>
## Aralıklı tekrar nasıl işler?

**Aralıklı tekrar**, bir kartın belirli aralıklarla yeniden gösterildiği ve bir sonraki tekrar
zamanının önceki cevaplara göre belirlendiği çalışma yöntemidir. Genel öğrenme araştırmaları,
kendini test etmenin ve çalışmayı zamana yaymanın öğrenmeyi
desteklediğini göstermektedir. Ancak uygulama unutmanın tam olarak ne zaman gerçekleşeceğini
bilmemektedir; uygulamanın belirli bir TUS puan artışı sağladığını gösteren güvenilir bir kanıta da
rastlanmamıştır. TusAnkim tekrar zamanını verilen cevaplara ve ayarlara göre hesaplamaktadır:

1. Kartın sorusu görülür ve cevap akılda hatırlanmaya çalışılır.
2. **Cevabı göster** ile cevap açılır ve hatırlama düzeyi bir düğmeyle bildirilir.
3. Bir sonraki aralık kartın durumu, verilen cevap ve ayarlar kullanılarak hesaplanır. Aralığın her
   başarılı cevapta büyümesi garanti edilmemektedir; unutulan bir kartın hemen yeniden gösterilip
   gösterilmeyeceği de ayarlara bağlıdır.

Tamamlanmayan vadeli tekrarlar sonraki günlerde beklemeye devam etmektedir. Yeni kart temposu
kişinin ayırabildiği zamana göre ayarlanabilir; her gün çalışmak bir düzen önerisidir ve herkes
için en iyi program olduğu kanıtlanmamıştır.

<a id="notes-and-cards"></a>
## Not, alan ve kart

- **Not**, bir bilginin kendisidir ve **alanlara** bölünerek yazılmaktadır; örneğin **Ön** alanına
  soru, **Arka** alanına cevap yazılmaktadır.
- **Kart**, nottan şablona göre üretilen sorudur. Bir notun kaç kart ürettiği alanlarına ve
  şablonuna bağlıdır; aşağıda dolu alanlarla tipik örnekler verilmiştir ve her notun kartı olması
  gerekmemektedir:
  - Temel bir not tek kart üretmektedir (ön → arka).
  - "Ters kartlı" bir not iki kart üretmektedir (ön → arka ve arka → ön).
  - Boşluk doldurma (cloze) notu her farklı ve geçerli boşluk numarası için bir kart
    üretmektedir; aynı numaranın tekrarlanması ayrı kart oluşturmamaktadır.
  - Çoktan seçmeli (5 şıklı) not tek kart üretmektedir: soru ve A–E şıkları → doğru şık ve
    açıklama. Bkz. [5 şıklı soru](08-adding-and-editing.md#multiple-choice).
- Aynı nottan üretilen kartlara **kardeş kart** denmektedir. Bir not düzenlendiğinde bütün kardeş
  kartlar birlikte güncellenmektedir; böylece bir bilgi bir kez yazılıp farklı kartlarla
  sorgulanabilmektedir.

<a id="note-types"></a>
## Not türü

**Not türü**, bir notun hangi alanlardan oluştuğunu ve bu alanlardan hangi kartların hangi
görünümle üretileceğini belirlemektedir. Uygulamayla gelen hazır türler kullanılabilmekte veya yeni
türler oluşturulabilmektedir. Bkz. [Not türleri ve kart şablonları](09-note-types.md).

<a id="decks"></a>
## Deste ve alt deste

- **Deste**, birlikte çalışılacak kartların grubudur; örneğin "Farmakoloji".
- Desteler iç içe olabilmektedir. Adında `::` bulunan deste bir alt destedir:
  `Farmakoloji::Otonom sinir sistemi`, "Farmakoloji" destesinin altında görünmektedir.
- Bir üst deste seçildiğinde alt destelerinin uygun kartları da çalışma kapsamına girmektedir.
- Her kart tek bir destede bulunmaktadır; ancak aynı notun kardeş kartları farklı destelerde
  olabilmektedir.

Bkz. [Desteler](04-decks.md).

<a id="collection"></a>
## Koleksiyon

**Koleksiyon**, desteler, notlar, kartlar, not türleri ve tekrar geçmişinin bütünüdür. Yerel JSON
yedeği ile Anki `.colpkg` paketinin kapsamı aynı değildir: `.colpkg` bütün uygulama verilerini
taşımamakta, hazır TUS paketini, paketin ilerlemesini ve Kronometre oturumlarını içermemektedir.

<a id="tags-flags-marks"></a>
## Etiket, bayrak ve işaret

- **Etiket**, notlara verilen serbest bir addır; örneğin `yuksek-verim` veya `deneme-3`.
  Etiketler de `::` ile iç içe olabilmektedir: `farmakoloji::antibiyotik`. Etiket, kartları başka
  desteye taşımadan gruplamak için kullanılmaktadır.
- **Bayrak**, tek bir karta konan renkli bir işarettir (kırmızı, turuncu, yeşil, mavi…). "Sonra
  bakılacak" veya "hocaya sorulacak" gibi kişisel listeler için uygundur.
- **İşaret** (yıldız), bir notu hızlıca öne çıkarmak için kullanılmakta ve arka planda `marked`
  etiketi olarak saklanmaktadır.

<a id="card-states"></a>
## Kart durumları

| Durum | Anlamı |
| --- | --- |
| **Yeni** | Henüz çalışılmamış veya sıfırlanarak yeni kuyruğa alınmış kart. |
| **Öğrenme** | Yeni görülen ve kısa adımlarla (örneğin 1 dakika, 10 dakika) tekrar edilen kart. |
| **Tekrar** | Öğrenmeyi bitirmiş kart; vadesi gelecekte olsa da bu durumda kalır. |
| **Yeniden öğrenme** | Tekrarda unutulan ve yeniden kısa adımlarla çalışılan kart. |
| **Askıya alınmış** | Geri açılana kadar hiç gösterilmeyen kart. |
| **Gömülü** | Çalışma gününün sonuna kadar kenara konmuş kart; gün değişiminde gömme kalkar. Başka engel varsa hemen çalışılabilir olmayabilir. |

Deste listesindeki sayılar bu durumlara göre ayrılmaktadır ve bugün çalışılabilecek yeni, öğrenme
ve tekrar kartlarını göstermektedir.

> **Dikkat — "Tekrar" iki anlamda kullanılır:** Kart durumu olarak **Tekrar**, daha
> önce öğrenilmiş kartın durumudur; vadesinin gelmiş olması şart değildir. Cevap düğmesi olarak
> **Tekrar** ise "hatırlanamadı" anlamına gelir. Kılavuzda iki anlamın karışmaması için düğmeden
> "**Tekrar** düğmesi" diye söz edilmektedir.

<a id="answer-buttons"></a>
## Cevap düğmeleri

Varsayılan görünümde dört değerlendirme düğmesi bulunmaktadır; **Zor ve Kolay düğmelerini gizle**
ayarı açıldığında yalnızca Tekrar ve İyi gösterilmektedir. Sonraki tekrar zamanını gösterme ayarı
açıksa düğmelerin üstünde planlanan süre görünmektedir (örneğin 10 dk, 3 gün, 1,5 ay).

| Düğme | Ne zaman basılır? |
| --- | --- |
| **Tekrar** | Cevap hatırlanamadığında veya yanlış hatırlandığında. |
| **Zor** | Cevap doğru hatırlandığında, ancak zorlanıldığında. |
| **İyi** | Cevap doğru hatırlandığında ve biraz düşünme gerektirdiğinde. |
| **Kolay** | Cevap doğru ve zorlanmadan hatırlandığında. |

Değerlendirme, akılda verilen cevap ekrandaki cevapla karşılaştırılarak yapılmaktadır. **Zor**
düğmesi yalnızca doğru hatırlanan kartlar içindir; unutulan veya yanlış cevaplanan kartta
**Tekrar** düğmesine basılmaktadır.

<a id="scheduler"></a>
## Zamanlayıcı: klasik ve FSRS

Kartın yeniden geleceği zamanı **zamanlayıcı** hesaplamaktadır. Uygulamada iki seçenek
bulunmaktadır:

- **Klasik zamanlayıcı:** Aralık hesabında kolaylık çarpanı, cevap, geçen süre ve ayarlar yer
  almaktadır; başarılı cevaptan sonraki aralık yalnızca kolaylık çarpanıyla çarpılarak
  bulunmamaktadır.
- **FSRS-6:** Geçmiş cevaplardan kararlılık ve zorluk modelini güncellemekte ve aralığı hedef
  hatırlama oranına göre hesaplamaktadır. Modelin tahmini, gerçekleşecek hatırlama için bir garanti
  değildir.

Seçim deste ayarlarından yapılmaktadır. Bkz. [Deste seçenekleri](06-deck-options.md) ve
[FSRS](07-fsrs.md).

<a id="presets"></a>
## Ayar grubu

**Ayar grubu**, birden fazla destenin paylaşabildiği, adı olan bir deste ayarları kümesidir.
Öğrenme adımları ve birçok seçenek bu grup üzerinden paylaşılmaktadır. Tekrar sınırı ve hedef
hatırlama için deste bazında istisnalar da bulunmaktadır; FSRS'nin açılıp kapatılması ise
koleksiyonun tamamını etkilemektedir. Diğer seçenekleri ayırmak için desteye farklı bir ayar grubu
verilebilmektedir. Bkz. [Deste seçenekleri](06-deck-options.md#presets).

> **Anki'den farkı:** TusAnkim'de yeni kartlar için günlük sınır bulunmamaktadır; tekrar kartlarının
> günlük sınırı ise uygulanmaktadır. Bkz. [Deste seçenekleri](06-deck-options.md#daily-limits).

<a id="study-day"></a>
## Çalışma günü

**Çalışma günü**, uygulamanın günlük hesaplarda kullandığı gündür. Bu gün gece yarısında değil,
**Sonraki günün başlangıcı** saatinde değişmektedir; varsayılan saat **04:00**'tür ve bu
varsayılanla gece 01:00 önceki çalışma gününe dahildir. Günlük limitler, gömülen kartların geri
gelmesi ve istatistiklerdeki "bugün" bu saate göre hesaplanmaktadır. Saat **Ayarlar › İnceleme**
bölümünden değiştirilebilmektedir.

<a id="leeches-and-siblings"></a>
## Sürekli unutulan kartlar ve kardeş gömme

- Defalarca unutulan kart **Sürekli Unutulan Kart** olarak işaretlenmektedir (Anki'de "leech");
  eşik ve askıya alma davranışı ayarlanabilmektedir. İşaret, kartın gözden geçirilmesi için bir
  öneridir ve kartın hatalı yazıldığını kanıtlamamaktadır.
  Bkz. [Deste seçenekleri](06-deck-options.md#lapses).
- Aynı nottan üretilen kardeş kartlar aynı gün art arda gelirse biri diğerinin cevabını
  gösterebilmektedir. Bu nedenle ayarlara göre bir kardeş gösterildiğinde diğerleri ertesi güne
  **gömülebilmektedir**.

<a id="filtered-decks"></a>
## Filtrelenmiş deste

**Filtrelenmiş deste**, bir aramaya uyan kartları geçici olarak bir araya toplayan özel bir
destedir; örneğin son 7 günde unutulan kartlar veya farmakoloji etiketli ve bayraklı kartlar bu
şekilde toplanabilmektedir. Kartların asıl destesi değişmemekte, deste bitirildiğinde veya
boşaltıldığında geçici üyelik sona ermektedir.
Bkz. [Filtrelenmiş deste ve özel çalışma](11-filtered-decks.md).

## İlgili konular

- [Hızlı başlangıç](03-quick-start.md)
- [Çalışma ekranı](05-studying.md)
- [Sözlük](21-glossary.md)
