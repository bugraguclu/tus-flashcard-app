# FSRS yardım metni: İngilizce birimler

[Türkçe ve kanıtlar](fsrs-help-claims.md).

### FSRS-EN-01

[docs/user-guide/en/07-fsrs.md:17](../../docs/user-guide/en/07-fsrs.md#L17) — **Model/kod kapsamı**.

Metin: FSRS-6 is an alternative scheduler that calculates when your cards come back. It builds a recall model from your review history and sets the interval according to the desired retention you choose. Its settings are in the **FSRS** card on the **Deck Options** screen. See Deck options.

Alternatif FSRS-6 ve seçenek ekranı kodda var; hatırlama kişisel ölçüm olarak sunulmaz.

Kanıt: [FSRS-HELP-CORE](fsrs-help-claims.md#fsrs-help-core); [FSRS-HELP-CONTROLS](fsrs-help-claims.md#fsrs-help-controls).

Önce: FSRS is the second scheduler that calculates when your cards come back. It estimates from your review history how well you remember each card and sets the interval according to the retention you choose. Its settings are in the **FSRS** card on the **Deck Options** screen. See Deck options.

### FSRS-EN-02

[docs/user-guide/en/07-fsrs.md:26](../../docs/user-guide/en/07-fsrs.md#L26) — **Genelleme düzeltildi**.

Metin: The classic scheduler uses ease, the answer and other settings to calculate intervals; it does not simply multiply by ease after every successful answer. FSRS-6 keeps two model values for each card:

Klasik aralık cevaba/ayarlara bağlıdır; her başarılı cevap ease ile basit çarpım değildir.

Kanıt: [FSRS-HELP-CORE](fsrs-help-claims.md#fsrs-help-core).

Önce: With the classic scheduler every card has an ease multiplier, and the interval grows by that multiplier after each successful review. FSRS keeps two numbers for each card instead:

### FSRS-EN-03

[docs/user-guide/en/07-fsrs.md:29](../../docs/user-guide/en/07-fsrs.md#L29) — **Model tanımı**.

Metin: - **Stability:** the number of days until the model's recall probability falls to 90%; it is not a directly measured personal forgetting time. Answers update it.

Stability modelde %90 süresidir, kişinin doğrudan ölçülmüş unutma süresi değildir.

Kanıt: [FSRS-HELP-CORE](fsrs-help-claims.md#fsrs-help-core).

Önce: - **Stability:** the number of days until your chance of recalling the card falls to 90%. It grows as you recall the card successfully.

### FSRS-EN-04

[docs/user-guide/en/07-fsrs.md:31](../../docs/user-guide/en/07-fsrs.md#L31) — **Model tanımı**.

Metin: - **Difficulty:** the model's value for the card, from 1 to 10; answers update it.

Difficulty 1–10 sınırlı ve yanıtla güncellenen durumdur; unutma sıklığının doğrudan sayımı değildir.

Kanıt: [FSRS-HELP-CORE](fsrs-help-claims.md#fsrs-help-core).

Önce: - **Difficulty:** how hard the card is for you (1–10). It rises on cards you often forget.

### FSRS-EN-05

[docs/user-guide/en/07-fsrs.md:33](../../docs/user-guide/en/07-fsrs.md#L33) — **Kapsam düzeltildi**.

Metin: FSRS estimates **Retrievability** from stability and time since the last review. It selects a base interval for your **Desired retention**; rounding, maximum interval and day distribution can change the actual due date. The target does not guarantee actual recall or exam results. You can see a card's values on the **Card Info** screen; see Card Browser and search.

R kararlılık/geçen süreyle hesaplanır; hedef aralığı yuvarlama, sınır ve dağıtım etkiler. Kart bilgisi gösterimi read-only testlidir.

Kanıt: [FSRS-HELP-CORE](fsrs-help-claims.md#fsrs-help-core); [FSRS-HELP-MEMORY](fsrs-help-claims.md#fsrs-help-memory).

Önce: From these two numbers FSRS calculates your current chance of recalling the card (**Retrievability**). It schedules the next review for the day this chance falls to your **Desired retention**. You can see a card's values on the **Card Info** screen; see Card Browser and search.

### FSRS-EN-06

[docs/user-guide/en/07-fsrs.md:39](../../docs/user-guide/en/07-fsrs.md#L39) — **Kodla çelişen dışlama düzeltildi**.

Metin: Configured learning and relearning steps are used. With an empty steps field and parameters that support short-term scheduling, FSRS can also choose a within-day interval; an empty field does not guarantee a short interval.

Boş adımlarda destekleyen parametrelerle gün içi FSRS vardır; kısa aralık zorunlu değildir.

Kanıt: [FSRS-HELP-CORE](fsrs-help-claims.md#fsrs-help-core).

Önce: Learning and relearning steps work the same with FSRS on; FSRS only chooses the day-scale intervals.

### FSRS-EN-07

[docs/user-guide/en/07-fsrs.md:46](../../docs/user-guide/en/07-fsrs.md#L46) — **Yönlendirme kapsamı düzeltildi**.

Metin: 1. Open **Deck Options** for a normal deck; filtered decks have different settings.

FSRS formu normal deste seçeneklerindedir; filtrelenmiş deste kendi formunu kullanır.

Kanıt: [FSRS-HELP-CONTROLS](fsrs-help-claims.md#fsrs-help-controls).

Önce: 1. Open the **Deck Options** screen of any deck.

### FSRS-EN-08

[docs/user-guide/en/07-fsrs.md:47](../../docs/user-guide/en/07-fsrs.md#L47) — **Kod karşılığı var**.

Metin: 2. In the **FSRS** card, turn on **Use the FSRS scheduler**.

FSRS anahtarı formda mevcuttur; değişiklik Kaydet ile koleksiyon ayarına gider.

Kanıt: [FSRS-HELP-CONTROLS](fsrs-help-claims.md#fsrs-help-controls).

### FSRS-EN-09

[docs/user-guide/en/07-fsrs.md:48](../../docs/user-guide/en/07-fsrs.md#L48) — **Kod karşılığı var**.

Metin: 3. Tap **Save**.

Kaydet taslak değişikliklerini uygular; fiziksel iPhone tap-through bu kayıtta yoktur.

Kanıt: [FSRS-HELP-CONTROLS](fsrs-help-claims.md#fsrs-help-controls).

### FSRS-EN-10

[docs/user-guide/en/07-fsrs.md:50](../../docs/user-guide/en/07-fsrs.md#L50) — **Kodla karşılaştırıldı**.

Metin: The switch applies to **the whole collection**: turning it on in one deck turns it on for every deck. Desired retention and the parameters belong to the preset; each preset uses its own values.

Anahtar koleksiyon düzeyi; hedef/parametre ayar grubu ve hedefte deck override kapsamındadır.

Kanıt: [FSRS-HELP-CONTROLS](fsrs-help-claims.md#fsrs-help-controls); [FSRS-HELP-RETENTION](fsrs-help-claims.md#fsrs-help-retention).

### FSRS-EN-11

[docs/user-guide/en/07-fsrs.md:53](../../docs/user-guide/en/07-fsrs.md#L53) — **Kapsam düzeltildi**.

Metin: When you save, eligible non-new cards' memory states are calculated from their review history. With **Reschedule cards on change** off, existing due dates do not change; the new values are used from your next answer on. To recalculate the existing due dates as well, see Rescheduling cards.

Yeni olmayan ve uygun geçmişi bulunan kartlar yeniden hesaplanır; vade ancak istenen yeniden zamanlama koşullarında değişir.

Kanıt: [FSRS-HELP-REBUILD](fsrs-help-claims.md#fsrs-help-rebuild).

Önce: When you save, each card's memory state is calculated from its review history. The cards' due dates do not change; the new values are used from your next answer on. To recalculate the existing due dates as well, see Rescheduling cards.

### FSRS-EN-12

[docs/user-guide/en/07-fsrs.md:58](../../docs/user-guide/en/07-fsrs.md#L58) — **Kod/öneri ayrıldı**.

Metin: With FSRS on, **Graduating interval**, **Easy interval**, **Minimum interval** and the ease multipliers in the **Advanced** card are hidden; their saved values are not deleted. Keep your learning steps shorter than a day: the app shows advice for steps of a day or longer, because choosing the day-scale interval is FSRS's job.

Klasik alanların gizlenmesi değerlerini silmez; uzun adım uyarısı ayrı bir tavsiyedir, kayıt engeli değildir.

Kanıt: [FSRS-HELP-CONTROLS](fsrs-help-claims.md#fsrs-help-controls).

### FSRS-EN-13

[docs/user-guide/en/07-fsrs.md:63](../../docs/user-guide/en/07-fsrs.md#L63) — **Kodla karşılaştırıldı**.

Metin: To **turn it off**, turn the same switch off and tap **Save**. Cards go back to the classic scheduler, their due dates stay where they are, and the cards' FSRS memory information is removed. If you turn it on again, the information is calculated again from the review history. If **Review sort order** is a retrievability order, it becomes **Relative overdueness** when FSRS is turned off.

Kapatma FSRS durumlarını temizler, vadeyi korur ve retrievability sort Relative Overdueness olur. Yeniden açma uygun kartları hesaplar.

Kanıt: [FSRS-HELP-CONTROLS](fsrs-help-claims.md#fsrs-help-controls); [FSRS-HELP-REBUILD](fsrs-help-claims.md#fsrs-help-rebuild).

### FSRS-EN-14

[docs/user-guide/en/07-fsrs.md:68](../../docs/user-guide/en/07-fsrs.md#L68) — **Öneri ve kapsam**.

Metin: > **Note:** Turning the switch on or off affects the cards of the whole collection. You may want to > make a backup before a big change. See Backups and maintenance.

Koleksiyon etkisi kodla destekli; büyük değişiklikten önce yedek alma bir öneridir.

Kanıt: [FSRS-HELP-CONTROLS](fsrs-help-claims.md#fsrs-help-controls); [FSRS-HELP-LINKS](fsrs-help-claims.md#fsrs-help-links).

### FSRS-EN-15

[docs/user-guide/en/07-fsrs.md:74](../../docs/user-guide/en/07-fsrs.md#L74) — **Kodla doğrulanan girdi**.

Metin: **Desired retention** (default **0.90**) is your target chance of still remembering a card when it comes back. You can enter a value from 0.70 to 0.99.

Varsayılan 0,90; geçerli hedef aralığı 0,70–0,99. Hedef kişisel başarı garantisi değildir.

Kanıt: [FSRS-HELP-RETENTION](fsrs-help-claims.md#fsrs-help-retention).

### FSRS-EN-16

[docs/user-guide/en/07-fsrs.md:77](../../docs/user-guide/en/07-fsrs.md#L77) — **Model eğilimi ve kod**.

Metin: - A **higher value** targets more frequent reviews and less forgetting in the model; actual results and workload changes vary. The app shows advice above 0.95.

Yüksek hedef/uyarı eşiği ayrıldı: model eğilimi, uyarı >0,95. Gerçek yük artışı sabit değildir.

Kanıt: [FSRS-HELP-RETENTION](fsrs-help-claims.md#fsrs-help-retention).

Önce: - A **higher value** brings cards back more often: you forget less, but your daily reviews rise quickly. The app shows advice above 0.95.

### FSRS-EN-17

[docs/user-guide/en/07-fsrs.md:79](../../docs/user-guide/en/07-fsrs.md#L79) — **Model eğilimi ve kod**.

Metin: - A **lower value** targets fewer reviews and more forgetting in the model. Advice appears below 0.80.

Düşük hedef/uyarı eşiği ayrıldı: uyarı <0,80, daha çok unutma model hedefidir.

Kanıt: [FSRS-HELP-RETENTION](fsrs-help-claims.md#fsrs-help-retention).

Önce: - A **lower value** means fewer reviews, and noticeably more forgetting. Advice appears below 0.80.

### FSRS-EN-18

[docs/user-guide/en/07-fsrs.md:81](../../docs/user-guide/en/07-fsrs.md#L81) — **Kodla karşılaştırıldı**.

Metin: There are two tabs above the field: **Preset** is the preset's shared value; **This deck** gives this deck a value of its own. If **This deck** is empty, the preset's value applies. This field has no **Today only** tab.

Hedefte Preset/This Deck sekmeleri, boş override fallback’i ve Today Only bulunmaması kaynakta görülür.

Kanıt: [FSRS-HELP-CONTROLS](fsrs-help-claims.md#fsrs-help-controls); [FSRS-HELP-RETENTION](fsrs-help-claims.md#fsrs-help-retention).

### FSRS-EN-19

[docs/user-guide/en/07-fsrs.md:85](../../docs/user-guide/en/07-fsrs.md#L85) — **Kapsam düzeltildi**.

Metin: When you change the value and save, the relevant deck or preset uses this target. With rescheduling off, new intervals are calculated with it from the next answer on.

Kaydedilen ayar yeni aralık hesabını belirler; bütün kartların hedef alanı hemen güncellenir iddiası kaldırıldı.

Kanıt: [FSRS-HELP-RETENTION](fsrs-help-claims.md#fsrs-help-retention); [FSRS-HELP-REBUILD](fsrs-help-claims.md#fsrs-help-rebuild).

Önce: When you change the value and save, the target stored on the affected decks' cards is updated. New intervals are calculated with this target from the next answer on.

### FSRS-EN-20

[docs/user-guide/en/07-fsrs.md:88](../../docs/user-guide/en/07-fsrs.md#L88) — **Örnek öneri**.

Metin: **Example:** Before raising a deck's target from 0.90 to 0.95, you can compare the workload in the simulator. The **This deck** tab applies it to just one deck; actual workload and recall vary.

0,90/0,95 karşılaştırması bir simülatör örneği; sınava yakın yükseltmenin üstünlüğü iddia edilmez.

Kanıt: [FSRS-HELP-TOOLS](fsrs-help-claims.md#fsrs-help-tools); [FSRS-HELP-RETENTION](fsrs-help-claims.md#fsrs-help-retention).

Önce: **Example:** If you are thinking of raising a deck's target from 0.90 to 0.95 shortly before the exam, expect your daily reviews to rise noticeably. You can try it on a single deck first with the **This deck** tab.

### FSRS-EN-21

[docs/user-guide/en/07-fsrs.md:95](../../docs/user-guide/en/07-fsrs.md#L95) — **Model ve kod**.

Metin: FSRS-6 models recall with a list of 21 **parameters**. At first it uses default values shipped with the app. **Optimize parameters** recalculates these numbers from your own review history.

21 parametre ve varsayılan liste kodda; optimum kullanıcı grubu/etki deneyi ileri sürülmez.

Kanıt: [FSRS-HELP-CORE](fsrs-help-claims.md#fsrs-help-core); [FSRS-HELP-OPTIMIZER](fsrs-help-claims.md#fsrs-help-optimizer).

Önce: FSRS describes how memory works with a list of 21 **parameters**. At first it uses default values tuned on many learners. **Optimize parameters** recalculates these numbers from your own review history.

### FSRS-EN-22

[docs/user-guide/en/07-fsrs.md:99](../../docs/user-guide/en/07-fsrs.md#L99) — **Kod karşılığı var**.

Metin: 1. In the **FSRS** card, tap **Optimize parameters**. While it runs, the button shows the progress (**Optimizing… 40% (stop)**). Tap the button again to stop.

İlerleme ve durdurma callback’i var; yüzde örneği her çalıştırmanın o değeri göstereceği anlamına gelmez.

Kanıt: [FSRS-HELP-CONTROLS](fsrs-help-claims.md#fsrs-help-controls); [FSRS-HELP-OPTIMIZER](fsrs-help-claims.md#fsrs-help-optimizer).

### FSRS-EN-23

[docs/user-guide/en/07-fsrs.md:101](../../docs/user-guide/en/07-fsrs.md#L101) — **Arayüz yönlendirmesi**.

Metin: 2. The result appears in a dialog:

Sonuç alert penceresiyle sunulur; performans veya öğrenme üstünlüğü iddiası değildir.

Kanıt: [FSRS-HELP-CONTROLS](fsrs-help-claims.md#fsrs-help-controls).

### FSRS-EN-24

[docs/user-guide/en/07-fsrs.md:102](../../docs/user-guide/en/07-fsrs.md#L102) — **Yanlış etki garantisi düzeltildi**.

Metin: - **Parameters updated:** new parameters were computed. The dialog shows old and new prediction error (log loss) on the same history; a lower value means a better fit to that data. A special adoption rule with multiple same-day relearning steps means the error does not always decrease. This value does not measure future success.

Aynı geçmişin log loss’u azalmak zorunda değildir. Ek test yüksek-hata kabulünü kanıtlar; özel çok-adımlı kural upstream davranışıyla karşılaştırıldı.

Kanıt: [FSRS-HELP-OPTIMIZER](fsrs-help-claims.md#fsrs-help-optimizer).

Önce: - **Parameters updated:** the new parameters predict your history better than the old ones. The dialog shows the old and new prediction error (log loss); smaller is better.

### FSRS-EN-25

[docs/user-guide/en/07-fsrs.md:106](../../docs/user-guide/en/07-fsrs.md#L106) — **Global optimum iddiası kaldırıldı**.

Metin: - **Parameters unchanged:** the result matches the current parameters to four decimal places; nothing changed. This does not prove they are the best among all possible parameters.

alreadyOptimal dört ondalıkta eşitliktir. Hiç değişmemiş olması tüm olası parametrelerin en iyisi demek değildir.

Kanıt: [FSRS-HELP-OPTIMIZER](fsrs-help-claims.md#fsrs-help-optimizer).

Önce: - **Parameters already optimal:** the current parameters are better; nothing was changed.

### FSRS-EN-26

[docs/user-guide/en/07-fsrs.md:108](../../docs/user-guide/en/07-fsrs.md#L108) — **Kod karşılığı var**.

Metin: - **No reviews to train on:** the cards in this preset have no reviews that can be used yet.

Kullanılabilir item yoksa no-reviews mesajı; bütün raw revlogların eğitim girdisi olduğu söylenmez.

Kanıt: [FSRS-HELP-OPTIMIZER](fsrs-help-claims.md#fsrs-help-optimizer).

### FSRS-EN-27

[docs/user-guide/en/07-fsrs.md:109](../../docs/user-guide/en/07-fsrs.md#L109) — **Kod karşılığı var**.

Metin: 3. Tap **Save** to apply the result. If you leave without saving, the new parameters are not used.

Optimizasyon sonucu taslak alana gider. Kalıcı uygulama için Save gerekir.

Kanıt: [FSRS-HELP-CONTROLS](fsrs-help-claims.md#fsrs-help-controls); [FSRS-HELP-OPTIMIZER](fsrs-help-claims.md#fsrs-help-optimizer).

### FSRS-EN-28

[docs/user-guide/en/07-fsrs.md:111](../../docs/user-guide/en/07-fsrs.md#L111) — **Veri/kabul kapsamı düzeltildi**.

Metin: Optimizing uses the history of the unsuspended cards in every deck that uses this preset. With very little data it may use defaults or initial stability estimates, or keep your current parameters. You can try again as your reviews add up. The date of the last optimization is shown under the **FSRS parameters** field, and a month later the app suggests optimizing again.

Unsuspended preset kartları toplanır; az veri dalları varsayılan/başlangıç tahmini veya mevcut değerle kalabilir. Bayatlık uyarısı 30 gün üzerindedir.

Kanıt: [FSRS-HELP-OPTIMIZER](fsrs-help-claims.md#fsrs-help-optimizer); [FSRS-HELP-CONTROLS](fsrs-help-claims.md#fsrs-help-controls).

Önce: Optimizing uses the history of the unsuspended cards in every deck that uses this preset. With very little history the result stays close to the default parameters; run it again as your reviews add up. The date of the last optimization is shown under the **FSRS parameters** field, and a month later the app suggests optimizing again.

### FSRS-EN-29

[docs/user-guide/en/07-fsrs.md:117](../../docs/user-guide/en/07-fsrs.md#L117) — **Kodla karşılaştırıldı**.

Metin: You can paste 17, 19 or 21 numbers from elsewhere into the **FSRS parameters** field, separated by commas or spaces. Empty the field to return to the defaults. Numbers outside the allowed bounds are brought to the bound when you save.

17/19/21 sonlu sayı; boş varsayılan; clamp ve eski sürüm dönüşümü parserda. Yapıştırmayı önermek dış kaynaktaki her listenin uygun olduğu anlamına gelmez.

Kanıt: [FSRS-HELP-PARSE](fsrs-help-claims.md#fsrs-help-parse).

### FSRS-EN-30

[docs/user-guide/en/07-fsrs.md:124](../../docs/user-guide/en/07-fsrs.md#L124) — **Read-only kod/test kapsamı**.

Metin: **Evaluate parameters** (FSRS section) shows how well the parameters in the field fit your review history, as **log loss** and **RMSE(bins)**; smaller is better. It reads the same history Optimize trains on. A second tap stops it while it runs.

Evaluate aynı geçmişte log loss ve RMSE bins hesaplar, iptal edilebilir. Düşük hata gelecek veri performans garantisi değildir.

Kanıt: [FSRS-HELP-TOOLS](fsrs-help-claims.md#fsrs-help-tools); [FSRS-HELP-OPTIMIZER](fsrs-help-claims.md#fsrs-help-optimizer).

### FSRS-EN-31

[docs/user-guide/en/07-fsrs.md:128](../../docs/user-guide/en/07-fsrs.md#L128) — **Simülasyon ve read-only kapsamı**.

Metin: The **FSRS simulator** estimates daily reviews, study time and memorized cards for the days and limits you choose, as weekly or monthly bars and totals. As there is no daily limit for new cards, it uses the value stored in the preset (20 by default) for the estimate. Neither changes any setting or card.

Simülasyon sonuçları tahmindir; başlangıç yeni/day girdisi preset 20, gerçek kuyrukta günlük yeni kotası yok. Değerlendirme/simülasyon koleksiyona yazmaz.

Kanıt: [FSRS-HELP-TOOLS](fsrs-help-claims.md#fsrs-help-tools); [FSRS-HELP-LIMITS](fsrs-help-claims.md#fsrs-help-limits).

### FSRS-EN-32

[docs/user-guide/en/07-fsrs.md:136](../../docs/user-guide/en/07-fsrs.md#L136) — **Kodla karşılaştırıldı**.

Metin: The **Reschedule cards on change** switch makes your next **Save** recalculate the existing due dates too. It starts off every time the screen opens and applies only to that save.

rescheduleOnSave false başlar ve kayıt isteğine aittir; kalıcı açık varsayılan olarak anlatılmaz.

Kanıt: [FSRS-HELP-CONTROLS](fsrs-help-claims.md#fsrs-help-controls); [FSRS-HELP-REBUILD](fsrs-help-claims.md#fsrs-help-rebuild).

### FSRS-EN-33

[docs/user-guide/en/07-fsrs.md:139](../../docs/user-guide/en/07-fsrs.md#L139) — **Vade kapsamı**.

Metin: - **While off**, existing due dates are preserved; new intervals are used on future answers.

Kapalı yeniden zamanlama mevcut vadeyi korur; hafıza durumunun hiç değişmeyeceği iddia edilmez.

Kanıt: [FSRS-HELP-REBUILD](fsrs-help-claims.md#fsrs-help-rebuild).

Önce: - **While off**, new settings affect only your future answers.

### FSRS-EN-34

[docs/user-guide/en/07-fsrs.md:140](../../docs/user-guide/en/07-fsrs.md#L140) — **Kodla karşılaştırıldı**.

Metin: - **While on**, saving recalculates the due dates of review cards in the decks whose parameters or desired retention (and, when it is on, Easy Days) change in this save. The new due date counts from the card's last review and is spread evenly across days; Easy Days are respected.

Değişen parametre/hedef ve reschedule ile Easy Days kapsamı; son tekrardan hesap ve yük dağıtımı. Tam eşit gün sayısı garantisi değildir.

Kanıt: [FSRS-HELP-REBUILD](fsrs-help-claims.md#fsrs-help-rebuild).

### FSRS-EN-35

[docs/user-guide/en/07-fsrs.md:143](../../docs/user-guide/en/07-fsrs.md#L143) — **Kodla karşılaştırıldı**.

Metin: - Suspended cards, new cards and cards in learning are not rescheduled.

Rebuild memory ve reschedule farklı uygunluklara sahiptir; vade değişimi type=2 ve queue!=-1 koşuluna bağlıdır.

Kanıt: [FSRS-HELP-REBUILD](fsrs-help-claims.md#fsrs-help-rebuild).

### FSRS-EN-36

[docs/user-guide/en/07-fsrs.md:144](../../docs/user-guide/en/07-fsrs.md#L144) — **Kodla karşılaştırıldı**.

Metin: - Turning on only the switch and saving without other changes does nothing.

Yalnız reschedule anahtarı açılmış, başka FSRS girdisi değişmemiş kayıtta kapsam boş kalır.

Kanıt: [FSRS-HELP-REBUILD](fsrs-help-claims.md#fsrs-help-rebuild).

### FSRS-EN-37

[docs/user-guide/en/07-fsrs.md:146](../../docs/user-guide/en/07-fsrs.md#L146) — **Kod ve öneri**.

Metin: For each rescheduled card, a row of type **Manual** is added to its review history on the **Card Info** screen. This cannot be undone automatically; it is a good idea to make a backup before a change that affects many cards.

Vade değişiminde manual revlog vardır; otomatik reviewer undo kaydı yoktur. Yedek önerisi bu nedenle verilir.

Kanıt: [FSRS-HELP-REBUILD](fsrs-help-claims.md#fsrs-help-rebuild).

### FSRS-EN-38

[docs/user-guide/en/07-fsrs.md:153](../../docs/user-guide/en/07-fsrs.md#L153) — **Kapsam düzeltildi**.

Metin: - When you turn FSRS on, or change the parameters or target and save, eligible non-new cards in the affected scope have their memory states recalculated from history. Answers update them as you study.

Bütün kartlar yerine etkilenen uygun non-new kartlar; answer update yolu ayrı tutuldu.

Kanıt: [FSRS-HELP-REBUILD](fsrs-help-claims.md#fsrs-help-rebuild); [FSRS-HELP-MEMORY](fsrs-help-claims.md#fsrs-help-memory).

Önce: - When you turn FSRS on, or change the parameters or the target and save, the cards' memory states are recalculated from the review history. While you study they are updated after each answer.

### FSRS-EN-39

[docs/user-guide/en/07-fsrs.md:155](../../docs/user-guide/en/07-fsrs.md#L155) — **Kodla karşılaştırıldı**.

Metin: - A new card's memory state starts with your first answer.

Yeni kartta ilk cevap başlangıç durumunu üretir; önceden kişisel hafıza ölçümü yoktur.

Kanıt: [FSRS-HELP-CORE](fsrs-help-claims.md#fsrs-help-core).

### FSRS-EN-40

[docs/user-guide/en/07-fsrs.md:156](../../docs/user-guide/en/07-fsrs.md#L156) — **Kapsam düzeltildi**.

Metin: - For older cards with incomplete history and a stored interval, memory state can be estimated from interval and ease when needed. **Historical retention** (default 0.90; 0.50–1.00) is the assumption of how much you remembered in the past for this estimate.

Eksik geçmiş ve pozitif interval durumunda fallback var; Historical Retention 0,90 varsayımı ve 0,50–1,00 giriş aralığı.

Kanıt: [FSRS-HELP-MEMORY](fsrs-help-claims.md#fsrs-help-memory); [FSRS-HELP-PARSE](fsrs-help-claims.md#fsrs-help-parse).

Önce: - For older cards with incomplete history (for example cards imported without their history), the state is estimated from their interval and ease factor. **Historical retention** (default 0.90; 0.50–1.00) is the assumption of how much you remembered in the past for this estimate.

### FSRS-EN-41

[docs/user-guide/en/07-fsrs.md:159](../../docs/user-guide/en/07-fsrs.md#L159) — **Tarih kapsamı düzeltildi**.

Metin: - **Ignore reviews before** (YYYY-MM-DD, empty by default): reviews before this date are not taken into account. This helps, for example, when you started studying the cards from scratch after a long break. A date after today is changed to today; an empty field applies no date cutoff. Other history eligibility rules still apply.

Tarih cutoff’u ayrı, diğer log uygunluğu ayrı. Gelecek tarih collection today’ye clamp edilir; boş alan tüm raw satırların kullanımını garanti etmez.

Kanıt: [FSRS-HELP-MEMORY](fsrs-help-claims.md#fsrs-help-memory); [FSRS-HELP-PARSE](fsrs-help-claims.md#fsrs-help-parse).

Önce: - **Ignore reviews before** (YYYY-MM-DD, empty by default): reviews before this date are not taken into account. This helps, for example, when you started studying the cards from scratch after a long break. A date after today is changed to today; leave the field empty to use the whole history.

### FSRS-EN-42

[docs/user-guide/en/07-fsrs.md:163](../../docs/user-guide/en/07-fsrs.md#L163) — **Yanlış girdi iddiası düzeltildi**.

Metin: - Changing these two fields on their own does not recalculate the cards right away. Optimization uses the date cutoff immediately; **Historical retention** is not an optimization data input, and is used to estimate memory states from incomplete history.

Training collector tarihi kullanır; Historical Retention eğitim item girdisi değildir. SM-2 missing-history durum tahmininde kullanılır.

Kanıt: [FSRS-HELP-MEMORY](fsrs-help-claims.md#fsrs-help-memory); [FSRS-HELP-OPTIMIZER](fsrs-help-claims.md#fsrs-help-optimizer).

Önce: - Changing these two fields on their own does not recalculate the cards right away; optimizing uses them at once, and the cards are affected at the next recalculation.

### FSRS-EN-43

[docs/user-guide/en/07-fsrs.md:166](../../docs/user-guide/en/07-fsrs.md#L166) — **Kod/test kapsamı**.

Metin: - When you move a card to another deck with FSRS on, its memory state is recalculated with the target deck's settings.

Change Deck hedef presetle missing-state recompute yapar; uygunluk ve transaction op testinde korunur. Her eski verinin mutlaka türetilebildiği iddia edilmez.

Kanıt: [FSRS-HELP-MEMORY](fsrs-help-claims.md#fsrs-help-memory); [FSRS-HELP-REBUILD](fsrs-help-claims.md#fsrs-help-rebuild).

### FSRS-EN-44

[docs/user-guide/en/07-fsrs.md:172](../../docs/user-guide/en/07-fsrs.md#L172) — **Tercih açıklaması**.

Metin: Both schedulers study your cards with spaced repetition; which one you choose is up to you.

İki zamanlayıcı aralıklı tekrar sağlar; öneri kullanıcının tercihine bırakılır, etkililik eşitliği deneyi değildir.

Kanıt: [FSRS-HELP-CORE](fsrs-help-claims.md#fsrs-help-core).

### FSRS-EN-45

[docs/user-guide/en/07-fsrs.md:174](../../docs/user-guide/en/07-fsrs.md#L174) — **Kapsam düzeltildi**.

Metin: - **Desired retention** adjusts the model's review/forgetting tradeoff; other settings and study habits also affect the result.

Hedef retention tek iş yükü etkeni değildir; alışkanlık/diğer ayarlar etkisi görünür tutuldu.

Kanıt: [FSRS-HELP-RETENTION](fsrs-help-claims.md#fsrs-help-retention).

Önce: - FSRS is handy if you want to manage your workload with a single number (**Desired retention**).

### FSRS-EN-46

[docs/user-guide/en/07-fsrs.md:176](../../docs/user-guide/en/07-fsrs.md#L176) — **Öneri ve veri sınırı**.

Metin: - As your review history grows, optimizing tunes the parameters to you. If you are just starting, you can begin with the defaults. Look at usable review history rather than weeks elapsed when deciding to try again; a few weeks alone do not guarantee enough data.

Varsayılanlarla başlama seçeneği var; belirli hafta sonunda yeterli veri garantisi kaldırıldı.

Kanıt: [FSRS-HELP-OPTIMIZER](fsrs-help-claims.md#fsrs-help-optimizer).

Önce: - As your review history grows, optimizing tunes the parameters to you. If you are just starting, you can begin with the default parameters and optimize after a few weeks.

### FSRS-EN-47

[docs/user-guide/en/07-fsrs.md:179](../../docs/user-guide/en/07-fsrs.md#L179) — **Tercih ve kod**.

Metin: - If you are happy with the classic scheduler, you do not have to switch. You can try FSRS and turn it off again; your due dates stay where they are.

Klasikten geçiş zorunlu değildir; FSRS kapatma mevcut due değerlerini korur.

Kanıt: [FSRS-HELP-REBUILD](fsrs-help-claims.md#fsrs-help-rebuild).

### FSRS-EN-48

[docs/user-guide/en/07-fsrs.md:181](../../docs/user-guide/en/07-fsrs.md#L181) — **Kodla karşılaştırıldı**.

Metin: - The switch affects the whole collection; you cannot study one deck with FSRS and another with the classic scheduler. Use the **This deck** tab to give decks different targets.

Tek koleksiyon switch’i; deck override hedefi değiştirir, scheduler türünü deck bazında değiştirmez.

Kanıt: [FSRS-HELP-CONTROLS](fsrs-help-claims.md#fsrs-help-controls); [FSRS-HELP-RETENTION](fsrs-help-claims.md#fsrs-help-retention).

### FSRS-EN-49

[docs/user-guide/en/07-fsrs.md:187](../../docs/user-guide/en/07-fsrs.md#L187) — **İddia olmayan etiket**.

Metin: > **Different from Anki:**

Farklar kutusunun başlığı; kendi başına ürün yeteneği veya bilimsel iddia değildir.

Kanıt: [FSRS-HELP-LINKS](fsrs-help-claims.md#fsrs-help-links).

### FSRS-EN-50

[docs/user-guide/en/07-fsrs.md:188](../../docs/user-guide/en/07-fsrs.md#L188) — **Mevcut yüzeyle sınırlı yokluk**.

Metin: > - Statistics has no FSRS-specific retention charts. The simulator has no "Help me decide" button > and shows one run at a time.

Stats section assembly’de FSRS model eğrileri yok; simulator bir sonuç gösterir, Help Me Decide komutu sunmaz.

Kanıt: [FSRS-HELP-DIFFERENCES](fsrs-help-claims.md#fsrs-help-differences); [FSRS-HELP-TOOLS](fsrs-help-claims.md#fsrs-help-tools).

### FSRS-EN-51

[docs/user-guide/en/07-fsrs.md:190](../../docs/user-guide/en/07-fsrs.md#L190) — **Mevcut yüzeyle sınırlı yokluk**.

Metin: > - You optimize presets one at a time; there is no command that optimizes them all at once.

Mevcut UI ve API optimize işlemini tek preset için çağırır; tüm presetleri optimize et komutu bulunmaz.

Kanıt: [FSRS-HELP-DIFFERENCES](fsrs-help-claims.md#fsrs-help-differences); [FSRS-HELP-OPTIMIZER](fsrs-help-claims.md#fsrs-help-optimizer).

### FSRS-EN-52

[docs/user-guide/en/07-fsrs.md:191](../../docs/user-guide/en/07-fsrs.md#L191) — **Kod/test kapsamı**.

Metin: > - FSRS does not change the daily limit for new cards: TusAnkim has no daily limit for new cards. > See Deck options.

FSRS günlük yeni kota politikasını değiştirmez; simülatör metadata limitini kuyruk limiti gibi okumamak gerekir.

Kanıt: [FSRS-HELP-LIMITS](fsrs-help-claims.md#fsrs-help-limits).

### FSRS-EN-53

[docs/user-guide/en/07-fsrs.md:193](../../docs/user-guide/en/07-fsrs.md#L193) — **Sürüm ve tolerans kapsamı**.

Metin: > - The calculations are tested against a specific Anki version; very small numerical differences > are still possible.

Kaydedilmiş Anki 26.09.3 vektörleri vardır; test toleransları bütün platformlarda bit düzeyinde eşitlik veya tam istemci paritesi değildir.

Kanıt: [FSRS-HELP-DIFFERENCES](fsrs-help-claims.md#fsrs-help-differences).

### FSRS-EN-54

[docs/user-guide/en/07-fsrs.md:196](../../docs/user-guide/en/07-fsrs.md#L196) — **Paket alt kümesi kapsamı**.

Metin: In decks you bring from Anki, the parameters, the desired and historical retention and the **Ignore reviews before** date are kept; 17- or 19-number parameter lists from older FSRS versions are converted to 21 numbers. See Using TusAnkim with Anki.

Test edilmiş kişisel paket ayarları korunur; eski 17/19 parametre normalize edilir. Katalog dışa aktarma veya full-parity iddiası değildir.

Kanıt: [FSRS-HELP-TRANSFER](fsrs-help-claims.md#fsrs-help-transfer).

### FSRS-EN-55

[docs/user-guide/en/07-fsrs.md:202](../../docs/user-guide/en/07-fsrs.md#L202) — **Yönlendirme**.

Metin: - Deck options

Deste seçenekleri dokümanı ve üretilen Türkçe web hedefi mevcut; tüm hedef metnin doğruluğu bu bağlantıyla onaylanmaz.

Kanıt: [FSRS-HELP-LINKS](fsrs-help-claims.md#fsrs-help-links).

### FSRS-EN-56

[docs/user-guide/en/07-fsrs.md:203](../../docs/user-guide/en/07-fsrs.md#L203) — **Yönlendirme**.

Metin: - Key concepts

Temel kavramlar/scheduler anchor bağlantısı; hedefin bütün önermelerini onaylamaz.

Kanıt: [FSRS-HELP-LINKS](fsrs-help-claims.md#fsrs-help-links).

### FSRS-EN-57

[docs/user-guide/en/07-fsrs.md:204](../../docs/user-guide/en/07-fsrs.md#L204) — **Yönlendirme**.

Metin: - Card Browser and search

Kartlarım rehber bağlantısı; bütün arama dilinin doğruluğu onaylanmaz.

Kanıt: [FSRS-HELP-LINKS](fsrs-help-claims.md#fsrs-help-links).

### FSRS-EN-58

[docs/user-guide/en/07-fsrs.md:205](../../docs/user-guide/en/07-fsrs.md#L205) — **Yönlendirme**.

Metin: - Backups and maintenance

Yedekler rehber bağlantısı; tüm restore yolları burada canlı sınanmış sayılmaz.

Kanıt: [FSRS-HELP-LINKS](fsrs-help-claims.md#fsrs-help-links).

### FSRS-EN-59

[docs/user-guide/en/07-fsrs.md:206](../../docs/user-guide/en/07-fsrs.md#L206) — **Yönlendirme**.

Metin: - Using TusAnkim with Anki

Anki ile kullanma rehber bağlantısı; tüm paket özellikleri burada onaylanmaz.

Kanıt: [FSRS-HELP-LINKS](fsrs-help-claims.md#fsrs-help-links).
