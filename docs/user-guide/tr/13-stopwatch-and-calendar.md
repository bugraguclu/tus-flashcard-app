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

**Kronometre**, kartların dışında yaptığınız çalışmayı (ders okuma, soru çözme, deneme sınavı) da
ölçer ve günlük hedefinize ekler. **Çalışma Takvimi** kart çalışmalarınızı ve Kronometre
oturumlarınızı gün gün listeler. Kronometre'yi **Desteler** ekranının alt çubuğundaki
**Kronometre** düğmesiyle veya **İstatistikler** ekranındaki **Çalışma serisi** kartına dokunarak
açarsınız; Çalışma Takvimi'ni Kronometre başlığındaki takvim düğmesi açar.

> **Anki'den farkı:** Kronometre ve Çalışma Takvimi TusAnkim'e özgüdür; Anki'de karşılıkları
> yoktur. Kronometre oturumları `.apkg` paketlerine girmez, TusAnkim yedeklerinde saklanır.

> **Web sürümünde:** Geniş bir tarayıcı penceresinde, çalışma ekranının yanındaki kenar çubuğunda
> **⏱️ Kronometre** ve **Çalışma Takvimi** düğmeleri de bulunur.

<a id="stopwatch"></a>
## Kronometre ekranı
<!-- Uygulamada: Kronometre başlığındaki ⓘ (yeni, app/stopwatch.tsx:324-341) bilgi sayfasının "Daha fazla bilgi" bağlantısı → bu bölüm -->

- **Halka:** Bugünkü toplam çalışma sürenizi gösterir ve günlük hedefe doğru dolar. Yanında
  **Günlük Hedef** ve **Başla** düğmesi vardır.
- **Kronometre çalışırken** üst bölüm değişir: **Bugün** ve **Hedef** süreleri ile günlük hedefe
  doğru dolan bir çubuk, dersin adı, bu oturumun çalışma süresi büyük bir saat olarak ve
  **Sonlandır** ile **Mola Ver** düğmeleri.
- **Son Çalışmalarınız:** Bugün ve dün; her günün en yeni oturumu en üstte. Daha önceki günler
  listenin altındaki **Çalışma Takviminiz** kartından açılır. Üst bölüm ve **Son Çalışmalarınız**
  başlığı yerinde durur; yalnızca liste kayar.
- Oturum ve plan kartlarında dersin resmi bulunur (ör. Karışık için kitaplar, Dahiliye için
  steteskop); kendi yazdığınız bir dersin yerinde baş harfi görünür.
- Başlıkta zil (hatırlatmalar), takvim (Çalışma Takvimi) ve dişli (Kronometre ayarları)
  düğmeleri, sağ altta turuncu çalışma araçları düğmesi vardır. Turuncu düğme **Çalışma Takvimi**,
  **Çalışma Analiziniz**, **Çalışma Planlama** ve **Çalışmaları Temizle** kartlarını açar.

Kronometre oturumları İstatistikler'deki grafiklere ve **Bugün** kartındaki **Süre**'ye
girmez; **Çalışma serisi**'ni ise etkiler. Bkz. [Çalışma serisi](12-statistics.md#streak).

<a id="start-and-break"></a>
## Başlatmak ve mola vermek

1. **Başla**'ya dokunun.
2. **Çalışmaya Başla** sayfasında **Ders seçin**'e dokunun, dersi ızgaradan seçip **Kapat**'a
   dokunun. Izgarada resimleriyle **Karışık**, **Anatomi**, **Biyokimya**, **Dahiliye**,
   **Farmakoloji**, **Fizyoloji**, **Mikrobiyoloji**, **Patoloji**, **Genel Cerrahi**, **Kadın
   Doğum**, **Pediatri**, **Küçük Stajlar**, ardından **Histoloji ve Embriyoloji**, **Tıbbi Biyoloji
   ve Genetik** ve daha önce kullandığınız başka dersler vardır. Listede olmayan bir ders için adını
   ızgaranın altındaki kutuya yazıp **Seç**'e dokunun.
3. **Tür Seçin**'e dokunup türü seçin: **1. Tekrar**–**8. Tekrar**, **Çıkmış TUS Soruları**,
   **Soru Çözümü**, **Dershane**, **Video Ders**, **Deneme Sınavı** ya da kendi eklediğiniz bir tür.
   Üstteki **Ara** kutusu listeyi süzer. Kendi türünüzü bir planın **Tür** satırındaki **＋ Ekle**
   ile eklersiniz; türün **×** işareti onu listelerden kaldırır (o türle kaydedilenler değişmez).
4. Çalışma modunu seçin: **Serbest** süre sınırı koymaz. **Sabit süreli**, seçtiğiniz çalışma ve
   mola sürelerini tekrar kullanır. **Oturumlu**, ayrı çalışma ve mola blokları oluşturur;
   **Oturum ekle** ile uzatabilir, son oturumu kaldırabilirsiniz. Çalışma 15–150 dakika arasında 5'er dakika değişir. Molada 1, 3, 5 dakika;
   ardından 150 dakikaya kadar 5'er dakikalık adımlar vardır.
5. **Başla**'ya dokunun; kronometre başlar. Son seçtiğiniz mod ve süreler bir sonraki açılışta
   korunur. Oturumlu programı çalışırken de canlı karttan düzenleyebilir ve uzatabilirsiniz.
   Erken mola verip dönmek aynı çalışma bloğunun kalan süresinden devam eder.

Sayfa en son başlattığınız ders ve türle açılır (ilk seferde **Karışık** ve **1. Tekrar**). Bir
ders seçtiğinizde tekrar sayısı o dersin son "N. Tekrar" oturumundan devam eder.

- **Mola Ver:** Çalışma süresi durur, mola süresi işlemeye başlar; büyük saatin altında
  **Mola** süresi görünür. **Devam Et** ile çalışmaya dönersiniz.
- Çalışan oturum **Bugün**'ün en üstünde kendi kartında görünür: **Çalışma** ve **Mola**
  süreleri, **Oturum süreniz** ve ders bloğunun ilerleyişi, örneğin **%60 · 20 dk kaldı**. Blok
  dolunca ne kadar aştığınızı yazar (**15 dk aşıldı**). Moladayken kartta **Mola süreniz**,
  "Molanın keyfini çıkarın" ve molanın ilerleyişi görünür; mola süresi aşılınca **Mola aşımı: 3
  dk** gibi yazar. Kronometre kendiliğinden durmaz veya molaya geçmez.
- **Çalışma notu:** Çalışan oturum kartının solundaki kitap düğmesi **Çalışma Notu** sayfasını
  açar; notu (en fazla 100 karakter) **Not Ekle**, sonradan **Çalışma Notunu Güncelle** ile
  kaydedersiniz. Not, kartta "İyi çalışmalar" yazısının yerinde görünür ve oturum bitince onunla
  kaydedilir.

<a id="finish"></a>
## Bitirmek

**Sonlandır**'a dokunduğunuzda **Çalışmayı Sonlandır** onayı gelir: çalışmanın sonlandırılacağını,
sonlandırılan çalışmanın sürdürülemeyeceğini ve kaydedilecek çalışma ile mola toplamını yazar.
Onaydaki **Sonlandır** oturumu kaydeder, **İptal** kronometreyi çalışır bırakır. Kaydedilen oturum
**Bugün** altında ve Çalışma Takvimi'nde görünür, günlük hedefe ve **Çalışma serisi**'ne sayılır.

Beş dakikadan kısa çalışmalar kaydedilmez: **Kısa çalışma** uyarısında **Sil** kronometreyi
kaydetmeden sıfırlar. Daha uzun bir oturumu kaydetmek istemiyorsanız bitirdikten sonra silin
(bkz. [Oturumlar](#sessions)).

Kronometre altı saat ve daha uzun süre hiç mola verilmeden çalıştıysa (çoğunlukla kapatmayı
unuttuğunuz için) **Sonlandır** bunu sorar: **Kaydet ve süreyi düzelt** oturumu kaydedip bitiş
saatini düzeltebileceğiniz pencereyi açar, **Olduğu gibi kaydet** ölçülen süreyi kaydeder,
**Kaydetmeden sıfırla** oturumu atar.

<a id="sessions"></a>
## Son Çalışmalarınız ve oturumlar

Zaman çizelgesinde iki tür oturum görünür; ikisi de çizgide ✓ ile işaretlenir:

- **Kart oturumları:** Kart yanıtladığınızda kendiliğinden oluşur; bkz.
  [Kart oturumları nasıl oluşur?](#card-sessions).
- **Kronometre oturumları:** Kronometre ile ölçtükleriniz ve elle eklediğiniz. Hangisi olduğu
  **Oturum ayrıntıları**'nda yazar.

Her oturum kartında ders adı, tür etiketi, **Çalışma** ve **Mola** süreleri (mola sayısıyla),
varsa not ve **Zaman aralığı** bulunur. Kronometre oturumunda etiket seçtiğiniz türdür (ör.
**2. Tekrar**, **Soru Çözümü**); kart oturumunda **N. Tekrar** o gün o dersteki kaçıncı oturum
olduğunu gösterir.

Kartın solundaki **•••** düğmesi:

- Kronometre oturumu: **Düzenle**, **Oturum ayrıntıları**, **Oturumu sil**. Silme kalıcıdır; o
  günün tek çalışmasıysa gün seriden düşer.
- Kart oturumu: **Bu desteye git** (destenin genel bakışını açar) ve **Oturum ayrıntıları**
  (kart ve yanıt sayısı, deste). Kart oturumları cevaplarınızdan geldiği için düzenlenmez ve
  silinmez.

Dün hiç çalışmadıysanız "Hiç çalışmanız yok!" yazar; böylece serideki boşluğu görürsünüz.

<a id="add-session"></a>
## Elle çalışma eklemek

Kronometre'yi açmayı unuttuğunuz bir çalışmayı sonradan ekleyebilirsiniz:

1. **Son Çalışmalarınız** başlığının yanındaki **Çalışma Ekle**'ye dokunun; **Geçmiş Çalışmanızı
   Ekleyin** sayfası açılır.
2. **Ders seçin** ve **Tür Seçin** ile dersi ve türü seçin (başlatırken olduğu gibi).
3. **Çalışma Başlangıcı** ve **Çalışma Bitişi**'ne dokunun: altta tarih ve saat çarkları açılır;
   **Tamam** seçtiğiniz saati alır, **İptal** alanı olduğu gibi bırakır. Bitiş şimdiye, başlangıç
   bir saat öncesine ayarlı açılır.
4. **Mola Sayısı**'nı ve dakika dakika **Toplam Mola Süresi**'ni girin; isterseniz **Çalışma
   Notu** yazın (en fazla 100 karakter, **Kalan** sayacı gösterir).
5. **Çalışma Ekle**'ye dokunun.

Çalışma süresi, başlangıç ile bitiş arasındaki süreden toplam mola çıkarılarak hesaplanır. Oturum
gelecekte bitemez, son 24 saat içinde başlamış olmalı (tarih çarkında yalnızca dün ve bugün vardır) ve 24 saatten uzun olamaz; molalar bu aralığı aşamaz ve geriye en az 5 dakika
çalışma kalmalıdır. **Toplam Mola Süresi** girdiyseniz **Mola Sayısı** sıfır olamaz. Bir sorun varsa
düğmenin altında yazar. Oturumun zaman aralığı başka bir Kronometre oturumuyla veya çalışan
kronometreyle çakışıyorsa **Çalışmalar çakışıyor** uyarısı çakışan çalışmayı gösterir ve oturum
eklenmez; aynı süre iki kez sayılmaz. Kart oturumlarıyla çakışmaya izin verilir. Elle eklenen
oturum o günü **Çalışma serisi**'ne katar.

Mevcut bir oturumu **•••** › **Düzenle** ile aynı sayfada (**Çalışmanızı Düzenleyin**)
değiştirirsiniz. Başlangıca, bitişe ve molaya dokunmazsanız ölçülen süreler saniyesine kadar
korunur; başlangıç ve bitişi değiştirmediğiniz bir oturum çakışma için yeniden denetlenmez.

<a id="daily-goal"></a>
## Günlük hedef ve toplam süre

Halkadaki **Toplam Çalışma Süresi** bugün için şunların toplamıdır:

- kart cevaplarına harcadığınız süre (her cevap en fazla **En fazla cevap süresi** kadar),
- kaydettiğiniz Kronometre oturumları,
- bugün başlattığınız ve hâlâ çalışan kronometre.

Kronometre çalışırken yanıtladığınız kartlar iki kez sayılmaz. İstatistikler'deki **Bugün** ›
**Süre** yalnızca kart cevaplarını sayar ve seçili desteye uyar, bu yüzden buradaki toplam
genellikle daha yüksektir. Gün, **Sonraki günün başlangıcı** saatinde değişir.

**Günlük Hedef**'i halkanın yanındaki **−** ve **+** ile yarımşar saat değiştirirsiniz (00:30 ile
16:00 arası, varsayılan 08:00). Aynı ayar dişli düğmesindeki **Kronometre ayarları** sayfasında da
vardır. Kronometre çalışırken bugünkü toplam ve hedef üstteki **Bugün** ve **Hedef** yazılarında,
ilerleme de altlarındaki çubukta görünür.

<a id="plan"></a>
## Bugünün planları

**Çalışma Planlama** ile oluşturduğunuz planlardan bugüne düşenler, bugünkü oturumların altında
birer kart olarak görünür:

- Kartta ders, tür ve **Kalan** süre yazar (ör. **Kalan: 8 Saat**): planlanan süreden o ders için
  bugün çalıştığınız süre (çalışan kronometre dahil) düşülür. Plan dolunca **Tamamlandı ✓** yazar.
  Kartın altında planın saatleri bulunur. Çalışma Takvimi'nde başka günlerin plan kartları
  **Planlanan** süreyi gösterir.
- **Kalan** süresinin yanındaki **Başlat** düğmesi kronometreyi planın dersi ve türüyle başlatır.
  Başka bir ders çalışıyorsa **Derse geç** onayı çıkar; **Tamam** çalışan oturumu kaydedip
  planlanan dersi başlatır. Aynı dersi çalışırken düğme görünmez. VoiceOver'da **Başlat** kartın
  eylemlerinde bulunur.
- Kartın solundaki dişli ve kartın kendisi **Çalışma Planlama**'yı açar.

Hiç planınız yoksa bugünün altında **Çalışma planınız yok!** kartı ("Çalışma planı oluşturun,
hangi gün ne çalışacağınızı TusAnkim söylesin.") görünür; **Oluştur** plan sihirbazını açar. Planlarınız olup hiçbiri bugüne düşmüyorsa kart **Bugün için planınız yok!**
der ve **Planlar** planlarınızı açar.

<a id="exam-date"></a>
## Sınav tarihi

**Bugün** başlığının sağındaki kum saati etiketi hedeflediğiniz TUS'a kaç gün kaldığını gösterir:
**45 gün kaldı**, sınav günü **Sınav bugün**. Siz seçmeden önce en yakın TUS (ÖSYM takvimine göre)
seçilidir. Etikete dokununca **Hedeflediğiniz TUS** açılır: listedeki TUS tarihlerinden birini
seçebilir ya da **Başka bir tarih** ile kendi tarihinizi girebilirsiniz. Günler takvime göre sayılır.
**Gizle**'ye basınca etiketin yerinde yalnızca kum saati kalır; ona dokununca kalan gün yeniden
görünür.

<a id="reminders"></a>
## Ders ve mola hatırlatmaları
<!-- Uygulamada: Kronometre › başlıktaki zil düğmesi › Hatırlatmalar sayfası (components/stopwatch/StopwatchAlertsSheet.tsx) -->

Blok uzunluklarını **Çalışmaya başla** formunda belirlersiniz: çalışma 15–150 dakika,
5'er dakikalık adımlarla; mola 1, 3, 5 dakika ve ardından 150'ye kadar 5'er dakika. **Serbest** modda süre sınırı ve blok hatırlatması
yoktur. **Oturumlu** programın canlı kartından süreleri ve sonraki oturumları değiştirebilirsiniz.

Bu uzunluklar çalışan oturumun kartındaki ilerleme çubuğunu da belirler; **Serbest** modda blok
çubuğu görünmez.

Zil düğmesindeki **Hatırlatmalar** sayfasında **Ders ve mola hatırlatmaları** anahtarı (varsayılan
açık) bildirimleri yönetir. Açıkken iPhone, ders bloğu bitince "Çalışma süresi doldu, mola
zamanı!", mola bitince "Mola süreniz bitti, çalışma zamanı!" bildirimini gösterir; bildirime
dokunmak Kronometre'yi açar.

- Erken mola, mevcut bloğun kalan çalışma süresini korur. **Oturumlu** programda sonraki
  çalışma bloklarının bildirimleri de önceden kurulur; mola, düzenleme ve sonlandırma bekleyen
  bildirimleri yeniler.
- Moladan dönmezseniz mola bittikten 1, 3 ve 5 dakika sonra "Mola Süresini 1 Dakika Aştınız!"
  gibi yeniden hatırlatılırsınız. **Devam Et** bekleyen hatırlatmaları kaldırır.
- Anahtarı açtığınızda iPhone bildirim izni ister. İzin kapalıysa sayfada bunu söyleyen bir satır
  ve **Ayarları Aç** düğmesi görünür.
- Hatırlatmalar kapalıyken de çalışan oturumun kartı bloğun bittiğini gösterir.

> **Web sürümünde:** Hatırlatmalar yalnızca uygulama bir tarayıcı sekmesinde açıkken gelir; izni
> tarayıcı ister.

<a id="background"></a>
## Uygulamadan çıkınca

Ekrandan çıksanız, telefonu kilitleseniz veya uygulamayı kapatsanız da kronometre çalışmaya devam
eder; süre başlangıç anından hesaplandığı için hiçbir şey kaybolmaz. Moladaysanız mola süresi de
işlemeye devam eder.

- Kronometre ekranı dışında kronometrenin çalıştığını gösteren bir yer yoktur ve kronometre
  kendiliğinden durmaz. Bitirmeyi unuttuysanız **Sonlandır**'a dokunun; altı saati aşan kesintisiz
  bir çalışmada süreyi düzeltme seçeneği kendiliğinden gelir, daha kısasında oturumu bitirip
  **•••** › **Düzenle** ile düzeltin.
- Bir oturum başladığı çalışma gününe yazılır. Gün dönümünden önce başlayıp hâlâ çalışan
  kronometre **Bugün**'ün en üstünde görünmeye devam eder, ama süresi başladığı güne sayılır:
  **Bugün** toplamına eklenmez, böylece oturumu bitirince bugünün süresi azalmaz.
- Kaydedilmiş oturumlarınız ve Kronometre ayarlarınız TusAnkim yedeklerine girer; çalışmakta
  olan kronometre girmez. Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md).

<a id="study-calendar"></a>
## Çalışma Takvimi
<!-- Uygulamada: Çalışma Takvimi başlığındaki ⓘ (yeni, app/study-calendar.tsx:327-334) bilgi sayfasının "Daha fazla bilgi" bağlantısı → bu bölüm -->

Kronometre başlığındaki takvim düğmesiyle, zaman çizelgesinin altındaki **Çalışma Takviminiz**
kartıyla veya turuncu araçlar düğmesindeki **Çalışma Takvimi** kartıyla açılır.

- Üstte **Haftalık** / **Aylık** görünüm ve önceki-sonraki oklar vardır; takvim **Haftalık**
  açılır ve liste bugünden başlar. Bir güne dokunmak aşağıdaki listeyi o güne kaydırır; soluk
  görünen komşu ay günlerine dokunmak o aya geçer.
- **Haftalık** görünümde günlerin altında her günün çalışma saatlerini gösteren bir grafik vardır.
- Her günün altında o günün toplam çalışma süresi `S:DD` biçiminde yazar; bkz.
  [Gün toplamları](#day-totals).
- Takvimin altında görünen ayın veya haftanın her günü, eski günden yeniye sıralanır: önce o günün
  oturumları, sonra planları. Bugüne kadar çalışılmayan günde **Hiç çalışmanız yok!**, bugünden
  sonra planı olmayan günde **Planlanmış çalışma yok!** yazar. Bugün **Bugün**, dün **Dün** diye
  görünür. Listeyi
  kaydırdıkça en üstteki gün takvimde işaretlenir; **Aralık** görünümünde gün şeridi o güne kayar.
- **•••** menüsü: kart oturumlarında **Bu desteye git** (destenin genel bakışını açar); bütün
  oturumlarda **Oturum ayrıntıları** ve **Bu günü haftalık görünümde aç**; Kronometre
  oturumlarında **Düzenle** ve **Oturumu sil**.
- Sağ üstteki grafik simgesi **İstatistikler**'i, sağ alttaki turuncu düğme Kronometre'yi açar.

Çalışmakta olan kronometre, siz bitirince takvime eklenir.

<a id="card-sessions"></a>
## Kart oturumları nasıl oluşur?

Kart oturumları cevaplarınızdan kendiliğinden oluşur:

- Cevaplar güne ve üst desteye göre gruplanır; `Farmakoloji::Otonom` destesindeki bir kart
  "Farmakoloji" oturumuna girer. Hazır TUS paketinde ders, paketin hemen altındaki destedir:
  `TUS Kartları::Pediatri` altındaki bir kart "Pediatri" oturumuna girer. Filtrelenmiş destede veya
  özel çalışmada yanıtladığınız kartlar kendi destelerinin altında sayılır.
- İki cevap arasında 30 dakikadan fazla geçerse yeni bir oturum başlar.
- **Çalışma**, cevaplara harcanan süredir (her cevap en fazla **En fazla cevap süresi** kadar);
  **Mola**, oturum içinde cevaplar arasında geçen boş süredir.
- Kaydedilmiş bir Kronometre oturumu sırasında verdiğiniz cevaplar o oturumun içinde sayılır, ayrı
  bir kart oturumu olarak görünmez.

Örnek: 09:00 ile 09:40 arasında Farmakoloji destesinden kart yanıtladınız ve cevaplara toplam 25
dakika harcadınız. Oturum **Çalışma 25 dk**, **Mola 15 dk** gösterir.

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
