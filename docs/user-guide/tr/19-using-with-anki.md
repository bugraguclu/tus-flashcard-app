---
id: anki
title: Anki ile birlikte kullanma
summary: Anki'deki destelerini TusAnkim'e taşıma, geri götürme ve iki uygulama arasındaki başlıca farklar.
order: 19
web_path: /yardim/anki-ile-kullanma
app_help: help?article=anki
app_screens:
  - "İçe aktar — app/import.tsx"
  - "Dışa aktar — app/export.tsx"
verified_against: claude/zen-tu-bbdc99 (2026-11-08)
---

# Anki ile birlikte kullanma

TusAnkim, Anki'nin paket dosyalarını okur ve yazar. Anki masaüstü, AnkiMobile veya AnkiDroid'de
hazırladığın desteleri getirebilir, TusAnkim'de çalıştıklarını yeniden Anki'ye
götürebilirsin. Taşıma dosyayla yapılır; iki uygulama arasında otomatik eşitleme yoktur.

> TusAnkim bağımsız bir projedir; Anki veya Ankitects ile bağlantılı değildir. "Anki" adı burada
> yalnızca dosya biçimlerini ve davranışları anlatmak için geçer.

<a id="what-transfers"></a>
## Neler taşınır?

| Dosya | İçinde ne var? | TusAnkim'de ne olur? |
| --- | --- | --- |
| `.apkg` (deste paketi) | Bir veya birkaç deste: notlar, kartlar, not türleri (alanlar, şablonlar, CSS), medya; isteğe bağlı olarak çalışma ilerlemesi, tekrar geçmişi ve deste ayarları | Mevcut koleksiyonuna **eklenir**. Aynı notlar bulunursa seçtiğin kurala göre güncellenir. |
| `.colpkg` (koleksiyon paketi) | Koleksiyonun tamamı, çalışma geçmişiyle | Mevcut kartlarının, destelerinin ve geçmişinin **yerine geçer**. Önce güvenlik yedeği alınır. |
| `.csv`, `.tsv`, `.txt` | Metin satırları; Anki'nin `#` ile başlayan başlık satırları desteklenir | Seçtiğin not türü ve desteye notlar olarak eklenir veya mevcut notları günceller. |

`.zip` uzantılı bir deste paketi de dosya seçiciden veya web sürümünde sürükleyip bırakarak
açılabilir; uygulama onu `.apkg` gibi okur.

<a id="move-whole-collection"></a>
## Anki'deki koleksiyonunun tamamını taşımak

TusAnkim'e yeni başlıyorsan ve Anki'deki her şeyi getirmek istiyorsan:

1. Anki'de **Dışa aktar** penceresini aç, biçim olarak koleksiyon paketini (`.colpkg`) seç ve
   medyayı dahil etme seçeneğini (**Include media**) açık bırak.
2. Dosyayı iPhone'una aktar: AirDrop, iCloud Drive veya bilgisayardan **Dosyalar** uygulamasına
   kopyalama işini görür.
3. **Dosyalar**'da dosyaya dokun ve paylaşım menüsünden TusAnkim'i seç. Ya da TusAnkim'de
   **Desteler › ⋮ › İçe aktar › Dosya seç** yolunu izle.
4. **Koleksiyon değiştirilsin mi?** sorusunu oku. Onaylarsan TusAnkim önce mevcut
   koleksiyonunun bir güvenlik yedeğini alır, sonra paketi yükler.
5. Bitince **İçe aktarma günlüğü** kaç kartın, tekrar kaydının ve medya dosyasının geldiğini
   gösterir. **Tamamlandı** ile çık.

Koleksiyon paketi yalnızca kartları, desteleri ve geçmişi değiştirir. Uygulama ayarların,
Kronometre oturumların ve cihazdaki medya dosyaları yerinde kalır.

> **Dikkat:** TusAnkim'de zaten çalıştığın kartlar varsa koleksiyon paketi onları siler. Yalnızca
> bazı desteleri eklemek istiyorsan bir sonraki bölümdeki deste paketini kullan.

<a id="bring-some-decks"></a>
## Yalnızca bazı desteleri getirmek

1. Anki'de desteyi deste paketi (`.apkg`) olarak dışa aktar. Kendi ilerlemeni de getirmek
   istiyorsan çalışma bilgisini dahil etme seçeneğini (**Include scheduling information**) ve
   medyayı açık tut.
2. Dosyayı TusAnkim'de aç. **İçe aktarma seçenekleri** bölümünde:
   - **Çalışma ilerlemesini içe aktar** (varsayılan açık): Kartlar Anki'de kaldıkları yerden devam
     eder. Kapatırsan kartlar yeni olarak başlar; tekrar geçmişi, `marked` ve `leech` etiketleri
     alınmaz.
   - **Deste ayarlarını içe aktar** (varsayılan açık): Paketteki ayar grupları da gelir. Aynısı
     zaten varsa yeniden kullanılır.
   - **Notları güncelle** ve **Not türlerini güncelle**: **Yeniyse** (varsayılan), **Her zaman** veya
     **Asla**. Daha önce içe aktardığın bir paketin yeni sürümünü açtığında notların nasıl
     güncelleneceğini belirler.
3. **İçe aktar** düğmesine dokun. Paketli her içe aktarmadan önce otomatik bir güvenlik yedeği alınır.

Aynı paketi ikinci kez içe aktarmak kartları çoğaltmaz: Notlar benzersiz kimlikleriyle tanınır.
Güncelleme yalnızca not içeriğini ve etiketleri değiştirir; TusAnkim'deki çalışma durumun
korunur.

<a id="shared-decks"></a>
## Başkalarının paylaştığı desteler

İnternetten indirdiğin bir `.apkg` dosyasını da aynı yolla içe aktarırsın. Desteyi hazırlayan
kişinin çalışma geçmişiyle başlamak istemiyorsan **Çalışma ilerlemesini içe aktar** seçeneğini
kapat; kartlar senin için yeni olarak gelir.

Bazı paylaşılan destelerin kart şablonlarında JavaScript kodu bulunur. TusAnkim güvenlik için
kartlardaki kodları çalıştırmaz; bu tür kartlar sade hâlde görünebilir. Bkz.
[Not türleri ve kart şablonları](09-note-types.md).

<a id="back-to-anki"></a>
## TusAnkim'den Anki'ye götürmek

1. **Desteler › ⋮ › Dışa aktar** ekranını aç.
2. Biçimi seç:
   - Bütün desteler seçiliyken **Anki Koleksiyon Paketi (.colpkg)**: koleksiyonun tamamı, çalışma
     geçmişiyle birlikte.
   - Bazı desteler için **Anki Deste Paketi (.apkg)**. İlerlemenin de gitmesini istiyorsan
     **Çalışma programını dahil et** seçeneğini aç; bu seçenek varsayılan olarak **kapalıdır**.
3. **Medyayı dahil et** açık kalsın, **Dışa aktar**'a dokun ve dosyayı paylaşım menüsünden
   kaydet veya gönder.
4. Anki'de dosyayı içe aktar.

TUS Kartları paketi ve filtrelenmiş desteler dışa aktarılmaz; filtrelenmiş destelerdeki kartlar
kendi destelerinde dışa aktarılır. Ayrıntılar: [İçe ve dışa aktarma](14-import-export.md).

<a id="using-both"></a>
## İki uygulamayı aynı anda kullanmak

TusAnkim ile Anki arasında eşitleme olmadığı için aynı kartları iki yerde çalışırsan iki ayrı
geçmiş oluşur ve bunlar birleştirilemez. Bir deste paketini yeniden içe aktarmak not içeriğini
günceller ama TusAnkim'deki çalışma durumunu değiştirmez. Önerimiz:

- Kartlarını **tek bir ana uygulamada** çalış.
- Uygulama değiştirdiğinde koleksiyonun tamamını `.colpkg` olarak taşı.
- Taşımadan önce iki tarafta da bir yedek alın.

<a id="differences"></a>
## Anki'den farklı çalışan yerler

TusAnkim, Anki'nin dosya biçimleriyle ve temel çalışma davranışıyla uyumlu olacak şekilde
geliştirilir, ama her özelliği yoktur. Fark edeceğin başlıca yerler:

| Konu | TusAnkim'de |
| --- | --- |
| Eşitleme (AnkiWeb) | Yok. Taşıma `.colpkg` / `.apkg` dosyasıyla yapılır. |
| Profiller | Tek koleksiyon vardır. |
| Yeni kart günlük sınırı | Yok: istediğin kadar yeni kart çalışabilirsin. Tekrar kartlarının günlük sınırı vardır. Bkz. [Deste seçenekleri](06-deck-options.md#daily-limits). |
| Matematik (MathJax/LaTeX) | MathJax formülleri internet olmadan çizilir; `[latex]` görüntü formülleri çizilmez, kaynak metin korunur. |
| Görüntü örtme (Image Occlusion) | Notlar uygulamanın maske düzenleyicisiyle yapılır ve düzenlenir, Anki'de dönüşleri ve renkleriyle aynı maskelerle açılır; burada renkler kısa bir paletten seçilir, Anki'de verilen her renk korunur. |
| Eklentiler (add-on) | Desteklenmez. |
| Kart şablonlarındaki JavaScript | Güvenlik için çalıştırılmaz. |
| Not türlerini birleştirme | Sunulmaz. Yapısı değişmiş bir not türü ayrı bir kopya olarak eklenir; adının sonuna `(Imported)` gelir. |
| Yedekler | Uygulamanın kendi yedekleridir, Anki'de doğrudan açılmaz. Bir yedeği Anki'ye götürmek için **Yedekler › Paylaş** ile pakete çevir. Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md). |
| İstatistikler | Anki'nin grafiklerinin bir bölümü vardır. Bkz. [İstatistikler](12-statistics.md). |
| Klavye kısayolları | Çalışma ekranının temel tuşları vardır; bazı Anki tuşları yoktur. Bkz. [Çalışma ekranı](05-studying.md). |
| **Koleksiyonu sıfırla** | Ayarlar'daki bu komut Anki'deki gibi tek tek kartları değil, koleksiyonun tamamını siler. Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md#reset-progress). |

Yalnızca TusAnkim'de olanlar: hazır [TUS Kartları paketi](17-tus-card-pack.md),
[Kronometre ve çalışma takvimi](13-stopwatch-and-calendar.md), deste kısayolları ve
`tusankim://` bağlantılarıyla [otomasyon](18-shortcuts-and-automation.md).

<a id="limits"></a>
## Dosya sınırları

- Deste veya koleksiyon paketi: en fazla 400 MB; tek bir medya dosyası en fazla 100 MB.
- Metin dosyası: en fazla 50 MB. Dosya UTF-8 olarak kaydedilmiş olmalıdır; başka bir kodlamayla
  kaydedilen dosyalarda Türkçe harfler bozuk görünür.

Çok büyük paketlerin içe aktarılması birkaç dakika sürebilir; bu sırada uygulamayı açık tut.

## İlgili konular

- [İçe ve dışa aktarma](14-import-export.md)
- [Yedekler ve bakım](15-backups-and-maintenance.md)
- [Sık sorulanlar ve sorun giderme](20-faq.md)
