---
id: welcome
title: TusAnkim nedir?
summary: TusAnkim'in işlevi, verilerin saklandığı yer, hazır TUS kart paketi ve kılavuzun kullanımı bu makalede açıklanmaktadır.
order: 1
web_path: /yardim/tusankim-nedir
app_help: help?article=welcome
app_screens:
  - "Yardım merkezi açılış makalesi — app/help.tsx (yeni)"
  - "Ayarlar › Hakkında — components/settings/SettingsScreen.tsx (renderAbout)"
verified_against: local d6b3cf3 (2026-11-27; içerik denetimi, docs/claims/start-help-claims.md)
---

# TusAnkim nedir?

TusAnkim, TUS'a (Tıpta Uzmanlık Eğitimi Giriş Sınavı) hazırlananlar için geliştirilmiş bir bilgi
kartı uygulamasıdır. Aralıklı tekrar zamanlayıcısı kartları verilen cevaplara ve ayarlara göre
yeniden planlamaktadır; unutmanın tam olarak ne zaman gerçekleşeceğini ölçmemektedir. Uygulamada
kişisel kart yazılabilmekte, Anki'de hazırlanmış desteler içe aktarılabilmekte ve hazır TUS kart
paketi ücretsiz kurulabilmektedir.

<a id="what-you-can-do"></a>
## Neler yapılabilir?

- **Çalışmak:** Kartın sorusu görülür, cevap açılır ve hatırlama düzeyi değerlendirme
  düğmelerinden biriyle bildirilir. Uygulama kartın yeniden geleceği zamanı bu değerlendirmeye göre
  hesaplamaktadır. Bkz. [Çalışma ekranı](05-studying.md).
- **Kart yazmak:** Biçimlendirme, resim, ses kaydı, fotoğraf üzerine çizim ve boşluk doldurma
  (cloze) kartları desteklenmektedir. Klasik kartın yanında TUS'taki gibi 5 şıklı soru da
  yazılabilmektedir. Bkz. [Kart ekleme ve düzenleme](08-adding-and-editing.md) ve
  [5 şıklı soru](08-adding-and-editing.md#multiple-choice).
- **Desteleri düzenlemek:** Kartlar ders ve konu destelerine, alt destelere ayrılabilmekte ve her
  deste için ayrı çalışma ayarı kullanılabilmektedir. Bkz. [Desteler](04-decks.md) ve
  [Deste seçenekleri](06-deck-options.md).
- **Aramak ve toplu işlem yapmak:** **Kartlarım** ekranında bütün kartlar aranabilmekte,
  etiketlenebilmekte, bayraklanabilmekte, taşınabilmekte veya askıya alınabilmektedir. Hazır TUS
  kartlarında bazı düzenleme ve taşıma işlemleri sınırlıdır.
  Bkz. [Kartlarım ve arama](10-browser-and-search.md).
- **İlerlemeyi izlemek:** İstatistikler, günlük seri, çalışma takvimi ve ders çalışma süresini
  ölçen **Kronometre** bu iş için kullanılmaktadır. Bkz. [İstatistikler](12-statistics.md) ve
  [Kronometre ve çalışma takvimi](13-stopwatch-and-calendar.md).
- **Anki ile veri alışverişi:** Desteklenen kişisel `.apkg` ve `.colpkg` paketleri ile metin
  dosyaları içe ve dışa aktarılabilmektedir; hazır TUS paketi ve ilerlemesi dışa aktarılmamaktadır.
  Biçim ve kapsam sınırları için bkz. [İçe ve dışa aktarma](14-import-export.md) ve
  [Anki ile birlikte kullanma](19-using-with-anki.md).

<a id="your-data"></a>
## Veriler nerede durur?

- Koleksiyon iPhone'da yerel veritabanında, web önizlemesinde ise tarayıcı deposunda
  tutulmaktadır. Uygulama hesap olmadan kullanılabilmektedir. İsteğe bağlı hesap açıldığında ad,
  e-posta ve hesap bilgileri sunucuya gönderilmektedir. Kartlar ve çalışma geçmişi yalnızca **Ayarlar** ekranının ilk satırından açılan
  **Hesap** ekranında **Eşitlemeyi aç** seçildiğinde sunucuya gönderilmekte ve iPhone ile web
  arasında eşitlenmektedir. Notlardaki fotoğraf ve sesler de eşitlenmektedir; hazır TUS paketinin
  içeriği ve görselleri gönderilmemekte, bu kartlardaki ilerleme ve düzenlenen kartların metni
  eşitlenmektedir.
- Kurulu kartlarla yerel çalışma **çevrimdışı** yapılabilmektedir. Web sürümünün ilk yüklenmesi
  ve önbelleğe alınması, hazır paketin indirilmesi, hesap işlemleri ve eşitleme internet
  bağlantısı gerektirmektedir.
- **iPhone'da Uygulamayı Sil** işlemi uygulamanın yerel koleksiyonunu da kaldırmaktadır;
  **Uygulamayı Boşalt** ise veriyi koruyan farklı bir işlemdir. Uygulama silinmeden önce kişisel
  kartların dışa aktarılması ve yedeklerin cihaz dışında saklanması gerekmektedir.
- Eşitleme açık değilse koleksiyon başka bir cihaza dışa aktarılıp o cihazda içe aktarılarak
  taşınmaktadır. Bkz. [İçe ve dışa aktarma](14-import-export.md).
- Otomatik yedek açıksa uygulama değişiklikleri ayarlanan aralıkta ve uygun bir çalışma
  penceresinde yerel yedeğe almaktadır. Kişisel kartlar ayrıca **⋮ › Dışa aktar** ile `.colpkg`
  olarak saklanabilmektedir; bu dosya hazır TUS paketini, paketin ilerlemesini veya bütün uygulama
  verilerini kapsamamaktadır. Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md#share-backup).

> **Web sürümünde:** Uygulamanın tarayıcıda açılan bir önizlemesi de bulunmaktadır
> (`tusankim.vercel.app`). Eşitleme açılmadıkça koleksiyon yalnızca tarayıcı deposunda durduğu için
> sitenin verilerinin silinmesi koleksiyonun kaybına yol açabilmektedir. Web önizlemesi iPhone
> sürümünün bütün cihaz davranışlarını doğrulamamaktadır; tek yayın hedefi iPhone'dur.

<a id="tus-card-pack"></a>
## Hazır TUS kart paketi

Deste listesinde isteğe bağlı bir hazır paket yer almaktadır. Paket, 11 temel ve klinik ders ile
**Deneme ve Soru** destesinden oluşan 12 destede toplam 9.575 kart içermektedir. Paket Çalışma
Kartları planıyla (tek seferlik 2.000 TL) açılır ve kurulum kişisel kartları etkilememektedir.
Bkz. [TUS Kartları paketi](17-tus-card-pack.md).

<a id="important"></a>
## Önemli noktalar

- **Eğitim amaçlıdır.** TusAnkim ve içindeki kartlar yalnızca eğitim ve sınava hazırlık içindir;
  tıbbi tavsiye, tanı, tedavi önerisi veya klinik karar desteği değildir. Klinik kararlarda güncel
  resmî kaynaklara ve yetkili sağlık profesyonellerine başvurulmalıdır.
- **Bağımsız bir projedir.** TusAnkim, Anki paketleriyle çalışmaktadır, ancak Anki'nin bir
  parçası değildir; Anki veya Ankitects ile bağlantılı değildir ve onlar tarafından onaylanmamıştır.
  Anki'den farklı çalışan yerler bu kılavuzda **Anki'den farkı** notlarıyla belirtilmektedir.
- **Dil:** Uygulama Türkçe ve İngilizce kullanılabilmektedir. Dil **Ayarlar › Genel › Dil**
  bölümünden değiştirilmektedir.

<a id="using-this-guide"></a>
## Kılavuzun kullanımı

- Web rehberinde **Bu rehberde** menüsü ve açılır konu grupları bulunmaktadır. Uygulamada
  kılavuzun tamamı Desteler ekranındaki **⋮ › Yardım Merkezi** ve **Ayarlar › Hakkında › Yardım ve
  kullanım kılavuzu** satırından açılmaktadır. Bazı ekranlardaki **?** düğmeleri kısa bir açıklama
  göstermekte ve **Daha fazla bilgi** bağlantısıyla ilgili makaleye gitmektedir.
- Uygulamayı yeni kullanmaya başlayanlar için önerilen okuma sırası
  [Temel kavramlar](02-key-concepts.md) ve [Hızlı başlangıç](03-quick-start.md) şeklindedir.
- Sorunlar için [Sık sorulanlar ve sorun giderme](20-faq.md) bölümü bulunmaktadır. Çözüm
  bulunamazsa **Ayarlar › Hakkında › Destek** bağlantısından destek ekibine yazılabilmektedir.
  Destek kaydına kişisel sağlık verisi veya parola yazılmamalıdır.

## İlgili konular

- [Temel kavramlar](02-key-concepts.md)
- [Hızlı başlangıç](03-quick-start.md)
- [Anki ile birlikte kullanma](19-using-with-anki.md)
- [Sözlük](21-glossary.md)
