# ÖSYM takvim izleyicisi

Sitenin TUS geri sayımı ve uygulamanın "Hedeflediğin TUS" listesi tarihleri
`website/src/data/exams.json` ve `lib/tusExamDates.ts` dosyalarından okur (bir test ikisinin
aynı kalmasını sağlar). ÖSYM bir tarihi değiştirdiğinde ya da yeni yılın takvimini
yayımladığında bu dosyaların güncellenmesi gerekir. İzleyici bunu yakalar.

## Ne yapar

`website/scripts/osym-takvim-izleyici.mjs`, ÖSYM'nin sınav takvimi sayfasını
(`https://www.osym.gov.tr/Sayfa/SinavTakvimi`) okur. TUS'un başvuru, sınav ve sonuç
tarihlerini ayıklar (`osymCalendar.mjs`) ve `exams.json` ile karşılaştırır:

- Sitedeki bir dönemin tarihi değişmişse günceller.
- Sitedeki son sınavdan sonra tarihi açıklanmış yeni bir dönem varsa ekler.
- Sayfada tarihli tek bir TUS satırı bile bulamazsa hata verir. Bu, sayfa biçiminin
  değiştiği anlamına gelir; "değişiklik yok" demez.

Çıkış kodları: 0 değişiklik yok · 2 değişiklik var · 1 hata. İzleyici hiçbir şeyi yayına almaz.

## abra'da

- Klasör `~/osym-izleyici/`: iki `.mjs` dosyasının kopyası ve `calistir.sh`.
- Kullanıcı crontab'ı: `0 9 1,11,21 * *`, yani ayın 1'i, 11'i ve 21'i saat 09.00'da
  (yaklaşık 10 günde bir). abra Türkiye IP'sinden ÖSYM'ye ulaşır.
- Karşılaştırma abra'daki `~/Projeler/tus-flashcard-app/website/src/data/exams.json`
  kopyasıyla yapılır.
- Her tur `izleyici.log` dosyasına bir satır ve `rapor/son-tur.json` yazar. Değişiklik
  varsa `rapor/RAPOR.md` ve önerilen `rapor/exams.json` da yazılır.
- Scriptler değişince kopyaları güncelle:
  `scp website/scripts/osymCalendar.mjs website/scripts/osym-takvim-izleyici.mjs abra:osym-izleyici/`

## Değişiklik çıkınca

Depoda `node website/scripts/osym-takvim-izleyici.mjs --write` çalıştır. Bu iki dosyayı
günceller. Sonra `npm run quality` ve `cd website && npm run build && npm run verify`
çalıştır, ardından geri sayımın önce/sonra görselini çek.

## Geri sayımın kayması

Ana sayfada her zaman iki kart görünür: bugünden sonraki ilk iki sınav
(`shownExamSlots`, `website/src/lib/examCountdown.ts`). Soldaki sınav geçince sağdaki sola
kayar. Sağa, son tarihli dönemden sonraki dönem gelir (`followingTusPeriods`). ÖSYM bu
dönemin tarihini açıklayana kadar kartta "ÖSYM tarihi henüz açıklamadı" yazar. Seçimi
tarayıcı her gün 00.00'da (Türkiye saati) yeniden yapar, bu yüzden siteyi yeniden
yayımlamak gerekmez.

## Sonraki adım: bildirim (yapılmadı)

Değişiklik bulununca rapor şu an yalnız abra'da (`~/osym-izleyici/rapor/`) kalıyor ve kimseye
haber gitmiyor. abra'dan e-posta göndermek sudo istiyor, abra'nın GitHub erişimi de yok.
Seçenekler:

- Mac'te zamanlanmış bir Claude görevi abra'daki `son-tur.json` dosyasını okur.
  Değişiklik varsa bir worktree'de `--write` ile güncellemeyi hazırlar.
- abra'da sudo ile mevcut REA e-posta düzenine bağlanmak.
- ntfy ya da benzeri bir push servisi.
