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

**Kronometre**, kartların dışında yapılan çalışmayı (ders okuma, soru çözme, deneme sınavı) da
ölçmekte ve günlük hedefe eklemektedir. **Çalışma Takvimi** kart çalışmalarını ve Kronometre
oturumlarını gün gün listeler. Kronometre, **Desteler** ekranının alt çubuğundaki **Kronometre**
düğmesiyle veya **İstatistikler** ekranındaki **Çalışma serisi** kartına dokunularak açılır;
Çalışma Takvimi'ni Kronometre başlığındaki takvim düğmesi açmaktadır.

> **Anki'den farkı:** Kronometre ve Çalışma Takvimi TusAnkim'e özgüdür; Anki'de karşılıkları
> yoktur. Kronometre oturumları `.apkg` paketlerine girmez, TusAnkim yedeklerinde saklanır.

> **Web sürümünde:** Geniş bir tarayıcı penceresinde, çalışma ekranının yanındaki kenar çubuğunda
> **⏱️ Kronometre** ve **Çalışma Takvimi** düğmeleri de bulunur.

<a id="stopwatch"></a>
## Kronometre ekranı
<!-- Uygulamada: Kronometre başlığındaki ⓘ (yeni, app/stopwatch.tsx:324-341) bilgi sayfasının "Daha fazla bilgi" bağlantısı → bu bölüm -->

- **Halka:** Bugünkü toplam çalışma süresini göstermekte ve günlük hedefe doğru dolmaktadır.
  Yanında **Günlük hedef** ve **Başla** düğmesi bulunur.
- **Kronometre çalışırken** üst bölümde **Bugün** ve **Hedef** süreleri ile günlük hedefe doğru
  dolan bir çubuk görünür. Altında dersin adı, oturumun çalışma süresini gösteren büyük bir saat ve
  **Sonlandır** ile **Mola ver** düğmeleri yer almaktadır.
- **Son çalışmaların:** Bugün ve dün listelenir; her günün en yeni oturumu en üsttedir. Daha
  önceki günler listenin altındaki **Çalışma takvimin** kartından açılmaktadır. Üst bölüm ve
  **Son çalışmaların** başlığı yerinde durur, yalnızca liste kayar.
- Oturum ve plan kartlarında dersin resmi bulunmaktadır (ör. Karışık için kitaplar, Dahiliye için
  steteskop); kullanıcının yazdığı bir dersin yerinde baş harfi görünür.
- Başlıkta zil (hatırlatmalar), takvim (Çalışma Takvimi) ve dişli (Kronometre ayarları)
  düğmeleri, sağ altta turuncu çalışma araçları düğmesi yer almaktadır. Turuncu düğme **Çalışma
  Takvimi**, **Çalışma Analizin**, **Çalışma Planlama** ve **Çalışmaları Temizle** kartlarını
  açar.

Kronometre oturumları İstatistikler'deki grafiklere ve **Bugün** kartındaki **Süre** değerine
girmez, ancak **Çalışma serisi**'ni etkiler. Bkz. [Çalışma serisi](12-statistics.md#streak).

<a id="start-and-break"></a>
## Başlatmak ve mola vermek

1. **Başla** düğmesine dokunulur.
2. **Çalışmaya başla** sayfasında **Ders seç**'e dokunulur ve ders ızgaradan seçilir; seçilince
   ızgara kapanır. Izgarada resimleriyle **Karışık**, **Anatomi**, **Biyokimya**,
   **Dahiliye**, **Farmakoloji**, **Fizyoloji**, **Mikrobiyoloji**, **Patoloji**, **Genel
   Cerrahi**, **Kadın Doğum**, **Pediatri**, **Küçük Stajlar**, ardından **Histoloji ve
   Embriyoloji**, **Tıbbi Biyoloji ve Genetik** ve daha önce kullanılmış başka dersler
   bulunmaktadır. Listede olmayan bir dersin adı ızgaranın altındaki kutuya yazılır ve **Seç**
   düğmesine dokunulur.
3. **Tür seç**'e dokunularak tür seçilir: **1. Tekrar**–**8. Tekrar**, **Çıkmış TUS Soruları**,
   **Çıkmış YDUS Soruları**, **Soru Çözümü**, **Dershane**, **Video Ders**, **Deneme Sınavı** ya da kullanıcının eklediği
   bir tür. Üstteki **Ara** kutusu listeyi süzmektedir. Yeni bir tür, bir planın **Tür**
   satırındaki **＋ Ekle** ile eklenir; türün **×** işareti onu listelerden kaldırır (o türle
   kaydedilmiş oturumlar değişmez).
4. Çalışma modu seçilir. **Serbest** süre sınırı koymaz. **Sabit süreli**, seçilen çalışma ve
   mola sürelerini tekrar tekrar kullanır. **Oturumlu**, ayrı çalışma ve mola blokları oluşturur;
   program **Oturum ekle** ile uzatılabilir ve son oturum kaldırılabilir. Çalışma süresi 15–150
   dakika arasında 5'er dakikalık adımlarla, mola süresi önce 1, 3 ve 5 dakika, ardından 150
   dakikaya kadar 5'er dakikalık adımlarla seçilmektedir.
5. **Başla** düğmesine dokunulur ve kronometre başlar. Son seçilen mod ve süreler bir sonraki
   açılışta korunmaktadır. Oturumlu program kronometre çalışırken de canlı karttan düzenlenebilir
   ve uzatılabilir. Erken verilen moladan dönüldüğünde aynı çalışma bloğunun kalan süresinden
   devam edilir.

Sayfa en son başlatılan ders ve türle açılmaktadır (ilk seferde **Karışık** ve **1. Tekrar**).
Bir ders seçildiğinde tekrar sayısı o dersin son "N. Tekrar" oturumundan devam eder.

- **Mola ver:** Çalışma süresi durur ve mola süresi işlemeye başlar; büyük saatin altında **Mola**
  süresi görünmektedir. **Devam et** çalışmaya döndürür.
- Çalışan oturum **Bugün**'ün en üstünde kendi kartında gösterilmektedir. Kartta **Çalışma** ve
  **Mola** süreleri, **Oturum süren** ve ders bloğunun ilerleyişi (ör. **%60 · 20 dk kaldı**)
  yer alır; blok dolduğunda aşılan süre yazar (**15 dk aşıldı**). Moladayken kartta **Mola
  süren**, "Molanın keyfini çıkar" yazısı ve molanın ilerleyişi görünür; mola süresi
  aşıldığında **Mola aşımı: 3 dk** gibi bir yazı çıkmaktadır.
- **Çalışma notu:** Çalışan oturum kartının solundaki kitap düğmesi **Çalışma notu** sayfasını
  açmaktadır. Not (en fazla 100 karakter) **Not ekle** ile, sonradan **Çalışma notunu güncelle**
  ile kaydedilir. Not, kartta "İyi çalışmalar" yazısının yerinde görünür ve oturum bitince onunla
  birlikte kaydedilmektedir.

<a id="finish"></a>
## Bitirmek

**Sonlandır** düğmesine dokunulduğunda **Çalışmayı sonlandır** onayı açılmaktadır. Onay,
sonlandırılan çalışmanın sürdürülemeyeceğini ve kaydedilecek çalışma ile mola toplamını
bildirir. Onaydaki **Sonlandır** oturumu kaydeder, **İptal** kronometreyi çalışır bırakır. Oturum, ilk
**Sonlandır**'a dokunulduğu anda biter; onay geç verilse de kaydedilen süre onayda yazanla aynıdır.
Kaydedilen oturum **Bugün** altında ve Çalışma Takvimi'nde görünmekte, günlük hedefe ve
**Çalışma serisi**'ne sayılmaktadır.

Beş dakikadan kısa çalışmalar kaydedilmez: **Kısa çalışma** uyarısındaki **Sil** kronometreyi
kaydetmeden sıfırlar. Daha uzun bir oturumun kaydedilmemesi için oturum bitirildikten sonra
silinmelidir (bkz. [Oturumlar](#sessions)).

Kronometreye dört saat boyunca hiç dokunulmazsa (mola verilmez, devam edilmez, not veya program
değiştirilmez) **Kronometre açık mı kaldı?** sorusu gelmektedir. Kronometre ekranı açıksa soru o
anda, değilse ekrana dönüldüğünde çıkar; hatırlatmalar açıksa o anda **Kronometre hâlâ açık**
bildirimi de gelir.

- **Evet, unuttum:** Oturum, soru çıktığı anda bitmiş sayılarak kaydedilir; o andan sonraki saatler
  çalışmaya sayılmaz. Moladayken unutulduysa oturum o molanın başladığı anda biter. Ardından oturum
  düzenleme sayfası açılır ve **Çalışma bitişi** gerçekte bırakılan saate çekilebilir.
- **Hayır, çalışıyorum:** Kronometre hiçbir şey olmamış gibi çalışmaya devam eder ve dört saat
  sonra yeniden sorar. Soru **Sonlandır**'dan geldiyse ardından her zamanki sonlandırma onayı çıkar.

<a id="sessions"></a>
## Son çalışmaların ve oturumlar

Zaman çizelgesinde iki tür oturum görünmektedir ve ikisi de çizgide ✓ ile işaretlenir:

- **Kart oturumları:** Kart yanıtlandığında kendiliğinden oluşur; bkz.
  [Kart oturumları nasıl oluşur?](#card-sessions).
- **Kronometre oturumları:** Kronometre ile ölçülen ve elle eklenen oturumlardır. Oturumun hangi
  yolla oluştuğu **Oturum ayrıntıları**'nda yazar.

Her oturum kartında ders adı, tür etiketi, **Çalışma** ve **Mola** süreleri (mola sayısıyla),
varsa not ve **Zaman aralığı** bulunmaktadır. Kronometre oturumunda etiket seçilen türdür (ör.
**2. Tekrar**, **Soru Çözümü**); kart oturumunda **N. Tekrar**, oturumun o gün o dersteki
kaçıncı oturum olduğunu gösterir.

Kartın solundaki **•••** düğmesi şu seçenekleri sunmaktadır:

- Kronometre oturumunda **Düzenle**, **Oturum ayrıntıları** ve **Oturumu sil**. Silme kalıcıdır;
  oturum o günün tek çalışmasıysa gün seriden düşer.
- Kart oturumunda **Bu desteye git** (destenin genel bakışını açar) ve **Oturum ayrıntıları**
  (kart ve yanıt sayısı, deste). Kart oturumları cevaplardan oluştuğu için düzenlenemez ve
  silinemez.

Dün hiç çalışılmadıysa "Hiç çalışman yok!" yazar ve serideki boşluk böylece görünür.

<a id="add-session"></a>
## Elle çalışma eklemek

Kronometre açılmadan yapılan bir çalışma sonradan eklenebilmektedir:

1. **Son çalışmaların** başlığının yanındaki **Çalışma ekle**'ye dokunulur ve **Geçmiş
   çalışmanı ekle** sayfası açılır.
2. **Ders seç** ve **Tür seç** ile ders ve tür, başlatırken olduğu gibi seçilir.
3. **Çalışma başlangıcı** ve **Çalışma bitişi**'ne dokunulduğunda altta tarih ve saat çarkları
   açılır; **Tamam** seçilen saati alır, **İptal** alanı olduğu gibi bırakır. Bitiş şimdiye,
   başlangıç bir saat öncesine ayarlı açılmaktadır.
4. **Mola sayısı** ve dakika cinsinden **Toplam mola süresi** girilir; istenirse **Çalışma notu**
   yazılır (en fazla 100 karakter, **Kalan** sayacı gösterir).
5. **Çalışma ekle**'ye dokunulur.

Çalışma süresi, başlangıç ile bitiş arasındaki süreden toplam mola çıkarılarak hesaplanmaktadır.
Oturum gelecekte bitemez, son 24 saat içinde başlamış olmalıdır (tarih çarkı 24 saat öncesinden
başlar) ve 24 saatten uzun olamaz. Molalar bu aralığı aşamaz ve geriye en az 5 dakika
çalışma kalmalıdır. **Toplam mola süresi** girilmişse **Mola sayısı** sıfır olamaz. Bir sorun
varsa düğmenin altında yazar.

Oturumun zaman aralığı başka bir Kronometre oturumuyla veya çalışan kronometreyle çakışıyorsa
**Çalışmalar çakışıyor** uyarısı çakışan çalışmayı gösterir ve oturum eklenmez. Böylece aynı süre
iki kez sayılmamaktadır. Kart oturumlarıyla çakışmaya izin verilir. Elle eklenen oturum o günü
**Çalışma serisi**'ne katar. 24 saat sınırı yalnızca eklemek içindir: kaydedilmiş bir oturumun
başlangıcı ve bitişi, ne kadar eski olursa olsun **•••** › **Düzenle** ile düzeltilebilir.

Mevcut bir oturum **•••** › **Düzenle** ile aynı sayfada (**Çalışmanı düzenle**)
değiştirilmektedir. Başlangıç, bitiş ve molaya dokunulmazsa ölçülen süreler saniyesine kadar
korunur; başlangıcı ve bitişi değiştirilmeyen bir oturum çakışma için yeniden denetlenmez.

<a id="daily-goal"></a>
## Günlük hedef ve toplam süre

Halkadaki **Toplam çalışma süresi** bugün için şunların toplamıdır:

- kart cevaplarına harcanan süre (her cevap en fazla **En fazla cevap süresi** kadar),
- kaydedilmiş Kronometre oturumları,
- bugün başlatılan ve hâlâ çalışan kronometre.

Kronometre çalışırken yanıtlanan kartlar iki kez sayılmaz. Molada çözülen kartlar ise
kronometrenin süresine girmediği için ayrı bir kart çalışması olarak sayılır. Bunun için oturum
molaların ne zaman verildiğini de kaydeder; elle eklenen oturumlarda ve mola toplamı değiştirilen
oturumlarda bu bilgi bulunmadığından oturumun bütün süresi kronometreye sayılır.

Telefonun saati geri alınırsa kronometre durmaz: o ana kadar saydığı süreyi korur ve yeni saatten
saymaya devam eder. İstatistikler'deki **Bugün** › **Süre**
yalnızca kart cevaplarını saymakta ve seçili desteye uymaktadır; bu nedenle buradaki toplam
genellikle daha yüksektir. Gün, **Sonraki günün başlangıcı** saatinde değişir.

**Günlük hedef**, halkanın yanındaki **−** ve **+** ile yarımşar saat değiştirilmektedir (00:30
ile 16:00 arası, varsayılan 08:00). Aynı ayar dişli düğmesindeki **Kronometre ayarları**
sayfasında da bulunur. Kronometre çalışırken bugünkü toplam ve hedef üstteki **Bugün** ve
**Hedef** yazılarında, ilerleme ise altlarındaki çubukta görünmektedir.

<a id="plan"></a>
## Bugünün planları

**Çalışma Planlama** ile oluşturulan planlardan bugüne düşenler, bugünkü oturumların altında
birer kart olarak görünmektedir:

- Kartta ders, tür ve **Kalan** süre yazar (ör. **Kalan: 8 sa**, **Kalan: 1 sa 10 dk**). Kalan süre, planlanan süreden
  o ders için bugün çalışılan süre (çalışan kronometre dahil) düşülerek bulunmaktadır. Plan
  dolduğunda **Tamamlandı** yazar. Kartın altında planın saatleri bulunur. Çalışma Takvimi'nde
  başka günlerin plan kartları **Planlanan** süreyi gösterir.
- **Kalan** süresinin yanındaki **Başlat** düğmesi kronometreyi planın dersi ve türüyle başlatır.
  Kronometre, **Çalışmaya başla**'da en son seçilen çalışma moduyla (ör. Sabit süreli 60/15)
  başlar. Başka bir ders çalışılıyorsa **Derse geç** onayı çıkar; **Tamam** çalışan oturumu kaydeder ve
  planlanan dersi başlatır. Çalışan oturum beş dakikadan kısaysa onay bunu bildirir ve **Sil ve
  başlat** ile oturum kaydedilmeden silinir. Aynı ders çalışılırken düğme görünmez. VoiceOver'da **Başlat** kartın
  eylemlerinde yer almaktadır.
- Kartın solundaki dişli ve kartın kendisi **Çalışma Planlama**'yı açar.

Hiç plan yoksa bugünün altında **Çalışma planın yok** kartı ("Çalışma planı oluştur, hangi
gün ne çalışacağını TusAnkim söylesin.") görünür ve **Oluştur** plan sihirbazını açar. Planlar
olduğu hâlde hiçbiri bugüne düşmüyorsa kartta **Bugün için planın yok** yazar ve **Planlar**
plan listesini açar.

<a id="exam-date"></a>
## Sınav tarihi

**Bugün** başlığının sağındaki kum saati etiketi hedeflenen TUS'a kaç gün kaldığını
göstermektedir: **45 gün kaldı**, sınav günü ise **Sınav bugün**. Seçim yapılmadan önce
yayımlanmış sınav takvimindeki en yakın TUS seçilidir. Etikete dokunulduğunda **Hedeflediğin
TUS** açılır; burada listedeki TUS tarihlerinden biri seçilebilir ya da **Başka bir tarih** ile
farklı bir tarih girilebilir. Günler çalışma gününe göre sayılır: kalan gün, **Bugün** ile aynı saatte (gün dönümünde,
varsayılan 04:00) bir azalmaktadır. **Gizle** seçildiğinde etiketin
yerinde yalnızca kum saati kalır; kum saatine dokunulduğunda kalan gün yeniden görünür.

<a id="reminders"></a>
## Ders ve mola hatırlatmaları
<!-- Uygulamada: Kronometre › başlıktaki zil düğmesi › Hatırlatmalar sayfası (components/stopwatch/StopwatchAlertsSheet.tsx) -->

Hatırlatmaların zamanını **Çalışmaya başla** formunda seçilen blok uzunlukları belirlemektedir
(bkz. [Başlatmak ve mola vermek](#start-and-break)). Bu uzunluklar çalışan oturumun kartındaki
ilerleme çubuğunu da belirler. **Serbest** modda süre sınırı, blok çubuğu ve blok hatırlatması
bulunmamaktadır.

Zil düğmesindeki **Hatırlatmalar** sayfasında **Ders ve mola hatırlatmaları** anahtarı (varsayılan
açık) bildirimleri yönetmektedir. Anahtar açıkken iPhone, ders bloğu bitince "Çalışma süresi
doldu, mola zamanı!", mola bitince "Mola süren bitti, çalışma zamanı!" bildirimini gösterir;
bildirime dokunulduğunda Kronometre açılır.

- Erken mola, mevcut bloğun kalan çalışma süresini korumaktadır. **Oturumlu** programda sonraki
  çalışma bloklarının bildirimleri de önceden kurulur; mola, düzenleme ve sonlandırma bekleyen
  bildirimleri yeniler.
- Moladan dönülmezse mola bittikten 1, 3 ve 5 dakika sonra "Mola süreni 1 dakika aştın"
  gibi yeni hatırlatmalar gelmektedir. **Devam et** bekleyen hatırlatmaları kaldırır.
- Anahtar açıldığında iPhone bildirim izni ister. İzin kapalıysa sayfada bunu bildiren bir satır
  ve **Ayarları Aç** düğmesi görünmektedir. Bu durumda zil soluk görünür ve hatırlatma, Kronometre
  ekranı açıkken ekranın üstünde bir uyarı olarak çıkar; **Tamam** onu kapatır.
- Hatırlatmalar kapalıyken de çalışan oturumun kartı bloğun bittiğini gösterir.

> **Web sürümünde:** Hatırlatmalar uygulama bir tarayıcı sekmesinde açıkken gelir (hangi sayfada
> olunursa olunsun); izni tarayıcı ister.

<a id="background"></a>
## Uygulamadan çıkınca

Ekrandan çıkılsa, telefon kilitlense veya uygulama kapatılsa da kronometre çalışmaya devam
etmektedir. Süre başlangıç anından hesaplandığı için kayıp oluşmaz; moladaysa mola süresi de
işlemeye devam eder.

- Kronometre ekranı dışında kronometrenin çalıştığını gösteren bir yer yoktur ve kronometre
  kendiliğinden durmaz veya molaya geçmez. Bitirilmesi unutulan bir oturum **Sonlandır** ile
  bitirilir. Dört saat dokunulmayınca açık kalıp kalmadığı sorulur (bkz. [Bitirmek](#finish));
  daha kısa bir unutmada oturum bitirildikten sonra **•••** › **Düzenle** ile düzeltilmelidir.
- Bir oturum başladığı çalışma gününe yazılmaktadır. Gün dönümünden önce başlayıp hâlâ çalışan
  kronometre **Bugün**'ün en üstünde görünmeye devam eder. Ancak süresi başladığı güne sayılır ve
  **Bugün** toplamına eklenmez; böylece oturum bitince bugünün süresi azalmaz.
- Kaydedilmiş oturumlar ve Kronometre ayarları TusAnkim yedeklerine girmektedir; çalışmakta olan
  kronometre girmez. Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md).

<a id="study-calendar"></a>
## Çalışma Takvimi
<!-- Uygulamada: Çalışma Takvimi başlığındaki ⓘ (yeni, app/study-calendar.tsx:327-334) bilgi sayfasının "Daha fazla bilgi" bağlantısı → bu bölüm -->

Çalışma Takvimi; Kronometre başlığındaki takvim düğmesiyle, zaman çizelgesinin altındaki
**Çalışma takvimin** kartıyla veya turuncu araçlar düğmesindeki **Çalışma Takvimi** kartıyla
açılmaktadır.

- Üstte **Haftalık** / **Aylık** / **Tarih aralığı** görünümleri ve önceki-sonraki okları bulunur.
  Takvim **Haftalık** görünümde açılır ve liste bugünden başlar. Bir güne dokunulduğunda aşağıdaki
  liste o güne kayar; soluk görünen komşu ay günlerine dokunulduğunda o aya geçilir.
- **Haftalık** görünümde günlerin altında her günün çalışma saatlerini gösteren bir grafik yer
  almaktadır.
- Her günün altında o günün toplam çalışma süresi `S:DD` biçiminde yazar; bkz.
  [Gün toplamları](#day-totals).
- Takvimin altında görünen ayın veya haftanın her günü eski günden yeniye sıralanmaktadır: önce o
  günün oturumları, sonra planları gelir. Bugüne kadar çalışılmayan günde **Hiç çalışman yok!**,
  bugünden sonra planı olmayan günde **Planlanmış çalışma yok!** yazar. Bugün **Bugün**, dün
  **Dün** olarak görünür. Liste kaydırıldıkça en üstteki gün takvimde işaretlenir; **Tarih aralığı**
  görünümünde gün şeridi o güne kaymaktadır.
- **•••** menüsü bütün oturumlarda **Oturum ayrıntıları** ve **Bu günü haftalık görünümde aç**
  seçeneklerini sunar. Kart oturumlarında ayrıca **Bu desteye git** (destenin genel bakışını
  açar), Kronometre oturumlarında **Düzenle** ve **Oturumu sil** bulunmaktadır.
- Sağ üstteki grafik simgesi **İstatistikler**'i, sağ alttaki turuncu düğme Kronometre'yi açar.

Çalışmakta olan kronometre, bitirildiğinde takvime eklenmektedir.

<a id="card-sessions"></a>
## Kart oturumları nasıl oluşur?

Kart oturumları cevaplardan kendiliğinden oluşmaktadır:

- Cevaplar güne ve üst desteye göre gruplanır; `Farmakoloji::Otonom` destesindeki bir kart
  "Farmakoloji" oturumuna girer. Hazır TUS paketinde ders, paketin hemen altındaki destedir;
  `TUS Kartları::Pediatri` altındaki bir kart "Pediatri" oturumuna girmektedir. Filtrelenmiş
  destede veya özel çalışmada yanıtlanan kartlar kendi destelerinin altında sayılır.
- İki cevap arasında 30 dakikadan fazla geçerse yeni bir oturum başlar.
- **Çalışma**, cevaplara harcanan süredir (her cevap en fazla **En fazla cevap süresi** kadar);
  **Mola**, oturum içinde cevaplar arasında geçen boş süredir.
- Kaydedilmiş bir Kronometre oturumu sırasında verilen cevaplar o oturumun içinde sayılmakta,
  ayrı bir kart oturumu olarak görünmemektedir.

09:00 ile 09:40 arasında Farmakoloji destesinden kart yanıtlanmış ve cevaplara toplam 25 dakika
harcanmışsa oturum **Çalışma 25 dk**, **Mola 15 dk** olarak gösterilmektedir.

<a id="day-totals"></a>
## Gün toplamları

Takvimde her günün altındaki süre, o günkü kart oturumlarının ve Kronometre oturumlarının
**Çalışma** sürelerinin toplamıdır; molalar dahil değildir. İstatistikler'deki **Tekrarlar ›
Süre** grafiği ise yalnızca kart cevaplarını saymaktadır. Komşu ayların soluk günlerinde toplam
yazmaz.

## İlgili konular

- [İstatistikler](12-statistics.md)
- [Çalışma ekranı](05-studying.md)
- [Temel kavramlar](02-key-concepts.md#study-day)
- [Yedekler ve bakım](15-backups-and-maintenance.md)
