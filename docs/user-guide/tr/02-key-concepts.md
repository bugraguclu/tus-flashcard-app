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

Bu sayfa uygulamanın her yerinde karşınıza çıkacak kelimeleri açıklar. Anki kullandıysanız
kavramların çoğu tanıdık gelecek; farklı olan yerler ayrıca belirtilmiştir.

<a id="spaced-repetition"></a>
## Aralıklı tekrar nasıl işe yarar?

Genel öğrenme araştırmaları kendini test etmeyi ve çalışmayı zamana yaymayı destekler. Bu,
uygulamanın tam unutma anınızı bildiği veya belirli bir TUS puan artışı sağladığı anlamına gelmez.
TusAnkim cevaplarınız ve ayarlarınıza göre tekrar zamanı hesaplar:

1. Kartın sorusunu görürsünüz ve cevabı aklınızdan söylemeye çalışırsınız.
2. **Cevabı göster** ile cevabı açar, ne kadar iyi hatırladığınızı bir düğmeyle bildirirsiniz.
3. Bir sonraki aralık kartın durumu, cevabınız ve ayarlarla hesaplanır; başarılı her cevapta
   aralığın mutlaka büyümesi veya unutulan kartın her ayarda hemen gelmesi garanti değildir.

Vadesi gelen tekrarlar tamamlanmadığında sonraki günlerde beklemeye devam eder. Yeni kart
temposunu kendi zamanınıza göre ayarlayın; her gün çalışmak bir düzen önerisidir, herkes için
kanıtlanmış en iyi program değildir.

<a id="notes-and-cards"></a>
## Not, alan ve kart

- **Not**, bir bilginin kendisidir. Bilgiyi **alanlara** bölerek yazarsınız; örneğin **Ön** alanına
  soru, **Arka** alanına cevap.
- **Kart**, nottan şablona göre üretilen sorudur. Not, alanlarına ve şablonuna göre kart üretir;
  aşağıdakiler dolu alanlarla tipik örneklerdir, her notun mutlaka kartı olması gerekmez:
  - Temel bir not tek kart üretir (ön → arka).
  - "Ters kartlı" bir not iki kart üretir (ön → arka ve arka → ön).
  - Boşluk doldurma (cloze) notu her farklı, geçerli boşluk numarası için bir kart üretir;
    aynı numaranın tekrarlanması ayrı kart oluşturmaz.
- Aynı nottan çıkan kartlara **kardeş kart** denir. Bir notu düzenlediğinizde bütün kardeşleri
  birlikte güncellenir.

Bu ayrım sayesinde bir bilgiyi bir kez yazıp farklı kartlarla sorgulayabilirsiniz.

<a id="note-types"></a>
## Not türü

**Not türü**, bir notun hangi alanlardan oluştuğunu ve bu alanlardan hangi kartların, nasıl bir
görünümle üretileceğini belirler. Uygulamayla gelen hazır türlerle başlayabilir, isterseniz kendi
türünüzü oluşturabilirsiniz. Bkz. [Not türleri ve kart şablonları](09-note-types.md).

<a id="decks"></a>
## Deste ve alt deste

- **Deste**, birlikte çalışmak istediğiniz kartların grubudur; örneğin "Farmakoloji".
- Desteler iç içe olabilir. Adında `::` kullanılan deste bir alt destedir:
  `Farmakoloji::Otonom sinir sistemi`, "Farmakoloji" destesinin altında görünür.
- Bir üst desteyi seçmek alt destelerinin uygun kartlarını da çalışma kapsamına alır.
- Her kart tek bir destededir. Aynı notun kardeş kartları farklı destelerde olabilir.

Bkz. [Desteler](04-decks.md).

<a id="collection"></a>
## Koleksiyon

**Koleksiyon**, desteler, notlar, kartlar, not türleri ve tekrar geçmişinin bütünüdür. Yerel JSON
yedeği ve Anki `.colpkg` paketi aynı kapsamda değildir. `.colpkg` bütün uygulama verilerini
taşımaz; hazır TUS paketi, onun ilerlemesi ve Kronometre oturumları bu dışa aktarıma dahil değildir.

<a id="tags-flags-marks"></a>
## Etiket, bayrak ve işaret

- **Etiket**, notlara verdiğiniz serbest bir etikettir; örneğin `yuksek-verim` veya `deneme-3`.
  Etiketler de `::` ile iç içe olabilir: `farmakoloji::antibiyotik`. Bir kartı başka desteye
  taşımadan gruplamak için etiket kullanın.
- **Bayrak**, tek bir karta koyduğunuz renkli bir işarettir (kırmızı, turuncu, yeşil, mavi…).
  "Sonra bakacağım", "hocaya soracağım" gibi kişisel listeler için uygundur.
- **İşaret** (yıldız), bir notu hızlıca öne çıkarmanın yoludur; arka planda `marked` etiketi
  olarak saklanır.

<a id="card-states"></a>
## Kart durumları

| Durum | Anlamı |
| --- | --- |
| **Yeni** | Henüz çalışılmamış veya sıfırlanarak yeni kuyruğa alınmış kart. |
| **Öğrenme** | Yeni gördüğünüz ve kısa adımlarla (örneğin 1 dakika, 10 dakika) tekrar edilen kart. |
| **Tekrar** | Öğrenmeyi bitirmiş kart; vadesi gelecekte olsa da bu durumda kalır. |
| **Yeniden öğrenme** | Tekrarda unuttuğunuz ve yeniden kısa adımlarla çalışılan kart. |
| **Askıya alınmış** | Siz geri açana kadar hiç gösterilmeyen kart. |
| **Gömülü** | Çalışma gününün sonuna kadar kenara konmuş kart; gün değişiminde gömme kalkar. Başka engel varsa hemen çalışılabilir olmayabilir. |

Deste listesindeki sayılar bu durumlara göre ayrılır: bugün çalışabileceğiniz yeni, öğrenme ve
tekrar kartları.

> **Dikkat — "Tekrar" iki anlamda kullanılır:** Kart durumu olarak **Tekrar**, daha
> önce öğrenilmiş kartın durumudur; vadesinin gelmiş olması şart değildir. Cevap düğmesi olarak **Tekrar** ise "hatırlayamadım" demektir.
> Kılavuzda karışmaması için düğmeden söz ederken "**Tekrar** düğmesi" diye yazılır.

<a id="answer-buttons"></a>
## Cevap düğmeleri

Varsayılan görünümde dört değerlendirme düğmesi vardır; **Zor ve Kolay düğmelerini gizle** ayarıyla yalnız
Tekrar ve İyi gösterilebilir. Sonraki tekrar zamanını gösterme ayarı
açıksa düğmelerin üstünde planlanan süre görünür (örneğin 10dk, 3 gün, 1.5 ay).

| Düğme | Ne zaman basılır? |
| --- | --- |
| **Tekrar** | Hatırlayamadınız veya yanlış hatırladınız. |
| **Zor** | Doğru hatırladınız ama zorlandınız. |
| **İyi** | Doğru hatırladınız; cevap biraz düşünme gerektirdi. |
| **Kolay** | Doğru hatırladınız ve zorlanmadınız. |

Cevabınızı gördüğünüz yanıtla karşılaştırarak değerlendirin. **Zor**, zorlanarak da olsa doğru
hatırladığınız anlamına gelir; unuttuysanız veya yanlış cevapladıysanız **Tekrar**'a basın.

<a id="scheduler"></a>
## Zamanlayıcı: klasik ve FSRS

Kartın ne zaman yeniden geleceğini **zamanlayıcı** hesaplar. Uygulamada iki seçenek vardır:

- **Klasik zamanlayıcı:** Aralık hesabında kolaylık çarpanı, cevap, geçen süre ve ayarlar yer alır;
  her başarılı cevap yalnızca kolaylık çarpanıyla çarpılmaz.
- **FSRS-6:** Geçmiş cevaplardan kararlılık ve zorluk modelini günceller, hedef hatırlamaya göre
  aralık hesaplar. Model tahmini gerçekleşecek hatırlama garantisi değildir.

Seçim deste ayarlarından yapılır. Bkz. [Deste seçenekleri](06-deck-options.md) ve [FSRS](07-fsrs.md).

<a id="presets"></a>
## Ayar grubu

Öğrenme adımları ve birçok seçenek bir **ayar grubu** üzerinden paylaşılır. Tekrar sınırı ve hedef
hatırlama için deste bazında istisnalar da vardır; FSRS açma/kapama ise koleksiyon genelindedir.
Diğer seçenekleri ayırmak için desteye farklı bir ayar grubu verebilirsiniz. Bkz.
[Deste seçenekleri](06-deck-options.md#presets).

<a id="study-day"></a>
## Çalışma günü

Çalışma günü **Sonraki günün başlangıcı** saatinde (varsayılan **04:00**)
değişir; saat ayarlanabilir. Varsayılanla gece 01:00 önceki çalışma gününe dahildir. Günlük limitler, gömülen kartların
geri gelmesi ve istatistiklerdeki "bugün" bu saate göre hesaplanır. Saati
**Ayarlar › İnceleme** bölümünden değiştirebilirsiniz.

<a id="leeches-and-siblings"></a>
## Sürekli unutulan kartlar ve kardeş gömme

- Bir kartı defalarca unutursanız uygulama onu **Sürekli Unutulan Kart** olarak işaretler (Anki'de
  "leech"); eşik ve askıya alma davranışı ayarlanır. Sık unutulan kartı gözden geçirmek bir öneridir;
  bu işaret kartın mutlaka hatalı yazıldığının kanıtı değildir.
  Bkz. [Deste seçenekleri](06-deck-options.md#lapses).
- Aynı nottan çıkan kardeş kartlar aynı gün art arda gelirse biri diğerinin cevabını ele verebilir.
  Bu yüzden ayarlarınıza göre bir kardeş gösterildiğinde diğerleri ertesi güne **gömülebilir**.

<a id="filtered-decks"></a>
## Filtrelenmiş deste

**Filtrelenmiş deste**, bir aramaya uyan kartları geçici olarak bir araya toplayan özel bir
destedir; örneğin "son 7 günde unuttuklarım" veya "farmakoloji etiketli ve bayraklı kartlar".
TusAnkim'de kartların asıl destesi değişmez; bitirme veya boşaltma geçici üyeliği sonlandırır.
Bkz. [Filtrelenmiş deste ve özel çalışma](11-filtered-decks.md).

> **Anki'den farkı:** TusAnkim'de yeni kartlar için günlük sınır yoktur; çalışmak istediğiniz kadar
> yeni kart açabilirsiniz. Tekrar sınırları uygulanır; desteklenen kapsam ve farklar ayrıca belgelenir.
> Bkz. [Deste seçenekleri](06-deck-options.md#daily-limits).

## İlgili konular

- [Hızlı başlangıç](03-quick-start.md)
- [Çalışma ekranı](05-studying.md)
- [Sözlük](21-glossary.md)
