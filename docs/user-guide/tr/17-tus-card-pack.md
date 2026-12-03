---
id: tus-cards
title: TUS Kartları paketi
summary: Hazır 9.575 kartlık TUS paketini kurma, çalışma, düzenleme, güncellemeler, yedekler ve yeni cihaza geçiş.
order: 17
web_path: /yardim/tus-kartlari
app_help: help?article=tus-cards
app_screens:
  - "Desteler sekmesi, kilitli TUS Kartları satırı — app/(tabs)/decks.tsx (renderLockedCatalogCard)"
  - "TUS Kartları ekranı — app/catalog.tsx"
  - "Paket destelerinin ••• menüsü — app/(tabs)/decks.tsx (renderMenuModal)"
  - "Not düzenleme, paket notu — app/editor.tsx"
verified_against: claude/zen-tu-bbdc99 (2026-11-08)
---

# TUS Kartları paketi

**TUS Kartları**, uygulamayla birlikte gelen hazır bir kart paketidir ve temel ile klinik bilim
derslerini kapsamaktadır. Paket isteğe bağlıdır ve Çalışma Kartları planıyla (tek seferlik 2.000 TL)
açılır. Kurulum **Desteler** sekmesinin en
üstündeki **TUS Kartları** satırından başlatılmaktadır.

<a id="what-is-included"></a>
## Pakette neler var?

<!-- Uygulamada: TUS Kartları ekranı › "Paket içeriği" bölümü (app/catalog.tsx:208) ve ⓘ bilgi sayfası (help.tusCards.sheet) "Daha fazla bilgi" → bu bölüm -->

Paket aşağıdaki 12 ders destesinden ve bunların altındaki alt destelerden oluşmaktadır. Bütün
kartlar **TUS Kartları** adlı tek bir üst destenin altında durmaktadır.

| Ders | Kart | Alt deste |
| --- | ---: | ---: |
| Deneme ve Soru | 806 | 4 |
| Anatomi | 477 | 8 |
| FHE | 597 | 10 |
| Biyokimya | 602 | 5 |
| Mikrobiyoloji | 730 | 6 |
| Patoloji | 724 | 10 |
| Farmakoloji | 827 | 9 |
| Dahiliye | 1.183 | 8 |
| Pediatri | 1.506 | 15 |
| Genel Cerrahi | 742 | 9 |
| Küçük Stajlar | 626 | 15 |
| Kadın Doğum | 755 | 7 |
| **Toplam** | **9.575** | **106** |

- **Alt destelerin oluşumu:** Paketi hazırlayan kişi kartların bir kısmını konu etiketiyle
  işaretlemiştir ve bu kartlar etiketlerinin alt destesine girmektedir. Etiketsiz kartlar,
  metinlerindeki konu terimlerine göre bir alt desteye yerleştirilmektedir. Anatomi, FHE, Patoloji ve
  Farmakoloji'nin alt destelerinin tamamı bu ikinci yolla oluşmuştur.
- **Hiçbir konuya yerleşmeyen kartlar** (toplam 2.612 kart) doğrudan ders destesinde kalmaktadır.
  **TUS Kartları** ekranında bir ders açıldığında bu kartlar **Konuya ayrılmamış kartlar**
  satırında sayılmakta, dersin destesi çalışıldığında bu kartlar da gelmektedir.
- Alt destelerin adları ve kart sayıları, kurulumdan önce **TUS Kartları** ekranında bir derse
  dokunularak görülebilmektedir.
- Kartlar boşluk doldurma (cloze) kartları ve cevabı yazılan temel kartlardır; bazılarında resim
  bulunmaktadır.

> Kartlar yalnızca sınava hazırlık ve eğitim içindir; tıbbi tavsiye veya klinik karar desteği
> değildir.

<a id="install"></a>
## Paketi kurma

<!-- Uygulamada: Desteler › kilitli "TUS Kartları" satırı (app/(tabs)/decks.tsx:1383) → TUS Kartları ekranı (app/catalog.tsx) -->

1. **Desteler** sekmesi açılır. Listenin en üstünde kilit simgeli **TUS Kartları** satırı
   bulunmaktadır.
2. Satıra dokunulur ve içeriği, ders listesini ve kısa bilgileri gösteren **TUS Kartları** ekranı
   açılır.
3. Alttaki ana düğmeye dokunulur ve Çalışma Kartları planı satın alınır. Paket uygulamanın
   içinden kurulur.
4. **Kartlar kuruluyor** penceresi birkaç saniye görünür ve kurulum bitince **Paket açıldı**
   mesajı gelir.
5. **Tamam**'a dokunulduğunda deste listesine dönülür. **TUS Kartları** artık listede normal bir
   deste olarak yer almaktadır.

Boş bir deste açıldığında **Bu Deste Henüz Boş** ekranındaki **Hazır TUS kartlarını ekle**
düğmesi de paketi kurmakta ve kurulum bitince çalışma ekranı doğrudan **TUS Kartları** ile
açılmaktadır.
İlk açılıştaki **Hoş geldin** sayfasının **Hazır TUS kartları** satırı ise **TUS Kartları**
ekranını açmaktadır.

Kurulum mevcut destelere, notlara ve tekrar geçmişine dokunmamaktadır. Kurulum yarıda kalırsa
koleksiyon olduğu gibi kalmakta ve uygulama kapatılıp yeniden açıldığında kurulum kendiliğinden
yeniden denenmektedir.

Koleksiyonda **TUS Kartları** adlı başka bir deste varsa paket **TUS Kartları 2** adıyla
kurulmakta, mevcut deste yerinde kalmaktadır.

> **Web sürümünde:** Paket kurulurken tarayıcıya indirildiği için kurulum sırasında internet
> bağlantısı gerekmektedir.

<a id="studying-the-pack"></a>
## Paketi çalışma

- Kurulumdan sonra **TUS Kartları** ve ders desteleri kapalı (katlanmış) gelmektedir. Satırın
  solundaki oka dokunulduğunda dersler, bir derse dokunulduğunda alt desteleri açılmaktadır.
- Bir alt deste, bir ders veya paketin tamamı çalışılabilir. Üst deste çalışıldığında altındaki
  bütün kartlar gelmektedir.
- Bütün kartlar **yeni** kart olarak geldiği için **Yeni** sütunu ilk gün büyük bir sayı
  göstermektedir.
  TusAnkim'de yeni kartlar için günlük sınır bulunmadığından günde kaç yeni kart açılacağı
  kullanıcıya bırakılmıştır. Bkz. [Deste seçenekleri](06-deck-options.md#daily-limits).
- Bir seferde tek bir ders veya alt deste seçilmesi ve günlük hedefe ulaşıldığında çalışmanın
  bırakılması yeni kart sayısını sınırlamanın bir yoludur. Ertesi gün tekrarlar öncelikli
  gelmektedir.
- Paket kartları diğer kartlar gibi çalışılmaktadır: cevap düğmeleri, bayraklar, askıya alma,
  gömme, **Özel çalışma** ve filtrelenmiş desteler aynı şekilde kullanılmakta, tekrarlar
  istatistiklerde görünmektedir.
- İstenmeyen bir ders silinemez, ancak kapalı tutulabilir veya kartları askıya alınabilir. Bunun
  için **Kartlarım** ekranında `deck:"TUS Kartları::Anatomi"` gibi bir arama yapılmakta, **Tümünü
  seç** ve ardından **Diğer › Askıya al / askıdan çıkar** seçilmektedir. Bkz.
  [Kartlarım ve arama](10-browser-and-search.md).

<a id="editing"></a>
## Kartları düzenleme

<!-- Uygulamada: Not düzenleme ekranı, paket notu açıkken bilgi satırı (help.tusCards.editorHint, app/editor.tsx:1140 yakını) "Daha fazla bilgi" → bu bölüm -->

Paket kartları diğer notlar gibi düzenlenebilmektedir. Not, çalışma ekranında kartın menüsündeki
**Notu düzenle** ile veya **Kartlarım** ekranından açılmaktadır.

- Bütün alanların metni değiştirilebilir; biçimlendirme, resim ve ses eklenebilir, boşluk doldurma
  numarası eklenip çıkarılabilir.
- Etiket eklenip çıkarılabilir, not işaretlenebilir ve kartlara bayrak konabilir.
- Düzenleme kartların çalışma durumunu ve tekrar geçmişini değiştirmemektedir. Bir boşluk numarası
  silindiğinde o kart boş kalmakta ve **Boş kartlar** ile temizlenebilmektedir.

> **Dikkat:** Paket kartlarında yapılan metin değişiklikleri yedeklere ve dışa aktarılan dosyalara
> girmemektedir. Ayrıntı: [Yedekler ve dışa aktarma](#backups-and-export).

<a id="what-you-cannot-change"></a>
## Değiştirilemeyenler

Paketin yapısı korunmaktadır. Aşağıdaki işlemler paket kartlarında ve destelerinde kullanılamaz;
ilgili seçenek menüde görünmemekte ya da dokunulduğunda kısa bir açıklama çıkmaktadır.

| İşlem | Ne olur? |
| --- | --- |
| Paket destesini yeniden adlandırma, silme, açıklamasını düzenleme, alt deste ekleme | Deste ••• menüsünde bu seçenekler yoktur. |
| Paket destesini sürükleyip taşıma | Satırdaki taşıma tutamağı soluk görünür ve çalışmaz. |
| Paket kartını başka desteye taşıma | **Deste:** satırına veya **Desteyi değiştir**'e dokunulduğunda açıklama çıkar. |
| Başka kartları paket destesine taşıma veya yeni not ekleme | Paket desteleri hedef listesinde görünmez. Paket destesinin menüsündeki **Ekle**, notu paket dışındaki bir desteye ekler; hangi deste olduğu düzenleme ekranındaki **Deste:** satırında görünür. |
| Not türünü değiştirme | **Tür:** satırına dokunulduğunda açıklama çıkar. |
| Notu silme | **Notu sil** paket kartlarında görünmez. |
| Dışa aktarma | Paket desteleri dışa aktarma listesinde yoktur. |

<a id="updates"></a>
## İçerik güncellemeleri

Kartlardaki düzeltmeler uygulama güncellemesiyle gelmektedir. Güncellemeden sonra uygulama ilk
açıldığında paket kendiliğinden yenilenmekte, kullanıcının bir işlem yapması gerekmemektedir.

**Korunanlar:**

- Her kartın çalışma durumu: aralıklar, vadeler, bayraklar, askıya alınmış ve gömülmüş kartlar.
- Tekrar geçmişi ve istatistikler.
- Metni değiştirilmiş notlar: alanları, etiketleri ve kartları değiştirilmiş hâliyle kalmakta ve
  bu notlara o güncellemedeki düzeltme uygulanmamaktadır.

**Paketteki hâline dönenler:**

- Metni değiştirilmemiş notlar. Bu notlara eklenen etiketler ve işaretler de paketteki hâline
  dönmektedir.
- Paket destelerinin ayarları ve katlanma durumu. Bkz. [Ayar grupları](#presets).

Yeni paket yüklenemezse eski paket yerinde kalmakta ve yükleme bir sonraki açılışta yeniden
denenmektedir.

<a id="backups-and-export"></a>
## Yedekler ve dışa aktarma

<!-- Uygulamada: Yedekler ekranı, "Şimdi yedekle" altındaki ipucu (help.tusCards.backupHint, app/backups.tsx:234) ve Dışa aktar ekranı ipucu (help.tusCards.exportHint, app/export.tsx:300) → bu bölüm -->

Paketin kartları uygulamanın içinde geldiği için yedeklere ve dışa aktarılan dosyalara kart metni
olarak girmemektedir. Çalışmanın ne kadarının korunduğu kullanılan yola bağlıdır:

| Yol | Paket için ne saklanır? |
| --- | --- |
| **Yedekler** (otomatik veya **Şimdi yedekle**) | Her kartın çalışma durumu, bayraklar, etiketler ve tekrar geçmişi. Paket kartlarında yapılan metin değişiklikleri saklanmaz. |
| **Dışa aktar › Anki Koleksiyon Paketi (.colpkg)** | Paket kartları ve çalışma durumları dosyaya **girmez**. Dosya yalnızca paket dışındaki desteleri içerir. |
| **.apkg** ve düz metin dışa aktarma | Paket desteleri ve kartları seçilemez. |

- Aynı cihazda bir yedek geri yüklendiğinde paket yeniden kurulmakta ve yedekteki çalışma durumu
  kartlara uygulanmaktadır.
- Paket kartlarını içeren bir dosya (`.apkg`, `.colpkg` veya metin) içe aktarılamaz.
- Bir `.colpkg` dosyası içe aktarılıp koleksiyon değiştirildiğinde paket baştan kurulmakta ve
  kartları yeni olarak başlamaktadır. İçe aktarmadan önce alınan güvenlik yedeği geri yüklenerek eski duruma
  dönülebilmektedir.

Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md) ve
[İçe ve dışa aktarma](14-import-export.md).

<a id="new-device"></a>
## Yeni bir cihaza geçerken

Uygulamanın yedekleri cihazın içinde durmaktadır. **Yedekler › Paylaş** ile gönderilen yedek bir
Anki paketine çevrilmekte ve bu dosyada da paket kartları ve çalışma durumları bulunmamaktadır.
Paketteki ilerleme bir dosyayla başka cihaza taşınamamaktadır; hesap eşitlemesi açıksa ilerleme
yeni cihaza hesapla gelmektedir.

Eşitleme kullanılmıyorsa yeni cihazda şu adımlar izlenir:

1. Paket dışındaki desteler `.colpkg` dosyasıyla içe aktarılır. Bkz.
   [İçe ve dışa aktarma](14-import-export.md).
2. Paket **Desteler › TUS Kartları** ekranındaki ana düğmeyle yeniden kurulur; aynı Apple hesabıyla
   yapılan satın alma geri yüklenir.
3. Paket kartları yeni kart olarak başlar. Daha önce iyi bilinen dersler **Kolay** düğmesiyle
   hızlıca geçilebilir.

<a id="remove-the-pack"></a>
## Paketi kaldırma

Paket tek başına kaldırılamamaktadır; desteleri ve kartları silinemez. Çalışılmak
istenmeyen bölümler kapalı tutulabilir veya askıya alınabilir
(bkz. [Paketi çalışma](#studying-the-pack)).

Paket yalnızca **Ayarlar › Veri yönetimi › Koleksiyonu sıfırla** ile kaldırılmaktadır. Bu komut
paketle birlikte **koleksiyonun tamamını**, yani bütün desteleri, kartları ve tekrar geçmişini
silmektedir. Silmeden önce geri yüklenebilir bir güvenlik yedeği alınmaktadır. Sıfırlamadan sonra
**TUS Kartları** yeniden kilitli görünmekte ve paket ekranındaki ana düğmeyle tekrar
kurulabilmektedir. Ayrıntılar:
[Yedekler ve bakım](15-backups-and-maintenance.md#reset-progress).

<a id="presets"></a>
## Ayar grupları

<!-- Uygulamada: Deste seçenekleri › "Ayar grubu" satırı (app/deck-options.tsx:1113) için ipucu help.tusCards.presetHint → bu bölüm -->

Paket, **TUS Kartları** adlı kendi **ayar grubuyla** gelmektedir. Uygulamanın paket dışındaki
destelere verdiği varsayılan ayar grubunun adı da **TUS Kartları**'dır. **Deste seçenekleri**'nin
üstündeki **Ayar grubu** satırı adın yanında kaç destenin bu grubu kullandığını göstermekte (**N
deste**) ve iki grup bu sayıyla ayırt edilmektedir.

- Karışıklığı önlemek için paket dışındaki ayar grubu **Ayar grubu işlemleri › Ayar grubunu
  yeniden adlandır** ile yeniden adlandırılabilmektedir. Bu ad güncellemelerden etkilenmemektedir.
- Paketin ayar grubundaki değerler değiştirilebilir veya paket destelerine başka bir ayar grubu
  verilebilir. Ancak bir içerik güncellemesinden sonra paket desteleri yeniden paketin kendi ayar
  grubuna ve onun ilk değerlerine döndüğü için güncellemeden sonra ayarların kontrol edilmesi
  gerekmektedir.

Bkz. [Deste seçenekleri](06-deck-options.md#presets).

## İlgili konular

- [Desteler](04-decks.md)
- [Kart ekleme ve düzenleme](08-adding-and-editing.md)
- [Yedekler ve bakım](15-backups-and-maintenance.md)
- [İçe ve dışa aktarma](14-import-export.md)
- [Sık sorulanlar ve sorun giderme](20-faq.md)
