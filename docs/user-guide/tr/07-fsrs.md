---
id: fsrs
title: FSRS
summary: FSRS zamanlayıcısını açma, hedeflenen hatırlama oranı, parametreleri optimize etme ve kartları yeniden zamanlama.
order: 7
web_path: /yardim/fsrs
app_help: help?article=fsrs
app_screens:
  - "Deste seçenekleri › FSRS kartı — app/deck-options.tsx"
  - "FSRS ayar rehberi (FSRS kartının ? düğmesi) — components/deck-options/deckOptionsCopy.ts"
  - "Kart bilgisi (hafıza değerleri) — app/card-info.tsx"
verified_against: local d6b3cf3 (2026-11-27; içerik denetimi, docs/claims/fsrs-help-claims.md)
---

# FSRS

FSRS-6, kartların yeniden geleceği zamanı hesaplayan alternatif zamanlayıcıdır. Tekrar geçmişinden
bir hatırlama modeli kurmakta ve aralığı seçilen hedef hatırlama oranına göre belirlemektedir.
Ayarları **Deste seçenekleri** ekranındaki **FSRS** kartında yer almaktadır.
Bkz. [Deste seçenekleri](06-deck-options.md#fsrs).

<a id="what-is-fsrs"></a>
## FSRS nedir?
<!-- Hedef uygulama bağlantısı: Deste seçenekleri › FSRS kartının ? düğmesi → bu bölüm. Web rehberi yayımlanır; app_help alanı mevcut bir uygulama içi Yardım merkezi rotasının kanıtı değildir. -->

FSRS-6, her kart için iki model değeri tutan ve aralığı bu değerlerden hesaplayan zamanlama
yöntemidir:

- **Hafıza gücü (stability):** Modelde hatırlama olasılığının %90'a indiği gün sayısıdır; doğrudan
  ölçülmüş kişisel unutma süresi değildir ve cevaplarla güncellenmektedir.
- **Zorluk:** Modelin karta verdiği 1–10 arasındaki değerdir ve cevaplara göre
  güncellenmektedir.

Klasik zamanlayıcı ise aralıkları kolaylık çarpanı, cevap ve diğer ayarlarla hesaplamaktadır;
başarılı cevaptan sonraki aralık yalnızca kolaylık çarpanıyla çarpılarak bulunmamaktadır.

**Hatırlanabilirlik** tahmini kararlılıktan ve son tekrardan geçen süreden hesaplanmaktadır. FSRS
temel aralığı **Hedeflenen hatırlama oranı**'na göre seçmektedir; yuvarlama, üst sınır ve gün dağıtımı
ise gerçek vadeyi etkileyebilmektedir. Bir kartın değerleri **Kart bilgisi** ekranında
görülebilmektedir; bkz. [Kartlarım ve arama](10-browser-and-search.md#card-info).

Yazılmış öğrenme ve yeniden öğrenme adımları kullanılmaktadır. Adım alanı boşsa ve parametreler kısa
süreli zamanlamayı destekliyorsa FSRS gün içi bir aralık da seçebilmektedir; ancak her boş alanda
kısa aralık çıkacağı garanti değildir.

<a id="turn-on-fsrs"></a>
## FSRS'i açmak ve kapatmak

Yeni oluşturulan bir koleksiyonda FSRS açık gelmektedir. Daha önce oluşturulmuş, içe aktarılmış veya
yedekten geri yüklenmiş bir koleksiyon kendi ayarını korumaktadır; bu koleksiyonlarda FSRS elle
açılmaktadır:

1. Normal bir destenin **Deste seçenekleri** ekranı açılır; filtrelenmiş destenin ayarları farklıdır.
2. **FSRS** kartında **FSRS zamanlayıcısını kullan** anahtarı açılır.
3. **Kaydet** düğmesine dokunulur.

Anahtar **bütün koleksiyon** için geçerlidir: bir destede açıldığında bütün destelerde açılmaktadır.
Hedeflenen hatırlama oranı ve parametreler ise ayar grubuna aittir ve her grup kendi değerlerini
kullanmaktadır.

Kayıttan sonra uygun ve yeni olmayan kartların hafıza durumu tekrar geçmişinden hesaplanmaktadır.
**Değişiklikte kartları yeniden zamanla** kapalıysa mevcut vadeler değişmemekte, yeni değerler bir
sonraki cevaptan itibaren kullanılmaktadır. Mevcut vadelerin de yeniden hesaplanması için bkz.
[Kartları yeniden zamanlamak](#reschedule).

FSRS açıkken **Mezuniyet aralığı**, **Kolay aralığı**, **En az aralık** ve **Gelişmiş** kartındaki
kolaylık çarpanları gizlenmekte, kayıtlı değerleri silinmemektedir. Günlük aralığı seçmek FSRS'in
işi olduğu için öğrenme adımlarının bir günden kısa tutulması gerekmektedir; uygulama bir gün veya
daha uzun adımlar için uyarı göstermektedir.

FSRS'i **kapatmak** için aynı anahtar kapatılıp **Kaydet**'e basılır. Kartlar klasik zamanlayıcıya
dönmekte ve vadeleri yerinde kalmaktadır; kartların FSRS hafıza bilgisi ise silinmektedir. FSRS yeniden
açıldığında bu bilgi tekrar geçmişinden yeniden hesaplanmaktadır. **Tekrar sıralaması**
hatırlanabilirliğe göreyse FSRS kapandığında sıralama **Göreli gecikmişlik** olmaktadır.

> **Dikkat:** Anahtarı açmak veya kapatmak bütün koleksiyonun kartlarını etkilemektedir. Büyük bir
> değişiklikten önce yedek alınabilir. Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md).

<a id="desired-retention"></a>
## Hedeflenen hatırlama oranı

**Hedeflenen hatırlama oranı** (varsayılan **0,90**), bir kart tekrar geldiğinde hatırlanıyor olma
olasılığı için belirlenen hedeftir ve 0,70 ile 0,99 arasında bir değer alabilmektedir. Hedef,
gerçekleşecek hatırlama veya sınav başarısı için bir garanti değildir.

- **Yüksek değer** modelde daha sık tekrar ve daha az unutma hedeflemektedir. Kişisel sonuç ve yük
  artışı kişiden kişiye değişmektedir. 0,95'in üstündeki değerlerde uygulama uyarı göstermektedir.
- **Düşük değer** modelde daha az tekrar ve daha çok unutma hedeflemektedir. 0,80'in altında uyarı
  çıkmaktadır.

Alanın üstünde iki sekme bulunmaktadır: **Ayar grubu** grubun ortak değerini, **Bu deste** ise
yalnızca bu deste için ayrı bir değeri tutmaktadır. **Bu deste** boşsa grubun değeri geçerlidir. Bu
alanın **Yalnızca bugün** sekmesi bulunmamaktadır.

Değer değiştirilip kaydedildiğinde ilgili deste veya ayar grubu bu hedefi kullanmaktadır. Yeniden
zamanlama kapalıysa yeni aralıklar bir sonraki cevaptan itibaren bu hedefe göre hesaplanmaktadır.

**Örnek:** Bir destenin hedefi 0,90'dan 0,95'e çıkarılmadan önce iş yükü simülatörde
karşılaştırılabilmekte ve yeni hedef **Bu deste** sekmesiyle yalnızca o desteye
uygulanabilmektedir.

<a id="optimize"></a>
## Parametreleri optimize etmek
<!-- Kod karşılığı: app/deck-options.tsx handleOptimizeFsrs ve FSRS parametreleri alanı. -->

FSRS-6 hatırlamayı 21 sayılık bir **parametre** listesiyle modellemektedir. Başlangıçta uygulamanın
varsayılan listesi kullanılmakta, **Parametreleri optimize et** ise bu sayıları kullanıcının tekrar
geçmişine göre yeniden hesaplamaktadır.

1. **FSRS** kartında **Parametreleri optimize et** düğmesine dokunulur. Hesaplama sırasında düğmede
   ilerleme yazmaktadır (**Hesaplanıyor… %40 (durdur)**); düğmeye yeniden dokunulduğunda hesaplama
   durmaktadır.
2. Sonuç bir pencerede görünür:
   - **Parametreler güncellendi:** Yeni parametreler hesaplanmıştır. Pencerede aynı geçmiş
     üzerindeki tahmin hatasının (log loss) eski ve yeni değeri yer almaktadır; düşük değer o veriye daha
     iyi uyum anlamına gelmektedir. Birden çok gün içi yeniden öğrenme adımındaki özel kabul kuralı
     nedeniyle hata her zaman azalmamakta, bu değer de gelecekteki başarıyı ölçmemektedir.
   - **Parametreler değişmedi:** Sonuç mevcut parametrelerle dört ondalıkta aynıdır. Bu durum,
     mevcut parametrelerin bütün olası parametreler içinde en iyisi olduğunu kanıtlamamaktadır.
   - **Eğitilecek tekrar yok:** Bu gruptaki kartlarda henüz kullanılabilecek tekrar yoktur.
3. Sonucu uygulamak için **Kaydet** düğmesine basılır; kaydetmeden çıkıldığında yeni parametreler
   kullanılmamaktadır.

Optimizasyon bu ayar grubunu kullanan bütün destelerin askıya alınmamış kartlarının geçmişini
kullanmaktadır. Veri azsa varsayılanlar veya ilk kararlılık tahminleri kullanılabilmekte, sonuç
mevcut parametrelerde de kalabilmektedir; optimizasyon tekrarlar biriktikçe yeniden
denenebilmektedir. Son
optimizasyonun tarihi **FSRS parametreleri** alanının altında yazmakta ve aradan bir ay geçtiğinde
uygulama yeniden optimizasyon önermektedir.

**FSRS parametreleri** alanına başka bir yerden kopyalanan 17, 19 veya 21 sayı virgül veya boşlukla
ayrılarak yapıştırılabilmektedir. Alan boşaltıldığında varsayılanlara dönülmektedir. İzin verilen
sınırların dışındaki sayılar kayıt sırasında sınıra çekilmektedir.

<a id="evaluate-and-simulate"></a>
## Parametreleri değerlendirmek ve simülatör

**Parametreleri değerlendir** (FSRS bölümü), alandaki parametrelerin tekrar geçmişine uyumunu
**log loss** ve **RMSE(bins)** ile göstermektedir; küçük değer daha iyi uyum anlamına gelmektedir.
Değerlendirme optimizasyonun kullandığı geçmişin aynısına bakmakta, çalışırken ikinci bir dokunuşla
durmaktadır.

**FSRS simülatörü**, seçilen gün sayısı ve sınırlarla günlük tekrar sayısını, çalışma süresini ve
ezberlenen kart sayısını tahmin eden araçtır. Sonuç haftalık veya aylık çubuklar ve toplamlar olarak
gösterilmektedir. Yeni kartlar için günlük sınır bulunmadığından simülatör tahmin için ayar grubunda
kayıtlı değeri (varsayılan 20) kullanmaktadır. Değerlendirme ve simülatör hiçbir ayarı veya kartı
değiştirmemektedir.

<a id="reschedule"></a>
## Kartları yeniden zamanlamak

**Değişiklikte kartları yeniden zamanla** anahtarı, bir sonraki **Kaydet**'in mevcut vadeleri de
yeniden hesaplamasını sağlamaktadır. Anahtar ekran her açıldığında kapalı başlamakta ve yalnızca o
kayıt için geçerli olmaktadır.

- **Kapalıyken** mevcut vadeler korunmakta ve yeni aralıklar bundan sonraki cevaplarda
  kullanılmaktadır.
- **Açıkken** kayıt sırasında parametreleri veya hedeflenen hatırlama oranı (açıksa kolay günleri
  de) değişen destelerdeki tekrar kartlarının vadesi yeniden hesaplanmaktadır. Yeni vade kartın
  son tekrarından itibaren sayılmakta, günlere dengeli dağıtılmakta ve kolay günleri dikkate
  almaktadır.
- Askıya alınmış kartlar, yeni kartlar ve öğrenmedeki kartlar yeniden zamanlanmamaktadır.
- Hiçbir değer değiştirilmeden yalnızca anahtar açılıp kaydedildiğinde bir işlem
  yapılmamaktadır.

Yeniden zamanlanan her kartın **Kart bilgisi** ekranındaki çalışma geçmişine **El ile** türünde bir
satır eklenmektedir. Bu işlem kendiliğinden geri alınamadığı için çok sayıda kartı etkileyecek bir
değişiklikten önce yedek alınması önerilmektedir.

<a id="memory-state"></a>
## Hafıza durumu nasıl hesaplanır?

- FSRS açıldığında veya parametreler ya da hedef değiştirilip kaydedildiğinde etkilenen kapsamdaki
  uygun ve yeni olmayan kartların hafıza durumu geçmişten yeniden hesaplanmaktadır. Çalışma
  sırasında ise her cevaptan sonra güncellenmektedir.
- Yeni kartların hafıza durumu ilk cevapla başlamaktadır.
- Tekrar geçmişi eksik ve kayıtlı aralığı bulunan eski kartlarda hafıza durumu gerektiğinde aralıktan
  ve kolaylık çarpanından tahmin edilmektedir. **Geçmiş hatırlama oranı** (varsayılan 0,90;
  0,50–1,00) bu tahminde geçmişteki hatırlama düzeyi için yapılan varsayımdır.
- **Şu tarihten önceki tekrarları yok say** (YYYY-AA-GG, varsayılan boş): Bu tarihten önceki
  tekrarlar hesaba katılmamaktadır. Örneğin kartlar uzun bir aradan sonra baştan çalışılmaya
  başlandıysa kullanılabilmektedir. Bugünden sonraki bir tarih bugüne çekilmekte; alan boş
  bırakıldığında tarih kesintisi uygulanmamaktadır. Diğer geçmiş uygunluk kuralları yine
  geçerlidir.
- Bu iki alanın tek başına değiştirilmesi kartların durumunu hemen yeniden hesaplamamaktadır.
  Optimizasyon tarih sınırını hemen kullanmaktadır. **Geçmiş hatırlama oranı** ise optimizasyon
  verisine eklenmemekte ve yalnızca eksik geçmişten hafıza durumu tahmininde kullanılmaktadır.
- Bir kart başka bir desteye taşındığında FSRS açıksa hafıza durumu hedef destenin ayarlarıyla
  yeniden hesaplanmaktadır.

<a id="when-to-use"></a>
## FSRS'i ne zaman kullanmalı?

İki zamanlayıcı da kartları aralıklı tekrarla çalıştırmaktadır ve seçim kullanıcıya bırakılmıştır.

- **Hedeflenen hatırlama oranı**, modelde tekrar yükü ile unutma arasındaki dengenin
  ayarlanmasını sağlamaktadır; diğer ayarlar ve çalışma alışkanlıkları da sonucu etkilemektedir.
- Tekrar geçmişi biriktikçe optimizasyon parametreleri kişiye göre ayarlamaktadır. Yeni
  başlayanlar varsayılan parametrelerle başlayabilmektedir. Optimizasyonu yeniden denemek için geçen
  haftadan daha fazla kullanılabilir tekrar geçmişinin birikmesi beklenebilir; birkaç haftalık süre
  tek başına yeterli verinin garantisi değildir.
- Klasik zamanlayıcıdan memnun olan kullanıcıların FSRS'e geçmesi zorunlu değildir. FSRS denenip
  kapatıldığında vadeler yerinde kalmaktadır.
- Anahtar koleksiyon genelinde olduğu için bir deste FSRS ile, başka bir deste klasik
  zamanlayıcıyla çalıştırılamamaktadır; destelere farklı hedef vermek için **Bu deste** sekmesi
  kullanılmaktadır.

<a id="differences"></a>
## Anki'den farklı olanlar

> **Anki'den farkı:**
> - İstatistikler'de FSRS'e özel hatırlama grafikleri bulunmamaktadır. Simülatörde Anki'deki
>   "Karar vermeme yardım et" düğmesi yoktur ve simülatör tek seferde bir sonuç göstermektedir.
> - Ayar grupları tek tek optimize edilmektedir; hepsini birden optimize eden bir komut yoktur.
> - FSRS yeni kartların günlük sınırını değiştirmemektedir, çünkü TusAnkim'de yeni kartlar için
>   günlük sınır bulunmamaktadır. Bkz. [Deste seçenekleri](06-deck-options.md#daily-limits).
> - Hesaplamalar Anki'nin belirli bir sürümüyle karşılaştırılarak test edilmektedir; yine de çok
>   küçük sayısal farklar olabilmektedir.

Anki'den aktarılan destelerde parametreler, hedeflenen ve geçmiş hatırlama oranı ve **Şu tarihten
önceki tekrarları yok say** tarihi korunmaktadır. Eski FSRS sürümlerinin 17 veya 19 sayılık
parametreleri uygulamada 21 sayıya çevrilmektedir. Bkz. [Anki ile birlikte kullanma](19-using-with-anki.md).

## İlgili konular

- [Deste seçenekleri](06-deck-options.md)
- [Temel kavramlar](02-key-concepts.md#scheduler)
- [Kartlarım ve arama](10-browser-and-search.md)
- [Yedekler ve bakım](15-backups-and-maintenance.md)
- [Anki ile birlikte kullanma](19-using-with-anki.md)
