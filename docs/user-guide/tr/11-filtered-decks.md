---
id: filtered-decks
title: Filtrelenmiş deste ve özel çalışma
summary: Bir aramaya uyan kartları geçici bir destede toplamak, sıralama, önizleme modu, yeniden oluşturma ve Özel çalışma seçenekleri.
order: 11
web_path: /yardim/filtrelenmis-deste
app_help: help?article=filtered-decks
app_screens:
  - "Filtrelenmiş deste formu (Desteler'den veya Kartlarım'dan oluşturma ve Filtre seçenekleri) — components/FilteredDeckOptionsModal.tsx"
  - "Genel bakış, filtrelenmiş deste — app/deck-overview.tsx"
  - "Özel çalışma — components/CustomStudyModal.tsx"
verified_against: claude/zen-tu-bbdc99 (2026-11-08)
---

# Filtrelenmiş deste ve özel çalışma

Filtrelenmiş deste, başka destelerdeki kartlardan bir aramaya uyanları geçici olarak bir araya
toplamaktadır; "son bir haftada unutulan kartlar" bu tür bir aramadır. **Özel çalışma** ise bir
deste için en sık kullanılan filtreleri hazır seçenekler olarak sunmaktadır.

<a id="what-are-filtered-decks"></a>
## Filtrelenmiş deste nedir?
<!-- Uygulamada: Filtrelenmiş deste formunun ? düğmesi (components/FilteredDeckOptionsModal.tsx, yardım components/filtered-deck/FilteredDeckHelpSheet.tsx) → açılan yardımın "Daha fazla bilgi" bağlantısı → bu bölüm -->

- **Kartlar kendi destesinde kalmaktadır.** Her kart kendi destesine bağlıdır. Kart filtrelenmiş
  destede durduğu sürece kendi destesinin çalışmasında ve sayılarında görünmemektedir.
- **İçerik sabittir.** Kartlar deste oluşturulurken bir kez toplanmaktadır. Çalışma sırasında
  desteye yeni kart eklenmemektedir; bitirilen kartlar desteden çıkarak kendi destelerine dönmektedir.
  Kartları yeniden toplamak için **Yeniden oluştur** kullanılmaktadır.
- **Günlük limitler uygulanmamaktadır.** Destede bulunan kartların tamamı çalışılabilmektedir.
- **Bazı kartlar alınamaz:** Askıya alınmış, gömülü veya başka bir filtrelenmiş destede duran
  kartlar desteye alınmamaktadır.

Deste listesinde filtrelenmiş desteler eğik ve mavi yazıyla, **⧉** işaretiyle gösterilmektedir.
Bu desteler alt deste olamamakta, altlarına deste alamamakta ve sürüklenememektedir.

> **Anki'den farkı:** Anki, filtrelenmiş desteye aldığı kartları geçici olarak o desteye
> taşımaktadır. TusAnkim'de filtrelenmiş deste yalnızca içerdiği kartların listesini tutmaktadır.
> Filtrelenmiş desteler dışa aktarılmamakta, kartları kendi desteleriyle birlikte dışa
> aktarılmaktadır.

<a id="create-filtered-deck"></a>
## Filtrelenmiş deste oluşturmak

Form iki yerden açılmaktadır:

- **Desteler › ＋ › Filtrelenmiş deste oluştur**,
- **Kartlarım › ••• › Filtrelenmiş deste oluştur**: Form Kartlarım'ın üzerinde, deste seçimi,
  filtreler ve arama doldurulmuş olarak açılmaktadır. Form **×** ile kapatıldığında Kartlarım bırakıldığı
  gibi kalmaktadır. Bkz. [Kartlarım ve arama](10-browser-and-search.md).

Açılan formda şu adımlar izlenmektedir:

1. **Deste adı** alanında "Filtrelenmiş Deste 14:30" biçiminde bir varsayılan ad bulunmaktadır;
   ad değiştirilebilir, ancak içinde `::` yer alamaz.
2. **1. Filtre** altında deste, arama, kart limiti ve sıralama ayarlanır; bu ayarlar aşağıdaki
   bölümlerde açıklanmıştır.
3. Gerekirse **2. Filtre** açılır.
4. **Seçenekler** altında yeniden zamanlama seçilir.
5. Alttaki **Oluştur** düğmesine dokunulur.

Deste toplandıktan sonra **Genel bakış** açılmakta, çalışma **Şimdi çalış** ile başlamaktadır.

Yeni formda arama, en son çalışılan destenin vadesi gelmiş kartlarıyla doldurulmuş olarak
gelmektedir
(`deck:"Patoloji" is:due` gibi). Hiçbir kart eşleşmezse **Eşleşen kart yok** mesajı
gösterilmektedir; bu durumda arama değiştirilmeli veya **Boş olsa bile oluştur** açılmalıdır. Arama
alanı boşken deste oluşturulmamaktadır. Aynı adda bir deste varsa yeni destenin adına "+"
eklenmektedir.

<a id="search-and-limit"></a>
## Arama ve kart limiti

- **Deste:** Aramayı tek bir desteyle sınırlamaktadır. Seçilen deste aramaya `deck:` terimi
  olarak yazılmakta, **Tüm desteler** ise bu terimi kaldırmaktadır.
- **Ara:** **Kartlarım**'daki arama diliyle yazılmaktadır. Ayrıntılar
  [Arama söz dizimi](10-browser-and-search.md#search-syntax) bölümündedir. Örnek aramalar
  şunlardır:

  | Arama | Toplanan kartlar |
  | --- | --- |
  | `deck:"Farmakoloji" is:due` | Farmakoloji'de vadesi gelmiş kartlar |
  | `rated:7:1` | Son 7 günde **Tekrar** düğmesine basılan kartlar |
  | `flag:1` | Kırmızı bayraklı kartlar |
  | `tag:yuksek-verim is:new` | Bu etiketi taşıyan yeni kartlar |
  | `prop:lapses>=3` | En az 3 kez unutulan kartlar |

- **⌕** düğmesi aramanın kaç kartla eşleştiğini ve birkaç örnek terimi göstermektedir.
- **Kart limiti:** Desteye alınacak en fazla kart sayısıdır (1–99.999). Yeni destede 100, ikinci
  filtrede 20'dir; 0 yazıldığında 100 kullanılmaktadır. Hangi kartların limite gireceğini
  sıralama belirlemektedir.
- **Dahil edilemeyen kartları göster:** Aramaya uyduğu hâlde askıya alınmış veya gömülü olduğu
  için desteye alınamayan kartların sayısını göstermektedir.

<a id="order"></a>
## Kartların seçilme sırası

**Kartların seçilme sırası** hem limite hangi kartların gireceğini hem de çalışma sırasını
belirlemektedir. Yeni bir destede **Rastgele** seçilidir.

| Seçenek | Önce gelen kartlar |
| --- | --- |
| **En eski görülen önce** | En uzun süredir tekrar edilmeyen kartlar; hiç görülmemişler en başta |
| **Rastgele** | Karışık |
| **Aralıklar (artan)** | Aralığı en kısa olanlar |
| **Aralıklar (azalan)** | Aralığı en uzun olanlar |
| **En çok unutulan** | En çok unutulan kartlar |
| **Ekleniş sırası** | En önce eklenen notlar |
| **Vade sırası** | Vadesi en önce gelmiş, yani en çok bekleyen kartlar |
| **Son eklenen önce** | En son eklenen notlar |
| **Hatırlanabilirlik (artan)** | FSRS'e göre hatırlama ihtimali en düşük kartlar |
| **Hatırlanabilirlik (azalan)** | FSRS'e göre hatırlama ihtimali en yüksek kartlar |
| **Göreceli gecikme** | Aralığına oranla en çok gecikmiş kartlar |

İki **Hatırlanabilirlik** sıralaması yalnızca FSRS açıkken anlamlıdır ve sıralama listesinde
yalnızca FSRS açıkken gösterilmektedir. FSRS kapalıyken bu sıralamalar kartları sabit, karışık bir
sırayla vermektedir; bu sıralamalardan birini taşıyan bir deste FSRS kapalıyken formda kaydedilirse
**Rastgele**'ye geçmektedir. Bkz. [FSRS](07-fsrs.md).

<a id="second-filter"></a>
## İkinci filtre

**İkinci filtreyi etkinleştir** açıldığında aynı desteye kendi aramasıyla, limitiyle ve
sıralamasıyla ikinci bir kart grubu eklenmektedir. İkinci grup, birinci grubun aldığı kartları
yeniden saymamaktadır. İkinci filtrenin sıralaması **Vade sırası** ile başlamaktadır. Anahtar kapatılıp
kaydedildiğinde ikinci filtre kaldırılmaktadır.

Vadesi gelmiş Patoloji kartlarına az sayıda yeni kart katan bir deste şu şekilde
kurulmaktadır:

- **1. Filtre:** `deck:"Patoloji" is:due`, limit 100, **Vade sırası**,
- **2. Filtre:** `deck:"Patoloji" is:new`, varsayılan limit, **Ekleniş sırası**.

<a id="reschedule"></a>
## Kartları yeniden zamanla (önizleme)

**Kartları yeniden zamanla** açıkken (varsayılan) verilen cevaplar normal çalışma gibi sayılmakta
ve kartın bir sonraki tarihi değişmektedir. Cevaplanan kart öğrenme adımlarını bitirdiğinde
desteden çıkmakta ve yeni tarihiyle kendi destesine dönmektedir.

Ayar kapalıyken deste **önizleme** modunda çalışmakta ve Genel bakış'ta **Önizleme** etiketi
görünmektedir. Bu modda cevaplar kartın programını değiştirmemektedir. Kartların yeniden gelme süreleri
**Genel bakış › Filtre seçenekleri › Önizleme gecikmeleri (saniye)** alanında Tekrar, Zor ve İyi
için boşlukla ayrılmış saniyeler olarak yazılmaktadır. Varsayılan `60 600 0` değerinde
**Tekrar** verilen kart 1 dakika, **Zor** verilen kart 10 dakika sonra yeniden gelmekte, **İyi**
verilen kart ise oturumdan çıkmaktadır. 0 değeri kartı oturumdan çıkarmaktadır; **Kolay**
kartı her zaman çıkarmaktadır. Bu alan yalnızca yeniden zamanlama kapalıyken görünmektedir.

Önizleme modu, kartların programı değiştirilmeden gözden geçirilmesine olanak tanımaktadır.

<a id="rebuild-and-empty"></a>
## Yeniden oluşturmak ve boşaltmak
<!-- Uygulamada: Desteler › ••• › Yeniden oluştur / Desteyi boşalt (app/(tabs)/decks.tsx:1480-1481), Genel bakış › Yeniden oluştur / Boşalt (app/deck-overview.tsx:283-291) → bu bölüm -->

**Yeniden oluştur**, destedeki kartları kendi destelerine göndermekte, aramayı yeniden çalıştırmakta
ve desteyi güncel eşleşmelerle doldurmaktadır. Önceki toplamada hangi kartların bitirildiği bilgisi
silinmekte, verilen cevaplar ise kartlarda kalmaktadır. Onay istenmemekte, çıkan mesaj kaç
kartın toplandığını bildirmektedir. Hiçbir kart eşleşmezse deste boş kalmaktadır.

**Yeniden oluştur** şu yerlerde bulunmaktadır:

- **Desteler › ••• › Yeniden oluştur**,
- **Genel bakış › ↻ Yeniden oluştur**,
- çalışma ekranında deste bitince çıkan **Bugünlük bitti** ekranı (bkz. [Çalışma ekranı](05-studying.md)).

**Desteyi boşalt** (Genel bakış'ta **Boşalt**) onay istemekte, kartları kendi destelerine
göndermekte ve desteyi aramasıyla birlikte saklamaktadır. Boş deste Genel bakış'ta **Deste boş —
yeniden oluştur**, çalışma ekranında **Filtreli deste boş** olarak görünmekte ve iki yerde de
**Yeniden oluştur** ile yeniden doldurulmaktadır. Genel bakış'taki **Boşalt** yalnızca çalışmaya hazır
kart varken kullanılabilmektedir; **Desteler › ••• › Desteyi boşalt** ise her durumda
çalışmaktadır.

Ayarlar **Desteler › ••• › Filtre seçenekleri** veya **Genel bakış › Filtre seçenekleri** ile
değiştirilmektedir. İki giriş de aynı formu açmakta, **Kaydet ve yeniden oluştur** desteyi
yeni ayarlarla yeniden oluşturmaktadır.

<a id="delete-filtered-deck"></a>
## Filtrelenmiş desteyi silmek

Deste **Desteler › ••• › Desteyi sil** seçilip **Tamam** düğmesine dokunularak silinmektedir.
Deste kaldırılmakta, kartlar silinmemekte ve kendi destelerine dönmektedir. Hemen ardından çıkan pencerede
**Geri al**, desteyi aynı kartlarla geri getirmektedir.

Yalnızca adı değiştirmek için **••• › Desteyi yeniden adlandır** veya formdaki **Deste adı** alanı
kullanılmaktadır.

<a id="custom-study"></a>
## Özel çalışma
<!-- Uygulamada: Özel çalışma sayfasının alt notundaki "Daha fazla bilgi" (yeni, components/CustomStudyModal.tsx:647) → bu bölüm -->

**Özel çalışma**, bir deste için hazır filtrelenmiş oturumlar kurmakta veya bugünkü tekrar
limitini artırmaktadır. Şu yerlerden
açılmaktadır:

- **Desteler › ••• › Özel çalışma**,
- **Genel bakış › Özel çalışma**,
- çalışma ekranında deste bitince **Bugünlük bitti** › **Özel çalışma**.

Filtrelenmiş destelerde Özel çalışma bulunmamaktadır.

1. Seçeneklerden biri işaretlenir.
2. Sayı **−** / **+** ile veya yazılarak ayarlanır.
3. **Tamam** düğmesine (etiket seçeneğinde **Etiketleri seç** düğmesine) dokunulur.

Oturum seçenekleri **Özel Çalışma Oturumu** adlı bir filtrelenmiş deste oluşturmaktadır (uygulama
İngilizceyse adı **Custom Study Session** olmaktadır). Her yeni Özel çalışma bu destenin içeriğini ve
ayarlarını baştan kurmaktadır; bir oturumun saklanması için önce adının değiştirilmesi
gerekmektedir. Pencere bu uyarıyı yalnızca oturum kuran seçeneklerde göstermektedir.

Oturum kurulduğunda, Özel çalışma Desteler'den veya Genel bakış'tan açılmışsa oturumun
**Genel bakış**'ı açılmakta, çalışma ekranından açılmışsa oturum hemen orada başlamaktadır. Hiçbir
kart uymazsa **Verdiğin ölçütlere uyan kart bulunamadı.** mesajı gösterilmekte ve pencere açık
kalmaktadır.

> **Anki'den farkı:** Özel çalışmada "bugünkü yeni kart limitini artır" seçeneği
> bulunmamaktadır, çünkü TusAnkim'de yeni kartların günlük sınırı yoktur. Bkz.
> [Deste seçenekleri](06-deck-options.md#daily-limits).

<a id="custom-study-options"></a>
## Özel çalışma seçenekleri

| Seçenek | Sayı | Ne yapar? | Programı değiştirir mi? |
| --- | --- | --- | --- |
| **Bugünkü tekrar kart limitini artır** | kart, −99.999…99.999 | Oturum kurmaz; bu destenin bugünkü tekrar limitine ekler. Eksi değer azaltır. | — |
| **Unutulan kartları tekrarla** | gün, 1–30 | Son N günde **Tekrar** düğmesine basılan kartlar, karışık sırayla | Hayır (önizleme) |
| **İleriye çalış** | gün, 1–99.999 | Önümüzdeki N gün içinde vadesi gelecek kartlar, vade sırasıyla | Evet |
| **Yeni kartları önizle** | gün, 1–99.999 | Son N günde eklenen yeni kartlar, ekleniş sırasıyla | Hayır (önizleme) |
| **Kart durumuna veya etikete göre çalış** | kart, 1–99.999 (100) | Aşağıdaki dört türden biri, istenirse etiketlerle | Türe göre |

**Kullanılabilir tekrar kartı** satırı, destede ve alt destelerinde bugün vadesi gelen tekrar
sayısını göstermektedir. Tekrar limitine eklenen miktar yalnızca bugün geçerlidir ve **Sonraki
günün başlangıcı** saatinde sıfırlanmaktadır. Üst destelerin limiti yalnızca **Deste seçenekleri
› Limitler en üst desteden başlasın** açıksa birlikte artmaktadır. Pencere bir sonraki açılışta
son kullanılan artışla gelmektedir.

**Kart durumuna veya etikete göre çalış** seçeneğinin türleri şunlardır:

- **Yalnızca yeni kartlar** — ekleniş sırasıyla; programı değiştirir.
- **Yalnızca zamanı gelmiş kartlar** — vade sırasıyla; programı değiştirir.
- **Tüm tekrar kartları rastgele sırayla** — daha önce görülmüş bütün kartlar; programı değiştirir.
- **Tüm kartlar rastgele sırayla (yeniden zamanlanmaz)** — önizleme.

Destede etiket varsa **Etiketleri seç** ile **Seçmeli çalışma** açılmaktadır:

- Belirli etiketlerin şart koşulması için önce kutu işaretlenir, ardından
  **Şu etiketlerden en az biri gerekli:** listesinden seçim yapılır. Kutu işaretli değilse bu
  listedeki seçimler kullanılmamaktadır.
- **Hariç tutulacak etiketleri seçin:** listesindeki etiketleri taşıyan kartlar alınmamaktadır.
- En fazla 100 etiket seçilebilmektedir. Seçimler bir sonraki kullanım için
  saklanmaktadır.

Destede hiç etiket yoksa bu adım atlanmakta ve oturum hemen kurulmaktadır. Destede hiç kart yoksa
oturum seçeneklerinde **Tamam** kullanılamamaktadır.

**Patoloji › ••• › Özel çalışma › İleriye çalış › 3 gün** seçimi, önümüzdeki üç günde vadesi
gelecek Patoloji kartlarını bugün çalışmaya açmaktadır.

## İlgili konular

- [Desteler](04-decks.md)
- [Çalışma ekranı](05-studying.md)
- [Deste seçenekleri](06-deck-options.md)
- [Kartlarım ve arama](10-browser-and-search.md)
- [Temel kavramlar](02-key-concepts.md#filtered-decks)
