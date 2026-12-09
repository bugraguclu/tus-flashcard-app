---
id: quick-start
title: Hızlı başlangıç
summary: İlk açılıştan ilk çalışmaya: kart paketini kurma, deste ve kart ekleme, Anki destesi getirme, çalışma.
order: 3
web_path: /yardim/hizli-baslangic
app_help: help?article=quick-start
app_screens:
  - "Desteler sekmesi (ilk açılış) — app/(tabs)/decks.tsx"
  - "İlk açılış kartı — components/decks/DeckListWelcome.tsx"
verified_against: local d6b3cf3 (2026-11-27; içerik denetimi, docs/claims/start-help-claims.md)
---

# Hızlı başlangıç

Bu sayfada ilk çalışmaya kadar izlenebilecek örnek adımlar verilmektedir; ayrıntılar her adımın
sonundaki bağlantıda yer almaktadır.

<a id="first-screen"></a>
## 1. İlk ekran: Desteler

Uygulama ilk açılışta sade bir **Hoş geldin** sayfası göstermektedir. Uygulama simgesinin ve tek
cümlelik tanıtımın altında kart edinmenin üç yolu yer almaktadır: **Hazır TUS kartları**,
**Kendi kartımı yazayım** ve **Anki’den deste getir**. Seçilen yolun ekranı Desteler'in üstünde
açılmakta, en alttaki **Şimdilik geç** ise doğrudan Desteler'e götürmektedir. Bu sayfa yalnızca bir
kez gösterilmektedir.

Sonraki açılışlarda uygulama her zaman **Desteler** ekranıyla açılmaktadır. İlk kart eklenmeden
önce bu ekranda şunlar bulunmaktadır:

- **TUS Kartları** — kilit simgeli ve "9.575 kart · 12 ders · 106 alt deste" yazan hazır paket.
  Paket henüz cihazda değildir; satıra dokunulduğunda tanıtım ekranı açılmaktadır.
- **Varsayılan** — boş bir deste. Başka deste seçilmeden eklenen kartlar bu desteye gitmektedir.
  Başka desteler bulunduğunda boş **Varsayılan** destesi listede gizlenmekte ve
  içine kart eklenince yeniden görünmektedir.

Ekranın altındaki yüzen çubukta **Kartlarım**, **Kronometre**, **İstatistik** ve **Ayarlar**
düğmeleri, ortasında da yeni deste veya kart eklemek için yükseltilmiş **＋ Ekle** düğmesi
bulunmaktadır; sağ üstte **⋮** (Diğer seçenekler) menüsü yer almaktadır. Uzun bir listede aşağı
kaydırıldığında çubuk gizlenmekte, biraz yukarı kaydırıldığında geri gelmektedir.

<a id="get-cards"></a>
## 2. Kart edinme

Aşağıdaki üç yoldan biri veya hepsi kullanılabilmektedir.

<a id="install-tus-pack"></a>
### Hazır TUS paketi

1. Deste listesinde **TUS Kartları** satırına dokunulur.
2. Paketin içeriği incelendikten sonra alttaki ana düğmeye dokunulur. Paket Çalışma Kartları
   planına (tek seferlik 2.000 TL) dahildir; düğmede fiyatla birlikte **Satın al** yazmaktadır.
3. Kurulumun bitmesi beklenir; süre cihaza ve webde indirme koşullarına bağlıdır. Başarı mesajı
   kapatıldığında 11 temel ve klinik alan ile **Deneme ve Soru** grubu alt desteleriyle birlikte
   listede görünmektedir.

Boş bir deste açıldığında çıkan **Bu Deste Henüz Boş** ekranındaki **Hazır TUS kartlarını
ekleyin** düğmesi de paketi kurmaktadır; bu yolla kurulum bittiğinde çalışma ekranı doğrudan
**TUS Kartları** ile açılmaktadır.

iPhone'da paket uygulamayla birlikte gelmekte ve yerel olarak kurulabilmektedir; webde paketin
indirilmesi internet gerektirebilmektedir. Bkz. [TUS Kartları paketi](17-tus-card-pack.md).

<a id="create-own-cards"></a>
### Kişisel kartlar

1. **＋ › Deste oluştur** ile bir deste açılır, örneğin `Farmakoloji`. Alt deste için ad
   `Farmakoloji::Antibiyotikler` biçiminde yazılır.
2. **＋ › Kart ekle** ile düzenleyici açılır. Üstteki **Tür** satırından not türü (örneğin
   **Temel**), **Deste** satırından deste seçilir.
3. **Ön** alanına soru, **Arka** alanına cevap yazılır. 5 şıklı soru için **Tür** anahtarında
   **Çoktan seçmeli** seçilir; soru kökü, A–E şıkları ve doğru şık yazılır. Bkz.
   [5 şıklı soru](08-adding-and-editing.md#multiple-choice).
4. Sağ üstteki kaydet düğmesiyle not kaydedilir. Bu örnekte **Temel** türüyle **Not eklendi · 1
   kart** bildirimi çıkmakta ve sabitlenmemiş alanlar boşalmaktadır; kart sayısı not türüne ve
   alanlara bağlıdır. Düzenleyiciden geri düğmesiyle çıkılabilmektedir; en az bir not eklendikten
   sonra boş formun yeniden kaydedilmesi de eklemeyi bitirmektedir.

Bkz. [Kart ekleme ve düzenleme](08-adding-and-editing.md).

<a id="bring-anki-decks"></a>
### Anki destesi

1. Anki'den dışa aktarılan `.apkg` dosyası iPhone'a aktarılır (AirDrop, iCloud Drive, Dosyalar).
2. **Dosyalar** uygulamasında dosyaya dokunulur ve paylaşım menüsünden TusAnkim seçilir. Bunun
   yerine TusAnkim'de **⋮ › İçe aktar › Dosya seç** yolu da kullanılabilir.
3. Seçenekler kontrol edildikten sonra **İçe aktar** düğmesine dokunulur.

Anki koleksiyonunun tamamı taşınacaksa önce
[Anki ile birlikte kullanma](19-using-with-anki.md#move-whole-collection) bölümü okunmalıdır;
koleksiyon değiştirme işlemi mevcut kartların yerine geçmektedir. Seçenekler ve değiştirilecek
kapsam kontrol edilmelidir; uygulama işlemden önce güvenlik yedeği almakta ve açık onay
istemektedir.

<a id="first-study"></a>
## 3. Çalışma

1. Deste listesinde bir destenin **adına** dokunulur. Çalışma ekranı o deste ve alt desteleriyle
   açılır.
2. Soru okunur ve cevap akılda hatırlanmaya çalışılır.
3. **Cevabı göster** düğmesine dokunulur.
4. Hatırlama düzeyine göre **Tekrar**, **Zor**, **İyi** veya **Kolay** düğmesine dokunulur.
   Yanlışlıkla verilen son cevap geri alınabilmektedir.
5. Mevcut kuyruk tamamlandığında bitiş ekranı görünür; bekleyen bir öğrenme kartı veya günlük
   tekrar sınırı bunun yerine bir bekleme ya da sınır ekranı gösterebilmektedir. **Destelere Dön**
   ile listeye dönülür.

Düğmelerin anlamı [Temel kavramlar](02-key-concepts.md#answer-buttons), ekranın bütün araçları
[Çalışma ekranı](05-studying.md) bölümünde açıklanmaktadır.

> **Anki'den farkı:** Deste adına dokunmak doğrudan çalışmayı başlatmaktadır. Destenin özeti için
> satırın **•••** menüsünden **Genel bakış** seçilmektedir.

<a id="daily-habit"></a>
## 4. Günlük düzen

- Her gün kısa çalışma blokları denenebilir; bu, herkes için en iyi program olduğu anlamına
  gelmemektedir. Tamamlanmayan vadeli tekrarlar sonraki günlerde beklemeye devam etmektedir.
- Yeni kartlarda günlük sınır bulunmamaktadır ve açılacak yeni kart sayısına kullanıcı karar
  vermektedir. Açılan her yeni kart ileride tekrar yükü oluşturduğu için tempo buna göre
  ayarlanmalıdır.
- Günlük hatırlatma için **Ayarlar › Bildirimler** açılır, gerekli bildirim izni verilir ve
  **Hatırlatma saati** seçilir. Bildirimin gelip gelmemesi platform desteğine, vadesi gelen kart
  eşiğine ve sistem koşullarına bağlıdır; her gün teslim edileceği garanti değildir.
  Bkz. [Ayarlar](16-settings.md#notifications).
- İlerleme **İstatistik** ekranından, ders çalışma süresi **Kronometre** ile izlenebilmektedir.
  Bkz. [İstatistikler](12-statistics.md) ve [Kronometre ve çalışma takvimi](13-stopwatch-and-calendar.md).

<a id="protect-your-data"></a>
## 5. Verilerin korunması

Otomatik yedek açıksa değişiklikler ayarlanan aralıkta ve uygun bir çalışma penceresinde yerel
yedeğe alınmaktadır; cihaz kaybına karşı yedeğin cihaz dışında da saklanması gerekmektedir.
Kişisel kartlar **⋮ › Dışa aktar** ile `.colpkg` dosyasına da alınabilmektedir; hazır TUS paketi,
paketin ilerlemesi ve bütün uygulama verileri bu dosyada taşınmamaktadır.
Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md).

## İlgili konular

- [Temel kavramlar](02-key-concepts.md)
- [Desteler](04-decks.md)
- [Çalışma ekranı](05-studying.md)
- [Sık sorulanlar ve sorun giderme](20-faq.md)
