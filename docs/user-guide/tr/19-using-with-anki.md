---
id: anki
title: Anki ile birlikte kullanma
summary: Anki'deki destelerin TusAnkim'e taşınması, Anki'ye geri götürülmesi ve iki uygulama arasındaki başlıca farklar.
order: 19
web_path: /yardim/anki-ile-kullanma
app_help: help?article=anki
app_screens:
  - "İçe aktar — app/import.tsx"
  - "Dışa aktar — app/export.tsx"
verified_against: claude/zen-tu-bbdc99 (2026-11-08)
---

# Anki ile birlikte kullanma

TusAnkim, Anki'nin paket dosyalarını okumakta ve yazmaktadır. Anki masaüstü, AnkiMobile veya
AnkiDroid'de hazırlanan desteler TusAnkim'e getirilebilir, TusAnkim'de çalışılan desteler de
yeniden Anki'ye götürülebilir. Taşıma dosyayla yapılmaktadır; iki uygulama arasında otomatik eşitleme
bulunmamaktadır.

> TusAnkim bağımsız bir projedir; Anki veya Ankitects ile bağlantılı değildir. "Anki" adı burada
> yalnızca dosya biçimlerini ve davranışları anlatmak için geçmektedir.

<a id="what-transfers"></a>
## Neler taşınır?

| Dosya | İçinde ne var? | TusAnkim'de ne olur? |
| --- | --- | --- |
| `.apkg` (deste paketi) | Bir veya birkaç deste: notlar, kartlar, not türleri (alanlar, şablonlar, CSS), medya; isteğe bağlı olarak çalışma ilerlemesi, tekrar geçmişi ve deste ayarları | Mevcut koleksiyona **eklenir**. Aynı notlar bulunursa seçilen kurala göre güncellenir. |
| `.colpkg` (koleksiyon paketi) | Koleksiyonun tamamı, çalışma geçmişiyle | Mevcut kartların, destelerin ve geçmişin **yerine geçer**. Önce güvenlik yedeği alınır. |
| `.csv`, `.tsv`, `.txt` | Metin satırları; Anki'nin `#` ile başlayan başlık satırları desteklenir | Seçilen not türü ve desteye notlar olarak eklenir veya mevcut notları günceller. |

`.zip` uzantılı bir deste paketi de dosya seçiciden veya web sürümünde sürükleyip bırakarak
açılabilmektedir; uygulama bu dosyayı `.apkg` gibi okumaktadır.

<a id="move-whole-collection"></a>
## Anki'deki koleksiyonun tamamını taşımak

Anki'deki bütün içeriğin TusAnkim'e getirilmesi için şu adımlar izlenir:

1. Anki'de **Dışa aktar** penceresi açılır, biçim olarak koleksiyon paketi (`.colpkg`) seçilir ve
   medyayı dahil etme seçeneği (**Include media**) açık bırakılır.
2. Dosya AirDrop, iCloud Drive veya bilgisayardan **Dosyalar** uygulamasına kopyalama yoluyla
   iPhone'a aktarılır.
3. **Dosyalar**'da dosyaya dokunulur ve paylaşım menüsünden TusAnkim seçilir. Aynı işlem
   TusAnkim'de **Desteler › ••• › İçe aktar › Dosya seç** yoluyla da yapılabilir.
4. **Koleksiyon değiştirilsin mi?** sorusu onaylandığında TusAnkim önce mevcut koleksiyonun bir
   güvenlik yedeğini alır, ardından paketi yükler.
5. İşlem bitince **İçe aktarma günlüğü** kaç kartın, tekrar kaydının ve medya dosyasının
   geldiğini gösterir. Ekrandan **Tamamlandı** ile çıkılır.

Koleksiyon paketi yalnızca kartları, desteleri ve geçmişi değiştirmektedir. Uygulama ayarları,
Kronometre oturumları ve cihazdaki medya dosyaları yerinde kalmaktadır.

> **Dikkat:** TusAnkim'de daha önce çalışılmış kartlar varsa koleksiyon paketi bu kartları silmektedir.
> Yalnızca bazı destelerin eklenmesi için bir sonraki bölümdeki deste paketi kullanılmalıdır.

<a id="bring-some-decks"></a>
## Yalnızca bazı desteleri getirmek

1. Anki'de deste, deste paketi (`.apkg`) olarak dışa aktarılır. İlerlemenin de getirilmesi için
   çalışma bilgisini dahil etme seçeneği (**Include scheduling information**) ve medya açık
   tutulur.
2. Dosya TusAnkim'de açılır. **İçe aktarma seçenekleri** bölümünde şu seçenekler bulunmaktadır:
   - **Çalışma ilerlemesini içe aktar** (varsayılan açık): Kartlar Anki'de kaldıkları yerden devam
     eder. Seçenek kapatılırsa kartlar yeni olarak başlar; tekrar geçmişi, `marked` ve `leech`
     etiketleri alınmaz.
   - **Deste ayarlarını içe aktar** (varsayılan açık): Paketteki ayar grupları da gelir. Aynısı
     zaten varsa o grup yeniden kullanılır.
   - **Notları güncelle** ve **Not türlerini güncelle**: **Yeniyse** (varsayılan), **Her zaman**
     veya **Asla** seçilir. Bu seçim, daha önce içe aktarılmış bir paketin yeni sürümü açıldığında
     notların nasıl güncelleneceğini belirler.
3. **İçe aktar** düğmesine dokunulur. Paketli her içe aktarmadan önce otomatik bir güvenlik yedeği
   alınmaktadır.

Aynı paketin ikinci kez içe aktarılması kartları çoğaltmamaktadır, çünkü notlar benzersiz kimlikleriyle
tanınmaktadır. Güncelleme yalnızca not içeriğini ve etiketleri değiştirmekte, TusAnkim'deki çalışma
durumu korunmaktadır.

<a id="shared-decks"></a>
## Başkalarının paylaştığı desteler

İnternetten indirilen bir `.apkg` dosyası da aynı yolla içe aktarılmaktadır. Desteyi hazırlayan
kişinin çalışma geçmişiyle başlanmaması için **Çalışma ilerlemesini içe aktar** seçeneği
kapatıldığında kartlar yeni olarak gelmektedir.

Bazı paylaşılan destelerin kart şablonlarında JavaScript kodu bulunmaktadır. TusAnkim güvenlik
nedeniyle kartlardaki kodları çalıştırmamaktadır; bu tür kartlar sade hâlde görünebilmektedir. Bkz.
[Not türleri ve kart şablonları](09-note-types.md).

<a id="back-to-anki"></a>
## TusAnkim'den Anki'ye götürmek

1. **Desteler › ••• › Dışa aktar** ekranı açılır.
2. Biçim seçilir:
   - Bütün desteler seçiliyken **Anki Koleksiyon Paketi (.colpkg)**, koleksiyonun tamamını çalışma
     geçmişiyle birlikte taşır.
   - Bazı desteler için **Anki Deste Paketi (.apkg)** kullanılır. İlerlemenin de taşınması için
     **Çalışma programını dahil et** seçeneğinin açık olması gerekir; bu seçenek ekran tek bir
     desteden açıldığında kapalı gelmektedir.
3. **Medyayı dahil et** açık bırakılır, **Dışa aktar**'a dokunulur ve dosya paylaşım menüsünden
   kaydedilir veya gönderilir.
4. Dosya Anki'de içe aktarılır.

TUS Kartları paketi ve filtrelenmiş desteler dışa aktarılmamaktadır; filtrelenmiş destelerdeki
kartlar kendi destelerinde dışa aktarılmaktadır. Ayrıntılar: [İçe ve dışa aktarma](14-import-export.md).

<a id="using-both"></a>
## İki uygulamayı aynı anda kullanmak

TusAnkim ile Anki arasında eşitleme olmadığı için aynı kartlar iki yerde çalışıldığında iki ayrı
geçmiş oluşmakta ve bu geçmişler birleştirilememektedir. Bir deste paketinin yeniden içe
aktarılması not içeriğini güncellemekte, ancak TusAnkim'deki çalışma durumunu değiştirmemektedir. Bu nedenle
şu yol izlenmelidir:

- Kartlar **tek bir ana uygulamada** çalışılır.
- Uygulama değiştirildiğinde koleksiyonun tamamı `.colpkg` olarak taşınır.
- Taşımadan önce iki tarafta da yedek alınır.

<a id="differences"></a>
## Anki'den farklı çalışan yerler

TusAnkim, Anki'nin dosya biçimleriyle ve temel çalışma davranışıyla uyumlu olacak şekilde
geliştirilmektedir, ancak Anki'nin her özelliğini içermemektedir. Başlıca farklar şunlardır:

| Konu | TusAnkim'de |
| --- | --- |
| Eşitleme (AnkiWeb) | Yok. Taşıma `.colpkg` / `.apkg` dosyasıyla yapılır. |
| Profiller | Tek koleksiyon vardır. |
| Yeni kart günlük sınırı | Yok; yeni kartlar sınırsız çalışılabilir. Tekrar kartlarının günlük sınırı vardır. Bkz. [Deste seçenekleri](06-deck-options.md#daily-limits). |
| Matematik (MathJax/LaTeX) | MathJax formülleri internet olmadan çizilir; `[latex]` görüntü formülleri çizilmez, kaynak metin korunur. |
| Görüntü örtme (Image Occlusion) | Notlar uygulamanın maske düzenleyicisiyle oluşturulur ve düzenlenir; Anki'de dönüşleri ve renkleriyle aynı maskelerle açılır. Renkler burada kısa bir paletten seçilir, Anki'de verilen her renk korunur. |
| Eklentiler (add-on) | Desteklenmez. |
| Kart şablonlarındaki JavaScript | Güvenlik nedeniyle çalıştırılmaz. |
| Not türlerini birleştirme | Sunulmaz. Yapısı değişmiş bir not türü ayrı bir kopya olarak eklenir; adının sonuna `(Imported)` gelir. |
| Yedekler | Uygulamanın kendi yedekleridir, Anki'de doğrudan açılmaz. Bir yedek Anki'ye götürülmek için **Yedekler › Paylaş** ile pakete çevrilir. Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md). |
| İstatistikler | Anki'nin grafiklerinin bir bölümü vardır. Bkz. [İstatistikler](12-statistics.md). |
| Klavye kısayolları | Çalışma ekranının temel tuşları vardır; bazı Anki tuşları yoktur. Bkz. [Çalışma ekranı](05-studying.md). |
| **Koleksiyonu sıfırla** | Ayarlar'daki bu komut Anki'deki gibi tek tek kartları değil, koleksiyonun tamamını siler. Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md#reset-progress). |

Yalnızca TusAnkim'de bulunan özellikler hazır [TUS Kartları paketi](17-tus-card-pack.md),
[Kronometre ve çalışma takvimi](13-stopwatch-and-calendar.md), deste kısayolları ve
`tusankim://` bağlantılarıyla [otomasyondur](18-shortcuts-and-automation.md).

<a id="limits"></a>
## Dosya sınırları

Boyut sınırları [İçe ve dışa aktarma](14-import-export.md#limits) makalesinde listelenmiştir.
Metin dosyalarının UTF-8 olarak kaydedilmesi gerekmektedir; başka bir kodlamayla kaydedilen
dosyalarda Türkçe harfler bozuk görünmektedir. Çok büyük paketlerin içe aktarılması birkaç dakika
sürebilmekte ve bu sırada uygulamanın açık tutulması gerekmektedir.

## İlgili konular

- [İçe ve dışa aktarma](14-import-export.md)
- [Yedekler ve bakım](15-backups-and-maintenance.md)
- [Sık sorulanlar ve sorun giderme](20-faq.md)
