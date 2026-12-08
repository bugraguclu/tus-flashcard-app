// Captured from the production web app (3dbf0169) at 402 × 786 CSS px.
// The example collection is built by scripts/readme-screenshots/sample_deck.py.
const screenshot = (file: string, alt: string) => ({
  src: `/images/uygulama/${file}.webp`,
  width: 804,
  height: 1572,
  alt,
});

export const heroDevicesImage = {
  src: '/images/uygulama/hero-telefon-pc.webp',
  width: 1600,
  height: 1074,
  alt: 'TusAnkim telefon ve bilgisayar ekranları. Solda iPhone’da Desteler ekranı, sağda MacBook Pro’da Farmakoloji çalışma kartı ve FSRS tekrar düğmeleri.',
} as const;

// Quick-start captures: live web app, 2026-11-29, 402 × 786 CSS px (1×).
// Captured with browser screenshot(), without changing the rendered UI or card content.
const quickScreenshot = (file: string, alt: string) => ({
  src: `/images/uygulama/${file}.webp`, width: 402, height: 786, alt,
});
// Multiple-choice captures: live web app (62139d9d), 2026-12-06, 402 × 820 CSS px, orange accent.
const tallScreenshot = (file: string, alt: string) => ({
  src: `/images/uygulama/${file}.webp`, width: 804, height: 1640, alt,
});
export const appScreens = {
  quickCatalog: quickScreenshot('hizli-paket', 'TusAnkim hazır TUS kart paketi ekranı: 9.575 kart ve 12 ders.'),
  quickQuestion: quickScreenshot('hizli-soru', 'TusAnkim Farmakoloji destesindeki gerçek soru kartı ve Cevabı göster düğmesi.'),
  quickAnswer: quickScreenshot('hizli-cevap', 'TusAnkim soru kartının açık cevabı ve tekrar aralıklarıyla Tekrar, Zor, İyi, Kolay düğmeleri.'),
  decks: screenshot('desteler', 'Desteler ekranı. Temel ve Klinik Bilimler desteleri, yeni kart ve tekrar sayıları.'),
  answer: screenshot('kart-cevap', 'Çalışma ekranı. Farmakoloji kartının yanıtı ve tekrar aralıklarıyla birlikte Tekrar, Zor, İyi ve Kolay düğmeleri.'),
  question: screenshot('kart-soru', 'Çalışma ekranı. Farmakoloji sorusu, Cevabı göster düğmesi ve alt araç çubuğu.'),
  stopwatch: screenshot('kronometre', 'Kronometre ekranı. Günün çalışma süresi ve kronometreyi başlatma düğmesi.'),
  calendar: screenshot('takvim', 'Çalışma Takvimi ekranı. Aylık görünümde çalışma günleri ve seçili günün oturumları.'),
  fsrs: screenshot('fsrs', 'Deste seçeneklerinde FSRS zamanlayıcısı ve hedef hatırlama ayarı.'),
  choiceEditor: tallScreenshot('coktan-secmeli-ekle', 'Not ekle ekranı. Üstteki anahtarda Çoktan seçmeli seçili; soru ve A–E şık alanları doldurulmuş.'),
  choiceQuestion: tallScreenshot('coktan-secmeli-soru', 'Çalışma ekranında 5 şıklı soru. Seçilen C şıkkı doğru olduğu için yeşil işaretlenmiş.'),
  import: screenshot('ice-aktar', 'İçe aktar ekranı. Örnek Anki paketindeki desteler ve içe aktarma günlüğü.'),
} as const;
