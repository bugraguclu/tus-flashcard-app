---
id: stopwatch
title: Kronometre ve çalışma takvimi
summary: Kronometre ile ders süresini ölçme, mola, günlük hedef, sınav tarihi, hatırlatmalar ve Çalışma Takvimi'ndeki oturumlar.
order: 13
web_path: /yardim/kronometre
app_help: help?article=stopwatch
app_screens:
  - "Kronometre — app/stopwatch.tsx"
  - "Kronometre sayfaları — components/stopwatch/ (StudyStartSheet, StudyPickers, SessionEditorSheet, RunningSessionSheet, StopwatchSettingsSheet, StopwatchAlertsSheet, SessionActionsMenu)"
  - "Çalışma Takvimi — app/study-calendar.tsx"
verified_against: claude/zen-tu-bbdc99 (2026-11-08)
---

# Kronometre ve çalışma takvimi

**Kronometre**, kartların dışında yapılan çalışmayı (ders okuma, soru çözme, deneme sınavı) da
ölçmekte ve günlük hedefe eklemektedir. **Çalışma Takvimi** kart çalışmalarını ve Kronometre
oturumlarını gün gün listelemektedir. Kronometre, **Desteler** ekranının alt çubuğundaki
**Kronometre** düğmesiyle (kronometre çalışırken düğmenin altında oturumun süresi, moladayken
**Mola** yazmaktadır) veya **İstatistikler** ekranındaki **Çalışma serisi** kartına dokunularak
açılmaktadır;
Çalışma Takvimi'ni Kronometre başlığındaki takvim düğmesi açmaktadır.

> **Anki'den farkı:** Kronometre ve Çalışma Takvimi TusAnkim'e özgüdür; Anki'de karşılıkları
> yoktur. Kronometre oturumları `.apkg` paketlerine girmemekte, TusAnkim yedeklerinde
> saklanmaktadır.

> **Web sürümünde:** Geniş bir tarayıcı penceresinde, çalışma ekranının yanındaki kenar çubuğunda
> **Kronometre** ve **Çalışma Takvimi** düğmeleri de bulunmaktadır.

<a id="stopwatch"></a>
## Kronometre ekranı
<!-- Uygulamada: Kronometre başlığındaki ⓘ (yeni, app/stopwatch.tsx:324-341) bilgi sayfasının "Daha fazla bilgi" bağlantısı → bu bölüm -->

- **Halka:** Bugünkü toplam çalışma süresini göstermekte ve günlük hedefe doğru dolmaktadır.
  Yanında **Günlük hedef** ve **Başla** düğmesi bulunmaktadır.
- **Kronometre çalışırken** üst bölümde **Bugün** ve **Hedef** süreleri ile günlük hedefe doğru
  dolan bir çubuk görünmektedir. Altında dersin adı, oturumun çalışma süresini gösteren büyük bir saat,
  mola zamanına kalan süre (ör. **Molaya 20 dk**) ve **Sonlandır** ile **Mola ver** düğmeleri yer
  almaktadır. Süre dolduğunda bu satırda **Mola zamanı** ve aşılan süre, oturumlu programın son
  oturumu bittiğinde ise **Program tamamlandı** yazısı görünmektedir.
- **Son çalışmaların:** Bugün ve dün listelenmektedir; her günün en yeni oturumu en üsttedir. Daha
  önceki günler listenin altındaki **Çalışma takvimin** kartından açılmaktadır. Üst bölüm ve
  **Son çalışmaların** başlığı yerinde durmakta, yalnızca liste kaymaktadır.
- Oturum ve plan kartlarında dersin resmi bulunmaktadır (ör. Karışık için kitaplar, Dahiliye için
  steteskop); kullanıcının yazdığı bir dersin yerinde baş harfi görünür.
- Başlıkta zil (hatırlatmalar), takvim (Çalışma Takvimi) ve dişli (Kronometre ayarları)
  düğmeleri, sağ altta çalışma araçları düğmesi yer almaktadır. Çalışma araçları düğmesi **Çalışma
  Takvimi**, **Çalışma Analizin**, **Çalışma Planlama** ve **Çalışmaları Temizle** kartlarını
  açmaktadır.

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
   satırındaki **＋ Ekle** ile eklenir; türün **×** işareti onu listelerden kaldırmaktadır (o
   türle kaydedilmiş oturumlar değişmemektedir).
4. Çalışma modu seçilir. **Serbest** modda süre sınırı bulunmamaktadır. **Sabit süreli** mod,
   seçilen çalışma ve mola sürelerini sırayla yinelemektedir. **Oturumlu** mod ayrı çalışma ve
   mola blokları oluşturmakta; program **Oturum ekle** ile uzatılabilmekte ve son oturum
   kaldırılabilmektedir. Çalışma süresi 15–150
   dakika arasında 5'er dakikalık adımlarla, mola süresi önce 1, 3 ve 5 dakika, ardından 150
   dakikaya kadar 5'er dakikalık adımlarla seçilmektedir.
5. **Başla** düğmesine dokunulur ve kronometre başlamaktadır. Son seçilen mod ve süreler bir sonraki
   açılışta korunmaktadır. Oturumlu program kronometre çalışırken de canlı karttan düzenlenebilmekte
   ve uzatılabilmektedir. Erken verilen moladan dönüldüğünde aynı çalışma bloğunun kalan
   süresinden devam edilmektedir.

Sayfa en son başlatılan ders ve türle açılmaktadır (ilk seferde **Karışık** ve **1. Tekrar**).
Bir ders seçildiğinde tekrar sayısı o dersin son "N. Tekrar" oturumundan devam eder.

- **Mola ver:** Çalışma süresi durmakta ve mola süresi işlemeye başlamaktadır; büyük saatin altında
  **Mola** süresi ve molanın kalan ya da aşılan süresi görünmektedir. **Devam et** çalışmaya döndürmektedir.
- Çalışan oturum **Bugün**'ün en üstünde kendi kartında gösterilmektedir. Kartta **Çalışma** ve
  **Mola** süreleri, **Oturum süren** ve ders bloğunun ilerleyişi (ör. **%60 · 20 dk kaldı**)
  yer almakta; blok dolduğunda aşılan süre gösterilmektedir (**15 dk aşıldı**). Moladayken kartta
  **Mola süren**, "Molanın keyfini çıkar" yazısı ve molanın ilerleyişi görünmektedir; mola süresi
  aşıldığında **Mola aşımı: 3 dk** gibi bir yazı çıkmaktadır.
- **Çalışan oturumu düzeltmek ve not eklemek:** Çalışan oturum kartına veya solundaki kalem
  düğmesine dokunulduğunda **Çalışan oturum** sayfası açılmaktadır. Yanlış seçilen **Ders** ve
  **Tür** burada değiştirilebilmekte, **Çalışma notu** (en fazla 100 karakter) yazılabilmektedir;
  **Kaydet** değişiklikleri kaydetmektedir. Kronometre bu sırada çalışmaya devam etmekte, ölçülen süre
  değişmemektedir. Not, kartta "İyi çalışmalar" yazısının yerinde görünmekte ve oturumla birlikte
  kaydedilmektedir.

<a id="finish"></a>
## Bitirmek

**Sonlandır** düğmesine dokunulduğunda **Çalışmayı sonlandır** onayı açılmaktadır. Onay,
sonlandırılan çalışmanın sürdürülemeyeceğini ve kaydedilecek çalışma ile mola toplamını
bildirmektedir. Onaydaki **Sonlandır** oturumu kaydetmekte, **İptal** kronometreyi çalışır
bırakmaktadır. Oturum, ilk **Sonlandır**'a dokunulduğu anda bitmektedir; onay geç verilse de kaydedilen süre onayda yazanla aynıdır.
Kaydedilen oturum **Bugün** altında ve Çalışma Takvimi'nde görünmekte, günlük hedefe ve
**Çalışma serisi**'ne sayılmaktadır.

Beş dakikadan kısa çalışmalar kaydedilmez: **Kısa çalışma** uyarısındaki **Sil** kronometreyi
kaydetmeden sıfırlar. Molayla birlikte beş dakikayı geçen bir oturumda uyarı **Süreyi düzelt**
seçeneğini de sunmaktadır; molada da çalışıldıysa bitiş saati ve toplam mola düzeltilerek oturum
kaydedilebilmektedir. Daha uzun bir oturumun kaydedilmemesi için oturum bitirildikten sonra
silinmelidir (bkz. [Oturumlar](#sessions)).

Kronometreye dört saat boyunca hiç dokunulmazsa (mola verilmez, devam edilmez, ders, tür, not
veya program değiştirilmez) **Kronometre açık mı kaldı?** sorusu gelmektedir. Kronometre ekranı açıksa soru o
anda, değilse ekrana dönüldüğünde çıkmaktadır; hatırlatmalar açıksa o anda **Kronometre hâlâ
açık** bildirimi de gelmektedir.

- **Evet, unuttum:** Oturum, soru çıktığı anda bitmiş sayılarak kaydedilmekte; o andan sonraki
  saatler çalışmaya sayılmamaktadır. Moladayken unutulduysa oturum o molanın başladığı anda
  bitmektedir. Ardından oturum düzenleme sayfası açılmakta ve **Çalışma bitişi** gerçekte
  bırakılan saate çekilebilmektedir.
- **Hayır, çalışıyorum:** Kronometre hiçbir şey olmamış gibi çalışmaya devam etmekte ve dört saat
  sonra yeniden sormaktadır. Soru **Sonlandır** veya bir planın **Başlat** düğmesinden sonra geldiyse
  ardından o işlemin her zamanki onayı çıkmaktadır.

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

Dün hiç çalışılmadıysa "Hiç çalışman yok!" yazısı görünmekte ve serideki boşluk böylece belli
olmaktadır.

<a id="add-session"></a>
## Elle çalışma eklemek

Kronometre açılmadan yapılan bir çalışma sonradan eklenebilmektedir:

1. **Son çalışmaların** başlığının yanındaki **Çalışma ekle**'ye dokunulur ve **Geçmiş
   çalışmanı ekle** sayfası açılır.
2. **Ders seç** ve **Tür seç** ile ders ve tür, başlatırken olduğu gibi seçilir.
3. **Çalışma başlangıcı** ve **Çalışma bitişi**'ne dokunulduğunda altta tarih ve saat çarkları
   açılır; **Tamam** seçilen saati alır, **İptal** alanı olduğu gibi bırakır. Sayfa,
   son bir saatin başka oturumla dolu olmayan bölümüne ayarlı açılmaktadır; bu süre doluysa
   ondan önceki boş saat seçilmektedir.
4. **Mola sayısı** ve dakika cinsinden **Toplam mola süresi** girilir; altlarındaki **Çalışma
   süresi** geriye kalan süreyi göstermektedir. İstenirse **Çalışma notu** yazılır (en fazla 100 karakter, **Kalan** sayacı gösterir).
5. **Çalışma Ekle**'ye dokunulur.

Çalışma süresi, başlangıç ile bitiş arasındaki süreden toplam mola çıkarılarak hesaplanmaktadır.
Oturum gelecekte bitemez, son 24 saat içinde başlamış olmalıdır (tarih çarkında yalnızca dün ve
bugün bulunur) ve 24 saatten uzun olamaz; molalar bu aralığı aşamaz ve geriye en az 5 dakika
çalışma kalmalıdır. Mola süresi girildiğinde mola sayısı kendiliğinden bire çıkmakta, mola sayısı
sıfırlandığında mola süresi de sıfırlanmaktadır. Bir sorun
varsa düğmenin altında yazar.

Oturumun zaman aralığı başka bir Kronometre oturumuyla veya çalışan kronometreyle çakışıyorsa
**Çalışmalar çakışıyor** uyarısı çakışan çalışmayı göstermekte ve oturum eklenmemektedir; böylece
aynı süre iki kez sayılmamaktadır. Kart oturumlarıyla çakışmaya izin verilmektedir. Elle eklenen
oturum o günü **Çalışma serisi**'ne katmaktadır. 24 saat sınırı yalnızca eklemek içindir: kaydedilmiş bir oturumun
başlangıcı ve bitişi, ne kadar eski olursa olsun **•••** › **Düzenle** ile düzeltilebilir.

Mevcut bir oturum **•••** › **Düzenle** ile aynı sayfada (**Çalışmanı düzenle**)
değiştirilmektedir. Başlangıç, bitiş ve molaya dokunulmazsa ölçülen süreler saniyesine kadar
korunmakta; başlangıcı ve bitişi değiştirilmeyen bir oturum çakışma için yeniden
denetlenmemektedir.

<a id="daily-goal"></a>
## Günlük hedef ve toplam süre

Halkadaki **Toplam çalışma süresi** bugün için şunların toplamıdır:

- kart cevaplarına harcanan süre (her cevap en fazla **En fazla cevap süresi** kadar),
- kaydedilmiş Kronometre oturumları,
- bugün başlatılan ve hâlâ çalışan kronometre.

Kronometre çalışırken yanıtlanan kartlar iki kez sayılmamaktadır. Molada çözülen kartlar ise
kronometrenin süresine girmediği için ayrı bir kart çalışması olarak sayılmaktadır. Bunun için
oturum molaların ne zaman verildiğini de kaydetmektedir; elle eklenen oturumlarda ve mola toplamı
değiştirilen oturumlarda bu bilgi bulunmadığından oturumun bütün süresi kronometreye
sayılmaktadır.

Telefonun saati geri alındığında kronometre durmamakta, o ana kadar saydığı süreyi koruyarak yeni
saatten saymaya devam etmektedir. Halkadaki toplam, yalnızca kart cevaplarını sayan ve seçili
desteye uyan İstatistikler › **Bugün** › **Süre** değerinden genellikle daha yüksektir; gün,
**Sonraki günün başlangıcı** saatinde değişmektedir.

**Günlük hedef**, halkanın yanındaki **−** ve **+** ile yarımşar saat değiştirilmektedir (00:30
ile 16:00 arası, varsayılan 08:00). Aynı ayar dişli düğmesindeki **Kronometre ayarları**
sayfasında da bulunmaktadır. Kronometre çalışırken bugünkü toplam ve hedef üstteki **Bugün** ve
**Hedef** yazılarında, ilerleme ise altlarındaki çubukta görünmektedir.

<a id="plan"></a>
## Bugünün planları

**Çalışma Planlama** ile oluşturulan planlardan bugüne düşenler, bugünkü oturumların altında
birer kart olarak görünmektedir:

- Kartta ders, tür ve **Kalan** süre yer almaktadır (ör. **Kalan: 8 sa**, **Kalan: 1 sa 10 dk**). Kalan süre, planlanan süreden
  o ders için bugün çalışılan süre (çalışan kronometre dahil) düşülerek bulunmaktadır. Plan
  dolduğunda **Tamamlandı** yazısı görünmekte, kartın altında planın saatleri bulunmaktadır.
  Çalışma Takvimi'nde başka günlerin plan kartları **Planlanan** süreyi göstermektedir.
- **Kalan** süresinin yanındaki **Başlat** düğmesi kronometreyi planın dersi ve türüyle
  başlatmaktadır. Kronometre, **Çalışmaya başla**'da en son seçilen çalışma moduyla (ör. Sabit
  süreli 60/15) başlamaktadır. Başka bir ders çalışılıyorsa **Derse geç** onayı çıkmakta; **Tamam**
  çalışan oturumu kaydedip planlanan dersi başlatmaktadır. Çalışan oturum beş dakikadan kısaysa
  onay bunu bildirmekte ve **Sil ve başlat** ile oturum kaydedilmeden silinmektedir. Aynı ders
  çalışılırken düğme görünmemektedir. VoiceOver'da **Başlat** kartın
  eylemlerinde yer almaktadır.
- Kartın solundaki dişli ve kartın kendisi **Çalışma Planlama**'yı açmaktadır.

Hiç plan yoksa bugünün altında **Çalışma planın yok** kartı ("Çalışma planı oluştur, hangi
gün ne çalışacağını TusAnkim söylesin.") görünmekte ve **Oluştur** plan sihirbazını açmaktadır.
Planlar olduğu hâlde hiçbiri bugüne düşmüyorsa kartta **Bugün için planın yok** yazısı görünmekte
ve **Planlar** plan listesini açmaktadır.

<a id="exam-date"></a>
## Sınav tarihi

**Bugün** başlığının sağındaki kum saati etiketi hedeflenen TUS'a kaç gün kaldığını
göstermektedir: **45 gün kaldı**, sınav günü ise **Sınav bugün**. Seçim yapılmadan önce
yayımlanmış sınav takvimindeki en yakın TUS seçilidir. Etikete dokunulduğunda **Hedeflediğin
TUS** açılmaktadır; burada listedeki TUS tarihlerinden biri seçilebilir ya da **Başka bir tarih** ile
farklı bir tarih girilebilir. Günler çalışma gününe göre sayılmaktadır: kalan gün, **Bugün** ile aynı saatte (gün dönümünde,
varsayılan 04:00) bir azalmaktadır. **Gizle** seçildiğinde etiketin
yerinde yalnızca kum saati kalmakta, kum saatine dokunulduğunda kalan gün yeniden görünmektedir.

<a id="reminders"></a>
## Ders ve mola hatırlatmaları
<!-- Uygulamada: Kronometre › başlıktaki zil düğmesi › Hatırlatmalar sayfası (components/stopwatch/StopwatchAlertsSheet.tsx) -->

Hatırlatmaların zamanını **Çalışmaya başla** formunda seçilen blok uzunlukları belirlemektedir
(bkz. [Başlatmak ve mola vermek](#start-and-break)). Bu uzunluklar çalışan oturumun kartındaki
ilerleme çubuğunu da belirler. **Serbest** modda süre sınırı, blok çubuğu ve blok hatırlatması
bulunmamaktadır.

Zil düğmesindeki **Hatırlatmalar** sayfasında **Ders ve mola hatırlatmaları** anahtarı (varsayılan
açık) bildirimleri yönetmektedir. Anahtar açıkken iPhone, ders bloğu bitince "Çalışma süresi
doldu, mola zamanı!", mola bitince "Mola süreniz bitti, çalışma zamanı!" bildirimini gösterir;
bildirime dokunulduğunda Kronometre açılır.

- Erken mola, mevcut bloğun kalan çalışma süresini korumaktadır. **Oturumlu** programda sonraki
  çalışma bloklarının bildirimleri de önceden kurulmakta; mola, düzenleme ve sonlandırma bekleyen
  bildirimleri yenilemektedir.
- **Oturumlu** programın son oturumu bittiğinde "Çalışma programın tamamlandı" bildirimi
  gelmektedir.
- Moladan dönülmezse mola bittikten 1, 3 ve 5 dakika sonra "Mola süreni 1 dakika aştın"
  gibi yeni hatırlatmalar gelmektedir. **Devam et** bekleyen hatırlatmaları kaldırmaktadır.
- iPhone bildirim iznini, süreli bir çalışma ilk kez başlatıldığında veya anahtar açıldığında
  istemektedir. Bildirimler sessiz geliyorsa hatırlatma, Kronometre açıkken ekranda da
  gösterilmektedir. İzin kapalıysa sayfada bunu bildiren bir satır
  ve **Ayarları Aç** düğmesi görünmektedir. Bu durumda zil soluk görünmekte ve hatırlatma,
  Kronometre ekranı açıkken ekranın üstünde bir uyarı olarak çıkmaktadır; **Tamam** onu
  kapatmaktadır.
- Hatırlatmalar kapalıyken de çalışan oturumun kartı bloğun bittiğini göstermektedir.

> **Web sürümünde:** Hatırlatmalar uygulama bir tarayıcı sekmesinde açıkken gelmektedir (hangi
> sayfada olunursa olunsun); izni tarayıcı istemektedir.

<a id="background"></a>
## Uygulamadan çıkınca

Ekrandan çıkılsa, telefon kilitlense veya uygulama kapatılsa da kronometre çalışmaya devam
etmektedir. Süre başlangıç anından hesaplandığı için kayıp oluşmamakta, moladaysa mola süresi de
işlemeye devam etmektedir.

- iPhone'da çalışan kronometre kilit ekranında, Dynamic Island bulunan modellerde ise ekranın
  üstünde de görünmektedir (bkz. [Kilit ekranında kronometre](#lock-screen)). Kronometre
  kendiliğinden durmamakta veya molaya geçmemektedir. Bitirilmesi unutulan bir oturum
  **Sonlandır** ile bitirilmektedir. Dört saat dokunulmayınca açık kalıp kalmadığı sorulmaktadır (bkz. [Bitirmek](#finish));
  daha kısa bir unutmada oturum bitirildikten sonra **•••** › **Düzenle** ile düzeltilmelidir.
- Bir oturum başladığı çalışma gününe yazılmaktadır. Gün dönümünden önce başlayıp hâlâ çalışan
  kronometre **Bugün**'ün en üstünde görünmeye devam etmektedir. Ancak süresi başladığı güne
  sayılmakta ve **Bugün** toplamına eklenmemektedir; böylece oturum bitince bugünün süresi
  azalmamaktadır.
- Kaydedilmiş oturumlar ve Kronometre ayarları TusAnkim yedeklerine girmektedir; çalışmakta olan
  kronometre girmemektedir. Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md).

<a id="lock-screen"></a>
### Kilit ekranında kronometre

Kronometre çalışırken kilit ekranında dersin adı, işleyen süre ve bloğun bitiş saati
gösterilmektedir. Molada süre moladan sayılmakta, o ana kadarki çalışma süresi yanında yer
almaktadır. Blok veya mola bittiğinde bitiş saatinin yerinde **Çalışma süresi doldu** ya da **Mola
süren bitti** yazmaktadır. Dokunulduğunda Kronometre açılır; oturum **Sonlandır** ile
bitirildiğinde gösterim kalkmaktadır.

- Gösterim kaydırılarak kaldırılırsa kronometre çalışmaya devam eder; gösterim bir sonraki molada
  veya çalışma bloğunda yeniden çıkmaktadır.
- iPhone bu gösterimi en geç sekiz saat sonra kendisi sonlandırmaktadır; kronometre bundan
  etkilenmemektedir.
- Gösterim, iPhone'un **Ayarlar** uygulamasında TusAnkim'in **Canlı Etkinlikler** anahtarıyla
  kapatılabilmektedir. Kilit ekranında yalnızca dersin adı ve süreler yer almakta, çalışma notu
  gösterilmemektedir.

<a id="study-calendar"></a>
## Çalışma Takvimi
<!-- Uygulamada: Çalışma Takvimi başlığındaki ⓘ (yeni, app/study-calendar.tsx:327-334) bilgi sayfasının "Daha fazla bilgi" bağlantısı → bu bölüm -->

Çalışma Takvimi; Kronometre başlığındaki takvim düğmesiyle, zaman çizelgesinin altındaki
**Çalışma takvimin** kartıyla veya çalışma araçları düğmesindeki **Çalışma Takvimi** kartıyla
açılmaktadır.

- Üstte **Haftalık** / **Aylık** / **Tarih aralığı** görünümleri ve önceki-sonraki okları
  bulunmaktadır. Takvim **Haftalık** görünümde açılmakta ve liste bugünden başlamaktadır. Bir güne
  dokunulduğunda aşağıdaki liste o güne kaymakta; soluk görünen komşu ay günlerine dokunulduğunda o
  aya geçilmektedir.
- **Haftalık** görünümde günlerin altında her günün çalışma saatlerini gösteren bir grafik yer
  almaktadır.
- Her günün altında o günün toplam çalışma süresi `S:DD` biçiminde yer almaktadır; bkz.
  [Gün toplamları](#day-totals).
- Takvimin altında görünen ayın veya haftanın her günü eski günden yeniye sıralanmaktadır: önce o
  günün oturumları, sonra planları gelir. Bugüne kadar çalışılmayan günde **Hiç çalışman yok!**,
  bugünden sonra planı olmayan günde **Planlanmış çalışma yok!** yazısı görünmektedir. Bugün
  **Bugün**, dün **Dün** olarak görünmektedir. Liste kaydırıldıkça en üstteki gün takvimde
  işaretlenmekte; **Tarih aralığı**
  görünümünde gün şeridi o güne kaymaktadır.
- **•••** menüsü bütün oturumlarda **Oturum ayrıntıları** ve **Bu günü haftalık görünümde aç**
  seçeneklerini sunmaktadır. Kart oturumlarında ayrıca **Bu desteye git** (destenin genel
  bakışını açmaktadır), Kronometre oturumlarında **Düzenle** ve **Oturumu sil** bulunmaktadır.
- Sağ üstteki grafik simgesi **İstatistikler**'i, sağ alttaki çalışma araçları düğmesi Kronometre'yi
  açmaktadır.

Çalışmakta olan kronometre, bitirildiğinde takvime eklenmektedir.

<a id="card-sessions"></a>
## Kart oturumları nasıl oluşur?

Kart oturumları cevaplardan kendiliğinden oluşmaktadır:

- Cevaplar güne ve üst desteye göre gruplanmaktadır; `Farmakoloji::Otonom` destesindeki bir kart
  "Farmakoloji" oturumuna girmektedir. Hazır TUS paketinde ders, paketin hemen altındaki destedir;
  `TUS Kartları::Pediatri` altındaki bir kart "Pediatri" oturumuna girmektedir. Filtrelenmiş
  destede veya özel çalışmada yanıtlanan kartlar kendi destelerinin altında sayılmaktadır.
- İki cevap arasında 30 dakikadan fazla geçerse yeni bir oturum başlamaktadır.
- **Çalışma**, cevaplara harcanan süredir (her cevap en fazla **En fazla cevap süresi** kadar);
  **Mola**, oturum içinde cevaplar arasında geçen boş süredir. Karışık çalışmada başka derslerin
  kartlarına ve bu sırada kronometreye harcanan süre mola sayılmamaktadır.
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
