---
id: stopwatch
title: Kronometre ve çalışma takvimi
summary: Kronometre ile ders süresini ölçme, mola, günlük hedef, sınav tarihi, hatırlatmalar ve Çalışma Takvimi'ndeki oturumlar.
order: 13
web_path: /yardim/kronometre
app_help: help?article=stopwatch
app_screens:
  - "Kronometre — app/stopwatch.tsx"
  - "Kronometre sayfaları — components/stopwatch/ (StudyStartSheet, StudyPickers, SessionEditorSheet, RunningNoteSheet, StopwatchSettingsSheet, StopwatchAlertsSheet, SessionActionsMenu)"
  - "Çalışma Takvimi — app/study-calendar.tsx"
verified_against: claude/zen-tu-bbdc99 (2026-11-08)
---

# Kronometre ve çalışma takvimi

**Kronometre**, kartların dışında yaptığın çalışmayı (ders okuma, soru çözme, deneme sınavı) da
ölçer ve günlük hedefine ekler. **Çalışma Takvimi** kart çalışmalarını ve Kronometre
oturumlarını gün gün listeler. Kronometre'yi **Desteler** ekranının alt çubuğundaki
**Kronometre** düğmesiyle veya **İstatistikler** ekranındaki **Çalışma serisi** kartına dokunarak
açarsın; Çalışma Takvimi'ni Kronometre başlığındaki takvim düğmesi açar.

> **Anki'den farkı:** Kronometre ve Çalışma Takvimi TusAnkim'e özgüdür; Anki'de karşılıkları
> yoktur. Kronometre oturumları `.apkg` paketlerine girmez, TusAnkim yedeklerinde saklanır.

> **Web sürümünde:** Geniş bir tarayıcı penceresinde, çalışma ekranının yanındaki kenar çubuğunda
> **⏱️ Kronometre** ve **Çalışma Takvimi** düğmeleri de bulunur.

<a id="stopwatch"></a>
## Kronometre ekranı
<!-- Uygulamada: Kronometre başlığındaki ⓘ (yeni, app/stopwatch.tsx:324-341) bilgi sayfasının "Daha fazla bilgi" bağlantısı → bu bölüm -->

- **Halka:** Bugünkü toplam çalışma süreni gösterir ve günlük hedefe doğru dolar. Yanında
  **Günlük Hedef** ve **Başla** düğmesi vardır.
- **Kronometre çalışırken** üst bölüm değişir: **Bugün** ve **Hedef** süreleri ile günlük hedefe
  doğru dolan bir çubuk, dersin adı, bu oturumun çalışma süresi büyük bir saat olarak ve
  **Sonlandır** ile **Mola Ver** düğmeleri.
- **Son Çalışmaların:** Bugün ve dün; her günün en yeni oturumu en üstte. Daha önceki günler
  listenin altındaki **Çalışma Takvimin** kartından açılır. Üst bölüm ve **Son Çalışmaların**
  başlığı yerinde durur; yalnızca liste kayar.
- Oturum ve plan kartlarında dersin resmi bulunur (ör. Karışık için kitaplar, Dahiliye için
  steteskop); kendi yazdığın bir dersin yerinde baş harfi görünür.
- Başlıkta zil (hatırlatmalar), takvim (Çalışma Takvimi) ve dişli (Kronometre ayarları)
  düğmeleri, sağ altta turuncu çalışma araçları düğmesi vardır. Turuncu düğme **Çalışma Takvimi**,
  **Çalışma Analizin**, **Çalışma Planlama** ve **Çalışmaları Temizle** kartlarını açar.

Kronometre oturumları İstatistikler'deki grafiklere ve **Bugün** kartındaki **Süre**'ye
girmez; **Çalışma serisi**'ni ise etkiler. Bkz. [Çalışma serisi](12-statistics.md#streak).

<a id="start-and-break"></a>
## Başlatmak ve mola vermek

1. **Başla**'ya dokun.
2. **Çalışmaya Başla** sayfasında **Ders seç**'e dokun ve dersi ızgaradan seç; seçince ızgara
   kapanır. Izgarada resimleriyle **Karışık**, **Anatomi**, **Biyokimya**, **Dahiliye**,
   **Farmakoloji**, **Fizyoloji**, **Mikrobiyoloji**, **Patoloji**, **Genel Cerrahi**, **Kadın
   Doğum**, **Pediatri**, **Küçük Stajlar**, ardından **Histoloji ve Embriyoloji**, **Tıbbi Biyoloji
   ve Genetik** ve daha önce kullandığın başka dersler vardır. Listede olmayan bir ders için adını
   ızgaranın altındaki kutuya yazıp **Seç**'e dokun.
3. **Tür Seç**'e dokunup türü seç: **1. Tekrar**–**8. Tekrar**, **Çıkmış TUS Soruları**,
   **Çıkmış YDUS Soruları**, **Soru Çözümü**, **Dershane**, **Video Ders**, **Deneme Sınavı** ya da kendi eklediğin bir tür.
   Üstteki **Ara** kutusu listeyi süzer. Kendi türünü bir planın **Tür** satırındaki **＋ Ekle**
   ile eklersin; türün **×** işareti onu listelerden kaldırır (o türle kaydedilenler değişmez).
4. Çalışma modunu seç: **Serbest** süre sınırı koymaz. **Sabit süreli**, seçtiğin çalışma ve
   mola sürelerini tekrar kullanır. **Oturumlu**, ayrı çalışma ve mola blokları oluşturur;
   **Oturum ekle** ile uzatabilir, son oturumu kaldırabilirsin. Çalışma 15–150 dakika arasında 5'er dakika değişir. Molada 1, 3, 5 dakika;
   ardından 150 dakikaya kadar 5'er dakikalık adımlar vardır.
5. **Başla**'ya dokun; kronometre başlar. Son seçtiğin mod ve süreler bir sonraki açılışta
   korunur. Oturumlu programı çalışırken de canlı karttan düzenleyebilir ve uzatabilirsin.
   Erken mola verip dönmek aynı çalışma bloğunun kalan süresinden devam eder.

Sayfa en son başlattığın ders ve türle açılır (ilk seferde **Karışık** ve **1. Tekrar**). Bir
ders seçtiğinde tekrar sayısı o dersin son "N. Tekrar" oturumundan devam eder.

- **Mola Ver:** Çalışma süresi durur, mola süresi işlemeye başlar; büyük saatin altında
  **Mola** süresi görünür. **Devam Et** ile çalışmaya dönersin.
- Çalışan oturum **Bugün**'ün en üstünde kendi kartında görünür: **Çalışma** ve **Mola**
  süreleri, **Oturum süren** ve ders bloğunun ilerleyişi, örneğin **%60 · 20 dk kaldı**. Blok
  dolunca ne kadar aştığını yazar (**15 dk aşıldı**). Moladayken kartta **Mola süren**,
  "Molanın keyfini çıkar" ve molanın ilerleyişi görünür; mola süresi aşılınca **Mola aşımı: 3
  dk** gibi yazar. Kronometre kendiliğinden durmaz veya molaya geçmez.
- **Çalışma notu:** Çalışan oturum kartının solundaki kitap düğmesi **Çalışma Notu** sayfasını
  açar; notu (en fazla 100 karakter) **Not Ekle**, sonradan **Çalışma Notunu Güncelle** ile
  kaydedersin. Not, kartta "İyi çalışmalar" yazısının yerinde görünür ve oturum bitince onunla
  kaydedilir.

<a id="finish"></a>
## Bitirmek

**Sonlandır**'a dokunduğunda **Çalışmayı Sonlandır** onayı gelir: çalışmanın sonlandırılacağını,
sonlandırılan çalışmanın sürdürülemeyeceğini ve kaydedilecek çalışma ile mola toplamını yazar.
Onaydaki **Sonlandır** oturumu kaydeder, **İptal** kronometreyi çalışır bırakır. Oturum, ilk
**Sonlandır**'a dokunduğun anda biter; onayı geç versen de kaydedilen süre onayda yazanla aynıdır. Kaydedilen oturum
**Bugün** altında ve Çalışma Takvimi'nde görünür, günlük hedefe ve **Çalışma serisi**'ne sayılır.

Beş dakikadan kısa çalışmalar kaydedilmez: **Kısa çalışma** uyarısında **Sil** kronometreyi
kaydetmeden sıfırlar. Daha uzun bir oturumu kaydetmek istemiyorsan bitirdikten sonra sil
(bkz. [Oturumlar](#sessions)).

Kronometreye dört saat hiç dokunmazsan (mola vermez, devam etmez, notu veya programı
değiştirmezsen) **Kronometre açık mı kaldı?** diye sorulur. Kronometre ekranı açıksa soru o anda,
değilse ekrana döndüğünde çıkar; hatırlatmalar açıksa o anda **Kronometre hâlâ açık** bildirimi de
gelir.

- **Evet, unuttum:** Oturum, soru çıktığı anda bitmiş sayılarak kaydedilir; o andan sonraki saatler
  çalışmaya sayılmaz. Moladayken unuttuysan oturum o molanın başladığı anda biter. Ardından oturum
  düzenleme sayfası açılır; **Çalışma Bitişi**'ni gerçekte bıraktığın saate çekebilirsin.
- **Hayır, çalışıyorum:** Kronometre hiçbir şey olmamış gibi çalışmaya devam eder ve dört saat
  sonra yeniden sorar. Soru **Sonlandır**'dan geldiyse ardından her zamanki sonlandırma onayı çıkar.

<a id="sessions"></a>
## Son Çalışmaların ve oturumlar

Zaman çizelgesinde iki tür oturum görünür; ikisi de çizgide ✓ ile işaretlenir:

- **Kart oturumları:** Kart yanıtladığında kendiliğinden oluşur; bkz.
  [Kart oturumları nasıl oluşur?](#card-sessions).
- **Kronometre oturumları:** Kronometre ile ölçtüklerin ve elle eklediğin. Hangisi olduğu
  **Oturum ayrıntıları**'nda yazar.

Her oturum kartında ders adı, tür etiketi, **Çalışma** ve **Mola** süreleri (mola sayısıyla),
varsa not ve **Zaman aralığı** bulunur. Kronometre oturumunda etiket seçtiğin türdür (ör.
**2. Tekrar**, **Soru Çözümü**); kart oturumunda **N. Tekrar** o gün o dersteki kaçıncı oturum
olduğunu gösterir.

Kartın solundaki **•••** düğmesi:

- Kronometre oturumu: **Düzenle**, **Oturum ayrıntıları**, **Oturumu sil**. Silme kalıcıdır; o
  günün tek çalışmasıysa gün seriden düşer.
- Kart oturumu: **Bu desteye git** (destenin genel bakışını açar) ve **Oturum ayrıntıları**
  (kart ve yanıt sayısı, deste). Kart oturumları cevaplarından geldiği için düzenlenmez ve
  silinmez.

Dün hiç çalışmadıysan "Hiç çalışman yok!" yazar; böylece serideki boşluğu görürsün.

<a id="add-session"></a>
## Elle çalışma eklemek

Kronometre'yi açmayı unuttuğun bir çalışmayı sonradan ekleyebilirsin:

1. **Son Çalışmaların** başlığının yanındaki **Çalışma Ekle**'ye dokun; **Geçmiş Çalışmanı
   Ekle** sayfası açılır.
2. **Ders seç** ve **Tür Seç** ile dersi ve türü seç (başlatırken olduğu gibi).
3. **Çalışma Başlangıcı** ve **Çalışma Bitişi**'ne dokun: altta tarih ve saat çarkları açılır;
   **Tamam** seçtiğin saati alır, **İptal** alanı olduğu gibi bırakır. Bitiş şimdiye, başlangıç
   bir saat öncesine ayarlı açılır.
4. **Mola Sayısı**'nı ve dakika dakika **Toplam Mola Süresi**'ni gir; istersen **Çalışma
   Notu** yaz (en fazla 100 karakter, **Kalan** sayacı gösterir).
5. **Çalışma Ekle**'ye dokun.

Çalışma süresi, başlangıç ile bitiş arasındaki süreden toplam mola çıkarılarak hesaplanır. Oturum
gelecekte bitemez, son 24 saat içinde başlamış olmalı (tarih çarkı 24 saat öncesinden başlar) ve 24 saatten uzun olamaz; molalar bu aralığı aşamaz ve geriye en az 5 dakika
çalışma kalmalıdır. **Toplam Mola Süresi** girdiysen **Mola Sayısı** sıfır olamaz. Bir sorun varsa
düğmenin altında yazar. Oturumun zaman aralığı başka bir Kronometre oturumuyla veya çalışan
kronometreyle çakışıyorsa **Çalışmalar çakışıyor** uyarısı çakışan çalışmayı gösterir ve oturum
eklenmez; aynı süre iki kez sayılmaz. Kart oturumlarıyla çakışmaya izin verilir. Elle eklenen
oturum o günü **Çalışma serisi**'ne katar. 24 saat sınırı yalnızca eklemek içindir: kaydedilmiş
bir oturumun başlangıcını ve bitişini, ne kadar eski olursa olsun **•••** › **Düzenle** ile
düzeltebilirsin.

Mevcut bir oturumu **•••** › **Düzenle** ile aynı sayfada (**Çalışmanı Düzenle**)
değiştirirsin. Başlangıca, bitişe ve molaya dokunmazsan ölçülen süreler saniyesine kadar
korunur; başlangıç ve bitişi değiştirmediğin bir oturum çakışma için yeniden denetlenmez.

<a id="daily-goal"></a>
## Günlük hedef ve toplam süre

Halkadaki **Toplam Çalışma Süresi** bugün için şunların toplamıdır:

- kart cevaplarına harcadığın süre (her cevap en fazla **En fazla cevap süresi** kadar),
- kaydettiğin Kronometre oturumları,
- bugün başlattığın ve hâlâ çalışan kronometre.

Kronometre çalışırken yanıtladığın kartlar iki kez sayılmaz. Molada çözdüğün kartlar ise
kronometrenin süresine girmediği için ayrı bir kart çalışması olarak sayılır. Bunun için oturum
molalarının ne zaman verildiğini de kaydeder; elle eklenen oturumlarda ve mola toplamını
değiştirdiğin oturumlarda bu bilgi olmadığından oturumun bütün süresi kronometrenin sayılır.

Telefonun saati geri alınırsa kronometre durmaz: o ana kadar saydığı süreyi korur ve yeni saatten
saymaya devam eder. İstatistikler'deki **Bugün** ›
**Süre** yalnızca kart cevaplarını sayar ve seçili desteye uyar, bu yüzden buradaki toplam
genellikle daha yüksektir. Gün, **Sonraki günün başlangıcı** saatinde değişir.

**Günlük Hedef**'i halkanın yanındaki **−** ve **+** ile yarımşar saat değiştirirsin (00:30 ile
16:00 arası, varsayılan 08:00). Aynı ayar dişli düğmesindeki **Kronometre ayarları** sayfasında da
vardır. Kronometre çalışırken bugünkü toplam ve hedef üstteki **Bugün** ve **Hedef** yazılarında,
ilerleme de altlarındaki çubukta görünür.

<a id="plan"></a>
## Bugünün planları

**Çalışma Planlama** ile oluşturduğun planlardan bugüne düşenler, bugünkü oturumların altında
birer kart olarak görünür:

- Kartta ders, tür ve **Kalan** süre yazar (ör. **Kalan: 8 sa**, **Kalan: 1 sa 10 dk**): planlanan süreden o ders için
  bugün çalıştığın süre (çalışan kronometre dahil) düşülür. Plan dolunca **Tamamlandı ✓** yazar.
  Kartın altında planın saatleri bulunur. Çalışma Takvimi'nde başka günlerin plan kartları
  **Planlanan** süreyi gösterir.
- **Kalan** süresinin yanındaki **Başlat** düğmesi kronometreyi planın dersi ve türüyle başlatır.
  Kronometre, **Çalışmaya Başla**'da en son seçtiğin çalışma moduyla (ör. Sabit süreli 60/15)
  başlar. Başka bir ders çalışıyorsa **Derse geç** onayı çıkar; **Tamam** çalışan oturumu kaydedip
  planlanan dersi başlatır. Çalışan oturum beş dakikadan kısaysa onay bunu söyler ve **Sil ve
  başlat** ile oturum kaydedilmeden silinir. Aynı dersi çalışırken düğme görünmez. VoiceOver'da **Başlat** kartın
  eylemlerinde bulunur.
- Kartın solundaki dişli ve kartın kendisi **Çalışma Planlama**'yı açar.

Hiç planın yoksa bugünün altında **Çalışma planın yok!** kartı ("Çalışma planı oluştur,
hangi gün ne çalışacağını TusAnkim söylesin.") görünür; **Oluştur** plan sihirbazını açar. Planların olup hiçbiri bugüne düşmüyorsa kart **Bugün için planın yok!**
der ve **Planlar** planlarını açar.

<a id="exam-date"></a>
## Sınav tarihi

**Bugün** başlığının sağındaki kum saati etiketi hedeflediğin TUS'a kaç gün kaldığını gösterir:
**45 gün kaldı**, sınav günü **Sınav bugün**. Sen seçmeden önce en yakın TUS (ÖSYM takvimine göre)
seçilidir. Etikete dokununca **Hedeflediğin TUS** açılır: listedeki TUS tarihlerinden birini
seçebilir ya da **Başka bir tarih** ile kendi tarihini girebilirsin. Günler çalışma gününe göre
sayılır: kalan gün, **Bugün** ile aynı saatte (gün dönümünde, varsayılan 04:00) bir azalır.
**Gizle**'ye basınca etiketin yerinde yalnızca kum saati kalır; ona dokununca kalan gün yeniden
görünür.

<a id="reminders"></a>
## Ders ve mola hatırlatmaları
<!-- Uygulamada: Kronometre › başlıktaki zil düğmesi › Hatırlatmalar sayfası (components/stopwatch/StopwatchAlertsSheet.tsx) -->

Blok uzunluklarını **Çalışmaya başla** formunda belirlersin: çalışma 15–150 dakika,
5'er dakikalık adımlarla; mola 1, 3, 5 dakika ve ardından 150'ye kadar 5'er dakika. **Serbest** modda süre sınırı ve blok hatırlatması
yoktur. **Oturumlu** programın canlı kartından süreleri ve sonraki oturumları değiştirebilirsin.

Bu uzunluklar çalışan oturumun kartındaki ilerleme çubuğunu da belirler; **Serbest** modda blok
çubuğu görünmez.

Zil düğmesindeki **Hatırlatmalar** sayfasında **Ders ve mola hatırlatmaları** anahtarı (varsayılan
açık) bildirimleri yönetir. Açıkken iPhone, ders bloğu bitince "Çalışma süresi doldu, mola
zamanı!", mola bitince "Mola süren bitti, çalışma zamanı!" bildirimini gösterir; bildirime
dokunmak Kronometre'yi açar.

- Erken mola, mevcut bloğun kalan çalışma süresini korur. **Oturumlu** programda sonraki
  çalışma bloklarının bildirimleri de önceden kurulur; mola, düzenleme ve sonlandırma bekleyen
  bildirimleri yeniler.
- Moladan dönmezsen mola bittikten 1, 3 ve 5 dakika sonra "Mola Süresini 1 Dakika Aştın!"
  gibi yeniden hatırlatılırsın. **Devam Et** bekleyen hatırlatmaları kaldırır.
- Anahtarı açtığında iPhone bildirim izni ister. İzin kapalıysa sayfada bunu söyleyen bir satır
  ve **Ayarları Aç** düğmesi görünür. Bu durumda zil soluk görünür ve hatırlatma, Kronometre
  ekranı açıkken ekranın üstünde bir uyarı olarak çıkar; **Tamam** onu kapatır.
- Hatırlatmalar kapalıyken de çalışan oturumun kartı bloğun bittiğini gösterir.

> **Web sürümünde:** Hatırlatmalar uygulama bir tarayıcı sekmesinde açıkken gelir (hangi sayfada
> olursan ol); izni tarayıcı ister.

<a id="background"></a>
## Uygulamadan çıkınca

Ekrandan çıksan, telefonu kilitlesen veya uygulamayı kapatsan da kronometre çalışmaya devam
eder; süre başlangıç anından hesaplandığı için hiçbir şey kaybolmaz. Moladaysan mola süresi de
işlemeye devam eder.

- Kronometre ekranı dışında kronometrenin çalıştığını gösteren bir yer yoktur ve kronometre
  kendiliğinden durmaz. Dört saat dokunulmayınca açık kalıp kalmadığı sorulur (bkz.
  [Bitirmek](#finish)); daha kısa bir unutmada oturumu bitirip **•••** › **Düzenle** ile düzelt.
- Bir oturum başladığı çalışma gününe yazılır. Gün dönümünden önce başlayıp hâlâ çalışan
  kronometre **Bugün**'ün en üstünde görünmeye devam eder, ama süresi başladığı güne sayılır:
  **Bugün** toplamına eklenmez, böylece oturumu bitirince bugünün süresi azalmaz.
- Kaydedilmiş oturumların ve Kronometre ayarların TusAnkim yedeklerine girer; çalışmakta
  olan kronometre girmez. Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md).

<a id="study-calendar"></a>
## Çalışma Takvimi
<!-- Uygulamada: Çalışma Takvimi başlığındaki ⓘ (yeni, app/study-calendar.tsx:327-334) bilgi sayfasının "Daha fazla bilgi" bağlantısı → bu bölüm -->

Kronometre başlığındaki takvim düğmesiyle, zaman çizelgesinin altındaki **Çalışma Takvimin**
kartıyla veya turuncu araçlar düğmesindeki **Çalışma Takvimi** kartıyla açılır.

- Üstte **Haftalık** / **Aylık** görünüm ve önceki-sonraki oklar vardır; takvim **Haftalık**
  açılır ve liste bugünden başlar. Bir güne dokunmak aşağıdaki listeyi o güne kaydırır; soluk
  görünen komşu ay günlerine dokunmak o aya geçer.
- **Haftalık** görünümde günlerin altında her günün çalışma saatlerini gösteren bir grafik vardır.
- Her günün altında o günün toplam çalışma süresi `S:DD` biçiminde yazar; bkz.
  [Gün toplamları](#day-totals).
- Takvimin altında görünen ayın veya haftanın her günü, eski günden yeniye sıralanır: önce o günün
  oturumları, sonra planları. Bugüne kadar çalışılmayan günde **Hiç çalışman yok!**, bugünden
  sonra planı olmayan günde **Planlanmış çalışma yok!** yazar. Bugün **Bugün**, dün **Dün** diye
  görünür. Listeyi
  kaydırdıkça en üstteki gün takvimde işaretlenir; **Tarih aralığı** görünümünde gün şeridi o güne kayar.
- **•••** menüsü: kart oturumlarında **Bu desteye git** (destenin genel bakışını açar); bütün
  oturumlarda **Oturum ayrıntıları** ve **Bu günü haftalık görünümde aç**; Kronometre
  oturumlarında **Düzenle** ve **Oturumu sil**.
- Sağ üstteki grafik simgesi **İstatistikler**'i, sağ alttaki turuncu düğme Kronometre'yi açar.

Çalışmakta olan kronometre, sen bitirince takvime eklenir.

<a id="card-sessions"></a>
## Kart oturumları nasıl oluşur?

Kart oturumları cevaplarından kendiliğinden oluşur:

- Cevaplar güne ve üst desteye göre gruplanır; `Farmakoloji::Otonom` destesindeki bir kart
  "Farmakoloji" oturumuna girer. Hazır TUS paketinde ders, paketin hemen altındaki destedir:
  `TUS Kartları::Pediatri` altındaki bir kart "Pediatri" oturumuna girer. Filtrelenmiş destede veya
  özel çalışmada yanıtladığın kartlar kendi destelerinin altında sayılır.
- İki cevap arasında 30 dakikadan fazla geçerse yeni bir oturum başlar.
- **Çalışma**, cevaplara harcanan süredir (her cevap en fazla **En fazla cevap süresi** kadar);
  **Mola**, oturum içinde cevaplar arasında geçen boş süredir.
- Kaydedilmiş bir Kronometre oturumu sırasında verdiğin cevaplar o oturumun içinde sayılır, ayrı
  bir kart oturumu olarak görünmez.

Örnek: 09:00 ile 09:40 arasında Farmakoloji destesinden kart yanıtladın ve cevaplara toplam 25
dakika harcadın. Oturum **Çalışma 25 dk**, **Mola 15 dk** gösterir.

<a id="day-totals"></a>
## Gün toplamları

Takvimde her günün altındaki süre, o günkü kart oturumlarının ve Kronometre oturumlarının
**Çalışma** sürelerinin toplamıdır; molalar dahil değildir. İstatistikler'deki
**Tekrarlar › Süre** grafiği ise yalnızca kart cevaplarını sayar. Komşu ayların soluk günlerinde
toplam yazmaz.

## İlgili konular

- [İstatistikler](12-statistics.md)
- [Çalışma ekranı](05-studying.md)
- [Temel kavramlar](02-key-concepts.md#study-day)
- [Yedekler ve bakım](15-backups-and-maintenance.md)
