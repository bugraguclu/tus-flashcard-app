---
id: welcome
title: TusAnkim nedir?
summary: TusAnkim'in ne işe yaradığı, verilerinizin nerede durduğu ve kılavuzun nasıl kullanılacağı.
order: 1
web_path: /yardim/tusankim-nedir
app_help: help?article=welcome
app_screens:
  - "Yardım merkezi açılış makalesi — app/help.tsx (yeni)"
  - "Ayarlar › Hakkında — components/settings/SettingsScreen.tsx (renderAbout)"
verified_against: local d6b3cf3 (2026-11-27; içerik denetimi, docs/claims/start-help-claims.md)
---

# TusAnkim nedir?

TusAnkim, TUS'a (Tıpta Uzmanlık Eğitimi Giriş Sınavı) hazırlananlar için yapılmış bir bilgi kartı uygulamasıdır.
Aralıklı tekrar zamanlayıcısı, verdiğiniz cevaplara ve ayarlarınıza göre kartları yeniden planlar;
tam olarak ne zaman unutacağınızı ölçmez.
Kendi kartlarınızı yazabilir, Anki'de hazırladığınız desteleri içe aktarabilir veya hazır TUS kart
paketini ücretsiz kurabilirsiniz.

<a id="what-you-can-do"></a>
## Neler yapabilirsiniz?

- **Çalışmak:** Kartın sorusunu görür, cevabı açar, ne kadar iyi hatırladığınızı değerlendirme düğmelerinden
  biriyle söylersiniz. Uygulama kartın ne zaman yeniden geleceğini buna göre hesaplar.
  Bkz. [Çalışma ekranı](05-studying.md).
- **Kart yazmak:** Biçimlendirme, resim, ses kaydı, fotoğraf üzerine çizim ve boşluk doldurma
  (cloze) kartları desteklenir. Bkz. [Kart ekleme ve düzenleme](08-adding-and-editing.md).
- **Desteleri düzenlemek:** Kartları ders ve konu destelerine, alt destelere ayırabilir; her
  deste için ayrı çalışma ayarı kullanabilirsiniz. Bkz. [Desteler](04-decks.md) ve
  [Deste seçenekleri](06-deck-options.md).
- **Aramak ve toplu işlem yapmak:** **Kartlarım** ekranında bütün kartlarınızı arayabilir,
  etiketleyebilir, bayraklayabilir, taşıyabilir veya askıya alabilirsiniz. Hazır TUS kartlarında
  bazı düzenleme ve taşıma işlemleri sınırlandırılır.
  Bkz. [Kartlarım ve arama](10-browser-and-search.md).
- **İlerlemenizi izlemek:** İstatistikler, günlük seri, çalışma takvimi ve ders çalışma süresini
  ölçen **Kronometre**. Bkz. [İstatistikler](12-statistics.md) ve
  [Kronometre ve çalışma takvimi](13-stopwatch-and-calendar.md).
- **Anki ile veri alışverişi:** Desteklenen kişisel `.apkg` ve `.colpkg` paketleri ile metin
  dosyalarını içe/dışa aktarabilirsiniz; hazır TUS paketi ve ilerlemesi dışa aktarılmaz.
  Biçim ve kapsam sınırları için bkz. [İçe ve dışa aktarma](14-import-export.md) ve
  [Anki ile birlikte kullanma](19-using-with-anki.md).

<a id="your-data"></a>
## Verileriniz nerede durur?

- Koleksiyonunuz iPhone'da yerel veritabanında, web önizlemesinde tarayıcı deposunda tutulur;
  uygulama kartları ve çalışma geçmişini otomatik olarak sunucuya eşitlemez. Hesap olmadan
  çalışabilirsiniz. Hesap sunucusu tanımlanmış derlemelerde isteğe bağlı hesap özelliği ad,
  e-posta ve hesap bilgilerini sunucuya gönderir; koleksiyonu eşitlemez.
- Kurulu kartlarla yerel çalışma **çevrimdışı** yapılabilir. Web ilk yükleme/önbellek ve hazır
  paket indirmesinde internet gerektirebilir; hesap işlemleri de ağ bağlantısı kullanır.
- **iPhone'da Uygulamayı Sil**, uygulamanın yerel koleksiyonunu da kaldırır; **Uygulamayı Boşalt**
  veriyi koruyan farklı bir işlemdir. Silmeden önce kişisel kartlarınızı dışa aktarın ve
  yedeklerinizi cihaz dışında saklayın.
- Cihazlar arasında **otomatik eşitleme yoktur**. Kartlarınızı başka bir cihaza taşımak için
  koleksiyonunuzu dışa aktarıp diğer cihazda içe aktarırsınız.
  Bkz. [İçe ve dışa aktarma](14-import-export.md).
- Otomatik yedek açıksa uygulama değişiklikleri ayarlanan aralık ve uygun çalışma penceresinde
  yerel yedeğe alır. Kişisel kartlarınızı **⋮ › Dışa aktar** ile `.colpkg` olarak ayrıca saklayabilirsiniz;
  bu dosya hazır TUS paketini, onun ilerlemesini veya bütün uygulama verilerini kapsamaz.
  Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md#share-backup).

> **Web sürümünde:** Uygulamanın tarayıcıda açılan bir önizlemesi de vardır
> (`tusankim.vercel.app`). Koleksiyon tarayıcı deposundadır ve otomatik bulut eşitlemesi yoktur;
> sitenin verilerini silmek koleksiyonu kaybettirebilir. Web önizlemesi iPhone sürümünün bütün
> cihaz davranışlarını doğrulamaz; tek yayın hedefi iPhone'dur.

<a id="tus-card-pack"></a>
## Hazır TUS kart paketi

Deste listesinde isteğe bağlı hazır paket görürsünüz: 11 temel/klinik çalışma alanı ile
**Deneme ve Soru** grubunda toplam 9.575 kart. Güncel ücretsiz beta ayarında kurulum ödeme istemez;
kişisel kartlar paket kurulumundan korunur.
Bkz. [TUS Kartları paketi](17-tus-card-pack.md).

<a id="important"></a>
## Bilmeniz gerekenler

- **Eğitim amaçlıdır.** TusAnkim ve içindeki kartlar yalnızca eğitim ve sınava hazırlık içindir;
  tıbbi tavsiye, tanı, tedavi önerisi veya klinik karar desteği değildir. Klinik kararlarda güncel
  resmî kaynaklara ve yetkili sağlık profesyonellerine başvurun.
- **Bağımsız bir projedir.** TusAnkim, Anki paketleriyle çalışır ama Anki'nin bir parçası
  değildir; Anki veya Ankitects ile bağlantılı değildir ve onlar tarafından onaylanmamıştır.
  Anki'den farklı çalışan yerler bu kılavuzda **Anki'den farkı** notlarıyla belirtilir.
- **Dil:** Uygulama Türkçe ve İngilizce kullanılabilir. Dili **Ayarlar › Genel › Dil** bölümünden
  değiştirirsiniz.

<a id="using-this-guide"></a>
## Bu kılavuzu kullanma

- Bu web rehberinde **Bu rehberde** menüsünü ve açılır konu gruplarını kullanabilirsiniz.
  Uygulamada bazı ayar kartlarının **?** düğmesi kısa açıklama açar; bu klasördeki planlanan
  Yardım merkezi ve bütün ekranlardan **Daha fazla bilgi** bağlantıları henüz uygulanmış değildir.
- Yeni başlıyorsanız sırayla [Temel kavramlar](02-key-concepts.md) ve
  [Hızlı başlangıç](03-quick-start.md) bölümlerini okuyun.
- Bir sorunla karşılaştıysanız [Sık sorulanlar ve sorun giderme](20-faq.md) bölümüne bakın.
  Çözüm bulamazsanız **Ayarlar › Hakkında › Destek** bağlantısından bize yazabilirsiniz. Destek
  kaydına kişisel sağlık verisi veya parola yazmayın.

## İlgili konular

- [Temel kavramlar](02-key-concepts.md)
- [Hızlı başlangıç](03-quick-start.md)
- [Anki ile birlikte kullanma](19-using-with-anki.md)
- [Sözlük](21-glossary.md)
