# FSRS yardım metni: tek tek inceleme

118 paragraf/liste maddesi: Türkçe ve İngilizce 59’ar birim. Bir birim birden çok önerme içerebilir. Başlıklar ve yönlendirmeler ayrıca doğrulanmış bilimsel iddia sayılmaz. Kod/test kapsamı fiziksel iPhone veya kişisel öğrenme sonucu onayı değildir.

[Ana rapor](../../claims.md) · [Kararlar](fsrs-help-reviewed.jsonl) · [Kanıt ve erişim](fsrs-help-evidence.jsonl) · [Önceki kaynaklar](fsrs-help-before-review.json) · [Diğer dosyalardaki düzeltmeler](fsrs-help-corrections.jsonl)

## Yayımlama ve metadata sınırı

Türkçe makale webde `/yardim/fsrs/` olarak üretilir. İngilizce metin proje belgesidir; `web_path: /en/help/fsrs` mevcut derlemede bir İngilizce rota oluşturmaz. `app_help: help?article=fsrs` planlanan uygulama içi Yardım merkezi bağlantı tanımıdır; `app/help.tsx` bu sürümde bulunmaz. Eski satır numaraları sürüm kanıtı sayılmadı. `verified_against` yerel içerik karşılaştırmasını belirtir; deploy veya cihaz smoke’u değildir.

## Kanıt grupları

### FSRS-HELP-CORE

FSRS-6 teknik model ve klasik zamanlamanın kapsamı. Zamanlama vektörü kişisel hafıza doğruluğu deneyi değildir.

Yerel kanıtlar: [lib/fsrs.ts](../../lib/fsrs.ts) — FsrsMemoryState; FSRS_PARAMETER_COUNT; fsrsRetrievability; modelNextInterval; [lib/fsrsScheduler.ts](../../lib/fsrsScheduler.ts) — learningOutcomes; staysShortTerm; minimumReviewFuzzInterval; [lib/fsrsScheduler.test.ts](../../lib/fsrsScheduler.test.ts) — short-term scheduling with empty steps and unsupported parameters; [lib/scheduler.ts](../../lib/scheduler.ts) — Classic answer-dependent intervals; [lib/sm2AnkiParity.test.ts](../../lib/sm2AnkiParity.test.ts) — Recorded classic interval vectors.

[FSRS Algorithm wiki, FSRS-6](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm#fsrs-6) — FSRS-6 bölümü okundu; FSRS-7 ayrı tutuldu; 21 parameters; S/D state; R(t,S), R(S,S)=90%.

### FSRS-HELP-CONTROLS

Ekranın mevcut kaynak kodu ve form testleri; fiziksel iPhone etkileşim smoke’u yapılmadı.

Yerel kanıtlar: [app/deck-options.tsx](../../app/deck-options.tsx) — formFromConfig, handleSave, FSRS switch, retentionScope and FSRS controls; [lib/deckOptionsRules.ts](../../lib/deckOptionsRules.ts) — field visibility, retention warnings, stale parameters and sort fallback; [lib/deckOptionsRules.test.ts](../../lib/deckOptionsRules.test.ts) — Scheduler-specific fields and advice; [lib/deckOptionsScreen.test.ts](../../lib/deckOptionsScreen.test.ts) — Save/staging form controls; [lib/settingsStore.ts](../../lib/settingsStore.ts) — DEFAULT_SETTINGS fsrsEnabled=false.

### FSRS-HELP-RETENTION

Kayıtlı hedef ve kabul edilen aralıklar model girdisidir; gerçekleşecek hatırlama ölçümü değildir.

Yerel kanıtlar: [lib/fsrs.ts](../../lib/fsrs.ts) — FSRS_DEFAULT_DESIRED_RETENTION; min/max; modelNextInterval; [lib/settingsResolver.ts](../../lib/settingsResolver.ts) — resolveSettingsForDeck desired retention; [lib/deckSubdeckOptions.test.ts](../../lib/deckSubdeckOptions.test.ts) — Per-deck retention; [lib/deckOptionsRules.ts](../../lib/deckOptionsRules.ts) — RETENTION_LOW=0.8, RETENTION_HIGH=0.95; [app/deck-options.tsx](../../app/deck-options.tsx) — RETENTION_SCOPES and parse decimal validation.

[Anki Manual — Deck Options](https://docs.ankiweb.net/manual/deck-options) — İlgili bölümler okundu; Desired Retention; Learning and Relearning Steps; Historical Retention.

### FSRS-HELP-OPTIMIZER

Optimizasyonun veri seçimi, kabul koşulu, dört ondalık eşitlik ve Kaydet davranışı. Global optimum veya gelecek performansı göstermez.

Yerel kanıtlar: [lib/fsrsOptimizer.ts](../../lib/fsrsOptimizer.ts) — optimizeFsrsPreset, alreadyOptimal toFixed(4); [lib/fsrsTraining.ts](../../lib/fsrsTraining.ts) — computeFsrsParameters; optimizeFsrsParametersLikeAnki; multiple relearning-step exception; [lib/fsrsTraining.test.ts](../../lib/fsrsTraining.test.ts) — can adopt a higher-loss result with multiple same-day relearning steps; [lib/fsrsMaintenance.ts](../../lib/fsrsMaintenance.ts) — collectFsrsTrainingItems cutoff and suspended exclusion; [app/deck-options.tsx](../../app/deck-options.tsx) — handleOptimizeFsrs; form state; optimizedAtMs; Save.

[Anki 26.09.3 FSRS params.rs](https://github.com/ankitects/anki/blob/29bb700b951e3f0c0cb69b77c0180fc1fe33e6ba/rslib/src/scheduler/fsrs/params.rs) — Davranış için compute_params kabul koşulları okundu; kod kopyalanmadı; compute_params: current_log_loss comparison and num_of_relearning_steps exception.

### FSRS-HELP-PARSE

Geçerli parametre metni, eski nesil dönüşümü, sınırlar ve tarih kesintisi; bütün dosya biçimlerinin uyumluluğu değildir.

Yerel kanıtlar: [lib/fsrs.ts](../../lib/fsrs.ts) — parseFsrsParameterText, normalizeFsrsParameters, clampFsrsCutoffDate; [lib/fsrs.test.ts](../../lib/fsrs.test.ts) — Parameter conversion and parsing; [app/deck-options.tsx](../../app/deck-options.tsx) — historicalRetention decimal 0.5–1 and cutoffLatest.

### FSRS-HELP-TOOLS

Evaluate ve Simulator kodu, sabit referanslar ve read-only ekran testi. Simülasyon insan ölçümü değildir.

Yerel kanıtlar: [lib/fsrsEvaluate.ts](../../lib/fsrsEvaluate.ts) — evaluateFsrsPreset, evaluation data; [lib/fsrsEvaluate.test.ts](../../lib/fsrsEvaluate.test.ts) — Recorded log loss/RMSE bins fixtures; [lib/fsrsSimulatorData.ts](../../lib/fsrsSimulatorData.ts) — loadFsrsSimulatorSource; [components/deck-options/FsrsSimulatorSheet.tsx](../../components/deck-options/FsrsSimulatorSheet.tsx) — Input fields; bars; read-only simulation; [lib/deckOptionsFsrsTools.test.ts](../../lib/deckOptionsFsrsTools.test.ts) — No collection/settings writes; [lib/models.ts](../../lib/models.ts) — DEFAULT_DECK_CONFIG newPerDay=20.

### FSRS-HELP-REBUILD

Yeniden hesaplama ve vade değişimi birbirinden farklıdır; uygunluk ve reschedule anahtarı koşulları vardır.

Yerel kanıtlar: [lib/fsrsMaintenance.ts](../../lib/fsrsMaintenance.ts) — rebuildFsrsMemoryStates; card.type !== 0; queue !== -1 reschedule; decksNeedingMemoryRecompute; clearFsrsMemoryStates; [lib/fsrsMaintenance.test.ts](../../lib/fsrsMaintenance.test.ts) — Suspended/reschedule/history scope; [lib/fsrsCollectionOps.test.ts](../../lib/fsrsCollectionOps.test.ts) — Anki 26.09.3 collection operation vectors; [app/deck-options.tsx](../../app/deck-options.tsx) — rescheduleOnSave initial false and handleSave.

### FSRS-HELP-MEMORY

Geçmişten durum çıkarımı ve eksik geçmişte interval/ease tahmini. Her kartta açılış anında kalıcı hesap yapılacağı iddia edilmez.

Yerel kanıtlar: [lib/fsrsCardInputs.ts](../../lib/fsrsCardInputs.ts) — withFsrsInputs and missing-state projection; [lib/fsrsMemory.ts](../../lib/fsrsMemory.ts) — fsrsReviewHistory, fsrsMemoryStateForCard; [lib/fsrsScheduler.ts](../../lib/fsrsScheduler.ts) — memoryStateFor interval > 0 fallback; [lib/fsrsMaintenance.ts](../../lib/fsrsMaintenance.ts) — Rebuild eligibility and collectFsrsTrainingItems; [lib/fsrsCardInfo.test.ts](../../lib/fsrsCardInfo.test.ts) — Missing-state display without writes; [lib/fsrsCollectionOps.test.ts](../../lib/fsrsCollectionOps.test.ts) — Ignore-before clamping and Change Deck.

### FSRS-HELP-LIMITS

TusAnkiM günlük yeni kart kotası uygulamaz; metadata/simülasyon girdisi ile kuyruk politikası ayrılır.

Yerel kanıtlar: [lib/studyQueue.dailyLimits.test.ts](../../lib/studyQueue.dailyLimits.test.ts) — Unlimited new cards and review quotas; [docs/ANKI_COMPATIBILITY_NOTES.md](../../docs/ANKI_COMPATIBILITY_NOTES.md) — Daily limits and FSRS simulator differences.

### FSRS-HELP-DIFFERENCES

Mevcut ekran/API yüzeyiyle sınırlandırılmış yokluklar; bütün olası gelecek sürümlerin veya Anki istemcilerinin karşılaştırması değildir.

Yerel kanıtlar: [app/stats.tsx](../../app/stats.tsx) — Section assembly: true retention counts, no FSRS model-specific curve; [components/deck-options/FsrsSimulatorSheet.tsx](../../components/deck-options/FsrsSimulatorSheet.tsx) — One simulation result, no Help Me Decide; [app/deck-options.tsx](../../app/deck-options.tsx) — One-preset Optimize button; [docs/ANKI_COMPATIBILITY_NOTES.md](../../docs/ANKI_COMPATIBILITY_NOTES.md) — FSRS differences and retained caveats; [lib/fsrsAnkiParity.test.ts](../../lib/fsrsAnkiParity.test.ts) — Anki 26.09.3 recorded fixture; tolerances.

### FSRS-HELP-TRANSFER

Kişisel Anki paketlerinin test edilen ayar alt kümesi; tüm Anki istemcileriyle tam eşitlik değildir.

Yerel kanıtlar: [lib/importApkgMetadata.ts](../../lib/importApkgMetadata.ts) — FSRS preset metadata import; [lib/fsrs.ts](../../lib/fsrs.ts) — normalizeFsrsParameters 17/19 to 21; [lib/ankiPackageRoundtrip.test.ts](../../lib/ankiPackageRoundtrip.test.ts) — FSRS parameters/retention/cutoff round trip.

### FSRS-HELP-LINKS

Yerel web yönlendirmesi ve doküman varlığı; İngilizce web rotası veya uygulama içi Help Center uygulanmış sayılmaz.

Yerel kanıtlar: [website/src/lib/helpDocs.ts](../../website/src/lib/helpDocs.ts) — Turkish GUIDE_DIR and Markdown link rewriting; [docs/user-guide/README.md](../../docs/user-guide/README.md) — Help Center not implemented, section 9.

## Her metin biriminin kararı

### FSRS-TR-01

[docs/user-guide/tr/07-fsrs.md:17](../../docs/user-guide/tr/07-fsrs.md#L17) — **Model/kod kapsamı**.

Metin: FSRS-6, kartlarınızın ne zaman yeniden geleceğini hesaplayan alternatif zamanlayıcıdır. Tekrar geçmişinizden bir hatırlama modeli kurar ve aralığı, seçtiğiniz hedef hatırlama oranına göre belirler. Ayarları **Deste seçenekleri** ekranındaki **FSRS** kartındadır. Bkz. Deste seçenekleri.

Alternatif FSRS-6 ve seçenek ekranı kodda var; hatırlama kişisel ölçüm olarak sunulmaz.

Kanıt: [FSRS-HELP-CORE](#fsrs-help-core); [FSRS-HELP-CONTROLS](#fsrs-help-controls).

Önce: FSRS, kartlarınızın ne zaman yeniden geleceğini hesaplayan ikinci zamanlayıcıdır. Her kartı ne kadar iyi hatırladığınızı tekrar geçmişinizden tahmin eder ve aralığı, seçtiğiniz hatırlama oranına göre belirler. Ayarları **Deste seçenekleri** ekranındaki **FSRS** kartındadır. Bkz. Deste seçenekleri.

### FSRS-TR-02

[docs/user-guide/tr/07-fsrs.md:26](../../docs/user-guide/tr/07-fsrs.md#L26) — **Genelleme düzeltildi**.

Metin: Klasik zamanlayıcı aralıkları kolaylık çarpanı, cevap ve diğer ayarlarla hesaplar; her başarılı cevapta yalnızca kolaylık çarpanıyla çarpmaz. FSRS-6 ise her kart için iki model değeri tutar:

Klasik aralık cevaba/ayarlara bağlıdır; her başarılı cevap ease ile basit çarpım değildir.

Kanıt: [FSRS-HELP-CORE](#fsrs-help-core).

Önce: Klasik zamanlayıcıda her kartın bir kolaylık çarpanı vardır; başarılı her tekrarda aralık bu çarpanla büyür. FSRS ise her kart için iki sayı tutar:

### FSRS-TR-03

[docs/user-guide/tr/07-fsrs.md:29](../../docs/user-guide/tr/07-fsrs.md#L29) — **Model tanımı**.

Metin: - **Hafıza gücü (stability):** Modelde hatırlama olasılığının %90'a indiği gün sayısıdır; doğrudan ölçülmüş kişisel unutma süresi değildir. Cevaplarla güncellenir.

Stability modelde %90 süresidir, kişinin doğrudan ölçülmüş unutma süresi değildir.

Kanıt: [FSRS-HELP-CORE](#fsrs-help-core).

Önce: - **Hafıza gücü (stability):** Kartı hatırlama olasılığınızın %90'a düşmesi için geçmesi gereken gün sayısı. Kartı başarıyla hatırladıkça büyür.

### FSRS-TR-04

[docs/user-guide/tr/07-fsrs.md:31](../../docs/user-guide/tr/07-fsrs.md#L31) — **Model tanımı**.

Metin: - **Zorluk:** Modelin karta verdiği 1–10 arasındaki değerdir; cevaplarınıza göre güncellenir.

Difficulty 1–10 sınırlı ve yanıtla güncellenen durumdur; unutma sıklığının doğrudan sayımı değildir.

Kanıt: [FSRS-HELP-CORE](#fsrs-help-core).

Önce: - **Zorluk:** Kartın sizin için ne kadar zor olduğu (1–10). Sık unuttuğunuz kartlarda yükselir.

### FSRS-TR-05

[docs/user-guide/tr/07-fsrs.md:33](../../docs/user-guide/tr/07-fsrs.md#L33) — **Kapsam düzeltildi**.

Metin: Kararlılık ve son tekrardan geçen süreden **Hatırlanabilirlik** tahmini hesaplanır. FSRS temel aralığı **Hedeflenen hatırlama oranı**'na göre seçer; yuvarlama, üst sınır ve gün dağıtımı gerçek vadeyi etkileyebilir. Hedef, gerçekleşecek hatırlama veya sınav başarısı garantisi değildir. Bir kartın değerlerini **Kart bilgisi** ekranında görürsünüz; bkz. Kartlarım ve arama.

R kararlılık/geçen süreyle hesaplanır; hedef aralığı yuvarlama, sınır ve dağıtım etkiler. Kart bilgisi gösterimi read-only testlidir.

Kanıt: [FSRS-HELP-CORE](#fsrs-help-core); [FSRS-HELP-MEMORY](#fsrs-help-memory).

Önce: Bu iki sayıdan, kartı şu an hatırlama olasılığınız (**Hatırlanabilirlik**) hesaplanır. FSRS bir sonraki tekrarı, bu olasılık **Hedeflenen hatırlama oranı**'na düştüğü güne koyar. Bir kartın değerlerini **Kart bilgisi** ekranında görürsünüz; bkz. Kartlarım ve arama.

### FSRS-TR-06

[docs/user-guide/tr/07-fsrs.md:39](../../docs/user-guide/tr/07-fsrs.md#L39) — **Kodla çelişen dışlama düzeltildi**.

Metin: Yazılmış öğrenme ve yeniden öğrenme adımları kullanılır. Adım alanı boşsa ve parametreler kısa süreli zamanlamayı destekliyorsa FSRS gün içi aralık da seçebilir; her boş alanda kısa aralık çıkacağı garanti değildir.

Boş adımlarda destekleyen parametrelerle gün içi FSRS vardır; kısa aralık zorunlu değildir.

Kanıt: [FSRS-HELP-CORE](#fsrs-help-core).

Önce: Öğrenme ve yeniden öğrenme adımları FSRS açıkken de aynen çalışır; FSRS yalnızca gün ölçeğindeki aralıkları seçer.

### FSRS-TR-07

[docs/user-guide/tr/07-fsrs.md:46](../../docs/user-guide/tr/07-fsrs.md#L46) — **Yönlendirme kapsamı düzeltildi**.

Metin: 1. Normal bir destenin **Deste seçenekleri** ekranını açın; filtrelenmiş destenin kendi ayarları farklıdır.

FSRS formu normal deste seçeneklerindedir; filtrelenmiş deste kendi formunu kullanır.

Kanıt: [FSRS-HELP-CONTROLS](#fsrs-help-controls).

Önce: 1. Herhangi bir destenin **Deste seçenekleri** ekranını açın.

### FSRS-TR-08

[docs/user-guide/tr/07-fsrs.md:47](../../docs/user-guide/tr/07-fsrs.md#L47) — **Kod karşılığı var**.

Metin: 2. **FSRS** kartında **FSRS zamanlayıcısını kullan** anahtarını açın.

FSRS anahtarı formda mevcuttur; değişiklik Kaydet ile koleksiyon ayarına gider.

Kanıt: [FSRS-HELP-CONTROLS](#fsrs-help-controls).

### FSRS-TR-09

[docs/user-guide/tr/07-fsrs.md:48](../../docs/user-guide/tr/07-fsrs.md#L48) — **Kod karşılığı var**.

Metin: 3. **Kaydet**'e dokunun.

Kaydet taslak değişikliklerini uygular; fiziksel iPhone tap-through bu kayıtta yoktur.

Kanıt: [FSRS-HELP-CONTROLS](#fsrs-help-controls).

### FSRS-TR-10

[docs/user-guide/tr/07-fsrs.md:50](../../docs/user-guide/tr/07-fsrs.md#L50) — **Kodla karşılaştırıldı**.

Metin: Anahtar **bütün koleksiyon** için geçerlidir: bir destede açtığınızda bütün destelerde açılır. Hedeflenen hatırlama oranı ve parametreler ise ayar grubuna aittir; her grup kendi değerlerini kullanır.

Anahtar koleksiyon düzeyi; hedef/parametre ayar grubu ve hedefte deck override kapsamındadır.

Kanıt: [FSRS-HELP-CONTROLS](#fsrs-help-controls); [FSRS-HELP-RETENTION](#fsrs-help-retention).

### FSRS-TR-11

[docs/user-guide/tr/07-fsrs.md:54](../../docs/user-guide/tr/07-fsrs.md#L54) — **Kapsam düzeltildi**.

Metin: Kaydettiğinizde uygun, yeni olmayan kartların hafıza durumu tekrar geçmişinden hesaplanır. **Değişiklikte kartları yeniden zamanla** kapalıysa mevcut vadeler değişmez; yeni değerler bir sonraki cevabınızdan itibaren kullanılır. Mevcut vadeleri de yeniden hesaplatmak isterseniz bkz. Kartları yeniden zamanlamak.

Yeni olmayan ve uygun geçmişi bulunan kartlar yeniden hesaplanır; vade ancak istenen yeniden zamanlama koşullarında değişir.

Kanıt: [FSRS-HELP-REBUILD](#fsrs-help-rebuild).

Önce: Kaydettiğinizde her kartın hafıza durumu tekrar geçmişinden hesaplanır. Kartların vadesi değişmez; yeni değerler bir sonraki cevabınızdan itibaren kullanılır. Mevcut vadeleri de yeniden hesaplatmak isterseniz bkz. Kartları yeniden zamanlamak.

### FSRS-TR-12

[docs/user-guide/tr/07-fsrs.md:59](../../docs/user-guide/tr/07-fsrs.md#L59) — **Kod/öneri ayrıldı**.

Metin: FSRS açıkken **Mezuniyet aralığı**, **Kolay aralığı**, **En az aralık** ve **Gelişmiş** kartındaki kolaylık çarpanları gizlenir; kayıtlı değerleri silinmez. Öğrenme adımlarınızı bir günden kısa tutun: bir gün veya daha uzun adımlar için uygulama bir uyarı gösterir, çünkü günlük aralığı seçmek FSRS'in işidir.

Klasik alanların gizlenmesi değerlerini silmez; uzun adım uyarısı ayrı bir tavsiyedir, kayıt engeli değildir.

Kanıt: [FSRS-HELP-CONTROLS](#fsrs-help-controls).

### FSRS-TR-13

[docs/user-guide/tr/07-fsrs.md:64](../../docs/user-guide/tr/07-fsrs.md#L64) — **Kodla karşılaştırıldı**.

Metin: **Kapatmak** için aynı anahtarı kapatıp **Kaydet**'e basın. Kartlar klasik zamanlayıcıya döner, vadeleri yerinde kalır ve kartların FSRS hafıza bilgisi silinir. Yeniden açarsanız bilgi tekrar geçmişinden yeniden hesaplanır. **Tekrar sıralaması** hatırlanabilirliğe göreyse FSRS kapanınca **Göreli gecikmişlik** olur.

Kapatma FSRS durumlarını temizler, vadeyi korur ve retrievability sort Relative Overdueness olur. Yeniden açma uygun kartları hesaplar.

Kanıt: [FSRS-HELP-CONTROLS](#fsrs-help-controls); [FSRS-HELP-REBUILD](#fsrs-help-rebuild).

### FSRS-TR-14

[docs/user-guide/tr/07-fsrs.md:69](../../docs/user-guide/tr/07-fsrs.md#L69) — **Öneri ve kapsam**.

Metin: > **Dikkat:** Anahtarı açmak veya kapatmak bütün koleksiyonun kartlarını etkiler. Büyük bir > değişiklikten önce isterseniz bir yedek alın. Bkz. Yedekler ve bakım.

Koleksiyon etkisi kodla destekli; büyük değişiklikten önce yedek alma bir öneridir.

Kanıt: [FSRS-HELP-CONTROLS](#fsrs-help-controls); [FSRS-HELP-LINKS](#fsrs-help-links).

### FSRS-TR-15

[docs/user-guide/tr/07-fsrs.md:75](../../docs/user-guide/tr/07-fsrs.md#L75) — **Kodla doğrulanan girdi**.

Metin: **Hedeflenen hatırlama oranı** (varsayılan **0,90**), bir kart tekrar karşınıza geldiğinde onu hatırlıyor olma olasılığınızın hedefidir. 0,70 ile 0,99 arasında bir değer yazabilirsiniz.

Varsayılan 0,90; geçerli hedef aralığı 0,70–0,99. Hedef kişisel başarı garantisi değildir.

Kanıt: [FSRS-HELP-RETENTION](#fsrs-help-retention).

### FSRS-TR-16

[docs/user-guide/tr/07-fsrs.md:78](../../docs/user-guide/tr/07-fsrs.md#L78) — **Model eğilimi ve kod**.

Metin: - **Yüksek değer** modelde daha sık tekrar ve daha az unutma hedefler; kişisel sonuç ve yük artışı değişir. 0,95'in üstündeki değerlerde uygulama uyarır.

Yüksek hedef/uyarı eşiği ayrıldı: model eğilimi, uyarı >0,95. Gerçek yük artışı sabit değildir.

Kanıt: [FSRS-HELP-RETENTION](#fsrs-help-retention).

Önce: - **Yüksek değer** kartları daha sık getirir: daha az unutursunuz ama günlük tekrar sayısı hızla artar. 0,95'in üstündeki değerlerde uygulama uyarır.

### FSRS-TR-17

[docs/user-guide/tr/07-fsrs.md:80](../../docs/user-guide/tr/07-fsrs.md#L80) — **Model eğilimi ve kod**.

Metin: - **Düşük değer** modelde daha az tekrar ve daha çok unutma hedefler. 0,80'in altında uyarı çıkar.

Düşük hedef/uyarı eşiği ayrıldı: uyarı <0,80, daha çok unutma model hedefidir.

Kanıt: [FSRS-HELP-RETENTION](#fsrs-help-retention).

Önce: - **Düşük değer** daha az tekrar demektir, ama belirgin biçimde daha çok unutma da demektir. 0,80'in altında uyarı çıkar.

### FSRS-TR-18

[docs/user-guide/tr/07-fsrs.md:82](../../docs/user-guide/tr/07-fsrs.md#L82) — **Kodla karşılaştırıldı**.

Metin: Alanın üstünde iki sekme vardır: **Ayar grubu** grubun ortak değeridir; **Bu deste** yalnızca bu deste için ayrı bir değer verir. **Bu deste** boşsa grubun değeri geçerlidir. Bu alanın **Yalnızca bugün** sekmesi yoktur.

Hedefte Preset/This Deck sekmeleri, boş override fallback’i ve Today Only bulunmaması kaynakta görülür.

Kanıt: [FSRS-HELP-CONTROLS](#fsrs-help-controls); [FSRS-HELP-RETENTION](#fsrs-help-retention).

### FSRS-TR-19

[docs/user-guide/tr/07-fsrs.md:86](../../docs/user-guide/tr/07-fsrs.md#L86) — **Kapsam düzeltildi**.

Metin: Değeri değiştirip kaydettiğinizde ilgili deste veya ayar grubu bu hedefi kullanır. Yeniden zamanlama kapalıysa yeni aralıklar bir sonraki cevaptan itibaren bu hedefe göre hesaplanır.

Kaydedilen ayar yeni aralık hesabını belirler; bütün kartların hedef alanı hemen güncellenir iddiası kaldırıldı.

Kanıt: [FSRS-HELP-RETENTION](#fsrs-help-retention); [FSRS-HELP-REBUILD](#fsrs-help-rebuild).

Önce: Değeri değiştirip kaydettiğinizde, etkilenen destelerin kartlarındaki hedef güncellenir. Yeni aralıklar bir sonraki cevaptan itibaren bu hedefe göre hesaplanır.

### FSRS-TR-20

[docs/user-guide/tr/07-fsrs.md:89](../../docs/user-guide/tr/07-fsrs.md#L89) — **Örnek öneri**.

Metin: **Örnek:** Bir destenin hedefini 0,90'dan 0,95'e çıkarmayı düşünüyorsanız iş yükünü önce simülatörde karşılaştırabilirsiniz. **Bu deste** sekmesiyle tek desteye uygulayabilirsiniz; gerçek yük ve hatırlama sonucu kişiye göre değişir.

0,90/0,95 karşılaştırması bir simülatör örneği; sınava yakın yükseltmenin üstünlüğü iddia edilmez.

Kanıt: [FSRS-HELP-TOOLS](#fsrs-help-tools); [FSRS-HELP-RETENTION](#fsrs-help-retention).

Önce: **Örnek:** Sınava kısa süre kala bir destenin hedefini 0,90'dan 0,95'e çıkarmayı düşünüyorsanız, günlük tekrarlarınızın belirgin biçimde artacağını hesaba katın. Önce tek bir destede **Bu deste** sekmesiyle deneyebilirsiniz.

### FSRS-TR-21

[docs/user-guide/tr/07-fsrs.md:97](../../docs/user-guide/tr/07-fsrs.md#L97) — **Model ve kod**.

Metin: FSRS-6, hatırlamayı 21 sayılık bir **parametre** listesiyle modeller. Başlangıçta uygulamanın varsayılan listesi kullanılır. **Parametreleri optimize et** bu sayıları sizin tekrar geçmişinize göre yeniden hesaplar.

21 parametre ve varsayılan liste kodda; optimum kullanıcı grubu/etki deneyi ileri sürülmez.

Kanıt: [FSRS-HELP-CORE](#fsrs-help-core); [FSRS-HELP-OPTIMIZER](#fsrs-help-optimizer).

Önce: FSRS, hafızanın nasıl çalıştığını 21 sayılık bir **parametre** listesiyle tarif eder. Başlangıçta çok sayıda kullanıcıya göre ayarlanmış varsayılan değerler kullanılır. **Parametreleri optimize et** bu sayıları sizin tekrar geçmişinize göre yeniden hesaplar.

### FSRS-TR-22

[docs/user-guide/tr/07-fsrs.md:101](../../docs/user-guide/tr/07-fsrs.md#L101) — **Kod karşılığı var**.

Metin: 1. **FSRS** kartında **Parametreleri optimize et**'e dokunun. Hesaplanırken düğmede ilerleme yazar (**Hesaplanıyor… %40 (durdur)**). Durdurmak için düğmeye yeniden dokunun.

İlerleme ve durdurma callback’i var; yüzde örneği her çalıştırmanın o değeri göstereceği anlamına gelmez.

Kanıt: [FSRS-HELP-CONTROLS](#fsrs-help-controls); [FSRS-HELP-OPTIMIZER](#fsrs-help-optimizer).

### FSRS-TR-23

[docs/user-guide/tr/07-fsrs.md:103](../../docs/user-guide/tr/07-fsrs.md#L103) — **Arayüz yönlendirmesi**.

Metin: 2. Sonuç bir pencerede görünür:

Sonuç alert penceresiyle sunulur; performans veya öğrenme üstünlüğü iddiası değildir.

Kanıt: [FSRS-HELP-CONTROLS](#fsrs-help-controls).

### FSRS-TR-24

[docs/user-guide/tr/07-fsrs.md:104](../../docs/user-guide/tr/07-fsrs.md#L104) — **Yanlış etki garantisi düzeltildi**.

Metin: - **Parametreler güncellendi:** Yeni parametreler hesaplandı. Pencerede aynı geçmiş üzerindeki tahmin hatasının (log loss) eski ve yeni değeri yazar; düşük değer o veriye daha iyi uyumdur. Birden çok gün içi yeniden öğrenme adımındaki özel kabul kuralı nedeniyle hata her zaman azalmaz. Bu değer gelecekteki başarıyı ölçmez.

Aynı geçmişin log loss’u azalmak zorunda değildir. Ek test yüksek-hata kabulünü kanıtlar; özel çok-adımlı kural upstream davranışıyla karşılaştırıldı.

Kanıt: [FSRS-HELP-OPTIMIZER](#fsrs-help-optimizer).

Önce: - **Parametreler güncellendi:** Yeni parametreler, geçmişinizi eskilerinden daha iyi tahmin ediyor. Pencerede tahmin hatasının (log loss) eski ve yeni değeri yazar; küçük olan daha iyidir.

### FSRS-TR-25

[docs/user-guide/tr/07-fsrs.md:108](../../docs/user-guide/tr/07-fsrs.md#L108) — **Global optimum iddiası kaldırıldı**.

Metin: - **Parametreler değişmedi:** Sonuç mevcut parametrelerle dört ondalıkta aynı; değişiklik yok. Bu, bütün olası parametreler içinde en iyi olduklarının kanıtı değildir.

alreadyOptimal dört ondalıkta eşitliktir. Hiç değişmemiş olması tüm olası parametrelerin en iyisi demek değildir.

Kanıt: [FSRS-HELP-OPTIMIZER](#fsrs-help-optimizer).

Önce: - **Parametreler zaten uygun:** Mevcut parametreler daha iyi; hiçbir şey değişmedi.

### FSRS-TR-26

[docs/user-guide/tr/07-fsrs.md:110](../../docs/user-guide/tr/07-fsrs.md#L110) — **Kod karşılığı var**.

Metin: - **Eğitilecek tekrar yok:** Bu gruptaki kartlarda henüz kullanılabilecek tekrar yok.

Kullanılabilir item yoksa no-reviews mesajı; bütün raw revlogların eğitim girdisi olduğu söylenmez.

Kanıt: [FSRS-HELP-OPTIMIZER](#fsrs-help-optimizer).

### FSRS-TR-27

[docs/user-guide/tr/07-fsrs.md:111](../../docs/user-guide/tr/07-fsrs.md#L111) — **Kod karşılığı var**.

Metin: 3. Sonucu uygulamak için **Kaydet**'e basın. Kaydetmeden çıkarsanız yeni parametreler kullanılmaz.

Optimizasyon sonucu taslak alana gider. Kalıcı uygulama için Save gerekir.

Kanıt: [FSRS-HELP-CONTROLS](#fsrs-help-controls); [FSRS-HELP-OPTIMIZER](#fsrs-help-optimizer).

### FSRS-TR-28

[docs/user-guide/tr/07-fsrs.md:113](../../docs/user-guide/tr/07-fsrs.md#L113) — **Veri/kabul kapsamı düzeltildi**.

Metin: Optimizasyon bu ayar grubunu kullanan bütün destelerin, askıya alınmamış kartlarının geçmişini kullanır. Az veride varsayılanlar veya ilk kararlılık tahminleri kullanılabilir; sonuç mevcut parametrelerde de kalabilir. Tekrarlarınız biriktikçe yeniden deneyebilirsiniz. Son optimizasyonun tarihi **FSRS parametreleri** alanının altında yazar ve aradan bir ay geçince uygulama yeniden optimize etmenizi önerir.

Unsuspended preset kartları toplanır; az veri dalları varsayılan/başlangıç tahmini veya mevcut değerle kalabilir. Bayatlık uyarısı 30 gün üzerindedir.

Kanıt: [FSRS-HELP-OPTIMIZER](#fsrs-help-optimizer); [FSRS-HELP-CONTROLS](#fsrs-help-controls).

Önce: Optimizasyon bu ayar grubunu kullanan bütün destelerin, askıya alınmamış kartlarının geçmişini kullanır. Geçmiş çok azsa sonuç varsayılan parametrelere yakın kalır; tekrarlarınız biriktikçe yeniden çalıştırın. Son optimizasyonun tarihi **FSRS parametreleri** alanının altında yazar ve aradan bir ay geçince uygulama yeniden optimize etmenizi önerir.

### FSRS-TR-29

[docs/user-guide/tr/07-fsrs.md:119](../../docs/user-guide/tr/07-fsrs.md#L119) — **Kodla karşılaştırıldı**.

Metin: **FSRS parametreleri** alanına başka bir yerden kopyaladığınız 17, 19 veya 21 sayıyı virgül veya boşlukla ayırarak yapıştırabilirsiniz. Alanı boşaltırsanız varsayılanlara dönülür. İzin verilen sınırların dışındaki sayılar kaydedilirken sınıra çekilir.

17/19/21 sonlu sayı; boş varsayılan; clamp ve eski sürüm dönüşümü parserda. Yapıştırmayı önermek dış kaynaktaki her listenin uygun olduğu anlamına gelmez.

Kanıt: [FSRS-HELP-PARSE](#fsrs-help-parse).

### FSRS-TR-30

[docs/user-guide/tr/07-fsrs.md:126](../../docs/user-guide/tr/07-fsrs.md#L126) — **Read-only kod/test kapsamı**.

Metin: **Parametreleri değerlendir** (FSRS bölümü), alandaki parametrelerin tekrar geçmişinize ne kadar uyduğunu **log loss** ve **RMSE(bins)** ile gösterir; küçük değer daha iyi uyum demektir. Optimize etmenin kullandığı geçmişin aynısına bakar. Çalışırken ikinci dokunuş durdurur.

Evaluate aynı geçmişte log loss ve RMSE bins hesaplar, iptal edilebilir. Düşük hata gelecek veri performans garantisi değildir.

Kanıt: [FSRS-HELP-TOOLS](#fsrs-help-tools); [FSRS-HELP-OPTIMIZER](#fsrs-help-optimizer).

### FSRS-TR-31

[docs/user-guide/tr/07-fsrs.md:130](../../docs/user-guide/tr/07-fsrs.md#L130) — **Simülasyon ve read-only kapsamı**.

Metin: **FSRS simülatörü**, seçtiğiniz gün sayısı ve sınırlarla günlük tekrar sayısını, çalışma süresini ve ezberlenen kart sayısını tahmin eder; sonuç haftalık veya aylık çubuklar ve toplamlar olarak görünür. Yeni kartlar için günlük sınır olmadığından simülatör, ayar grubunda kayıtlı değeri (varsayılan 20) tahmin için kullanır. İkisi de hiçbir ayarı ya da kartı değiştirmez.

Simülasyon sonuçları tahmindir; başlangıç yeni/day girdisi preset 20, gerçek kuyrukta günlük yeni kotası yok. Değerlendirme/simülasyon koleksiyona yazmaz.

Kanıt: [FSRS-HELP-TOOLS](#fsrs-help-tools); [FSRS-HELP-LIMITS](#fsrs-help-limits).

### FSRS-TR-32

[docs/user-guide/tr/07-fsrs.md:138](../../docs/user-guide/tr/07-fsrs.md#L138) — **Kodla karşılaştırıldı**.

Metin: **Değişiklikte kartları yeniden zamanla** anahtarı, bir sonraki **Kaydet**'in mevcut vadeleri de yeniden hesaplamasını sağlar. Ekran her açıldığında kapalı başlar ve yalnızca o kayıt için geçerlidir.

rescheduleOnSave false başlar ve kayıt isteğine aittir; kalıcı açık varsayılan olarak anlatılmaz.

Kanıt: [FSRS-HELP-CONTROLS](#fsrs-help-controls); [FSRS-HELP-REBUILD](#fsrs-help-rebuild).

### FSRS-TR-33

[docs/user-guide/tr/07-fsrs.md:141](../../docs/user-guide/tr/07-fsrs.md#L141) — **Vade kapsamı**.

Metin: - **Kapalıyken** mevcut vadeler korunur; yeni aralıklar bundan sonraki cevaplarda kullanılır.

Kapalı yeniden zamanlama mevcut vadeyi korur; hafıza durumunun hiç değişmeyeceği iddia edilmez.

Kanıt: [FSRS-HELP-REBUILD](#fsrs-help-rebuild).

Önce: - **Kapalıyken** yeni ayarlar yalnızca bundan sonraki cevaplarınızı etkiler.

### FSRS-TR-34

[docs/user-guide/tr/07-fsrs.md:142](../../docs/user-guide/tr/07-fsrs.md#L142) — **Kodla karşılaştırıldı**.

Metin: - **Açıkken** kaydettiğinizde, bu kayıtta parametreleri veya hedeflenen hatırlama oranı (açıksa kolay günleri de) değişen destelerdeki tekrar kartlarının vadesi yeniden hesaplanır. Yeni vade, kartın son tekrarından itibaren sayılır ve günlere dengeli dağıtılır; kolay günler dikkate alınır.

Değişen parametre/hedef ve reschedule ile Easy Days kapsamı; son tekrardan hesap ve yük dağıtımı. Tam eşit gün sayısı garantisi değildir.

Kanıt: [FSRS-HELP-REBUILD](#fsrs-help-rebuild).

### FSRS-TR-35

[docs/user-guide/tr/07-fsrs.md:145](../../docs/user-guide/tr/07-fsrs.md#L145) — **Kodla karşılaştırıldı**.

Metin: - Askıya alınmış kartlar, yeni kartlar ve öğrenmedeki kartlar yeniden zamanlanmaz.

Rebuild memory ve reschedule farklı uygunluklara sahiptir; vade değişimi type=2 ve queue!=-1 koşuluna bağlıdır.

Kanıt: [FSRS-HELP-REBUILD](#fsrs-help-rebuild).

### FSRS-TR-36

[docs/user-guide/tr/07-fsrs.md:146](../../docs/user-guide/tr/07-fsrs.md#L146) — **Kodla karşılaştırıldı**.

Metin: - Hiçbir şeyi değiştirmeden yalnızca anahtarı açıp kaydederseniz bir şey olmaz.

Yalnız reschedule anahtarı açılmış, başka FSRS girdisi değişmemiş kayıtta kapsam boş kalır.

Kanıt: [FSRS-HELP-REBUILD](#fsrs-help-rebuild).

### FSRS-TR-37

[docs/user-guide/tr/07-fsrs.md:148](../../docs/user-guide/tr/07-fsrs.md#L148) — **Kod ve öneri**.

Metin: Her yeniden zamanlanan kartın **Kart bilgisi** ekranındaki çalışma geçmişine **El ile** türünde bir satır eklenir. Bu işlem kendiliğinden geri alınamaz; çok sayıda kartı etkileyecek bir değişiklikten önce bir yedek almanız iyi olur.

Vade değişiminde manual revlog vardır; otomatik reviewer undo kaydı yoktur. Yedek önerisi bu nedenle verilir.

Kanıt: [FSRS-HELP-REBUILD](#fsrs-help-rebuild).

### FSRS-TR-38

[docs/user-guide/tr/07-fsrs.md:155](../../docs/user-guide/tr/07-fsrs.md#L155) — **Kapsam düzeltildi**.

Metin: - FSRS'i açtığınızda, parametreleri veya hedefi değiştirip kaydettiğinizde, etkilenen kapsamın uygun, yeni olmayan kartlarında hafıza durumu geçmişten yeniden hesaplanır. Çalışırken her cevaptan sonra güncellenir.

Bütün kartlar yerine etkilenen uygun non-new kartlar; answer update yolu ayrı tutuldu.

Kanıt: [FSRS-HELP-REBUILD](#fsrs-help-rebuild); [FSRS-HELP-MEMORY](#fsrs-help-memory).

Önce: - FSRS'i açtığınızda, parametreleri veya hedefi değiştirip kaydettiğinizde, kartların hafıza durumu tekrar geçmişinden yeniden hesaplanır. Çalışırken her cevaptan sonra güncellenir.

### FSRS-TR-39

[docs/user-guide/tr/07-fsrs.md:158](../../docs/user-guide/tr/07-fsrs.md#L158) — **Kodla karşılaştırıldı**.

Metin: - Yeni kartların hafıza durumu ilk cevabınızla başlar.

Yeni kartta ilk cevap başlangıç durumunu üretir; önceden kişisel hafıza ölçümü yoktur.

Kanıt: [FSRS-HELP-CORE](#fsrs-help-core).

### FSRS-TR-40

[docs/user-guide/tr/07-fsrs.md:159](../../docs/user-guide/tr/07-fsrs.md#L159) — **Kapsam düzeltildi**.

Metin: - Tekrar geçmişi eksik ve kayıtlı aralığı bulunan eski kartlarda, gerektiğinde hafıza durumu aralıktan ve kolaylık çarpanından tahmin edilir. **Geçmiş hatırlama oranı** (varsayılan 0,90; 0,50–1,00) bu tahminde geçmişte ne kadar hatırladığınızın varsayımıdır.

Eksik geçmiş ve pozitif interval durumunda fallback var; Historical Retention 0,90 varsayımı ve 0,50–1,00 giriş aralığı.

Kanıt: [FSRS-HELP-MEMORY](#fsrs-help-memory); [FSRS-HELP-PARSE](#fsrs-help-parse).

Önce: - Tekrar geçmişi eksik olan eski kartların (örneğin geçmişi olmadan içe aktarılmış kartlar) durumu, aralıklarından ve kolaylık çarpanlarından tahmin edilir. **Geçmiş hatırlama oranı** (varsayılan 0,90; 0,50–1,00) bu tahminde geçmişte ne kadar hatırladığınızın varsayımıdır.

### FSRS-TR-41

[docs/user-guide/tr/07-fsrs.md:162](../../docs/user-guide/tr/07-fsrs.md#L162) — **Tarih kapsamı düzeltildi**.

Metin: - **Şu tarihten önceki tekrarları yok say** (YYYY-AA-GG, varsayılan boş): Bu tarihten önceki tekrarlar hesaba katılmaz. Örneğin kartları uzun bir aradan sonra baştan çalışmaya başladıysanız kullanılabilir. Bugünden sonraki bir tarih bugüne çekilir; boş bırakırsanız tarih kesintisi uygulanmaz. Diğer geçmiş uygunluk kuralları yine geçerlidir.

Tarih cutoff’u ayrı, diğer log uygunluğu ayrı. Gelecek tarih collection today’ye clamp edilir; boş alan tüm raw satırların kullanımını garanti etmez.

Kanıt: [FSRS-HELP-MEMORY](#fsrs-help-memory); [FSRS-HELP-PARSE](#fsrs-help-parse).

Önce: - **Şu tarihten önceki tekrarları yok say** (YYYY-AA-GG, varsayılan boş): Bu tarihten önceki tekrarlar hesaba katılmaz. Örneğin kartları uzun bir aradan sonra baştan çalışmaya başladıysanız işe yarar. Bugünden sonraki bir tarih bugüne çekilir; boş bırakırsanız bütün geçmiş kullanılır.

### FSRS-TR-42

[docs/user-guide/tr/07-fsrs.md:166](../../docs/user-guide/tr/07-fsrs.md#L166) — **Yanlış girdi iddiası düzeltildi**.

Metin: - Bu iki alanı tek başına değiştirmek kartların durumunu hemen yeniden hesaplamaz. Optimizasyon tarih sınırını hemen kullanır; **Geçmiş hatırlama oranı** optimizasyon verisine eklenmez, eksik geçmişten hafıza durumu tahmininde kullanılır.

Training collector tarihi kullanır; Historical Retention eğitim item girdisi değildir. SM-2 missing-history durum tahmininde kullanılır.

Kanıt: [FSRS-HELP-MEMORY](#fsrs-help-memory); [FSRS-HELP-OPTIMIZER](#fsrs-help-optimizer).

Önce: - Bu iki alanı tek başına değiştirmek kartların durumunu hemen yeniden hesaplamaz; optimizasyon bunları hemen kullanır, kartlar ise bir sonraki yeniden hesaplamada etkilenir.

### FSRS-TR-43

[docs/user-guide/tr/07-fsrs.md:169](../../docs/user-guide/tr/07-fsrs.md#L169) — **Kod/test kapsamı**.

Metin: - Bir kartı başka bir desteye taşıdığınızda, FSRS açıksa hafıza durumu hedef destenin ayarlarıyla yeniden hesaplanır.

Change Deck hedef presetle missing-state recompute yapar; uygunluk ve transaction op testinde korunur. Her eski verinin mutlaka türetilebildiği iddia edilmez.

Kanıt: [FSRS-HELP-MEMORY](#fsrs-help-memory); [FSRS-HELP-REBUILD](#fsrs-help-rebuild).

### FSRS-TR-44

[docs/user-guide/tr/07-fsrs.md:175](../../docs/user-guide/tr/07-fsrs.md#L175) — **Tercih açıklaması**.

Metin: İki zamanlayıcı da kartlarınızı aralıklı tekrarla çalıştırır; hangisini seçeceğiniz size kalmıştır.

İki zamanlayıcı aralıklı tekrar sağlar; öneri kullanıcının tercihine bırakılır, etkililik eşitliği deneyi değildir.

Kanıt: [FSRS-HELP-CORE](#fsrs-help-core).

### FSRS-TR-45

[docs/user-guide/tr/07-fsrs.md:177](../../docs/user-guide/tr/07-fsrs.md#L177) — **Kapsam düzeltildi**.

Metin: - **Hedeflenen hatırlama oranı**, modelde tekrar yükü ile unutma arasındaki takası ayarlamanızı sağlar; diğer ayarlar ve çalışma alışkanlıkları da sonucu etkiler.

Hedef retention tek iş yükü etkeni değildir; alışkanlık/diğer ayarlar etkisi görünür tutuldu.

Kanıt: [FSRS-HELP-RETENTION](#fsrs-help-retention).

Önce: - FSRS, iş yükünüzü tek bir sayıyla (**Hedeflenen hatırlama oranı**) yönetmek istiyorsanız kullanışlıdır.

### FSRS-TR-46

[docs/user-guide/tr/07-fsrs.md:179](../../docs/user-guide/tr/07-fsrs.md#L179) — **Öneri ve veri sınırı**.

Metin: - Tekrar geçmişiniz biriktikçe optimizasyon parametreleri size göre ayarlar. Yeni başlıyorsanız varsayılan parametrelerle başlayabilirsiniz. Yeniden denemek için geçen haftadan çok kullanılabilir tekrar geçmişine bakın; birkaç hafta tek başına yeterli veri garantisi değildir.

Varsayılanlarla başlama seçeneği var; belirli hafta sonunda yeterli veri garantisi kaldırıldı.

Kanıt: [FSRS-HELP-OPTIMIZER](#fsrs-help-optimizer).

Önce: - Tekrar geçmişiniz biriktikçe optimizasyon parametreleri size göre ayarlar. Yeni başlıyorsanız varsayılan parametrelerle başlayabilir, birkaç hafta sonra optimize edebilirsiniz.

### FSRS-TR-47

[docs/user-guide/tr/07-fsrs.md:182](../../docs/user-guide/tr/07-fsrs.md#L182) — **Tercih ve kod**.

Metin: - Klasik zamanlayıcıyla memnunsanız değiştirmek zorunda değilsiniz. FSRS'i deneyip kapatabilirsiniz; vadeleriniz yerinde kalır.

Klasikten geçiş zorunlu değildir; FSRS kapatma mevcut due değerlerini korur.

Kanıt: [FSRS-HELP-REBUILD](#fsrs-help-rebuild).

### FSRS-TR-48

[docs/user-guide/tr/07-fsrs.md:184](../../docs/user-guide/tr/07-fsrs.md#L184) — **Kodla karşılaştırıldı**.

Metin: - Anahtar bütün koleksiyonu etkiler; bir desteyi FSRS ile, başka bir desteyi klasik zamanlayıcıyla çalıştıramazsınız. Destelere farklı hedefler vermek için **Bu deste** sekmesini kullanın.

Tek koleksiyon switch’i; deck override hedefi değiştirir, scheduler türünü deck bazında değiştirmez.

Kanıt: [FSRS-HELP-CONTROLS](#fsrs-help-controls); [FSRS-HELP-RETENTION](#fsrs-help-retention).

### FSRS-TR-49

[docs/user-guide/tr/07-fsrs.md:190](../../docs/user-guide/tr/07-fsrs.md#L190) — **İddia olmayan etiket**.

Metin: > **Anki'den farkı:**

Farklar kutusunun başlığı; kendi başına ürün yeteneği veya bilimsel iddia değildir.

Kanıt: [FSRS-HELP-LINKS](#fsrs-help-links).

### FSRS-TR-50

[docs/user-guide/tr/07-fsrs.md:191](../../docs/user-guide/tr/07-fsrs.md#L191) — **Mevcut yüzeyle sınırlı yokluk**.

Metin: > - İstatistikler'de FSRS'e özel hatırlama grafikleri yoktur. Simülatörde Anki'deki "Karar vermeme > yardım et" düğmesi ve birden çok sonucu üst üste gösterme yoktur.

Stats section assembly’de FSRS model eğrileri yok; simulator bir sonuç gösterir, Help Me Decide komutu sunmaz.

Kanıt: [FSRS-HELP-DIFFERENCES](#fsrs-help-differences); [FSRS-HELP-TOOLS](#fsrs-help-tools).

### FSRS-TR-51

[docs/user-guide/tr/07-fsrs.md:193](../../docs/user-guide/tr/07-fsrs.md#L193) — **Mevcut yüzeyle sınırlı yokluk**.

Metin: > - Ayar gruplarını tek tek optimize edersiniz; hepsini birden optimize eden bir komut yoktur.

Mevcut UI ve API optimize işlemini tek preset için çağırır; tüm presetleri optimize et komutu bulunmaz.

Kanıt: [FSRS-HELP-DIFFERENCES](#fsrs-help-differences); [FSRS-HELP-OPTIMIZER](#fsrs-help-optimizer).

### FSRS-TR-52

[docs/user-guide/tr/07-fsrs.md:194](../../docs/user-guide/tr/07-fsrs.md#L194) — **Kod/test kapsamı**.

Metin: > - FSRS, yeni kartların günlük sınırını değiştirmez: TusAnkiM'de yeni kartlar için günlük sınır > yoktur. Bkz. Deste seçenekleri.

FSRS günlük yeni kota politikasını değiştirmez; simülatör metadata limitini kuyruk limiti gibi okumamak gerekir.

Kanıt: [FSRS-HELP-LIMITS](#fsrs-help-limits).

### FSRS-TR-53

[docs/user-guide/tr/07-fsrs.md:196](../../docs/user-guide/tr/07-fsrs.md#L196) — **Sürüm ve tolerans kapsamı**.

Metin: > - Hesaplamalar Anki'nin belirli bir sürümüyle karşılaştırılarak test edilir; yine de çok küçük > sayısal farklar olabilir.

Kaydedilmiş Anki 26.09.3 vektörleri vardır; test toleransları bütün platformlarda bit düzeyinde eşitlik veya tam istemci paritesi değildir.

Kanıt: [FSRS-HELP-DIFFERENCES](#fsrs-help-differences).

### FSRS-TR-54

[docs/user-guide/tr/07-fsrs.md:199](../../docs/user-guide/tr/07-fsrs.md#L199) — **Paket alt kümesi kapsamı**.

Metin: Anki'den aktardığınız destelerde parametreler, hedeflenen ve geçmiş hatırlama oranı ve **Şu tarihten önceki tekrarları yok say** tarihi korunur; eski FSRS sürümlerinin 17 veya 19 sayılık parametreleri uygulamada 21 sayıya çevrilir. Bkz. Anki ile birlikte kullanma.

Test edilmiş kişisel paket ayarları korunur; eski 17/19 parametre normalize edilir. Katalog dışa aktarma veya full-parity iddiası değildir.

Kanıt: [FSRS-HELP-TRANSFER](#fsrs-help-transfer).

### FSRS-TR-55

[docs/user-guide/tr/07-fsrs.md:205](../../docs/user-guide/tr/07-fsrs.md#L205) — **Yönlendirme**.

Metin: - Deste seçenekleri

Deste seçenekleri dokümanı ve üretilen Türkçe web hedefi mevcut; tüm hedef metnin doğruluğu bu bağlantıyla onaylanmaz.

Kanıt: [FSRS-HELP-LINKS](#fsrs-help-links).

### FSRS-TR-56

[docs/user-guide/tr/07-fsrs.md:206](../../docs/user-guide/tr/07-fsrs.md#L206) — **Yönlendirme**.

Metin: - Temel kavramlar

Temel kavramlar/scheduler anchor bağlantısı; hedefin bütün önermelerini onaylamaz.

Kanıt: [FSRS-HELP-LINKS](#fsrs-help-links).

### FSRS-TR-57

[docs/user-guide/tr/07-fsrs.md:207](../../docs/user-guide/tr/07-fsrs.md#L207) — **Yönlendirme**.

Metin: - Kartlarım ve arama

Kartlarım rehber bağlantısı; bütün arama dilinin doğruluğu onaylanmaz.

Kanıt: [FSRS-HELP-LINKS](#fsrs-help-links).

### FSRS-TR-58

[docs/user-guide/tr/07-fsrs.md:208](../../docs/user-guide/tr/07-fsrs.md#L208) — **Yönlendirme**.

Metin: - Yedekler ve bakım

Yedekler rehber bağlantısı; tüm restore yolları burada canlı sınanmış sayılmaz.

Kanıt: [FSRS-HELP-LINKS](#fsrs-help-links).

### FSRS-TR-59

[docs/user-guide/tr/07-fsrs.md:209](../../docs/user-guide/tr/07-fsrs.md#L209) — **Yönlendirme**.

Metin: - Anki ile birlikte kullanma

Anki ile kullanma rehber bağlantısı; tüm paket özellikleri burada onaylanmaz.

Kanıt: [FSRS-HELP-LINKS](#fsrs-help-links).


[İngilizce birimler](fsrs-help-claims-en.md).
