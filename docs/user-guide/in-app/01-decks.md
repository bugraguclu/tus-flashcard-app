# Desteler, Genel bakış, filtrelenmiş deste ve Özel çalışma — uygulama içi metinler

Kapsam: Desteler sekmesi (`app/(tabs)/decks.tsx`), satır ve sütunlar
(`components/decks/DeckListTable.tsx`), **＋** ve **⋮** menüleri, deste **•••** menüsü ve
iletişim kutuları, Genel bakış (`app/deck-overview.tsx`), deste seçici
(`components/DeckPickerModal.tsx`), filtrelenmiş deste formu (`components/FilteredDeckOptionsModal.tsx`)
ve Özel çalışma (`components/CustomStudyModal.tsx`).
Satır numaraları master c6108e6'ya göredir. Platform belirtilmeyen her öğe iPhone ve web için
geçerlidir.

Durum: **Yeni** · **Mevcut — koru** · **Mevcut — genişlet** · **Mevcut — güncelle (eski metin: …)** · **Bekliyor (tarih: neden)**

---

## 0. Yardım merkezine iPhone girişi

Kenar çubuğu iPhone'da hiç görünmez: yalnızca pencere en az 768 pt genişken ve çalışma ekranı
açıkken çizilir (`app/(tabs)/_layout.tsx:66, 371-396`). Uygulama yalnızca dikey ve yalnızca iPhone
(`app.json:10, 14` — `supportsTablet: false`) olduğundan bu genişliğe hiç ulaşılmaz. Hamburger
başlığı da yalnızca deste listesi ve çalışma ekranı dışında çizilir (`_layout.tsx:349`) ve bu
yığında hiç görünmez. `in-app/00-help-center.md` içindeki kenar çubuğu girişi bu yüzden yalnızca
geniş web penceresinde işe yarar. iPhone için ana giriş aşağıdaki satırdır; Ayarlar › Hakkında
girişi ikinci yol olarak kalır.

### help.decks.more.help — Desteler ⋮ menüsünde "Yardım" satırı (yeni)
- **Yer:** Desteler › sağ üstteki **⋮** (erişilebilirlik adı **Diğer seçenekler**) menüsü,
  **en alttaki satır**: **Yedekten geri yükle** satırının (`app/(tabs)/decks.tsx:2287-2295`) hemen
  altına, menü kartını kapatan `</View>`'den (`decks.tsx:2296`) önce. Üstüne ince bir ayraç
  (`StyleSheet.hairlineWidth`, `colors.borderLight`) konur; böylece veri işlemlerinden ayrı durur.
- **Tetikleyici:** dokunma → `openOverflowRoute('/help')` (`decks.tsx:404-414`). iOS'ta menü önce
  kapanır, rota `handleOverflowDismiss` içinde açılır (`decks.tsx:416-423`). Bu, açık bir Modal
  üzerinde ikinci sunumu UIKit'in reddetmesini önler.
- **Simge:** `components/InfoCircleGlyph.tsx` (mevcut, `size={20}`, `color={colors.textSecondary}`),
  diğer satırlarla aynı `styles.overflowIcon` kabında. İsterseniz
  `components/DeckOverflowGlyph.tsx:4` `Kind` türüne `'help'` eklenir.
- **Satır:** `styles.overflowRow`, `accessibilityRole="button"`.
- **Durum:** Yeni. Ayrıca `in-app/00-help-center.md` › "Nereden açılır?" tablosuna ilk satır
  olarak eklenmeli: "Desteler › ⋮ menüsü, son satır — **Yardım** / **Help** — `/help` (liste)".

| ID | Yer | Tür | TR | EN | Durum |
| --- | --- | --- | --- | --- | --- |
| help.decks.more.help | ⋮ menüsü son satırı, `decks.tsx:2295` sonrası | menü etiketi | Yardım | Help | Yeni |
| help.decks.more.helpA11y | aynı satır | erişilebilirlik etiketi | Yardım ve kullanım kılavuzu | Help and user guide | Yeni |

---

## 1. İlk açılış

**Yeni kullanıcının ilk gördüğü:** Desteler başlığı (**↻**, **⋮**); **DESTE / Yeni / Öğrenme /
Tekrar** sütun başlıkları; listenin en üstünde kesik çizgili kilitli **TUS Kartları** satırı
("9.575 kart · 12 ders · 106 alt deste", **Ücretsiz aç**; `decks.tsx:1383-1415`). Altında tek bir
deste, **Varsayılan**, 0/0/0 sayılarla (`lib/models.ts:469-471`). Altta yüzen çubukta
**Kartlarım / Kronometre / ＋ Ekle (ortada, yükseltilmiş) / İstatistik / Ayarlar**. Paket erişimi yoksa hiçbir şey kendiliğinden kurulmaz
(`contexts/AppContext.tsx:172-186`). **Varsayılan** her zaman var olduğu için mevcut boş durum
(`decks.tsx:2199-2211`) yeni kurulumda **hiç görünmez**. Yeni kullanıcıya ne yapacağını söyleyen
bir metin yoktu; 2026-11-23'ten beri aşağıdaki ilk açılış sayfası ve **Varsayılan** ipucu bunu söyler.
Boş **Varsayılan**, başka desteler olunca Anki'deki gibi listede gizlenir (`lib/deckListFirstRun.ts`).

### help.decks.firstRun.page — İlk açılış akışı (2026-12-05'te yenilendi)
- **Yer:** Navigasyondan önce, tam ekran (`components/welcome/WelcomeGate.tsx` →
  `OnboardingFlow.tsx`, `app/_layout.tsx` içinde hesap kapısının üstünde). 2026-11-23'teki tek
  sayfalık karşılamanın ve ardından gelen çalışma arkadaşı sayfasının yerini alır.
- **Gösterim koşulu:** Koleksiyonda hiç not yoksa (`collectionHasNotes`) **ve** akış daha önce
  bitirilmediyse ya da geçilmediyse (`help_first_run_dismissed_v1`). Yarıda kapatılırsa sonraki
  açılışta baştan başlar.
- **Bileşen:** önlüklü ayı ve konuşma balonuyla 17 ekran (kurallar `lib/onboarding.ts`, renkler
  `constants/onboardingTheme.ts`): karşılama, hedef branş (ÖSYM 2026/2 tablosu,
  `lib/onboardingBranches.ts`), branş künyesi, sınav tarihi, son deneme puanı, aradaki mesafe,
  iki örnek kart (kayıt tutulmaz), kartların dönüş çizgisi, günlük yeni kart hedefi, görünüm ve çalışma
  yoldaşı, vurgu rengi (Ayarlar › Genel’deki dokuz hazır renk ve artıyla (sonra kalemle) açılan renk alanından kendi
  rengi; akış uygulamanın vurgu rengini kullanır: varsayılan turkuaz, seçilince seçilen renk), kart yazısı boyutu (%80–150, onar adım), hatırlatma, "Planın kuruluyor", hedef kartı, planlar. İlk ekran dışında üstte geri
  düğmesi ve ilerleme çubuğu vardır.
- **Yazdıkları** (`lib/onboardingApply.ts`): görünüm ve vurgu rengi seçildiği an (`themeMode`,
  `accentColor`); kaydırıcı oynatıldıysa kart yazısı boyutu (`cardZoomPercent`); "Planın
  kuruluyor" ekranında sınav tarihi ve yoldaş (Kronometre tercihleri), izin verildiyse
  hatırlatma saati, hedef branş, deneme puanı ve günlük yeni kart hedefi
  (`onboarding_profile_v1`; kuyrukta günlük yeni kart sınırı olmadığı için bir ayara yazılmaz). FSRS anahtarına dokunmaz; yalnızca durumunu yazar.
- **Eylemler:** aşağıdakiler akışı kalıcı kapatır ve hesap kapısının tek seferlik teklifini de
  kapatır (ikinci bir karşılama gelmez). Seçilen ekranı deste listesi, açıldıktan sonra kendi
  üstünde açar (`takePendingWelcomeRoute`), geri dönüş listeye gider.
  1. Son ekranda **Ücretsiz başla** → Desteler
  2. Son ekranda **Çalışma Kartları** kartı → `/catalog`
  3. Son ekranda **Anki’den deste getir** → `DATA_IMPORT_ROUTE` (kanonik `/import`);
     **Kendi kartımı yazayım** → `/editor`
  - İlk ekranda **Şimdilik geç** → Desteler (hiçbir şey yazılmaz); hesaplı derlemede **Hesabın
    var mı? Giriş yap** → `/sign-in`
- **Varsayılan ipucu:** paket dışında kart yokken **Varsayılan** altında kalır (sayfadan bağımsız).

**TR**
- Başlık: Hoş geldiniz
- Metin: TUS’a kartlarla çalışın. Her kart, tam unutmak üzereyken yeniden karşınıza çıkar.
- Grup başlığı: Nasıl başlamak istersiniz?
- Satırlar: **Hazır TUS kartları** — 9.575 kart, ücretsiz · **Kendi kartımı yazayım** — Soru ve
  cevabı siz girin · **Anki’den deste getir** — .apkg, .colpkg veya metin dosyası
- Alt: Şimdilik geç · Hesabınız var mı? Giriş yapın

**EN**
- Title: Welcome
- Text: Study for TUS with flashcards. Each card comes back just before you would forget it.
- Group title: How would you like to start?
- Rows: **Ready-made TUS cards** — 9,575 cards, free · **Write my own card** — Type in a question
  and its answer · **Bring a deck from Anki** — .apkg, .colpkg or text file
- Footer: Skip for now · Have an account? Sign in

| ID | Yer (kontrol, dosya:satır) | Tür | TR | EN | Durum |
| --- | --- | --- | --- | --- | --- |
| help.decks.empty.title | Liste boş durumu, `decks.tsx:2206` | boş durum başlığı | İlk destenizi oluşturun | Create your first deck | Mevcut — koru |
| help.decks.empty.text | aynı, `decks.tsx:2207` | boş durum metni | Alttaki ＋ ile bir deste oluşturun veya ⋮ › İçe aktar ile Anki’den bir deste getirin. | Create a deck with ＋ at the bottom, or bring one in from Anki with ⋮ › Import. | Mevcut — koru (2026-11-07; menü satırının adı **İçe aktar**) |
| help.decks.loadError | Aynı yer; deste listesi yüklenemezse (bugün `decks.tsx:262-266` yalnızca konsola yazar ve boş durumu gösterir) | hata durumu | Desteler yüklenemedi. ↻ ile yeniden deneyin. | Your decks could not be loaded. Tap ↻ to try again. | Yeni |
| help.decks.locked.a11y | Kilitli TUS satırı, `decks.tsx:1388-1391` | erişilebilirlik etiketi | TUS Kartları hazır kart paketi, 9.575 kart. Ücretsiz kurmak için dokunun. | TUS Kartları ready-made card pack, 9,575 cards. Tap to install it for free. | Mevcut — koru (2026-11-07, `help.tusCards.lockedRowA11y` ile aynı) |
| help.decks.locked.meta | Kilitli TUS satırı alt satırı, `decks.tsx:1403-1406` | satır içi | {kart} kart · {ders} ders · {konu} alt deste | {cards} cards · {courses} courses · {topics} subdecks | Mevcut — koru |
| help.decks.locked.installing | aynı, kurulum sırasında, `decks.tsx:1402` | durum | Kartlar kuruluyor… | Installing cards… | Mevcut — koru |
| help.decks.varsayilanHint | **Varsayılan** satırında, yalnızca ilk açılış kartı görünürken; satırın altında küçük metin (`renderDeckRow`, `decks.tsx:1312-1322`, deste kimliği 1) | ipucu | Deste seçmeden eklediğiniz kartlar buraya gelir. | Cards you add without choosing a deck go here. | Mevcut — koru (2026-11-07) |

---

## 2. Desteler ekranı

### help.decks.sheet — "Desteler nasıl okunur?" bilgi sayfası (yeni)
- **Yer (1):** Desteler › sütun başlık satırı, **DESTE** etiketinin hemen sağında küçük **ⓘ**
  (yeni) — `components/decks/DeckListTable.tsx:22`. `InfoCircleGlyph` 15 pt, dokunma alanı
  `hitSlop` ile 44 pt.
- **Yer (2):** Genel bakış › **Yeni / Öğrenme / Tekrar** sayılar kartının sağ üst köşesinde **ⓘ**
  (yeni) — `app/deck-overview.tsx:219-232`.
- **Tetikleyici:** ⓘ'ye dokunma. Erişilebilirlik etiketi: "Sayılar ve satır düğmeleri hakkında" /
  "About the numbers and row controls".
- **Bileşen:** bilgi sayfası (`HelpSheet`, `SwipeDismissSheet` üzerinde; StatsHelpSheet /
  `OptionHelp` kalıbı: title, summary, points[], note, more)
- **Daha fazla bilgi:** `tr/04-decks.md#deck-counts`
- **Durum:** Yeni

**TR**
- Başlık: Desteler nasıl okunur?
- Özet: Her satır bir destedir; üç sayı bugün o destede neyin beklediğini gösterir. Üst destenin
  sayıları alt destelerini de kapsar.
- Maddeler:
  (1) **Yeni:** Henüz hiç görmediğiniz kartların tamamı. Yeni kartlarda günlük sınır yoktur.
  (2) **Öğrenme:** Şimdi veya birkaç dakika içinde sırası gelecek öğrenme kartları.
  (3) **Tekrar:** Bugün vadesi gelen tekrarlar, günlük tekrar limitinizden kalan kadar.
  (4) Deste adına dokunmak çalışmayı başlatır. **⠿** ile sürükleyip taşırsınız; **•••** genel
  bakışı, adlandırmayı, silmeyi ve diğer işlemleri açar.
- Not: Askıya alınmış ve gömülü kartlar sayılmaz. Liste açıkken sayıları yenilemek için ↻'ye
  dokunun.

**EN**
- Title: How to read your decks
- Summary: Each row is a deck; the three numbers show what is waiting in it today. A parent
  deck's numbers include its subdecks.
- Points:
  (1) **New:** all cards you have never seen. New cards have no daily limit.
  (2) **Learn:** learning cards due now or within a few minutes.
  (3) **Review:** reviews due today, up to what is left of your daily review limit.
  (4) Tap a deck name to start studying. Drag **⠿** to move a deck; **•••** opens the overview,
  renaming, deleting and more.
- Note: Suspended and buried cards are not counted. Tap ↻ to refresh the numbers while the list is
  open.

| ID | Yer (kontrol, dosya:satır) | Tür | TR | EN | Durum |
| --- | --- | --- | --- | --- | --- |
| help.decks.refresh.a11y | Başlık **↻**, `decks.tsx:2222` | erişilebilirlik etiketi | Desteleri yenile | Refresh decks | Mevcut — koru |
| help.decks.refresh.hint | aynı | erişilebilirlik ipucu | Bugünkü sayıları yeniden hesaplar. | Recalculates today's numbers. | Yeni |
| help.decks.name.a11y | Deste adı, `decks.tsx:1309` | erişilebilirlik etiketi | {deste} destesini çalış | Study {deck} deck | Mevcut — koru |
| help.decks.menuButton.a11y | Satır **•••**, `decks.tsx:1358` | erişilebilirlik etiketi | {deste} deste menüsü | {deck} deck menu | Mevcut — koru (2026-11-07) |
| help.decks.dragHandle.a11y | **⠿**, `decks.tsx:1337-1338` | erişilebilirlik etiketi + ipucu | {deste} destesini taşı · Satırın üstüne veya altına bırakarak sıralayın; ortasına bırakarak alt deste yapın | Move {deck} deck · Drop at a row edge to reorder, or at its center to make a subdeck | Mevcut — koru |
| help.decks.dragHandle.catalogA11y | Soluk **⠿**, TUS Kartları destelerinde, `decks.tsx:1344-1352` | erişilebilirlik etiketi | Hazır paket desteleri taşınamaz | Ready-made pack decks cannot be moved | Mevcut — koru (2026-11-07, `help.tusCards.dragHandleA11y` metniyle). Filtrelenmiş destede eski metin kalır. |
| help.decks.drag.* | Sürükleme geri bildirimleri, `decks.tsx:338-357, 2392-2394, 2536` | satır içi | (mevcut dört cümle, ↑ Ana seviyeye bırak, "… taşınıyor") | (same) | Mevcut — koru |
| help.decks.overflow.import | **⋮** › 2. satır, `decks.tsx:2269` (`t('root.import')`) | menü etiketi | İçe aktar | Import | Mevcut — koru (2026-11-08; kod zaten `t('root.import')` = **İçe aktar** / **Import** gösteriyordu, yeni anahtar gerekmedi. Eski metin: "Deste içe aktar" / "Import deck") |
| help.decks.overflow.backupHint | **⋮** › **Yedek oluştur**, `decks.tsx:2282` | erişilebilirlik ipucu | Yedekler ekranını açar; yedeği orada adlandırıp alırsınız. | Opens Backups, where you name and create the backup. | Yeni |
| help.decks.bottomBrowser.hint | Alt çubuk **Kartlarım**, `decks.tsx:2508` | erişilebilirlik ipucu | Bütün koleksiyonu açar. Tek bir deste için deste menüsünden Kartlara göz at'ı kullanın. | Opens the whole collection. For one deck, use Browse cards in the deck menu. | Yeni |

---

## 3. ＋ menüsü

Etiketler kısa ve doğru; görünür alt yazı eklenmez, yalnızca erişilebilirlik ipuçları.

| ID | Yer (kontrol, dosya:satır) | Tür | TR | EN | Durum |
| --- | --- | --- | --- | --- | --- |
| help.decks.add.filteredHint | **Filtrelenmiş deste oluştur**, `decks.tsx:2452-2463` | erişilebilirlik ipucu | Bir aramaya uyan kartları geçici bir destede toplar. | Gathers cards matching a search into a temporary deck. | Yeni |
| help.decks.add.noteHint | **Kart ekle** / **Add note**, `decks.tsx:2477-2489` | erişilebilirlik ipucu | En son çalıştığınız desteye kart ekler. | Adds a card to the deck you studied last. | Yeni |

---

## 4. Deste oluştur, Yeniden adlandır, Alt deste oluştur

| ID | Yer (kontrol, dosya:satır) | Tür | TR | EN | Durum |
| --- | --- | --- | --- | --- | --- |
| help.decks.create.hint | **Deste oluştur** kutusu, **Deste adı** alanının altında, `decks.tsx:2314-2325` | ipucu (satır içi) | Alt deste için iki nokta üst üste kullanın: Farmakoloji::Antibiyotikler | For a subdeck, use a double colon: Pharmacology::Antibiotics | Yeni |
| help.decks.create.exists | Aynı kutu, **Oluştur**'dan sonra ad zaten varsa (`createDeck` mevcut desteyi döndürür, `lib/deckStore.ts:438-441`) | bildirim | “{ad}” zaten vardı; yeni deste açılmadı. | “{name}” already existed, so no new deck was created. | Yeni |
| help.decks.create.error | Aynı kutu, hata, `decks.tsx:400` | uyarı | (nedeni göster: `userFacingErrorMessage(e, …)`, Alt deste'deki gibi) Deste oluşturulamadı. | Could not create the deck. | Mevcut — koru (2026-11-08; `userFacingErrorMessage(e, …)` nedeni gösterir, teknik hata ise "Deste oluşturulamadı." kalır. Eski metin: yalnızca "Deste oluşturulamadı.") |
| help.decks.rename.hint | **Desteyi yeniden adlandır** kutusu, **Yeni ad** alanının altında, `decks.tsx:1510-1521` | ipucu (satır içi) | Yalnızca ad değişir. Başka bir destenin altına taşımak için satırdaki ⠿ tutamacını sürükleyin. | Only the name changes. To move the deck under another deck, drag the ⠿ handle on its row. | Yeni |
| help.decks.subdeck.hint | **Alt deste oluştur** kutusu, **Ad** alanının altında, `decks.tsx:1555-1565` | ipucu (satır içi) | Yeni alt deste varsayılan ayar grubuyla başlar. | The new subdeck starts on the default preset. | Yeni |
| help.decks.description.hint | **DESTE AÇIKLAMASI** sayfası, alanın altında, `decks.tsx:1597-1606` | ipucu (satır içi) | Genel bakış'ta düz metin olarak görünür. | Shown as plain text on the deck overview. | Yeni |
| help.decks.catalog.* | "Korumalı Deste" uyarıları, `decks.tsx:608, 617, 657, 863` | uyarı | (mevcut) | (same) | Mevcut — koru |

---

## 5. Deste menüsü (•••) ve sonuç mesajları

| ID | Yer (kontrol, dosya:satır) | Tür | TR | EN | Durum |
| --- | --- | --- | --- | --- | --- |
| help.decks.menu.add | Menü maddesi **Ekle**, `decks.tsx:1448` | menü etiketi | Kart ekle | Add note | Mevcut — koru (2026-11-08; `lib/deckRowMenu.ts` `deckRowMenuLabel`. Eski metin: "Ekle" / "Add") |
| help.decks.menu.shortcutHint | **Kısayol oluştur**, `decks.tsx:1486` | erişilebilirlik ipucu | Bu desteyi açan bir kestirmeyi Apple Kestirmeler'e ekler. | Adds a shortcut that opens this deck to Apple Shortcuts. | Yeni (iPhone; webde: "Desteyi açan bağlantıyı panoya kopyalar." / "Copies a link that opens this deck.") |
| help.decks.shortcut.failed | iPhone, kestirme sonucu iptal dışında başarısızsa, `decks.tsx:726-732` | uyarı | Kestirme eklenemedi. Lütfen tekrar deneyin. | The shortcut could not be added. Please try again. | Mevcut — koru (2026-11-08; Expo Go metni yalnızca `__DEV__` ve `unavailable` için kalır. Eski metin: "Bu özellik Expo Go yerine TusAnkim uygulama yapısında çalışır…") |
| help.decks.shortcut.added | `decks.tsx:714-720` | uyarı | (mevcut) | (same) | Mevcut — koru |
| help.decks.delete.confirm | **Desteyi sil** onayı, normal deste, `decks.tsx:841` | onay metni | “{deste}”, tüm alt desteleri ve içindeki kartlarla birlikte silinecek. Başka destelerde kartı olan notlar ve tekrar geçmişiniz korunur. Hemen sonra çıkan pencerede Geri al ile geri getirebilirsiniz. | “{deck}” and all of its subdecks and cards will be deleted. Notes with cards in other decks and your review history are kept. You can bring it back with Undo in the window that follows. | Mevcut — koru (2026-11-08; notların ve tekrar geçmişinin korunduğu `deleteDeck` içinde doğrulandı. Eski metin: "… Silme sonrasında geri alabilirsiniz.") |
| help.decks.delete.confirmDefault | Aynı onay, deste kimliği 1 (**Varsayılan**) | onay metni | “{deste}” destesi kaldırılamaz: içindeki kartlar ve alt desteler silinir, deste boş kalır. Hemen sonra Geri al ile geri getirebilirsiniz. | The “{deck}” deck cannot be removed: its cards and subdecks are deleted and the deck stays empty. You can bring them back with Undo right after. | Yeni |
| help.decks.delete.doneFiltered | Silme sonucu, filtrelenmiş deste, `decks.tsx:847` | uyarı metni | Kartlar kendi destelerine döndü. | Its cards are back in their own decks. | Mevcut — koru (2026-11-08; filtrelenmiş destenin kartları kendi destelerinde durduğu için sayım genellikle 0'dı. Eski metin: "{n} kart etkilendi.") |
| help.decks.delete.undoExpired | Geri al başarısızsa, `lib/noteDeletion.ts` `captureDeletion` | uyarı | Bu silme artık geri alınamaz. | This deletion can no longer be undone. | Mevcut — koru (2026-11-08; anahtar `decks.deletionUndoExpired`, deste/not silmenin Geri al uyarısında görünür. Eski metin yalnızca İngilizce) |
| help.filtered.rebuilt | **Yeniden oluştur** sonucu, `decks.tsx:806` ve `app/deck-overview.tsx:148` | uyarı | Kartlar kayıtlı arama ve sıralama kurallarıyla yeniden toplandı ({n} kart). | Cards were gathered again using the saved search and sort rules ({n} cards). | Mevcut — koru (2026-11-08; iki yer aynı cümleyi kullanır, sayı `filteredDeckBuiltCount` ile okunur. Başlık iki yerde de "Deste yeniden oluşturuldu" / "Deck rebuilt". Eski metin sayı vermiyordu, Genel bakış'ta "…kayıtlı filtre kurallarıyla…" diyordu) |
| help.filtered.rebuiltEmpty | Aynı yer, toplanan kart 0 ise | uyarı | Aramaya uyan kart bulunamadı; deste boş. Filtre seçeneklerinden aramayı değiştirebilirsiniz. | No cards match the search, so the deck is empty. You can change the search in the filtered deck options. | Yeni |
| help.decks.empty.confirm | **Desteyi boşalt** onayı, `decks.tsx:873-874` | onay metni | (mevcut) | (same) | Mevcut — koru |

### Kütüphane hata metinleri (yalnızca Türkçe; İngilizce arayüzde de Türkçe görünüyor)
Bu metinler `userFacingErrorMessage` ile olduğu gibi kullanıcıya ulaşır (`lib/userFacingError.ts:36-53`).
`translateActive` anahtarına çevrilmeli.

| ID | Kaynak | TR | EN | Durum |
| --- | --- | --- | --- | --- |
| decks.filteredCannotBeSubdeck | `lib/deckStore.ts:376, 538, 576` | Filtrelenmiş bir deste alt deste olamaz. | A filtered deck cannot be a subdeck. | Mevcut — koru (2026-11-08; `translateActive`) |
| decks.cannotMoveIntoOwnSubdeck | `lib/deckStore.ts:379, 541` | Bir deste kendi altındaki bir desteye taşınamaz. | A deck cannot be moved into one of its own subdecks. | Mevcut — koru (2026-11-08; `translateActive`) |
| decks.filteredCannotHaveSubdecks | `lib/deckStore.ts:386, 449, 544` | Filtrelenmiş bir destenin alt destesi olamaz. | A filtered deck cannot have subdecks. | Mevcut — koru (2026-11-08; `translateActive`) |
| decks.cannotNestUnderCatalog | `lib/deckStore.ts:535` | TUS Kartları destelerinin altına deste taşınamaz. | Decks cannot be moved under TUS Kartları decks. | Mevcut — koru (2026-11-08; `translateActive`, yeniden adlandırma ve sürükleme yolunda. Eski metin: "Katalog desteleri altına başka deste taşınamaz.") |
| decks.targetNotFound | `lib/deckStore.ts:543, 590` | Hedef deste bulunamadı. | The target deck could not be found. | Mevcut — koru (2026-11-08; `translateActive`) |
| decks.notFound | `lib/deckStore.ts:568, 585` | Deste bulunamadı. | The deck could not be found. | Mevcut — koru (2026-11-08; `translateActive`; "Taşınan deste bulunamadı." da bu metne geçti) |
| decks.cannotPlaceBesideOwnSubdeck | `lib/deckStore.ts:571` | Bir deste kendi altındaki bir destenin yanına taşınamaz. | A deck cannot be placed next to one of its own subdecks. | Mevcut — koru (2026-11-08; `translateActive`) |
| catalog.deckNotDeletable | `lib/catalogProtection.ts` `assertCatalogDeckNotDeletable` | TUS Kartları desteleri silinemez. | TUS Kartları decks cannot be deleted. | Mevcut — koru (2026-11-08; iddia düzeltildi: Ayarlar'da paketi kaldıran bir seçenek yok, yalnızca **Koleksiyonu sıfırla** her şeyle birlikte kaldırır. Metin `in-app/09-tus-cards.md` `help.tusCards.deckNotDeletable` ile aynı. Eski metin: "Katalog desteleri silinemez. Kataloğu Ayarlar ekranından kaldırabilirsiniz.") |
| catalog.deckNotRenamable | `lib/catalogProtection.ts:156` | TUS Kartları desteleri yeniden adlandırılamaz. | TUS Kartları decks cannot be renamed. | Mevcut — koru (2026-11-08; `translateActive`. Eski metin: "Katalog desteleri yeniden adlandırılamaz.") |

---

## 6. Genel bakış

Sayılar kartının ⓘ'si `help.decks.sheet` sayfasını açar (bölüm 2). Mevcut düğme alt yazıları
yeterli ve korunur: `deck-overview.tsx:302, 313, 320, 330` (Mevcut — koru); boş/bitmiş notları
`deck-overview.tsx:275-277` (Mevcut — koru).

| ID | Yer (kontrol, dosya:satır) | Tür | TR | EN | Durum |
| --- | --- | --- | --- | --- | --- |
| help.overview.unburyHint | **💤 … gömülü kartı şimdi aç** düğmesinin altında küçük metin, `deck-overview.tsx:252-256` | ipucu (satır içi) | Gömülü kartlar bir sonraki çalışma gününde kendiliğinden geri gelir. | Buried cards come back on their own on the next study day. | Yeni |
| help.overview.modePill | Filtrelenmiş deste **KAYITLI ARAMA** kartındaki **Önizleme / Yeniden zamanla** etiketi, `deck-overview.tsx:238-242` | erişilebilirlik etiketi | Önizleme: cevaplar kartların programını değiştirmez. · Yeniden zamanla: cevaplar kartların programını günceller. | Preview: answers do not change the cards' schedule. · Reschedule: answers update the cards' schedule. | Yeni |
| help.overview.navMore.a11y | Sağ üst **•••**, `deck-overview.tsx:191` | erişilebilirlik etiketi | Deste seçenekleri | Deck options | Mevcut — koru (görsel olarak dişli simgesi önerilir; deste listesindeki ••• menü açar) |
| help.overview.emptyDisabledHint | **Boşalt** devre dışıyken, `deck-overview.tsx:286-292` | erişilebilirlik ipucu | Çalışmaya hazır kart yokken kullanılamaz. Deste menüsündeki Desteyi boşalt her zaman çalışır. | Not available while no cards are ready. Empty deck in the deck menu always works. | Yeni (davranış hizalanırsa gereksiz olur; ekip notuna bakın) |

---

## 7. Filtrelenmiş deste formu (Desteler'den: oluşturma ve Filtre seçenekleri)

> **2026-10-30:** İki form birleşti. Oluşturma (Desteler ＋, Kartlarım •••) ve Filtre seçenekleri
> (Desteler •••, Genel bakış, çalışma ekranı) artık tek bileşen: `components/FilteredDeckOptionsModal.tsx`;
> yardım sayfası `components/filtered-deck/FilteredDeckHelpSheet.tsx` (giriş, 4 adım ve "Bilmeniz
> gerekenler" korundu). Bu bölümdeki `decks.tsx` satır numaraları kaldırılan forma aittir; ⌕ uyarısı
> kısa metni, "Dahil edilemeyen kartlar" sayılı metni ve sıralama listesi FSRS'e göre süzülmüş
> listeyi kullanır.

### help.filtered.sheet — "Filtrelenmiş desteler" yardımı (mevcut — genişlet)
- **Yer:** Form araç çubuğunun **?** düğmesi (`decks.tsx:1720-1729`, etiket
  "Filtrelenmiş deste yardımı"), açılan kart `decks.tsx:2009-2110`
- **Durum:** Mevcut — genişlet. Giriş, 4 adım ve "Dikkat edilecek noktalar" korunur. Eklenecekler:
  - 4. adımın sonuna (TR): "Önizlemede Tekrar kartı 1 dakika, Zor 10 dakika sonra getirir; İyi ve
    Kolay oturumdan çıkarır." · (EN): "In preview, Again brings the card back after 1 minute and
    Hard after 10 minutes; Good and Easy remove it from the session."
  - "Dikkat edilecek noktalar"a (TR): "Çalıştıkça yeni kart eklenmez; bitirdiğiniz kartlar kendi
    destelerine döner." · (EN): "No new cards are added while you study; cards you finish go back
    to their own decks."
  - **Anladım**'ın soluna **Daha fazla bilgi** → `tr/11-filtered-decks.md#what-are-filtered-decks`

### help.filtered.optionsSheet — "Filtrelenmiş deste nasıl çalışır?" (mevcut — genişlet)
- **Yer:** Genel bakış › **Filtre seçenekleri** › **?** (`components/FilteredDeckOptionsModal.tsx:220-230`),
  sayfa `FilteredDeckOptionsModal.tsx:544-567`
- **Durum:** Mevcut — genişlet: alt kısma **Daha fazla bilgi** →
  `tr/11-filtered-decks.md#what-are-filtered-decks`; 3. adıma önizleme gecikmeleri cümlesi
  (yukarıdakiyle aynı).

### help.filtered.orders — Sıralama seçeneklerinin alt yazıları (yeni)
- **Yer:** **Kartların seçilme sırası** sayfası, her seçeneğin etiketinin altında tek satır
  (`decks.tsx:2127-2139`; `FilteredDeckOptionsModal.tsx:533-538`)
- **Daha fazla bilgi:** `tr/11-filtered-decks.md#order`
- **Durum:** Yeni

| Sıra | TR | EN |
| --- | --- | --- |
| 0 En eski görülen önce / Oldest seen first | En uzun süredir görmedikleriniz önce | Cards you haven't seen for longest first |
| 1 Rastgele / Random | Karışık sıra | Shuffled |
| 2 Aralıklar (artan) / Increasing intervals | En kısa aralıklı kartlar önce | Shortest intervals first |
| 3 Aralıklar (azalan) / Decreasing intervals | En uzun aralıklı kartlar önce | Longest intervals first |
| 4 En çok unutulan / Most lapses | En çok unuttuklarınız önce | Most-forgotten cards first |
| 5 Ekleniş sırası / Order added | En eski notlar önce | Oldest notes first |
| 6 Vade sırası / Order due | En çok bekleyen kartlar önce | Longest-waiting cards first |
| 7 Son eklenen önce / Latest added first | En yeni notlar önce | Newest notes first |
| 8 Hatırlanabilirlik (artan) / Ascending retrievability | FSRS: hatırlama ihtimali en düşükler önce | FSRS: lowest chance of recall first |
| 9 Hatırlanabilirlik (azalan) / Descending retrievability | FSRS: hatırlama ihtimali en yüksekler önce | FSRS: highest chance of recall first |
| 10 Göreceli gecikme / Relative overdueness | Aralığına göre en çok gecikenler önce | Most overdue for their interval first |

| ID | Yer (kontrol, dosya:satır) | Tür | TR | EN | Durum |
| --- | --- | --- | --- | --- | --- |
| help.filtered.searchHint | **Ara** alanının altında, `decks.tsx:1783-1805`; `FilteredDeckOptionsModal.tsx:278-300` | ipucu (satır içi) | Kartlarım'daki arama diliyle yazın. ⌕ kaç kartın eşleştiğini gösterir. | Uses the Card Browser search language. ⌕ shows how many cards match. | Yeni |
| help.filtered.deckRowHint | **Deste** satırı, `decks.tsx:1762-1779`; `FilteredDeckOptionsModal.tsx:257-274` | erişilebilirlik ipucu | Seçilen deste aramaya deck: terimi olarak yazılır; Tüm desteler bu terimi kaldırır. | The chosen deck is written into the search as a deck: term; All decks removes it. | Yeni |
| help.filtered.limitSublabel | **Kart limiti** alt satırı, 1. filtre, `FilteredDeckOptionsModal.tsx` | alt yazı | Desteye alınacak en fazla kart sayısı (1–99.999) | Maximum cards to gather into this deck (1–99,999) | Mevcut — koru (2026-11-08; form artık tek: `FilteredDeckOptionsModal.tsx`, 1. filtrenin limiti. 0 yazılırsa varsayılan limit kullanılır, bu yüzden aralık 1–99.999) |
| help.filtered.searchInfo | **⌕** uyarısı, `FilteredDeckOptionsModal.tsx` `showSearchInfo` | uyarı | Bu sorguyla {n} uygun kart bulundu.\n\nÖrnekler: is:due -is:buried · rated:7:1 · tag:etiket · deck:"Deste" is:new | Found {n} matching cards for this query.\n\nExamples: is:due -is:buried · rated:7:1 · tag:name · deck:"Deck" is:new | Mevcut — koru (2026-11-08; arama metni mesajda tekrarlanmadı: `alert` 600 karakteri aşan veya teknik görünen mesajı genel hataya çevirir. Eski metin: "{n} uygun kart bulundu. Sorguları boşlukla birleştirin…" — uzun terim listesi daha önce kısalmıştı) |
| help.filtered.excluded | **Dahil edilemeyen kartları göster**, `FilteredDeckOptionsModal.tsx` `showExcluded` (deste listesi ve Genel bakış aynı formu açar) | uyarı | {n} kart dahil edilemiyor · Bu kartlar aramayla eşleşiyor ama askıya alınmış veya gömülü oldukları için alınamıyor. | {n} cards are excluded · These cards match the search but cannot be gathered because they are suspended or buried. | Mevcut — koru (2026-11-08; deste listesinin formu Genel bakış'takiyle birleşti ve sayıyı zaten `getFilteredDeckExcludedCount` ile veriyordu; gövde yeni metne geçti. Hiç kart yoksa: "Aramayla eşleşen kartlardan hiçbiri askıya alınmış veya gömülü değil." / "None of the cards matching the search are suspended or buried.") |
| help.filtered.excludedOverview | Aynı düğme, Genel bakış formu, `FilteredDeckOptionsModal.tsx:196-197` | uyarı | Bu kartlar sorguyla eşleşiyor ama askıya alınmış veya gömülü oldukları için alınamıyor. | These cards match the query but cannot be gathered because they are suspended or buried. | Mevcut — koru (2026-11-08; `help.filtered.excluded` ile aynı yer. İngilizce boş durum metnindeki "or in another filtered deck" de kaldırıldı; sayım yalnızca `queue < 0` kartlarıdır) |
| help.filtered.noMatch | **Eşleşen kart yok**, `FilteredDeckOptionsModal.tsx` `saveAndBuild` | uyarı | (mevcut TR) | No deck could be built with these filters. Change the search or enable “Build even if empty”. (editing: The deck could not be rebuilt with these filters. Change the search or enable “Update even if empty”.) | Mevcut — koru (2026-11-08; kod zaten etiketle aynı adı veriyor: oluştururken “Boş olsa bile oluştur” / “Build even if empty”, düzenlerken “Boş olsa bile güncelle” / “Update even if empty”; önerilen “Create/update even if empty” hiçbir etikette yok, kullanılmadı) |
| help.filtered.emptySearch | **Oluştur**'a arama boşken basılınca, `decks.tsx:567-568` (bugün sessizce hiçbir şey olmuyor) | uyarı | Arama boş · Kartları seçmek için bir arama yazın veya Deste satırından bir deste seçin. | Search is empty · Type a search or choose a deck in the Deck row to select cards. | Yeni |
| help.filtered.nameTaken | **Oluştur** sonrası, ad doluysa, `decks.tsx:579` | bildirim | “{ad}” kullanılıyordu; deste “{yeniAd}” adıyla oluşturuldu. | “{name}” was taken, so the deck was created as “{newName}”. | Yeni |
| help.filtered.toggles | Anahtar alt yazıları, `decks.tsx:1853, 1962-1964, 1984`; `FilteredDeckOptionsModal.tsx:344, 449-451, 494` | alt yazı | (mevcut) | (same) | Mevcut — koru |
| help.filtered.previewDelays | Önizleme gecikmeleri açıklaması, `FilteredDeckOptionsModal.tsx:478-483` | alt yazı | (mevcut) | (same) | Mevcut — koru |

---

## 8. Özel çalışma

| ID | Yer (kontrol, dosya:satır) | Tür | TR | EN | Durum |
| --- | --- | --- | --- | --- | --- |
| help.customStudy.caption.reviewLimit | **Bugünkü tekrar kart limitini artır** etiketinin altında, `components/CustomStudyModal.tsx:564-584` | alt yazı | Oturum kurmaz; yalnızca bugünkü limiti değiştirir. | Builds no session; changes today's limit only. | Yeni |
| help.customStudy.caption.forgot | **Unutulan kartları tekrarla** altında | alt yazı | Tekrar dediğiniz kartlar; programları değişmez. | Cards you answered Again; their schedule doesn't change. | Yeni |
| help.customStudy.caption.ahead | **İleriye çalış** altında | alt yazı | Yakında vadesi gelecek kartlar; normal programa işler. | Cards due soon; counts as normal study. | Yeni |
| help.customStudy.caption.preview | **Yeni kartları önizle** altında | alt yazı | Son eklenen yeni kartlar; programları değişmez. | Recently added new cards; their schedule doesn't change. | Yeni |
| help.customStudy.caption.cram | **Kart durumuna veya etikete göre çalış** altında | alt yazı | Yeni, zamanı gelmiş veya bütün kartlar; etiketle daraltılabilir. | New, due or all cards; can be narrowed by tag. | Yeni |
| help.customStudy.limitHint | Sayı satırının altında, yalnızca tekrar limiti seçiliyken, `CustomStudyModal.tsx:590-620` | ipucu (satır içi) | Yalnızca bugün geçerlidir; eksi değer limiti azaltır. Üst desteler, Limitler en üst desteden başlasın açıksa birlikte artar. | Today only; a negative value lowers the limit. Parent decks go up too when Limits start from top is on. | Yeni |
| help.customStudy.note | Alt not, `CustomStudyModal.tsx:647-652` | dipnot | (mevcut) + bağlantı **Daha fazla bilgi** → `help?article=filtered-decks&section=custom-study-options` | (same) + **Learn more** | Mevcut — koru (2026-11-08; not yalnızca oturum kuran dört seçenekte, `buildsSession`, görünür) · **Daha fazla bilgi** bağlantısı: Bekliyor (2026-11-08: Yardım merkezi yok) |
| help.customStudy.noCards | **Tamam** devre dışıyken düğmenin üstünde, `CustomStudyModal.tsx:262-263, 667-675` | ipucu (satır içi) | Bu destede çalışılacak kart yok. | This deck has no cards to study. | Yeni |
| help.customStudy.requireHint | **Seçmeli çalışma**, "Şu etiketlerden en az biri gerekli:" satırının altında, `CustomStudyModal.tsx:532-552` | ipucu (satır içi) | Kutuyu işaretlemezseniz bu listedeki seçimler kullanılmaz. | If the box is not ticked, choices in this list are not used. | Yeni |
| help.customStudy.messages | Uyarılar, `CustomStudyModal.tsx:280-296, 319-337, 382-390` | uyarı | (mevcut) | (same) | Mevcut — koru |

---

## 9. Deste seçici

| ID | Yer (kontrol, dosya:satır) | Tür | TR | EN | Durum |
| --- | --- | --- | --- | --- | --- |
| help.deckPicker.noMatch | Arama sonucu boş, her çağrıdaki `emptySearchLabel` (ör. `decks.tsx:2155`, `app/editor.tsx:1576-1585`) | boş durum | Aramanızla eşleşen deste yok. Kelimelerin başını yazın; örneğin “farm”. | No decks match your search. Type the start of a word, for example “anat”. | Mevcut — koru (2026-11-08; deste seçicinin bütün çağrılarında. Arama kelime başlarıyla eşleşir, `matchesSearch`. İngilizce örnek “anat”: “pharm” Türkçe adlı Farmakoloji destesini bulmaz. Eski metin yalnızca ilk cümle) |
| help.deckPicker.createDescription | **Yeni deste oluştur** paneli, `components/DeckPickerModal.tsx:273-276` | açıklama | (mevcut cümle) + Alt deste için Üst::Alt yazın. Bu adda bir deste varsa o deste seçilir. | (existing sentence) + For a subdeck, type Parent::Child. If a deck with this name exists, it is selected. | Mevcut — genişlet |

---

## 10. Kenar çubuğu (yalnızca web, pencere ≥768 px)

| ID | Yer (kontrol, dosya:satır) | Tür | TR | EN | Durum |
| --- | --- | --- | --- | --- | --- |
| help.sidebar.deckChevron.a11y | Deste ağacındaki ok, `components/Sidebar.tsx:149` | erişilebilirlik etiketi | Alt desteleri göster / Alt desteleri gizle | Show subdecks / Hide subdecks | Mevcut — koru (2026-11-08; yeni anahtarlar `sidebar.showSubdecks` / `sidebar.hideSubdecks`; ders listesindeki ok "Konuları göster/gizle" olarak kalır. Eski metin: "Konuları göster/gizle") |
| help.sidebar.deckCount.a11y | Deste rozetleri, `Sidebar.tsx:188-192` | erişilebilirlik etiketi | {n} kart | {n} cards | Yeni (rozet toplam kart sayısıdır, deste listesindeki bugünkü sayılardan farklı) |
