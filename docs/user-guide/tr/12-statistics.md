---
id: statistics
title: İstatistikler
summary: Deste ve dönem seçimi, Bugün kartı, Çalışma serisi ve İstatistikler ekranındaki her grafiğin ne gösterdiği.
order: 12
web_path: /yardim/istatistikler
app_help: help?article=statistics
app_screens:
  - "İstatistikler — app/stats.tsx"
  - "İstatistikler hakkında (Bilgi sayfası) — components/stats/StatsHelpSheet.tsx"
  - "Bölümler ve grafikler — components/stats/"
  - "Çalışma serisi hafta şeridi — components/WeekStreakStrip.tsx"
verified_against: claude/zen-tu-bbdc99 (2026-11-08)
---

# İstatistikler

**İstatistikler** ekranı yapılan çalışmanın miktarını, önümüzdeki günlerde bekleyen tekrar
sayısını ve kartların şu anki durumunu göstermektedir. Ekran **Desteler** ekranının alt
çubuğundaki **İstatistik** düğmesiyle ya da bir destenin genel bakışındaki **Deste
istatistikleri** düğmesiyle açılmaktadır. Sağ üstteki **ⓘ** düğmesi (**İstatistikler hakkında**)
grafiklerin kısa açıklamalarını içeren sayfayı açmaktadır.

> **Web sürümünde:** Geniş bir tarayıcı penceresinde, çalışma ekranının yanındaki kenar
> çubuğunda da **İstatistik** düğmesi bulunmaktadır; ekran o an çalışılan desteyle açılmaktadır.

> **Anki'den farkı:** İstatistikler, Anki'deki grafiklerin bir bölümünü içermektedir. Takvim ısı
> haritası, kart kolaylığı grafiği ve FSRS'ye özgü kararlılık, zorluk ve hatırlanabilirlik
> grafikleri bulunmamaktadır. Bir grafikten Kartlarım'a yalnızca **Eklenenler** grafiğiyle
> geçilebilir. **Bugün** kartı, **Çalışma serisi** ve **Desteler** satırları TusAnkim'e özgüdür.
> Çalışılan günler ısı haritası yerine
> [Çalışma Takvimi](13-stopwatch-and-calendar.md#study-calendar)'nde görülmektedir.

<a id="scope-and-period"></a>
## Deste ve dönem seçimi
<!-- Uygulamada: İstatistikler › Bilgi › "Deste ve dönem" bölümü (components/stats/StatsHelpSheet.tsx:12-15); bilgi sayfasının "Daha fazla bilgi" bağlantısı (yeni) → bu makale -->

Ekranın en üstünde iki seçici bulunmaktadır:

- **Deste seçici** (**Tüm koleksiyon** veya destenin adı): Bir deste seçildiğinde bütün ekran o
  desteyi ve alt destelerini göstermektedir. Filtrelenmiş bir deste seçildiğinde o an içinde bulunan
  kartlar sayılmaktadır. Deste değiştirmek seçili dönemi değiştirmemektedir.
- **Zaman aralığı** (varsayılan **Yıl**): **Hafta**, **Ay**, **3 Ay**, **Yıl** veya **Tümü**
  seçilebilmektedir. Grafiklerin üstünde seçilen dönemin adı yer almaktadır (**Son hafta**,
  **Son ay**, **Son 3 ay**, **Son 1 yıl**, **Tüm zamanlar**). **Cevap düğmeleri** ve **Saatlik dağılım**
  grafiklerinde **Son ay**, son 30 gündür.

İstatistikler bir destenin genel bakışından açıldığında ekran o desteyle, Desteler ekranının alt
çubuğundan açıldığında tüm koleksiyonla başlamaktadır.

Seçimler bölümleri şu şekilde etkilemektedir:

| Bölüm | Deste seçimine uyar mı? | Döneme uyar mı? |
| --- | --- | --- |
| Bugün | Evet | Hayır, her zaman bugün |
| Çalışma serisi | Hayır, her zaman tüm koleksiyon | Hayır |
| Gelecek vadeler | Evet | Dönem kadar ileriye bakar |
| Tekrarlar, Cevap düğmeleri, Saatlik dağılım, Eklenenler | Evet | Evet |
| Tekrar aralıkları | Evet | Yalnızca grafiğin üst sınırı |
| Kart sayıları, Desteler | Evet | Hayır |

Günler gece yarısında değil, **Sonraki günün başlangıcı** saatinde değişmektedir (varsayılan
04:00; **Ayarlar › İnceleme › Zamanlama**). Bkz. [Çalışma günü](02-key-concepts.md#study-day).

<a id="today"></a>
## Bugün
<!-- Uygulamada: İstatistikler › Bilgi › "Bugün" bölümü (yeni) → bu bölüm -->

**Bugün** kartı, içinde bulunulan çalışma gününde verilen cevapları özetlemektedir.

- **Cevap:** Bugün verilen bütün cevaplardır; yeni, öğrenme ve tekrar kartlarına ve filtrelenmiş
  destede verilen cevaplar dahildir. Geri alınan bir cevap sayıdan düşülmektedir.
- **Doğruluk:** Bugünkü cevapların yüzde kaçında **Tekrar** dışında bir düğmeye basıldığını
  göstermektedir. Henüz cevap yoksa "—" görünmektedir.
- **Süre:** Bugün cevaplara harcanan toplam süredir. Bir kartta ne kadar beklenirse beklensin,
  her cevap en fazla **En fazla cevap süresi** kadar sayılmaktadır (varsayılan 60 saniye;
  **Deste seçenekleri › Zamanlayıcılar**).
- **Yeni kart:** Bugün ilk kez cevaplanan kart sayısıdır.

**Kronometre** ile ölçülen süre bu **Süre** değerine eklenmemektedir. Kart çalışması ile Kronometre
oturumlarının toplamı Kronometre ekranındaki halkada gösterilmektedir; bkz.
[Günlük hedef ve toplam süre](13-stopwatch-and-calendar.md#daily-goal).

**Bugün** bölümü kart süresini ve Kronometre planını ayrı göstermektedir. Planlanan, çalışılan ve
kalan süre ile tamamlanan bloklar görülebilmektedir; başka bir derste geçen süre plandaki dersi
tamamlamamaktadır. Çalışılan süre, Kronometre'deki **Kalan** gibi o dersin kart çalışmalarını da
saymaktadır; kronometre çalışırken yanıtlanan kartlar iki kez sayılmamaktadır. Plan olmayan
günlerde bu kutu gösterilmemektedir. Kronometre ilerlemesi ekran açıkken düzenli olarak
yenilenmektedir.

<a id="streak"></a>
## Çalışma serisi
<!-- Uygulamada: İstatistikler › Bilgi › "Çalışma serisi" bölümü (yeni) → bu bölüm -->

**Çalışma serisi** art arda çalışılan gün sayısını göstermektedir. Kartın altında **Tüm
koleksiyon** ibaresi bulunmaktadır, çünkü seri deste seçiminden bağımsız olarak bütün koleksiyon için
hesaplanmaktadır.

- Bir gün, o gün **en az bir kart yanıtlanmışsa** veya **Kronometre'de bir oturum
  kaydedilmişse** seriye sayılmaktadır. Bir Kronometre oturumu başladığı güne yazılmaktadır.
- Bugün henüz çalışılmadıysa seri dünden geriye sayılmakta; bu nedenle seri gün bitene kadar
  kırılmış görünmemektedir.
- **En uzun:** Şimdiye kadarki en uzun seridir.
- Hafta şeridinde Pazartesi'den Pazar'a yedi gün bulunmaktadır. Çalışılan günler turuncu dolu,
  henüz çalışılmamış bugün turuncu çerçeveli görünmektedir. Önceki haftalar oklarla veya şerit yana
  kaydırılarak açılmaktadır.
- Kartın başlığına veya gün sayısına dokunulduğunda **Kronometre** açılmaktadır.

Kronometre'ye elle eklenen bir oturum, geçmiş bir gün için olsa bile o günü seriye katmaktadır.
Çalışmakta olan bir kronometre ise ancak bitirilip kaydedildiğinde sayılmaktadır. Seri sayısı çalışma
ekranının başlığında küçük bir alevle de gösterilmekte, o gün henüz çalışılmadıysa soluk
görünmektedir.

> **Web sürümünde:** Hafta şeridindeki bir günün üzerine fareyle gelindiğinde o günün çalışılıp
> çalışılmadığı gösterilmektedir.

<a id="future-due"></a>
## Gelecek vadeler
<!-- Uygulamada: İstatistikler › Bilgi › "Gelecek vadeler" bölümü (StatsHelpSheet.tsx:16-19) → bu bölüm -->

Bu grafik önümüzdeki günlerde kaç kartın vadesinin geleceğini göstermektedir. Hesap, bundan sonra
yeni kart öğrenilmeyeceğini ve hiçbir kartın unutulmayacağını varsaydığı için gerçek sayılar
biraz daha yüksek olmaktadır.

- **Bugünden** bugün ve sonrasında vadesi gelen kartları göstermektedir. **Gecikenlerle**
  (varsayılan) bunlara vadesi geçmiş kartları da eklemektedir; gecikenler kesik çizgili **Bugün** işaretinin solunda
  yer almaktadır.
- Sütunlar **Genç** ve **Olgun** kartlara bölünmektedir. Bir kartın aralığı, son tekrarı ile bir
  sonraki tekrarı arasındaki gün sayısıdır. Aralığı 21 günden kısa olan kart genç, 21 gün veya
  daha uzun olan kart olgun sayılmaktadır. Bu ayrım ekrandaki bütün grafiklerde aynıdır.
- Hiçbir sütun seçili değilken grafiğin üstünde **Vadesi gelecek** kart sayısı yer almaktadır. Bir sütun
  seçildiğinde o sütunun sayısı ile **Birikimli** toplam, yani o sütuna kadar vadesi gelecek bütün
  kartlar görünmektedir.
- Grafik seçilen dönem kadar ileriye bakmaktadır: **Son hafta** önümüzdeki haftayı, **Son 1 yıl**
  yaklaşık bir yılı göstermekte, **Tüm zamanlar** en uzak vadeye kadar gitmektedir. Uzun dönemlerde her
  sütun bir hafta, iki hafta veya bir aydır.
- Yeni kartlar ve askıya alınmış kartlar sayılmamaktadır. Vadesi bugün veya daha önce olan gömülü
  kartlar da dışarıda kalmaktadır.

| Kutu | Anlamı |
| --- | --- |
| **Günlük yük** | Her gün ortalama kaç tekrar geleceğinin tahmini. Kısa aralıklı kartlar bu sayıyı büyütür. |
| **Yarın** | Yarın vadesi gelen kart sayısı. |
| **Geciken** | Vadesi geçmiş kart sayısı; yalnızca **Gecikenlerle** seçiliyken görünür. |

<a id="reviews"></a>
## Tekrarlar
<!-- Uygulamada: İstatistikler › ⓘ › "Tekrarlar" bölümü (StatsHelpSheet.tsx) → bu bölüm -->

Bu grafik seçilen dönemde verilen cevapları göstermektedir. Üstteki **Cevap** / **Süre** düğmesi
cevap sayısı ile cevaplara harcanan süre arasında geçiş yapmaktadır.

- Sütunlar **Son hafta** ve **Son ay** için günleri, **Son 3 ay** için haftaları, **Son 1 yıl**
  için ayları göstermektedir. **Tüm zamanlar** geçmişin uzunluğuna göre gün, hafta, ay veya yıl
  sütunları kullanmaktadır.
- Renkler cevabın türünü belirtmektedir: **Olgun** ve **Genç** (tekrar kartları), **Yeniden
  öğrenme**, **Öğrenme** ve **Filtreli**. **Filtreli**, filtrelenmiş destede veya özel çalışmada
  vadesinden önce tekrarlanan ya da önizlenen (yeniden zamanlanmadan çalışılan) kartların
  cevaplarıdır. Filtrelenmiş destede vadesi gelmiş bir karta verilen cevap kendi türünde sayılmaktadır. Bkz.
  [Filtrelenmiş deste ve özel çalışma](11-filtered-decks.md).
- Bir sütun seçildiğinde grafiğin üstünde o günün veya haftanın değeri ile **Birikimli** toplam
  görünmektedir.

Grafiğin altındaki kutular şunlardır:

- **Çalışılan gün:** En az bir cevap verilen gün sayısı / dönemdeki gün sayısı.
- **Günlük ortalama:** Dönemdeki bütün günlere bölünmüş ortalama.
- **Çalışılan günlerde:** Yalnızca çalışılan günlere bölünmüş ortalama. Dönemin her günü
  çalışılmışsa bu kutu görünmemektedir.
- **Cevap başına:** Bir cevaba harcanan ortalama saniye; altında dakikada yanıtlanan kart sayısı
  yer almaktadır.

**Örnek:** **Son ay** (31 gün) içinde 20 gün çalışılıp toplam 1.240 cevap verilmiştir. Bu durumda
**Çalışılan gün** `20 / 31` (%65), **Günlük ortalama** 40, **Çalışılan günlerde** 62 olarak
görünmektedir.

<a id="answer-buttons"></a>
## Cevap düğmeleri
<!-- Uygulamada: İstatistikler › Bilgi › "Cevap düğmeleri" bölümü (yeni) → bu bölüm -->

Bu grafik seçilen dönemde **Tekrar**, **Zor**, **İyi** ve **Kolay** düğmelerine kaç kez
basıldığını göstermektedir. Her sütun **Öğrenme** (öğrenme, yeniden öğrenme ve filtrelenmiş
destedeki cevaplar), **Genç** ve **Olgun** kartlara bölünmekte; sütunların altında her düğmenin
toplamı yer almaktadır.

En alttaki üç oran (**Öğrenme kartlarında doğru**, **Genç kartlarda doğru**, **Olgun kartlarda
doğru**), o türdeki cevapların yüzde kaçının **Tekrar** dışında olduğunu göstermektedir. Olgun
kartlardaki oran, uzun aralıklı kartların ne ölçüde hatırlandığının kaba bir göstergesidir.

<a id="true-retention"></a>
## Gerçek Hatırlama

Bu tablo, aralığı en az bir gün olan kartlarda bellek sınamalarının kaçının geçildiğini
göstermektedir (Anki 24.11 ve sonrasındaki **True Retention** tablosu). **Tekrar** "kaldı",
**Zor**, **İyi** ve **Kolay** "geçti" sayılmakta; yeni kartların ilk öğrenme adımları
sayılmamaktadır.
**Genç** ve **Olgun** ayrımı cevabın verildiği andaki aralığa göre yapılmaktadır.

- Satırlar **Bugün**, **Dün**, **Geçen hafta**, **Geçen ay**, **Geçen yıl** ve **Tümü**'dür.
  Hafta, ay ve yıl bugünle biten 7, 30 ve 365 günü kapsadığı için bir cevap birden çok satırda
  sayılabilmektedir. Tablo seçili deste kapsamını izlemekte, dönem seçimini izlememektedir.
- **Basit** görünüm yüzdeleri, **Ayrıntılı** görünüm ayrıca geçti/kaldı sayılarını göstermektedir.
  Boş hücre **—** ile gösterilmektedir.

<a id="hourly"></a>
## Saatlik dağılım
<!-- Uygulamada: İstatistikler › Bilgi › "Saatlik dağılım" bölümü (StatsHelpSheet.tsx:24-27) → bu bölüm -->

Bu grafik cevapları günün saatine göre (00–23, cihazın saati) dağıtmaktadır. **Filtreli** cevaplar
(bkz. [Tekrarlar](#reviews)) bu grafiğe girmemektedir.

- Altındaki **Doğru cevap oranı** çizgisi, her saatte **Tekrar** dışındaki cevapların payını
  göstermektedir. Farkların görünmesi için çizginin ölçeği %0'dan değil, en düşük saatin biraz
  altından başlamaktadır; soldaki iki etiket ölçeğin alt ve üst sınırıdır.
- Bir saate dokunulduğunda saat hem sütunda hem çizgide işaretlenmektedir.
- **En yoğun saat** en çok cevap verilen saattir. **En başarılı saat** doğru oranı en yüksek
  saattir. Bir saatin hesaba katılması için o saatte en az 10 cevap verilmiş olması ve bu cevapların
  bütün cevapların en az %3'ünü oluşturması gerekmektedir. Hiçbir saat bu eşiği geçmiyorsa
  **Yeterli veri yok** yazısı görünmektedir.

<a id="intervals"></a>
## Tekrar aralıkları
<!-- Uygulamada: İstatistikler › ⓘ › "Tekrar aralıkları" bölümü (StatsHelpSheet.tsx) → bu bölüm -->

Bu grafik tekrar ve yeniden öğrenme aşamasındaki kartların şu anki aralıklarını göstermektedir.
Sütun etiketleri gün sayısıdır (ör. `5g`, `1–7g`).

- Dönem yalnızca grafiğin üst sınırını belirlemektedir: **Son 1 yıl** seçiliyken aralığı 365
  günden uzun kartlar grafikte görünmemekte, **Tüm zamanlar** hepsini göstermektedir. Grafiğin
  altında daha uzun aralıktaki kartların sayısı yer almaktadır.
- **Ortalama aralık** ve **En uzun aralık**, dönemden bağımsız olarak bütün tekrar kartlarını
  hesaba katmaktadır.

Tek bir kartın aralığı ve tekrar geçmişi **Kart bilgisi** ekranında görülmektedir; bkz.
[Kartlarım ve arama](10-browser-and-search.md#card-info).

<a id="card-counts"></a>
## Kart sayıları
<!-- Uygulamada: İstatistikler › Bilgi › "Kart sayıları" bölümü (yeni) → bu bölüm -->

Bu bölüm kartların **şu anki** durumunu göstermektedir.

| Satır | Hangi kartlar? |
| --- | --- |
| **Olgun** | Olgun tekrar kartları |
| **Genç** | Genç tekrar kartları |
| **Öğrenme** | İlk öğrenme adımlarındaki kartlar |
| **Yeniden öğrenme** | Unutulup yeniden öğrenilen kartlar |
| **Görülmemiş** | Hiç çalışılmamış yeni kartlar |
| **Askıda** | Askıya alınmış kartlar, hangi aşamada olursa olsun |
| **Gömülü** | Gömülmüş kartlar, hangi aşamada olursa olsun |

Askıdaki ve gömülü kartlar yalnızca kendi satırlarında sayılmaktadır. En altta **Toplam kart**,
**Toplam not** ve **Not başına kart** değerleri yer almaktadır. Kart durumları
[Kart durumları](02-key-concepts.md#card-states) bölümünde açıklanmıştır.

<a id="added"></a>
## Eklenenler
<!-- Uygulamada: İstatistikler › Bilgi › "Eklenenler" bölümü (yeni) → bu bölüm -->

Bu grafik seçilen dönemde kaç kart oluşturulduğunu göstermektedir. Altındaki kutular **Toplam**
ve dönemin günlerine bölünmüş **Günlük ortalama**dır.

- Bir kartın tarihi, oluşturulduğu gündür. İçe aktarılan kartlar özgün oluşturulma tarihini
  korumaktadır; bu nedenle bugün içe aktarılan hazır bir deste, yazarının kartları eklediği
  günlere dağılmaktadır.
- Grafiğin üstünde **Kartları görmek için bir sütuna dokun** yazısı bulunmaktadır. Dolu bir
  sütuna dokunulduğunda **Kartlarım** o günlerde eklenen kartlarla açılmakta ve arama kutusunda
  `added:` ile başlayan bir arama yer almaktadır. Kartlar ortak bir destedeyse Kartlarım o desteyle, değilse
  İstatistikler'de seçili desteyle açılmaktadır. Geri dönüldüğünde deste ve dönem korunmaktadır.

Arama yazımı [Kartlarım ve arama](10-browser-and-search.md) makalesinde anlatılmıştır.

<a id="deck-progress"></a>
## Desteler
<!-- Uygulamada: İstatistikler › en alttaki "Desteler" / "Alt desteler" başlığının altı, kısa ipucu (yeni; components/stats/DeckProgressSection.tsx:26) → bu bölüm -->

Ekranın en altında, tüm koleksiyon seçiliyken üst desteler (**Desteler**), bir deste seçiliyken o
destenin alt desteleri (**Alt desteler**) listelenmektedir. Filtrelenmiş desteler listede yer
almamaktadır.

- Destenin adının yanındaki yüzde, kartlarından en az bir kez çalışılmış olanların payıdır; bu
  oran kartların olgunlaşma düzeyini değil, ne kadarının açıldığını göstermektedir.
- Çubuk **Olgun**, **Genç**, **Öğrenme** ve yeni kartlara bölünmekte, altında kart sayıları yer
  almaktadır.
- Bir desteye dokunulduğunda bütün ekran o desteye göre gösterilmekte ve sayfa başa
  kaydırılmaktadır.

## Plan, düzen ve karşılaştırma {#local-layout-and-comparison}

**Düzenle** ile bölümler yukarı veya aşağı taşınabilmekte ya da gizlenebilmektedir. **Kaydet** düzeni
bu cihazda saklamakta, **İptal** önceki düzeni korumaktadır. En az bir bölüm açık kalmalıdır. Geniş web
penceresinde iki sütun seçilebilmekte, iPhone ise tek sütun kullanmaktadır.

**Karşılaştırma**, son 7, 30 veya 90 çalışma gününü önceki eşit dönemle ya da iki desteyi aynı
dönemde karşılaştırmaktadır. Süre kart tekrar kayıtlarından alınmaktadır. Doğruluk, geçen
cevapların toplam cevaplara oranı olarak gösterilmekte; cevap yoksa doğruluk
hesaplanmamaktadır. Bir grafik sütununa
dokunularak ayrıntı okunabilmektedir. Sayısal tablo görünümü sonraki bir sürüme bırakılmıştır.

Veri okunamazsa sıfır çalışma gösterilmemekte, **Tekrar dene** veriyi yeniden okumaktadır. Önceki veriler
ekranda tutulduğunda bu verilerin hangi deste ve döneme ait olduğu açıkça belirtilmektedir.

<a id="chart-tips"></a>
## Grafikleri kullanma
<!-- Uygulamada: İstatistikler › ⓘ › "Grafikleri kullanma" bölümü (StatsHelpSheet.tsx) → bu bölüm -->

- **Tekrarlar**, **Gelecek vadeler**, **Tekrar aralıkları** ve **Saatlik dağılım** grafiklerinde
  bir sütuna dokunulduğunda grafiğin üstündeki satır o sütunun değerini göstermektedir. Aynı sütuna
  yeniden dokunulması seçimi kapatmaktadır.
- **Eklenenler**'de dolu bir sütuna dokunmak değeri göstermemekte, o kartları açmaktadır.
- Bu beş grafikte parmak yana kaydırılarak sütundan sütuna geçilmekte ve değerler okunmaktadır;
  bu sırada sayfa kaymamakta ve iPhone her sütunda hafifçe titreşmektedir. Yukarı-aşağı kaydırma
  sayfayı kaydırmaktadır.
- **Cevap düğmeleri** sayılarını her zaman göstermektedir; dokunmak gerekmemektedir.
- **VoiceOver:** Bu grafiklerde yukarı veya aşağı kaydırılarak sütunlar arasında ilerlenmektedir;
  **Eklenenler**'de seçili sütuna çift dokunmak kartları açmaktadır.
- Boş bir grafik için başka bir deste veya daha uzun bir dönem seçilmelidir.

> **Web sürümünde:** Sütunlar fareyle tıklanarak seçilebilmektedir.

## İlgili konular

- [Kronometre ve çalışma takvimi](13-stopwatch-and-calendar.md)
- [Temel kavramlar](02-key-concepts.md)
- [Kartlarım ve arama](10-browser-and-search.md)
- [Filtrelenmiş deste ve özel çalışma](11-filtered-decks.md)
- [Deste seçenekleri](06-deck-options.md)
