# App Store Connect teslim metni — Türkçe

## Uygulama kaydı

- Ad: `TusAnkim`
- Alt başlık: `TUS için akıllı tekrar`
- Bundle ID: `com.tusankim.app`
- Sürüm: `1.0.0`
- Build: `1` (EAS üretimde otomatik artırır)
- Ana kategori: `Education`
- İkincil kategori: boş bırakılması önerilir
- Uygulama fiyatı: `Ücretsiz`
- Hedef cihaz: `iPhone ve iPad`
- Gizlilik: `https://tusankim.vercel.app/gizlilik/`
- Destek: `https://tusankim.vercel.app/destek/`
- Koşullar: `https://tusankim.vercel.app/kullanim-kosullari/`

> Yayın notu: Önceki GitHub Pages yasal adresleri 404 döndürüyor; `tusankim.com` alan adı henüz
> alınmadı (DNS kaydı yok). Bu yüzden canlı sitenin `tusankim.vercel.app` rotaları kullanılır;
> üçü 25 Kasım 2026'da HTTP 200 döndürdü. Alan adı bağlanınca adresler `tusankim.com`'a
> taşınabilir. Gönderim öncesinde `npm run verify:app-store:live` çalıştırılmalıdır.
> Uygulama ve canlı kontrol aynı `lib/legalLinks.ts` sabitlerini kullanır.

## Promosyon metni (170 karakter sınırı)

Ücretsiz, Anki uyumlu aralıklı tekrar. Kendi kartlarını oluştur; istersen 9.575 kartlık hazır BKA TUS paketini de ücretsiz ekle.

## Açıklama

TusAnkim, TUS hazırlığını Anki benzeri aralıklı tekrar sistemiyle iPhone’a taşır.

Uygulamanın tamamı ücretsiz:
• Kendi kartlarını ve destelerini oluştur
• Klasik kart ya da TUS’taki gibi 5 şıklı soru yaz; soru tipi tek dokunuşla değişir
• Anki paketlerini içe ve dışa aktar
• Aralıklı tekrar ile çalış, kartları filtrele ve etiketle
• Çalışma geçmişini, istatistiklerini ve serini takip et
• Otomatik yedekleme ile koleksiyonunu koru

İstersen ücretsiz hazır kart paketini ekle — BKA TUS:
• 9.575 hazırlanmış çalışma kartı
• 12 temel ve klinik bilim dersi
• 12 ders altında 106 alt deste; kartların %65'i konu konu ayrılmış
• Kendi destelerinin yanına eklenir; kendi kartların ve geçmişin olduğu gibi kalır
• Ödeme, hesap veya mağaza doğrulaması olmadan cihazına kurulur

Hesap açmadan çalışmaya başlayabilirsin. Kartlar cihazında saklanır. Reklam yoktur.

TusAnkim yalnızca eğitim ve sınava hazırlık amaçlıdır; tıbbi tavsiye, tanı, tedavi önerisi veya klinik karar desteği değildir.

## Anahtar kelimeler (100 bayt altında)

`TUS,flashcard,tıp,uzmanlık,sınav,aralıklı tekrar,kart,öğrenme,deste,ezber`

## Telif

`2026 [APP STORE CONNECT HESAP SAHİBİNİN YASAL ADI]`

Yayıncı adı, gerçek destek e-postası/telefonu ve yasal adres App Store Connect’e girilmeden gönderim yapılmamalıdır.

## Ekran görüntüsü sırası ve başlıkları

6,9 inç iPhone için 1320 × 2868 portre PNG/JPG, alfa kanalsız; en az 1, en fazla 10:

1. `Ücretsiz Anki tarzı çalışma`
2. `Odaklı, okunaklı kart deneyimi`
3. `Anki benzeri aralıklı tekrar`
4. `İstersen hazır BKA TUS paketi`
5. `9.575 hazır kart · Ücretsiz erişim`

13 inç iPad için 2064 × 2752 (veya 2048 × 2732) portre ya da aynı boyutların yatayı, PNG/JPG, alfa
kanalsız; en az 1, en fazla 10. Uygulama iPad'de çalıştığı için zorunludur; henüz çekilmedi.

Hazır native QA dosyaları (`docs/app-store/screenshots/`):

1. `00-deste-listesi.jpg` — ücretsiz deste listesi ve kurulmamış BKA TUS paketi
2. `01-magaza-ekrani.jpg` — paket içeriği ve ücretsiz açma ekranı
3. `02-kart-soru.jpg` — soru yüzü
4. `03-kart-cevap.jpg` — cevap ve tekrar değerlendirme düğmeleri

Dosyalar iPhone 17 Pro Max simülatöründen 1320 × 2868 boyutunda, alfa kanalsız JPG olarak alınmıştır.

Mevcut görseller geliştirme derlemesinden alınmıştır. Gönderilecek dört görsel de ödeme kapalı
production yapılandırmasıyla alınmış Release/TestFlight derlemesinden yeniden çekilmeli; ücretsiz açma
metni ve gerçek paket kurulumu görünmeli ve nihai set fiziksel iPhone’da kontrol edilmelidir.

## Yaş derecelendirmesi

- Medical or Treatment Information: `Frequent` (kartlarda tedavi/ilaç bilgisi bulunabilir)
- Unrestricted Web Access: `No` (bağlantılar sistem tarayıcısında açılır; uygulama bir web tarayıcısı değildir)
- User-Generated Content: `No` (kartlar kişiye özeldir; eşitleme açılırsa yalnızca kişinin kendi hesabında durur, toplulukta yayımlanmaz)
- Diğer şiddet/cinsellik/kumar/sosyal özellikler: gerçek içerik taramasıyla yanıtlanmalı
- Beklenen küresel derecelendirme: `16+`
- Regulated Medical Device: `No`
- Kullanım beyanı: `TUS sınavına hazırlık için eğitim uygulamasıdır; tanı, tedavi veya klinik karar desteği sağlamaz.`
