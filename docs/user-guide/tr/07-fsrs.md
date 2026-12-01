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

FSRS-6, kartlarının ne zaman yeniden geleceğini hesaplayan alternatif zamanlayıcıdır. Tekrar
geçmişinden bir hatırlama modeli kurar ve aralığı, seçtiğin hedef hatırlama oranına
göre belirler. Ayarları **Deste seçenekleri** ekranındaki **FSRS** kartındadır.
Bkz. [Deste seçenekleri](06-deck-options.md#fsrs).

<a id="what-is-fsrs"></a>
## FSRS nedir?
<!-- Hedef uygulama bağlantısı: Deste seçenekleri › FSRS kartının ? düğmesi → bu bölüm. Web rehberi yayımlanır; app_help alanı mevcut bir uygulama içi Yardım merkezi rotasının kanıtı değildir. -->

Klasik zamanlayıcı aralıkları kolaylık çarpanı, cevap ve diğer ayarlarla hesaplar; her başarılı
cevapta yalnızca kolaylık çarpanıyla çarpmaz. FSRS-6 ise her kart için iki model değeri tutar:

- **Hafıza gücü (stability):** Modelde hatırlama olasılığının %90'a indiği gün sayısıdır;
  doğrudan ölçülmüş kişisel unutma süresi değildir. Cevaplarla güncellenir.
- **Zorluk:** Modelin karta verdiği 1–10 arasındaki değerdir; cevaplarına göre güncellenir.

Kararlılık ve son tekrardan geçen süreden **Hatırlanabilirlik** tahmini hesaplanır. FSRS temel
aralığı **Hedeflenen hatırlama oranı**'na göre seçer; yuvarlama, üst sınır ve gün dağıtımı gerçek
vadeyi etkileyebilir. Hedef, gerçekleşecek hatırlama veya sınav başarısı garantisi değildir. Bir kartın
değerlerini **Kart bilgisi** ekranında görürsün; bkz.
[Kartlarım ve arama](10-browser-and-search.md#card-info).

Yazılmış öğrenme ve yeniden öğrenme adımları kullanılır. Adım alanı boşsa ve parametreler kısa
süreli zamanlamayı destekliyorsa FSRS gün içi aralık da seçebilir; her boş alanda kısa aralık
çıkacağı garanti değildir.

<a id="turn-on-fsrs"></a>
## FSRS'i açmak ve kapatmak

Yeni oluşturulan bir koleksiyonda FSRS açık gelir. Daha önce oluşturulmuş, içe aktarılmış ya da
yedekten geri yüklenmiş bir koleksiyon kendi ayarını korur; orada FSRS'i sen açarsın:

1. Normal bir destenin **Deste seçenekleri** ekranını aç; filtrelenmiş destenin kendi ayarları farklıdır.
2. **FSRS** kartında **FSRS zamanlayıcısını kullan** anahtarını aç.
3. **Kaydet**'e dokun.

Anahtar **bütün koleksiyon** için geçerlidir: bir destede açtığında bütün destelerde açılır.
Hedeflenen hatırlama oranı ve parametreler ise ayar grubuna aittir; her grup kendi değerlerini
kullanır.

Kaydettiğinde uygun, yeni olmayan kartların hafıza durumu tekrar geçmişinden hesaplanır.
**Değişiklikte kartları yeniden zamanla** kapalıysa mevcut vadeler değişmez; yeni değerler bir
sonraki cevabından itibaren kullanılır. Mevcut vadeleri de yeniden hesaplatmak
istersen bkz. [Kartları yeniden zamanlamak](#reschedule).

FSRS açıkken **Mezuniyet aralığı**, **Kolay aralığı**, **En az aralık** ve **Gelişmiş** kartındaki
kolaylık çarpanları gizlenir; kayıtlı değerleri silinmez. Öğrenme adımlarını bir günden kısa
tut: bir gün veya daha uzun adımlar için uygulama bir uyarı gösterir, çünkü günlük aralığı seçmek
FSRS'in işidir.

**Kapatmak** için aynı anahtarı kapatıp **Kaydet**'e bas. Kartlar klasik zamanlayıcıya döner,
vadeleri yerinde kalır ve kartların FSRS hafıza bilgisi silinir. Yeniden açarsan bilgi tekrar
geçmişinden yeniden hesaplanır. **Tekrar sıralaması** hatırlanabilirliğe göreyse FSRS kapanınca
**Göreli gecikmişlik** olur.

> **Dikkat:** Anahtarı açmak veya kapatmak bütün koleksiyonun kartlarını etkiler. Büyük bir
> değişiklikten önce istersen bir yedek al. Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md).

<a id="desired-retention"></a>
## Hedeflenen hatırlama oranı

**Hedeflenen hatırlama oranı** (varsayılan **0,90**), bir kart tekrar karşına geldiğinde onu
hatırlıyor olma olasılığının hedefidir. 0,70 ile 0,99 arasında bir değer yazabilirsin.

- **Yüksek değer** modelde daha sık tekrar ve daha az unutma hedefler; kişisel sonuç ve yük
  artışı değişir. 0,95'in üstündeki değerlerde uygulama uyarır.
- **Düşük değer** modelde daha az tekrar ve daha çok unutma hedefler. 0,80'in altında uyarı çıkar.

Alanın üstünde iki sekme vardır: **Ayar grubu** grubun ortak değeridir; **Bu deste** yalnızca bu
deste için ayrı bir değer verir. **Bu deste** boşsa grubun değeri geçerlidir. Bu alanın **Yalnızca
bugün** sekmesi yoktur.

Değeri değiştirip kaydettiğinde ilgili deste veya ayar grubu bu hedefi kullanır. Yeniden
zamanlama kapalıysa yeni aralıklar bir sonraki cevaptan itibaren bu hedefe göre hesaplanır.

**Örnek:** Bir destenin hedefini 0,90'dan 0,95'e çıkarmayı düşünüyorsan iş yükünü önce
simülatörde karşılaştırabilirsin. **Bu deste** sekmesiyle tek desteye uygulayabilirsin;
gerçek yük ve hatırlama sonucu kişiye göre değişir.

<a id="optimize"></a>
## Parametreleri optimize etmek
<!-- Kod karşılığı: app/deck-options.tsx handleOptimizeFsrs ve FSRS parametreleri alanı. -->

FSRS-6, hatırlamayı 21 sayılık bir **parametre** listesiyle modeller. Başlangıçta
uygulamanın varsayılan listesi kullanılır. **Parametreleri optimize et**
bu sayıları senin tekrar geçmişine göre yeniden hesaplar.

1. **FSRS** kartında **Parametreleri optimize et**'e dokun. Hesaplanırken düğmede ilerleme yazar
   (**Hesaplanıyor… %40 (durdur)**). Durdurmak için düğmeye yeniden dokun.
2. Sonuç bir pencerede görünür:
   - **Parametreler güncellendi:** Yeni parametreler hesaplandı. Pencerede aynı geçmiş üzerindeki
     tahmin hatasının (log loss) eski ve yeni değeri yazar; düşük değer o veriye daha iyi uyumdur.
     Birden çok gün içi yeniden öğrenme adımındaki özel kabul kuralı nedeniyle hata her zaman
     azalmaz. Bu değer gelecekteki başarıyı ölçmez.
   - **Parametreler değişmedi:** Sonuç mevcut parametrelerle dört ondalıkta aynı; değişiklik yok.
     Bu, bütün olası parametreler içinde en iyi olduklarının kanıtı değildir.
   - **Eğitilecek tekrar yok:** Bu gruptaki kartlarda henüz kullanılabilecek tekrar yok.
3. Sonucu uygulamak için **Kaydet**'e bas. Kaydetmeden çıkarsan yeni parametreler kullanılmaz.

Optimizasyon bu ayar grubunu kullanan bütün destelerin, askıya alınmamış kartlarının geçmişini
kullanır. Az veride varsayılanlar veya ilk kararlılık tahminleri kullanılabilir; sonuç mevcut
parametrelerde de kalabilir. Tekrarların biriktikçe yeniden deneyebilirsin. Son optimizasyonun
tarihi **FSRS parametreleri** alanının altında yazar ve
aradan bir ay geçince uygulama yeniden optimize etmeni önerir.

**FSRS parametreleri** alanına başka bir yerden kopyaladığın 17, 19 veya 21 sayıyı virgül veya
boşlukla ayırarak yapıştırabilirsin. Alanı boşaltırsan varsayılanlara dönülür. İzin verilen
sınırların dışındaki sayılar kaydedilirken sınıra çekilir.

<a id="evaluate-and-simulate"></a>
## Parametreleri değerlendirmek ve simülatör

**Parametreleri değerlendir** (FSRS bölümü), alandaki parametrelerin tekrar geçmişine ne kadar
uyduğunu **log loss** ve **RMSE(bins)** ile gösterir; küçük değer daha iyi uyum demektir. Optimize
etmenin kullandığı geçmişin aynısına bakar. Çalışırken ikinci dokunuş durdurur.

**FSRS simülatörü**, seçtiğin gün sayısı ve sınırlarla günlük tekrar sayısını, çalışma süresini ve
ezberlenen kart sayısını tahmin eder; sonuç haftalık veya aylık çubuklar ve toplamlar olarak görünür.
Yeni kartlar için günlük sınır olmadığından simülatör, ayar grubunda kayıtlı değeri (varsayılan 20)
tahmin için kullanır. İkisi de hiçbir ayarı ya da kartı değiştirmez.

<a id="reschedule"></a>
## Kartları yeniden zamanlamak

**Değişiklikte kartları yeniden zamanla** anahtarı, bir sonraki **Kaydet**'in mevcut vadeleri de
yeniden hesaplamasını sağlar. Ekran her açıldığında kapalı başlar ve yalnızca o kayıt için geçerlidir.

- **Kapalıyken** mevcut vadeler korunur; yeni aralıklar bundan sonraki cevaplarda kullanılır.
- **Açıkken** kaydettiğinde, bu kayıtta parametreleri veya hedeflenen hatırlama oranı (açıksa
  kolay günleri de) değişen destelerdeki tekrar kartlarının vadesi yeniden hesaplanır. Yeni vade,
  kartın son tekrarından itibaren sayılır ve günlere dengeli dağıtılır; kolay günler dikkate alınır.
- Askıya alınmış kartlar, yeni kartlar ve öğrenmedeki kartlar yeniden zamanlanmaz.
- Hiçbir şeyi değiştirmeden yalnızca anahtarı açıp kaydedersen bir şey olmaz.

Her yeniden zamanlanan kartın **Kart bilgisi** ekranındaki çalışma geçmişine **El ile** türünde bir
satır eklenir. Bu işlem kendiliğinden geri alınamaz; çok sayıda kartı etkileyecek bir değişiklikten
önce bir yedek alman iyi olur.

<a id="memory-state"></a>
## Hafıza durumu nasıl hesaplanır?

- FSRS'i açtığında, parametreleri veya hedefi değiştirip kaydettiğinde, etkilenen kapsamın
  uygun, yeni olmayan kartlarında hafıza durumu geçmişten yeniden hesaplanır. Çalışırken her
  cevaptan sonra güncellenir.
- Yeni kartların hafıza durumu ilk cevabınla başlar.
- Tekrar geçmişi eksik ve kayıtlı aralığı bulunan eski kartlarda, gerektiğinde hafıza durumu
  aralıktan ve kolaylık çarpanından tahmin edilir. **Geçmiş hatırlama oranı** (varsayılan
  0,90; 0,50–1,00) bu tahminde geçmişte ne kadar hatırladığının varsayımıdır.
- **Şu tarihten önceki tekrarları yok say** (YYYY-AA-GG, varsayılan boş): Bu tarihten önceki
  tekrarlar hesaba katılmaz. Örneğin kartları uzun bir aradan sonra baştan çalışmaya başladıysan
  kullanılabilir. Bugünden sonraki bir tarih bugüne çekilir; boş bırakırsan tarih kesintisi
  uygulanmaz. Diğer geçmiş uygunluk kuralları yine geçerlidir.
- Bu iki alanı tek başına değiştirmek kartların durumunu hemen yeniden hesaplamaz. Optimizasyon
  tarih sınırını hemen kullanır; **Geçmiş hatırlama oranı** optimizasyon verisine eklenmez,
  eksik geçmişten hafıza durumu tahmininde kullanılır.
- Bir kartı başka bir desteye taşıdığında, FSRS açıksa hafıza durumu hedef destenin ayarlarıyla
  yeniden hesaplanır.

<a id="when-to-use"></a>
## FSRS'i ne zaman kullanmalı?

İki zamanlayıcı da kartlarını aralıklı tekrarla çalıştırır; hangisini seçeceğin sana kalmıştır.

- **Hedeflenen hatırlama oranı**, modelde tekrar yükü ile unutma arasındaki takası ayarlamanı
  sağlar; diğer ayarlar ve çalışma alışkanlıkları da sonucu etkiler.
- Tekrar geçmişin biriktikçe optimizasyon parametreleri sana göre ayarlar. Yeni başlıyorsan
  varsayılan parametrelerle başlayabilirsin. Yeniden denemek için geçen haftadan çok
  kullanılabilir tekrar geçmişine bak; birkaç hafta tek başına yeterli veri garantisi değildir.
- Klasik zamanlayıcıyla memnunsan değiştirmek zorunda değilsin. FSRS'i deneyip
  kapatabilirsin; vadelerin yerinde kalır.
- Anahtar bütün koleksiyonu etkiler; bir desteyi FSRS ile, başka bir desteyi klasik zamanlayıcıyla
  çalıştıramazsın. Destelere farklı hedefler vermek için **Bu deste** sekmesini kullan.

<a id="differences"></a>
## Anki'den farklı olanlar

> **Anki'den farkı:**
> - İstatistikler'de FSRS'e özel hatırlama grafikleri yoktur. Simülatörde Anki'deki "Karar vermeme
>   yardım et" düğmesi ve birden çok sonucu üst üste gösterme yoktur.
> - Ayar gruplarını tek tek optimize edersin; hepsini birden optimize eden bir komut yoktur.
> - FSRS, yeni kartların günlük sınırını değiştirmez: TusAnkim'de yeni kartlar için günlük sınır
>   yoktur. Bkz. [Deste seçenekleri](06-deck-options.md#daily-limits).
> - Hesaplamalar Anki'nin belirli bir sürümüyle karşılaştırılarak test edilir; yine de çok küçük
>   sayısal farklar olabilir.

Anki'den aktardığın destelerde parametreler, hedeflenen ve geçmiş hatırlama oranı ve **Şu
tarihten önceki tekrarları yok say** tarihi korunur; eski FSRS sürümlerinin 17 veya 19 sayılık
parametreleri uygulamada 21 sayıya çevrilir. Bkz. [Anki ile birlikte kullanma](19-using-with-anki.md).

## İlgili konular

- [Deste seçenekleri](06-deck-options.md)
- [Temel kavramlar](02-key-concepts.md#scheduler)
- [Kartlarım ve arama](10-browser-and-search.md)
- [Yedekler ve bakım](15-backups-and-maintenance.md)
- [Anki ile birlikte kullanma](19-using-with-anki.md)
