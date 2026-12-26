---
id: editing
title: Kart ekleme ve düzenleme
summary: Not ekleme ekranı, alanlar, biçimlendirme, boşluk doldurma, resim, ses, çizim, etiketler ve kaydetme.
order: 8
web_path: /yardim/kart-ekleme
app_help: help?article=editing
app_screens:
  - "Not ekle / Kartı düzenle — app/editor.tsx"
  - "Biçimlendirme araç çubuğu — components/editor/EditorFormattingToolbar.tsx"
  - "••• menüsü — components/editor/EditorOverflowMenu.tsx"
  - "Önizleme — components/editor/EditorPreviewModal.tsx"
  - "Ek ekle — components/MediaAttachButton.tsx"
  - "Ses kaydet — components/AudioRecordModal.tsx"
  - "Fotoğrafı düzenle — components/photo-editor/PhotoEditorModal.tsx"
  - "Çizim — components/drawing/DrawingPadModal.tsx"
  - "Etiketler — components/TagPickerModal.tsx"
verified_against: claude/zen-tu-bbdc99 (2026-11-08)
---

# Kart ekleme ve düzenleme

Kartlar **Not ekle** ekranında yazılmaktadır. Bu ekranda bir not yazılmakta, uygulama da seçilen not
türüne göre nottan bir veya daha fazla kart üretmektedir (bkz.
[Temel kavramlar](02-key-concepts.md#notes-and-cards)). Var olan bir not düzenlenirken aynı ekran
**Kartı düzenle** adıyla açılmaktadır.

<a id="open-editor"></a>
## Ekranı açmak
<!-- Uygulamada: ••• menüsü › Yardım satırı (yeni, components/editor/EditorOverflowMenu.tsx:111 sonrası) bilgi sayfasının "Daha fazla bilgi" bağlantısı → bu bölüm -->

Yeni not eklemek için şu yollar kullanılmaktadır:

- **Desteler** sekmesinde alt çubuğun ortasındaki **＋** düğmesi › **Kart ekle**.
- Bir destenin **•••** düğmesi › **Kart ekle**; not doğrudan o desteye gider.
- **Kartlarım** ekranında **＋ Yeni not** (veya **＋ Yeni kart**) düğmesi.
- Çalışma sırasında üstteki **⋮** düğmesi veya **Araçlar** › **Not ekle**.

Var olan bir not **Kartlarım**'da satırın kalem düğmesiyle veya çalışma sırasında **⋮** › **Notu
düzenle** ile düzenlenmektedir.

Ekran tam ekran açılmakta, sol üstteki geri okuyla kapatılmaktadır. Kaydedilmemiş bir değişiklik
varsa **Değişiklikler atılsın mı?** sorusu gelmektedir; boş bir yeni notta bu soru sorulmamaktadır.

Not yazılırken başka bir uygulamaya geçilebilmektedir. iPhone bu sırada TusAnkim'i kapatsa da yarım
kalan not saklanmakta ve **Not ekle** yeniden açıldığında **Yarım kalan not geri getirildi**
bildirimiyle alanlara dönmektedir. Düzenlenen bir notun yarım kalan hali de aynı kart açıldığında
geri gelmektedir; not bu arada başka bir yerde değiştiyse yeni hali korunmaktadır.

<a id="note-type-and-deck"></a>
## Not türü ve deste

Ekranın en üstünde iki satır bulunmaktadır:

- **Tür:** Yeni notta bu satır iki parçalı bir anahtardır: **Çoktan seçmeli** 5 şıklı soru,
  ikinci parça ise kullanılan diğer tür (ilk açılışta **Temel**) içindir; soru tipi tek dokunuşla
  değişir. İkinci parçadaki ok, **Boşluklu** gibi diğer türlerin listesini anahtarın altında açar.
  Listenin altındaki **Not türlerini yönet…** [Not türleri](09-note-types.md#note-types-list)
  ekranını açar. Tür değiştirildiğinde önceki türde yazılanlar silinmez; türe geri dönüldüğünde
  alanlarda durur. Yeni not, **Ayarlar › Genel › Düzenleme › Yeni kartların soru tipi** ayarında
  seçilen tarafla (**Klasik kart** veya **5 şıklı soru**) açılır; bu ayar ilk açılışta da
  sorulmaktadır. Klasik tarafta uygulama her deste için en son kullanılan türü (**Temel**,
  **Boşluklu** gibi) hatırlar.
- **Deste:** Kartların gideceği deste. Dokunulduğunda deste ağacı açılır; ağaçta arama yapılabilir
  veya **＋** ile yeni bir deste oluşturulup hemen seçilebilir. Filtrelenmiş desteler ve TUS
  Kartları desteleri listede yer almaz.

Ekran bir destenin menüsünden açıldıysa o desteyle açılmaktadır. Diğer durumlarda **Ayarlar › Genel
› Düzenleme › Yeni kartların destesi** ayarına göre çalışılan deste (**Geçerli deste**) veya
`Varsayılan` adlı deste (**Varsayılan**) kullanılmaktadır.

Bir not düzenlenirken türü değiştirilememektedir; bunun için
[Not türünü değiştirme](09-note-types.md#change-note-type) bölümüne bakılmalıdır. Düzenleme sırasında
deste değiştirilirse **yalnızca açılan kart** taşınmakta, aynı notun diğer kartları kendi
destelerinde kalmaktadır.

<a id="fields"></a>
## Alanlar

Not türünün her alanı için bir kutu bulunmaktadır; **Temel** türde bu kutular **Ön** ve
**Arka**'dır. Kutu yazdıkça büyümekte, uzun bir alan belli bir boydan sonra kendi içinde
kaymaktadır. Sayfa, alan başlıklarının veya alanların arasındaki boşluğun üzerinden sürüklenerek
kaydırılmaktadır. Alan adının yanındaki 📌 [sabitleme](#sticky-fields), 📎 ise [ek ekleme](#images)
düğmesidir.

Kayıt için en az bir kart üretecek kadar alanın doldurulması gerekmektedir. Hangi alanın hangi kartı
ürettiği türe bağlıdır; örneğin **Temel (seçimli ters kart)** türünde ters kart yalnızca **Tersini
Ekle** alanına bir değer yazıldığında (örneğin `e`) oluşmaktadır. Ayrıntı:
[Hazır not türleri](09-note-types.md#stock-types).

Yeni bir notun ilk alanı boş bırakılamamaktadır. Kayıt eksik bir alan yüzünden yapılamadığında uyarı
kapandıktan sonra imleç o alana gitmektedir.

Yazarken klavyenin üstündeki **Sonraki** düğmesi imleci bir sonraki alana geçirmekte, **Kapat**
klavyeyi kapatmaktadır.

<a id="formatting"></a>
## Biçimlendirme

Alttaki araç çubuğunun üç sekmesi bulunmaktadır:

- **Giriş:** **Geri al** ve **Yinele**, kalın, italik, altı/üstü çizili, alt ve üst simge, yazı
  tipi ve boyutu, renk, büyük/küçük harf, biçimlendirmeyi temizleme ve hizalama.
- **Stiller:** Normal metin, üç başlık düzeyi, alıntı, kod bloğu, listeler, girinti ve satır
  aralığı.
- **Ekle:** [Görsel veya dosya](#images), tablo, bağlantı, bilgi kutusu, yatay çizgi, MathJax,
  **HTML kaynağı** ve kullanıcının tanımladığı düğmeler. **＋** ile seçili metni istenen HTML ile saran bir düğme oluşturulmaktadır;
  hazır şablonlar ve **Yardım** bu penceredeki seçeneklerdir. Tanımlanan düğme basılı tutularak
  düzenlenmekte veya silinmektedir.

Metin seçiliyken bağlantı düğmesi seçili metni bağlantıya dönüştürmekte, bilgi kutusu ve tablo ise
metni içine almaktadır. Vurgu ve bilgi kutusu renkleri açık ve koyu temada okunaklı kalmaktadır;
vurgu, renk penceresindeki **Yok** ile kaldırılmaktadır.

Klavye açıkken sekmelerin sağında **Kapat** görünmekte ve yazılan satır klavyenin üstünde
kalmaktadır. Kartta yalnızca `https://` ile başlayan
bağlantılar açılmaktadır. **HTML kaynağı** en son dokunulan alanın kaynağını açmakta ve yazılan
kaynak olduğu gibi saklanmaktadır. Alanda görünen ◈ işareti, düzenleyicinin gösteremediği ama
koruduğu bir öğeyi (örneğin içe aktarılmış bir betik veya SVG) belirtmektedir.

Donanım klavyesinde Cmd (veya Ctrl) ile şu kısayollar kullanılmaktadır:

- B kalın, I italik, U altı çizili.
- Z geri al, Shift+Z yinele.
- Shift+7 ve Shift+8 listeler, L/E/R/J hizalama, Alt+1…3 başlıklar.
- Shift+F3 büyük/küçük harf değiştirme.

> **Formüller:** MathJax düğmesi `\( … \)` (satır içi) veya `\[ … \]` (ayrı satır) eklemektedir.
> Kartta formüller internet olmadan MathJax ile çizilmekte ve kartın yazı rengini almaktadır; kimya
> için `\ce{…}` kullanılabilmektedir. Hatalı bir formül kaynak metniyle görünmektedir. `[latex]`
> görüntü formülleri desteklenmemektedir.
>
> **Anki'den farkı:** Görüntü örtme (Image Occlusion) notu için Görüntü Örtme türü seçilip resmin
> üzerine maske çizilmektedir; renkler renk seçici yerine kısa bir paletten seçilmektedir.
> Alanlardaki ve şablonlardaki betikler (JavaScript), SVG, MathML ve form öğeleri kartta
> çalıştırılmamakta ve gösterilmemektedir. Kısayollar Anki'nin değil, kelime işlemcilerin düzenini
> izlemektedir ve boşluk ekleme kısayolu bulunmamaktadır.

<a id="cloze"></a>
## Boşluk doldurma (cloze)
<!-- Uygulamada: Boşluklu türde Metin alanı başlığının yanındaki ⓘ (yeni, app/editor.tsx:1213-1234) bilgi sayfasının "Daha fazla bilgi" bağlantısı → bu bölüm -->

Boşluk doldurma kartında metnin bir parçası gizlenmekte ve bu parçanın hatırlanması
beklenmektedir.

1. **Tür:** satırından **Boşluklu** seçilir.
2. **Metin** alanına cümle yazılır ve gizlenecek kısım seçilir.
3. **Giriş** sekmesinin başındaki **[…]** düğmesine dokunulur; seçim `{{c1::…}}` olur.
4. Bir sonraki dokunuş `c2`, ardından `c3` verir ve her numara ayrı bir kart üretir. Aynı numarayı
   yeniden kullanmak için düğme basılı tutulur; aynı numaralı boşluklar aynı kartta birlikte
   gizlenir.

Boşluk elle de yazılabilmektedir: `{{c1::atropin::antikolinerjik}}` yazıldığında soru yüzünde gizli
kısmın yerinde `[antikolinerjik]` ipucu görünmektedir. **Arka Ek** alanı cevap yüzünde gösterilen
ek bilgi içindir. **[…]** düğmesi yalnızca boşluk doldurma türlerinde ve araç çubuğu açıkken
görünmektedir. Hiç boşluk eklenmeden kaydedildiğinde **Boşluk bulunamadı** uyarısı gelmekte, onay
verilirse not tek kartla kaydedilmektedir.

<a id="multiple-choice"></a>
## 5 şıklı soru (çoktan seçmeli)

Çoktan seçmeli not, TUS'taki gibi bir soru kökü ve A–E şıklarından oluşan tek bir kart
üretmektedir.

1. **Tür** anahtarında **Çoktan seçmeli** seçilir.
2. **Soru** alanına soru kökü, **A**–**E** alanlarına şıklar yazılır. En az iki şıkkın dolu olması
   gerekmektedir; boş bırakılan şıklar kartta gösterilmemektedir.
3. **Doğru şık** satırında doğru cevabın harfi seçilir.
4. İsteğe bağlı **Açıklama** alanı cevap yüzünde doğru şıkkın altında gösterilmektedir.

Soru, şıklarıyla birlikte tek parça kopyalandıysa **Soru** alanına yapıştırılması yeterlidir. Şık
alanları boşken metinde A), B), C)… biçiminde en az üç şık bulunursa araç çubuğunun üstünde
**Şıklara dağıt** düğmesi görünmekte; dokunulduğunda her şık kendi alanına, metinde yazıyorsa doğru cevap ve açıklama
da yerlerine geçmektedir. **Geri al**, alanlarda başka bir şey değişmeden önce metni eski haline
getirmektedir.

En az iki şık yazılmadan, doğru şık seçilmeden veya boş bir şık doğru olarak işaretlenerek
kaydedilmek istendiğinde uygulama bir uyarı göstermekte ve notu kaydetmemektedir.

Çalışma sırasında bir şıkka dokunulduğunda doğru şık yeşil, yanlış seçilen şık kırmızı
işaretlenmektedir. **Cevabı göster**'den sonra doğru şık ve açıklama görünmekte, kart diğer kartlar
gibi cevap düğmeleriyle değerlendirilmektedir. **Ayarlar › Yeni çalışma ekranı › Çoktan seçmeli
kartları otomatik değerlendir** açıkken dört düğmenin yerine tek bir **Devam** düğmesi gelmekte;
ilk seçilen şık doğruysa kart **İyi**, yanlışsa ya da hiç şık seçilmediyse **Tekrar** sayılmaktadır
(bkz. [Ayarlar](16-settings.md#new-study-screen)).

Çoktan seçmeli kartlar ve klasik kartlar aynı destede birlikte çalışılabilmektedir. Not türü
yalnızca Anki şablon söz dizimi, HTML ve CSS ile yazıldığı için dışa aktarılan desteler Anki'de de
aynı biçimde açılmaktadır.

<a id="images"></a>
## Resim, video ve dosya ekleme

Alan adının yanındaki 📎 **Ek ekle** sayfasını açmaktadır. Araç çubuğunun **Ekle** sekmesindeki
**Görsel veya dosya ekle** düğmesi aynı sayfayı son dokunulan alan için açmaktadır. Ek o alanda imlecin bulunduğu yere
girmekte, klavye açılmamaktadır; yazmaya devam etmek için alana dokunulmaktadır.

- **Galeriden fotoğraf seç** / **Fotoğraf çek:** Galeri Fotoğraflar'ı izin istemeden açmaktadır.
  Galeriden tek seferde en çok 10 fotoğraf seçilebilmekte, fotoğraflar seçim sırasıyla eklenmektedir.
  Ardından **Olduğu gibi ekle** (tam çözünürlük) veya **Kırp ve düzenle**
  ([Fotoğrafı düzenleme](#photo-editor)) seçilmektedir.
- **Boş tuvale çiz:** [Çizim sayfası](#drawing-page) açılmaktadır.
- **Ses kaydet:** Bkz. [Ses kaydı](#audio-recording).
- **Ses klibi ekle:** Dosyalar'dan bir veya birden çok ses dosyası seçilmektedir; her biri alanda
  bir oynatıcı olarak yer almaktadır.
- **Video klibi ekle:** iPhone'da Fotoğraflar izin istenmeden açılmaktadır. Dosyalar'daki bir
  video **Dosya ekle** ile eklenmektedir. Video kartın içinde oynamakta, tam ekran için oynatıcının
  düğmesi kullanılmaktadır.
- **Dosya ekle:** Bir veya birden çok dosya seçilmektedir. Resim, ses ve video dosyaları kartta
  resim, oynatıcı ve video olarak görünmekte; PDF, Word, Excel gibi diğer dosyalar bağlantı olarak
  eklenmektedir. Kartta bağlantıya dokunulduğunda dosya açılmakta, **Paylaş** ile dosya başka bir
  uygulamada açılabilmekte veya Dosyalar'a kaydedilebilmektedir.

Uygulama izin isterse kamera veya mikrofon izni **Ayarları Aç** ile iPhone ayarlarından
verilmektedir.

**Yapıştırma:** Panodaki bir resim alana yapıştırılabilmekte ve koleksiyona JPEG olarak, **Ayarlar ›
Genel › Düzenleme › Pano görsellerini PNG olarak yapıştır** açıksa PNG olarak kaydedilmektedir. Resim
yapıştırılıp hemen kaydedildiğinde kayıt, resmin alana girmesini beklemektedir. Word gibi bir
uygulamadan kopyalanan yazı, resim olarak değil yazı olarak gelmektedir. Bilgisayarda tarayıcıyla
çalışırken bir resim dosyası alana sürüklenip bırakılabilmektedir. Bir web sayfasından metinle
birlikte kopyalanan resimler indirilmemekte ve boş görünmektedir; bu durumda resmin önce kaydedilip
sonra eklenmesi gerekmektedir. Eklenemeyen bir resim için **Görsel eklenemedi** uyarısı gelmektedir.

**Eklenen görseli değiştirme:** Alandaki bir görsele dokunulduğunda görsel çerçevelenmekte ve
köşesinde **•••** düğmesi görünmektedir. Açılan **Görsel** sayfasında şunlar bulunmaktadır:

- **Karttaki genişliği:** **Küçük**, **Orta** ve **Büyük** görseli kart genişliğinin yaklaşık üçte
  biri, yarısı ve dörtte üçü kadar göstermekte, **Özgün** kendi boyutuna döndürmektedir.
- **Kırp ve düzenle:** Görseli [Fotoğrafı düzenleme](#photo-editor) ekranında açmakta, sonucu aynı
  yere koymaktadır. Hareketli GIF'lerde ve SVG çizimlerinde bu satır yer almamaktadır.
- **Görseli kaldır:** Görseli alandan çıkarmaktadır.

Bu değişikliklerin her biri **Geri al** ile tek adımda geri alınmaktadır.

<a id="audio-recording"></a>
## Ses kaydı

1. 📎 › **Ses kaydet** seçilir ve kırmızı düğmeye basılır.
2. Kayıt sırasında süre ve ses düzeyi ekranda görünür. **Duraklat** ile ara verilir, **Devam** ile
   sürdürülür.
3. Kırmızı kareye dokunularak kayıt bitirilir. Kayıt ▶ ile dinlenir ve gerekirse **Yeniden** ile
   tekrarlanır.
4. **Ekle** kaydı alana ekler. Kayıt sürerken **Ekle**'ye dokunmak kaydı bitirip hemen ekler.

Kayıt varken **Vazgeç**'e veya pencerenin dışına dokunulduğunda kaydın silinip silinmeyeceği
sorulmaktadır. Uygulamadan çıkıldığında kayıt duraklatılmakta, dönüldüğünde **Devam** ile
sürdürülebilmektedir. Alandaki oynatıcının yanındaki hız düğmesi yalnızca dinleme sırasında
kullanılmakta, notla birlikte kaydedilmemektedir. Sesin çalışma sırasında nasıl çaldığı
[Çalışma ekranı](05-studying.md#audio-and-tts) bölümünde anlatılmaktadır.

<a id="photo-editor"></a>
## Fotoğrafı düzenleme
<!-- Uygulamada: Fotoğrafı düzenle başlığının yanındaki ⓘ (yeni, components/photo-editor/PhotoEditorModal.tsx, başlık) bilgi sayfasının "Daha fazla bilgi" bağlantısı → bu bölüm -->

**Kırp ve düzenle** fotoğrafı [çizim sayfasına](#drawing-page) benzer bir ekranda açmaktadır. Üst
çubukta **Vazgeç**, her adımı geri alan ve yineleyen ↶ ↷, orijinal fotoğrafa dönen saat düğmesi ve
**Ekle**; altta ise üç sekme bulunmaktadır. Fotoğraf **Kırp** sekmesinde açılmakta ve kırpılmadığı
sürece sekmeden sekmeye aynı yerde, aynı boyutta kalmaktadır.

- **Kırp:** Çerçeve bir köşesinden veya kenarından sürüklenerek boyutlandırılmakta, içinden
  sürüklenerek taşınmaktadır; kesilecek kısım karartılmaktadır. Çerçevenin biçimi **Serbest**,
  **Orijinal**, **Kare**, **4:3**, **3:4**, **16:9** veya **9:16** ile sabitlenebilmektedir. **Sola
  döndür** ve **Sağa döndür** fotoğrafı çeyrek tur çevirmekte, **Yansıt** soldan sağa aynalamakta,
  **Sıfırla** ise fotoğrafın tamamını dik hâliyle geri getirmektedir.
- **Ayarla:** **Filtreler**'de hazır görünümler bulunmaktadır: **Orijinal**, **Canlı**,
  **Belge** (fotoğrafı çekilmiş bir sayfanın zeminini beyaza, yazısını siyaha çevirmektedir), **Siyah-beyaz**, **Sıcak**
  ve **Soğuk**. **Parlaklık**, **Kontrast**, **Doygunluk** ve **Sıcaklık**'ın her birinin bir
  kaydırıcısı bulunmaktadır; yanındaki sayıya dokunulduğunda değer 0'a dönmekte ve değiştirilen
  kaydırıcının üstünde bir nokta görünmektedir. Ayarsız hâli görmek için fotoğrafa basılı
  tutulmaktadır.
- **Çiz:** Çizim sayfasının **Kalem**, **Fosforlu**, **Silgi** ve **Metin** araçları ile **Diğer**'de
  **Ok**, **Dikdörtgen**, **Elips** ve bir yeri dolu kutuyla kapatan **Ört** bulunmaktadır. Bir
  metin **Kenarlı**, renkli plaka üzerinde **Etiket** ya da **Düz** olabilmektedir. Metin dokunularak
  değiştirilmekte, sürüklenerek taşınmakta ve köşesindeki 🗑 ile silinmektedir.

Sekmeler istenen sırayla kullanılabilmekte ve yeniden açılabilmektedir: kırpma sonradan
genişletilebilmekte, çizimler fotoğrafla birlikte taşınmakta ve dönmektedir. Kırpmanın dışında kalan
çizimler eklenen görsele girmemektedir. Saat düğmesiyle orijinal fotoğrafa dönüş de geri
alınabilmektedir. **Ekle** fotoğrafı alana eklemektedir: hiç değiştirilmemiş bir fotoğraf seçildiği
gibi, tam çözünürlükte, düzenlenmiş fotoğraf ise uzun kenarı en çok 2000 piksel olacak şekilde
eklenmektedir. **Vazgeç** değişiklikleri atmadan önce onay istemektedir.

<a id="drawing-page"></a>
## Boş tuvale çizim

📎 › **Boş tuvale çiz** çizim sayfasını doğrudan, son çizimdeki kağıtla açmaktadır. Çizim parmakla
yapılmakta, alttaki çubukta **Kalem**, yarı saydam **Fosforlu**, dokunduğu yeri silen **Silgi**,
**Metin** ve **Diğer** araçları bulunmaktadır. Araçların altında renkler ve üç boy yer almakta, her
araç kendi renk ve boyunu hatırlamaktadır. Sayfanın üstündeki ↶ ve ↷ geri almakta ve yinelemekte,
🗑 ise onay istedikten sonra sayfayı temizlemektedir (bu işlem de geri alınabilir).

**Metin** seçiliyken sayfaya dokunulur, metin yazılır ve **Ekle** düğmesine dokunulur. Metin
sürüklenerek taşınmakta, dokunularak değiştirilmekte; seçili metnin rengi ve boyu alttan
değiştirilmekte ve köşesindeki 🗑 ile silinmektedir. **Diğer**'de **Ok**, **Dikdörtgen**, **Elips**,
bir yeri dolu kutuyla kapatan **Ört** ve galeriden **Görsel ekle** bulunmaktadır. Şekiller sayfada
sürüklenerek çizilmektedir. Eklenen görsel sürüklenerek taşınmakta, alttaki üç boyla büyütülüp
küçültülmekte ve köşesindeki 🗑 ile silinmektedir; silgi görselleri etkilememektedir.

Başlığın altındaki sayfa satırına (ör. **Düz · Beyaz · Yatay**) dokunularak **Kağıt** (Düz, Kareli,
Çizgili, Noktalı), **Zemin** (Beyaz, Krem, Koyu) ve **Biçim** (Yatay, Kare, Dikey)
değiştirilebilmektedir. Çizim sayfada kalmakta, biçim değiştiğinde oranı bozulmadan yeni sayfaya
sığdırılmaktadır. Seçim bir sonraki çizim için hatırlanmaktadır. **Ekle** çizimi PNG olarak alana
eklemekte, boş bir sayfa ise eklenememektedir. **Vazgeç** çizimi atmadan önce onay istemektedir.
Bir fotoğrafı kırpmak veya döndürmek için fotoğraf **Galeriden fotoğraf seç** ile eklenip **Kırp ve
düzenle** seçilmektedir.

<a id="tags"></a>
## Etiketler

Etiketler **Etiketler:** satırından eklenmektedir. Listeden etiketler işaretlenebilmekte, aramayla
süzülebilmekte veya **＋** ile yeni etiket yazılabilmektedir; birden fazla etiket boşlukla
ayrılmaktadır. Alt etiket için `::` kullanılmaktadır: `farmakoloji::antibiyotik` listede
**farmakoloji › antibiyotik** olarak görünmektedir. `marked` etiketi notu yıldızlı (işaretli)
yapmaktadır. **Onayla** seçimi nota uygulamaktadır; etiketler not kaydedildiğinde saklanmakta ve
kayıttan sonra yazılan bir sonraki nota da geçmektedir.

<a id="sticky-fields"></a>
## Sabitlenen alanlar

**Sabitlenen alan**, not kaydedildikten sonra içeriği korunan alandır ve alanın yanındaki 📌
düğmesiyle sabitlenmektedir. Art arda benzer notlar yazılırken (örneğin hep aynı kaynağın
belirtildiği bir alan) kullanılmaktadır. Sabitlenen alan uygulama kapatılıp açıldığında da son
değeriyle gelmekte, içindeki resim ve sesler de korunmaktadır. Sabitleme yalnızca not eklerken
çalışmakta ve not
türünün o alanı için kaydedilmektedir; bu nedenle o türü kullanan her yeni notta geçerlidir. Düzenleme ekranında 📌 soluk ve devre dışıdır.

<a id="duplicates"></a>
## Yinelenen not uyarısı

İlk alana yazılan metin aynı türdeki başka bir notun ilk alanıyla aynıysa alanın altında
**Yinelenen ilk alan bulundu** uyarısı ve diğer notun destesi görünmektedir. Uyarı kaydetmeyi
engellememektedir. Var olan not, metin [Kartlarım](10-browser-and-search.md) ekranında aranarak
bulunabilmektedir.

<a id="preview"></a>
## Önizleme

Üstteki göz düğmesi notu kartta görüneceği gibi göstermekte ve **Soru** ile **Cevap** arasında
geçiş sağlamaktadır. Önizleme yalnızca notun ilk kartını göstermekte (ters kartı veya `c2`
boşluğunu göstermemekte) ve yazarak cevap kutusunu içermemektedir.

<a id="save-and-undo"></a>
## Kaydetme ve geri alma

Not sağ üstteki onay işaretiyle kaydedilmektedir. Yeni bir not kaydedildiğinde ekran
bir sonraki not için açık kalmaktadır. Sabitlenen alanlar, deste, tür ve etiketler
korunmakta, diğer alanlar temizlenmekte ve imleç ilk alana dönmektedir. Üstte kısa süre **Not eklendi · N kart**
yazmaktadır; kapatılması gereken bir pencere çıkmamaktadır. Ekrandan sol üstteki **‹** ile
çıkılmaktadır; en az bir not eklendikten sonra boş formda onay işaretine dokunmak da ekranı
kapatmaktadır.

Bir not düzenlenip kaydedildiğinde değişiklik notun bütün kartlarına uygulanmakta ve ekran ek bir
mesaj göstermeden açıldığı yere dönmektedir. Yeni doldurulan bir alan yeni bir kart gerektiriyorsa
kart eklenmekte, boşalan alanların kartları ise silinmemektedir. Bu kartlar **Desteler › ••• › Boş
kartlar** ile temizlenmektedir (bkz. [Yedekler ve bakım](15-backups-and-maintenance.md#empty-cards)).

Yazma sırasında **Geri al** ve **Yinele** düğmeleri alandaki değişiklikleri geri almaktadır.
Kaydedilmiş bir notu geri almanın yolu bulunmamaktadır; ancak **Notu sil** sonrasında gelen
penceredeki **Geri al** notu ve kartlarını geri getirmektedir. Bu olanak yalnızca o pencere açıkken
geçerlidir; **Bitti**'ye dokunulduktan sonra silme geri alınamamaktadır.

<a id="editor-menu"></a>
## ••• menüsü

- **Alanları temizle:** Sabitlenenler dahil bütün alanları boşaltmaktadır ve işlem geri
  alınamamaktadır.
- **Notu sil:** Yalnızca düzenleme sırasında görünmekte, notu ve ondan üretilen bütün kartları
  silmektedir. Tekrar geçmişi silinmemektedir.
- **Düzenleyici yazı boyutu:** Yalnızca bu ekrandaki yazının boyutunu değiştirmekte, kartların
  görünümünü etkilememektedir. Bazı içe aktarılmış not türleri kendi alan boyutunu kullanmaktadır.
- **Cümleleri büyük harfle başlat**, **Araç çubuğunu göster**, **Araç çubuğunu kaydır:** Hemen
  kaydedilen tercihlerdir. Araç çubuğu gizlendiğinde **[…]** ve **Geri al** düğmeleri de
  gizlenmektedir. Kaydırma kapalıyken araç çubuğu birkaç satıra yayılmaktadır.

<a id="catalog-notes"></a>
## TUS Kartları notları

Hazır TUS Kartları paketindeki notlar başka bir desteye taşınamamakta, türleri değiştirilememekte
ve silinememektedir. Paket tam kurulu değilse yalnızca etiketleri değiştirilebilmekte, alanlar salt
okunur kalmaktadır. Ayrıntılar: [TUS Kartları paketi](17-tus-card-pack.md#editing).

## İlgili konular

- [Not türleri ve kart şablonları](09-note-types.md)
- [Kartlarım ve arama](10-browser-and-search.md)
- [Çalışma ekranı](05-studying.md)
- [Temel kavramlar](02-key-concepts.md)
