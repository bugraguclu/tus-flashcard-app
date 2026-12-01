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

Bu sayfa ilk çalışmaya başlamak için örnek adımlar sunar; tamamlanma süresi cihaz ve seçtiğin
işlemlere göre değişir. Ayrıntılar için her adımın sonundaki
bağlantıya bak.

<a id="first-screen"></a>
## 1. İlk ekran: Desteler

İlk açılışta uygulama sade bir **Hoş geldin** sayfasıyla açılır. Uygulamanın simgesinin ve tek
cümlelik tanıtımın altında kart edinmenin üç yolu durur: **Hazır TUS kartları**, **Kendi kartımı yazayım** ve **Anki’den deste getir**. Birini
seçtiğinde o ekran Desteler'in üstünde açılır; en alttaki **Şimdilik geç** seni doğrudan Desteler'e götürür. Sayfa bir kez gösterilir.

Ardından uygulama her zaman **Desteler** ekranıyla açılır. İlk kartından önce orada şunları görürsün:

- **TUS Kartları** — kilit simgeli, "9.575 kart · 12 ders · 106 alt deste" yazan hazır paket.
  Henüz cihazında değildir; dokunduğunda tanıtım ekranı açılır.
- **Varsayılan** — boş bir deste. Başka deste seçmediğin kartlar buraya gider. Başka destelerin
  olduğunda boşken listede gizlenir (Anki'deki gibi) ve içine bir kart eklenince yeniden görünür.

Ekranın altındaki yüzen çubukta **Kartlarım**, **Kronometre**, **İstatistik** ve **Ayarlar** düğmeleri, ortasında da
yeni deste veya kart eklemek için yükseltilmiş **＋ Ekle** düğmesi bulunur; sağ üstte **⋮** (Diğer seçenekler) menüsü
vardır. Uzun bir listede aşağı kaydırırken çubuk aşağı çekilir; biraz yukarı kaydırınca geri gelir.

<a id="get-cards"></a>
## 2. Kart edin

Üç yoldan birini veya hepsini kullanabilirsin.

<a id="install-tus-pack"></a>
### Hazır TUS paketini kur

1. Deste listesinde **TUS Kartları** satırına dokun.
2. Paketin içeriğine göz at ve **Kartları ücretsiz aç** düğmesine dokun.
3. Kurulumun bitmesini bekle; süre cihaz ve webde indirme koşullarına bağlıdır. Başarı
   mesajını kapattığında 11 temel/klinik alan ile **Deneme ve Soru** grubunu ve alt desteleri görürsün.

Boş bir desteyi açtığında çıkan **Bu Deste Henüz Boş** ekranındaki **Hazır TUS kartlarını
ekle** düğmesi de paketi kurar; kurulum bitince çalışma ekranı doğrudan **TUS Kartları**
ile açılır.

iPhone'da uygulamayla gelen paket yerel kurulabilir; webde paket indirmesi internet gerektirebilir.
Güncel ücretsiz beta ayarında ödeme veya hesap gerekmez. Bkz. [TUS Kartları paketi](17-tus-card-pack.md).

<a id="create-own-cards"></a>
### Kendi kartlarını yaz

1. **＋ › Deste oluştur** ile bir deste aç, örneğin `Farmakoloji`. Alt deste için adı
   `Farmakoloji::Antibiyotikler` biçiminde yaz.
2. **＋ › Kart ekle** ile düzenleyiciyi aç. Üstteki **Tür** satırından not türünü (örneğin
   **Temel**), **Deste** satırından desteyi seç.
3. **Ön** alanına soruyu, **Arka** alanına cevabı yaz.
4. Sağ üstteki kaydet düğmesiyle kaydet. **Temel** türüyle bu örnekte **Not eklendi · 1 kart**
   bildirimi çıkar; sabitlenmemiş alanlar boşalır. Kart sayısı not türüne ve alanlara bağlıdır.
   Geri düğmesiyle çıkabilirsin; en az bir not ekledikten sonra boş kalan formda yeniden
   kaydetmek de eklemeyi bitirir.

Bkz. [Kart ekleme ve düzenleme](08-adding-and-editing.md).

<a id="bring-anki-decks"></a>
### Anki desteni getir

1. Anki'den dışa aktardığın `.apkg` dosyasını iPhone'a aktar (AirDrop, iCloud Drive, Dosyalar).
2. **Dosyalar** uygulamasında dosyaya dokun ve paylaşım menüsünden TusAnkim'i seç. Ya da
   TusAnkim'de **⋮ › İçe aktar › Dosya seç** yolunu kullan.
3. Seçenekleri kontrol edip **İçe aktar** düğmesine dokun.

Anki'deki koleksiyonunun tamamını taşımak istiyorsan önce
[Anki ile birlikte kullanma](19-using-with-anki.md#move-whole-collection) bölümünü oku:
koleksiyon değiştirme işlemi mevcut kartların yerine geçer. Seçenekleri ve değiştirilecek kapsamı
kontrol et; uygulama işlem öncesi güvenlik yedeği ve açık onay ister.

<a id="first-study"></a>
## 3. Çalış

1. Deste listesinde bir destenin **adına** dokun. Çalışma ekranı o deste ve alt desteleriyle
   açılır.
2. Soruyu oku ve cevabı aklından söyle.
3. **Cevabı göster**'e dokun.
4. Ne kadar iyi hatırladığına göre **Tekrar**, **Zor**, **İyi** veya **Kolay**'a dokun.
   Yanlışlıkla bastıysan son cevabı geri alabilirsin.
5. Mevcut kuyruk tamamlandığında bitiş ekranı görünür; bekleyen öğrenme kartı veya günlük tekrar
   sınırı farklı bir bekleme/sınır ekranı oluşturabilir. **Destelere Dön** ile listeye dön.

Düğmelerin anlamı için [Temel kavramlar](02-key-concepts.md#answer-buttons), ekranın bütün
araçları için [Çalışma ekranı](05-studying.md) bölümüne bak.

> **Anki'den farkı:** Deste adına dokunmak doğrudan çalışmayı başlatır. Destenin özetini görmek
> için satırın **•••** menüsünden **Genel bakış**'ı seç.

<a id="daily-habit"></a>
## 4. Her gün biraz

- Her gün kısa çalışma blokları deneyebilirsin; bu evrensel en iyi program iddiası değildir.
  Tamamlanmayan vadesi gelmiş tekrarlar sonraki günlerde beklemeye devam eder.
- Yeni kartlarda günlük sınır yoktur; kaç yeni kart açacağına sen karar verirsin. Yeni kartlar
  ileride tekrar yükü oluşturabilir; hızını buna göre ayarla.
- Günlük hatırlatma için **Ayarlar › Bildirimler**'i aç, gerekli bildirim iznini ver ve
  **Hatırlatma saati**'ni seç. Desteklenen platform, vadesi gelen kart eşiği ve sistem koşulları
  bildirimin oluşmasını etkiler; her gün kesin teslim garantisi yoktur.
  Bkz. [Ayarlar](16-settings.md#notifications).
- İlerlemeni **İstatistik** ekranından, ders çalışma süreni **Kronometre** ile izleyebilirsin.
  Bkz. [İstatistikler](12-statistics.md) ve [Kronometre ve çalışma takvimi](13-stopwatch-and-calendar.md).

<a id="protect-your-data"></a>
## 5. Verilerini koru

Otomatik yedek açıksa, değişiklikler ayarlanan aralık ve uygun çalışma penceresinde yerel yedeğe
alınır. Cihaz kaybına karşı yedeği cihaz dışında sakla. **⋮ › Dışa aktar** ile kişisel kartları
`.colpkg` dosyasına da alabilirsin; hazır TUS paketi, onun ilerlemesi ve bütün uygulama verileri
bu dosyada taşınmaz. Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md).

## İlgili konular

- [Temel kavramlar](02-key-concepts.md)
- [Desteler](04-decks.md)
- [Çalışma ekranı](05-studying.md)
- [Sık sorulanlar ve sorun giderme](20-faq.md)
