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

Bu sayfa ilk çalışmaya başlamak için örnek adımlar sunar; tamamlanma süresi cihaz ve seçtiğiniz
işlemlere göre değişir. Ayrıntılar için her adımın sonundaki
bağlantıya bakın.

<a id="first-screen"></a>
## 1. İlk ekran: Desteler

Hesap sunucusu tanımlanmış bir derlemede ilk açılışta karşılama/giriş ekranı gelebilir;
**Hesapsız devam et** ile yerel çalışmaya geçebilirsiniz. Sonrasında **Desteler** ekranında,
henüz kişisel kart veya hazır paket kurulu değilse şunları görürsünüz:

- **TUS Kartları** — kilit simgeli, "9.575 kart · 12 ders · 106 alt deste" yazan hazır paket.
  Kartlar henüz koleksiyonunuza kurulmamıştır; iPhone'da paket dosyası uygulamayla gelir.
  Satıra dokunduğunuzda tanıtım ekranı açılır.
- **Hoş geldiniz** kartı — kart edinmenin üç yolu: **TUS paketini aç**, **Kart ekle** ve
  **İçe aktar**. İlk kişisel kartınızı yazdığınızda veya içe aktardığınızda kaybolur; daha önce kapatmak için
  sağ üstteki **×**'e dokunun.
- **Varsayılan** — boş bir deste. Başka deste seçmediğiniz kartlar buraya gider. Başka desteleriniz
  olduğunda boşken listede gizlenir (Anki'deki gibi) ve içine bir kart eklenince yeniden görünür.

Ekranın altındaki yüzen çubukta **Kartlarım**, **Kronometre**, **İstatistik** ve **Ayarlar** düğmeleri, ortasında da
yeni deste veya kart eklemek için yükseltilmiş **＋ Ekle** düğmesi bulunur; sağ üstte **⋮** (Diğer seçenekler) menüsü
vardır. Uzun bir listede aşağı kaydırırken çubuk aşağı çekilir; biraz yukarı kaydırınca geri gelir.

<a id="get-cards"></a>
## 2. Kart edinin

Üç yoldan birini veya hepsini kullanabilirsiniz.

<a id="install-tus-pack"></a>
### Hazır TUS paketini kurun

1. Deste listesinde **TUS Kartları** satırına dokunun.
2. Paketin içeriğine göz atın ve **Kartları ücretsiz aç** düğmesine dokunun.
3. Kurulumun bitmesini bekleyin; süre cihaz ve webde indirme koşullarına bağlıdır. Başarı
   mesajını kapattığınızda 11 temel/klinik alan ile **Deneme ve Soru** grubunu ve alt desteleri görürsünüz.

Boş bir desteyi açtığınızda çıkan **Bu Deste Henüz Boş** ekranındaki **Hazır TUS kartlarını
ekleyin** düğmesi de paketi kurar; kurulum bitince çalışma ekranı doğrudan **TUS Kartları**
ile açılır.

iPhone'da uygulamayla gelen paket yerel kurulabilir; webde paket indirmesi internet gerektirebilir.
Güncel ücretsiz beta ayarında ödeme veya hesap gerekmez. Bkz. [TUS Kartları paketi](17-tus-card-pack.md).

<a id="create-own-cards"></a>
### Kendi kartlarınızı yazın

1. **＋ › Deste oluştur** ile bir deste açın, örneğin `Farmakoloji`. Alt deste için adı
   `Farmakoloji::Antibiyotikler` biçiminde yazın.
2. **＋ › Kart ekle** ile düzenleyiciyi açın. Üstteki **Tür** satırından not türünü (örneğin
   **Temel**), **Deste** satırından desteyi seçin.
3. **Ön** alanına soruyu, **Arka** alanına cevabı yazın.
4. Sağ üstteki kaydet düğmesiyle kaydedin. **Temel** türüyle bu örnekte **Not eklendi · 1 kart**
   bildirimi çıkar; sabitlenmemiş alanlar boşalır. Kart sayısı not türüne ve alanlara bağlıdır.
   Geri düğmesiyle çıkabilirsiniz; en az bir not ekledikten sonra boş kalan formda yeniden
   kaydetmek de eklemeyi bitirir.

Bkz. [Kart ekleme ve düzenleme](08-adding-and-editing.md).

<a id="bring-anki-decks"></a>
### Anki destenizi getirin

1. Anki'den dışa aktardığınız `.apkg` dosyasını iPhone'a aktarın (AirDrop, iCloud Drive, Dosyalar).
2. **Dosyalar** uygulamasında dosyaya dokunun ve paylaşım menüsünden TusAnkiM'i seçin. Ya da
   TusAnkiM'de **⋮ › İçe aktar › Dosya seç** yolunu kullanın.
3. Seçenekleri kontrol edip **İçe aktar** düğmesine dokunun.

Anki'deki koleksiyonunuzun tamamını taşımak istiyorsanız önce
[Anki ile birlikte kullanma](19-using-with-anki.md#move-whole-collection) bölümünü okuyun:
koleksiyon değiştirme işlemi mevcut kartların yerine geçer. Seçenekleri ve değiştirilecek kapsamı
kontrol edin; uygulama işlem öncesi güvenlik yedeği ve açık onay ister.

<a id="first-study"></a>
## 3. Çalışın

1. Deste listesinde bir destenin **adına** dokunun. Çalışma ekranı o deste ve alt desteleriyle
   açılır.
2. Soruyu okuyun ve cevabı aklınızdan söyleyin.
3. **Cevabı göster**'e dokunun.
4. Ne kadar iyi hatırladığınıza göre **Tekrar**, **Zor**, **İyi** veya **Kolay**'a dokunun.
   Yanlışlıkla bastıysanız son cevabı geri alabilirsiniz.
5. Mevcut kuyruk tamamlandığında bitiş ekranı görünür; bekleyen öğrenme kartı veya günlük tekrar
   sınırı farklı bir bekleme/sınır ekranı oluşturabilir. **Destelere Dön** ile listeye dönün.

Düğmelerin anlamı için [Temel kavramlar](02-key-concepts.md#answer-buttons), ekranın bütün
araçları için [Çalışma ekranı](05-studying.md) bölümüne bakın.

> **Anki'den farkı:** Deste adına dokunmak doğrudan çalışmayı başlatır. Destenin özetini görmek
> için satırın **•••** menüsünden **Genel bakış**'ı seçin.

<a id="daily-habit"></a>
## 4. Her gün biraz

- Her gün kısa çalışma blokları deneyebilirsiniz; bu evrensel en iyi program iddiası değildir.
  Tamamlanmayan vadesi gelmiş tekrarlar sonraki günlerde beklemeye devam eder.
- Yeni kartlarda günlük sınır yoktur; kaç yeni kart açacağınıza siz karar verirsiniz. Yeni kartlar
  ileride tekrar yükü oluşturabilir; hızınızı buna göre ayarlayın.
- Günlük hatırlatma için **Ayarlar › Bildirimler**'i açın, gerekli bildirim iznini verin ve
  **Hatırlatma saati**'ni seçin. Desteklenen platform, vadesi gelen kart eşiği ve sistem koşulları
  bildirimin oluşmasını etkiler; her gün kesin teslim garantisi yoktur.
  Bkz. [Ayarlar](16-settings.md#notifications).
- İlerlemenizi **İstatistik** ekranından, ders çalışma sürenizi **Kronometre** ile izleyebilirsiniz.
  Bkz. [İstatistikler](12-statistics.md) ve [Kronometre ve çalışma takvimi](13-stopwatch-and-calendar.md).

<a id="protect-your-data"></a>
## 5. Verilerinizi koruyun

Otomatik yedek açıksa, değişiklikler ayarlanan aralık ve uygun çalışma penceresinde yerel yedeğe
alınır. Cihaz kaybına karşı yedeği cihaz dışında saklayın. **⋮ › Dışa aktar** ile kişisel kartları
`.colpkg` dosyasına da alabilirsiniz; hazır TUS paketi, onun ilerlemesi ve bütün uygulama verileri
bu dosyada taşınmaz. Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md).

## İlgili konular

- [Temel kavramlar](02-key-concepts.md)
- [Desteler](04-decks.md)
- [Çalışma ekranı](05-studying.md)
- [Sık sorulanlar ve sorun giderme](20-faq.md)
