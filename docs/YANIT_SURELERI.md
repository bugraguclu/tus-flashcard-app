# Yanıt süreleri

Uygulamada her işlemin ne kadar sürede sonuç vermesi gerektiği, bunun hangi araştırmaya dayandığı ve
nasıl ölçüldüğü. Sayıların kod karşılığı `lib/responseTime.ts` ve `lib/motion.ts` dosyalarıdır.

## Kısa sonuç

- Her işlem için geçerli tek bir "ideal gecikme" yoktur. Çalışma hızında kural: ne kadar hızlı, o kadar iyi.
- "Fazla hızlı" yalnızca **görülmesi ya da okunması gereken** şeylerde sorundur: yanıp sönen yükleme
  göstergesi, okunamadan kaybolan bildirim, çift dokunuşla yanlış not. En az süreler yalnızca bunlara konur.
- Hazır bir sonuç hiçbir yerde bilerek bekletilmez.

## İşlem işlem standart

Süre, dokunuştan sonucun ekranda göründüğü ana kadardır.

| İşlem | Hedef | Üst sınır | Koddaki sınıf |
|---|---|---|---|
| Cevabı göster, not ver ve sonraki kart, geri al, bayrak, yıldız, anahtar | 100 ms | 200 ms | `direct` |
| Menü açma, süzgeç, sıralama, dönem değiştirme | 300 ms | 1.000 ms | `update` |
| Kart arama (son harften sonra; 200 ms'lik yazma arası dahil) | 300 ms | 1.000 ms | `update` |
| Ekran açma: çalışma, Kartlarım, İstatistikler, Ayarlar, Kronometre, Takvim, düzenleyici | 300 ms | 1.000 ms | `screen` |
| Uygulamanın açılıp kullanılır olması | 1.000 ms | 2.000 ms | `launch` |
| İçe/dışa aktarma, yedek, veritabanı denetimi, FSRS hesabı | 1.000 ms | 10 sn'yi aşarsa ilerleme gösterilir | `work` |

| Görülmesi ya da okunması gereken | Süre | Nerede |
|---|---|---|
| Yükleme göstergesi ne zaman belirir | 300 ms sonra; daha kısa beklemede hiç görünmez | `WaitFade`, `LoadingState`, `Button` |
| Düğmede beliren gösterge en az ne kadar kalır | 500 ms (düğme bu sırada yeniden basılabilir) | `useHeldWait` |
| "Kaydedildi", "Kopyalandı" | 2.000 ms | `CONFIRMATION_MS` |
| Kendiliğinden kaybolan cümle | 1 sn + harf başına 60 ms; 2–6 sn arası | `noticeDuration` |
| Aşağı çekip yenileme göstergesi | en az 500 ms | `MIN_REFRESH_MS` |
| Cevap açıldıktan sonra not düğmelerinin kilidi | 200 ms (Ayarlar'dan 0–1.000 ms) | `answerDoubleTapMs` |
| Geçiş animasyonları | 100–400 ms | `MotionDuration` |

## Bilerek ayrı bırakılanlar

- Kart sesi 450 ms sonra başlar: ses komutu kart belgesi yüklenmeden gönderilirse kaybolur.
- Desteyi basılı tutma 450 ms: daha kısası normal dokunuşla karışır.
- Bir pencerenin kapanmasını bekleyen 180–700 ms'lik süreler: iOS iki pencereyi üst üste açamaz.
- Ayı, tanıtım ekranları ve istatistik grafiğinin ilk açılışı: süslemedir, hiçbir işlemi bekletmez.
- Simge düğmelerinin içindeki küçük göstergeler (ek ekleme, çizim kaydı): dokunuşa verilen ilk tepki budur.

## Araştırmalar ne diyor

| Kaynak | Bulgu | Buradaki karşılığı |
|---|---|---|
| [Nielsen, 1993](https://www.nngroup.com/articles/response-times-3-important-limits/) | 0,1 sn anlık hissedilir; 1 sn'ye kadar düşünce akışı bozulmaz; 10 sn dikkatin sınırıdır. | 100 ms, 1.000 ms ve 10 sn sınırları |
| [Google, INP](https://web.dev/articles/inp) | Etkileşimden sonraki çizim 200 ms'ye kadar iyi, 500 ms üstü kötüdür. | `direct` üst sınırı |
| [Shneiderman, 1984](https://www.cs.umd.edu/users/ben/papers/Shneiderman1984Response.pdf) | Kullanıcılar kısa süreyi tutarlı biçimde tercih eder, çoğu durumda 1 sn altı verimi artırır. Hata oranı göreve göre değişir; hatası kolay düzeltilen işte hız kazandırır. | Çalışma işlemlerinde bekletme yok, geri alma hep elde |
| Barber ve Lucas, 1983 (Shneiderman'ın aktarımı) | Karmaşık bir telefon devresi atama işinde hata 4 sn'de %17, 12 sn'de %7, 24 sn'de %46. Doğru biten iş sayısı yine en hızlı sistemde en yüksektir. | "Optimum nokta" bulgusunun kaynağı; kart çalışmaya uymaz |
| [Dabrowski ve Munson, 2011](https://academic.oup.com/iwc/article-abstract/23/5/555/660106) (özet) | Denetim işlerinde anında yanıt gerekir; karşılıklı konuşma türü işlerde bir miktar gecikme gerekebilir. | Dokunuşların `direct` sınıfı |
| [Doherty ve Thadani, 1982](https://jlelliotton.blogspot.com/p/the-economic-value-of-rapid-response.html) | 3 sn'den 0,3 sn'ye inince saatlik işlem 180'den 371'e çıktı. | Ekranlarda 300 ms hedefi |
| [Galletta ve ark., 2004](https://aisel.aisnet.org/jais/vol5/iss1/1) (özet) | 0–12 sn'lik gecikmelerde başarı ve niyet geciktikçe düşer, düşüş 4 sn'den sonra yavaşlar. | Bekletmenin yararı görülmedi |
| [Buell ve Norton, 2011](https://pubsonline.informs.org/doi/fpi/10.1287/mnsc.1110.1376) (özet) | Yapılan iş gösterilirse beklenen sonuç, anında gelenden daha değerli bulunabilir (seyahat ve tanışma siteleri). | Uzun işlerde ne yapıldığını yazmak; yapay bekleme değil |
| [NN/g, animasyon süresi](https://nngroup.com/articles/animation-duration) (arama özeti) | Çoğu animasyon 100–500 ms; 400 ms büyük hareketler içindir. | Geçişlerde 400 ms tavanı |

Sık anılan iki rakamın dayanağı zayıftır:

- **"400 ms Doherty eşiği":** 1982 makalesinin metninde 400 ms geçmez.
- **"Optimum 0,5 saniyedir":** Galletta 2004'e dayandırılır; o deneyde 0,5 sn hiç denenmemiştir (0, 2, 4, 6, 8, 10, 12 sn).

Göstergenin 300 ms gecikmesi ve 500 ms en az süresi deney sonucu değil, tasarım sistemlerinin yaygın
uygulamasıdır (200–500 ms arası öneriler). Okuma hızı, altyazılardaki saniyede 17 karakter sınırından alınmıştır.

## Ölçüm

```bash
npm run build:web
```

```bash
node scripts/response-times/measure.mjs <paket.apkg> dist
```

Betik web derlemesini iPhone boyutunda açar, paketi içe aktarır ve her işlemi birkaç kez ölçer; birden çok
klasör verilirse sırayla ölçüp karşılaştırır. Bilgisayar meşgulse süre yalnızca uzar, bu yüzden "en az" sütununa bakılır.
Web'de SQLite tarayıcının içinde çalışır: sayılar iki sürümü karşılaştırmak içindir, iPhone'un süresi değildir.

### 27 Aralık 2026 ölçümü

10.000 kart, 100.000 tekrar, FSRS'li deste; web derlemesi, ortanca süre (ms). "Yavaş", işlemcinin 4 kat
yavaşlatıldığı denemedir.

| İşlem | Önce | Sonra | Önce, yavaş | Sonra, yavaş |
|---|---|---|---|---|
| Açılış (veriler hazırken, deste listesine kadar) | 216 | 215 | 467 | 477 |
| Desteyi çalışmaya başla | 313 | 147 | 1.234 | 487 |
| Cevabı göster | 29 | 30 | 36 | 36 |
| Not ver, sonraki kart | 96 | 97 | 157 | 154 |
| Geri al | 30 | 31 | 32 | 30 |
| Kartlarım | 128 | 96 | 320 | 239 |
| Kart ara | 307 | 306 | 479 | 484 |
| İstatistikler | 312 | 314 | 1.048 | 1.032 |
| Ayarlar | 28 | 30 | 37 | 36 |
| Kronometre | 37 | 36 | 64 | 63 |
| Çalışma takvimi | 78 | 66 | 152 | 148 |

- Deste açmanın yavaşlığı, kuyruktaki her kart için veritabanına ayrı sorgular gitmesindendi. Kartlar ve tekrar
  geçmişleri artık toplu okunur; `lib/studyCardRows.batch.test.ts` sonucun kart kart okumayla aynı olduğunu denetler.
- Çalışma takvimi eskiden her açılışta göstergeyi bir an yakıp söndürüyordu; artık hiç göstermiyor.
- İstatistikler yavaş işlemcide 1 saniyelik sınırın biraz üstündedir.
- iPhone simülatöründe yayın ayarlı kodla, eski ve yeni sürüm aynı uygulamada 24 kez dönüşümlü çalıştırıldı. Yaklaşık
  300 kartlık kuyruğun hazırlanması 301 ms'den 220 ms'ye indi (ortanca) ve iki kuyruk her seferinde birebir aynıydı.
  Bu, dokunuştan ekrana kadar geçen sürenin tamamı değildir; gerçek bir iPhone'da ölçülmedi.
