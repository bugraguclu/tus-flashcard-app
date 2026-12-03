# Çalışma rehberi: öğrenme, model ve öneri kapsamı

27 Kasım 2026: 28 ayrı editoryal karar. Bunlar rehberin bütün cümlelerinin onayı değildir. Sayısal projeksiyonlar kişisel ölçüm değildir; çalışma önerileri kanıtlanmış TUS reçetesi sayılmaz.

[Ana rapor](../../claims.md) · [Karar kayıtları](guide-reviewed.jsonl) · [Kaynak erişimi ve kapsamı](guide-sources.jsonl) · [Önceki yerel dosyalar](guide-before-review.json)

## GUIDE-01 — Genel Cerrahi soru türü dağılımı

Konum: [website/src/data/studyGuide.ts:153](../../website/src/data/studyGuide.ts#L153). Karar: **Genelleme öneriye çevrildi**.

Önce: focus: 'Algoritma ve acil cerrahi yönetim soruları ağırlıklıdır; kart tekrarını travma/GİS vaka soruları ile tamamla.',

Sonra: focus: 'Algoritma ve acil cerrahi yönetimini çalışırken kart tekrarını travma/GİS vaka soruları ile tamamlamayı deneyebilirsin.',

Soruların algoritma/acil ağırlıklı olduğunu gösteren sınıflandırma sunulmadı. Yeni metin yöntem önerisidir.

Kanıt: [website/src/data/generated/catalog.json](../../website/src/data/generated/catalog.json) — Küçük Stajlar topicSubdecks ve topTopics.

Dış kaynak: Gerekmez; yerel sayım, metin kapsamı veya öneri kararı..

## GUIDE-02 — Küçük Stajlar: 15 alt deste

Konum: [website/src/data/studyGuide.ts:169](../../website/src/data/studyGuide.ts#L169). Karar: **Sayım birimi düzeltildi**.

Önce: focus: 'Nöroloji, göz, dermatoloji, KBB ve psikiyatri 15 alt branşa yayılır; son haftaya bırakmadan küçük parçalarla döndür.',

Sonra: focus: 'Pakette nöroloji, göz, dermatoloji, KBB ve psikiyatri gibi başlıklar 15 konu alt destesinde yer alır; bunları küçük parçalara bölerek çalışabilirsin.',

topicSubdecks=15; bu 15 bağımsız tıp dalı demek değildir. Beş isim topTopics ile karşılaştırıldı.

Kanıt: [website/src/data/generated/catalog.json](../../website/src/data/generated/catalog.json) — Küçük Stajlar topicSubdecks ve topTopics.

Dış kaynak: Gerekmez; yerel sayım, metin kapsamı veya öneri kararı..

## GUIDE-03 — 100 kart ve hızlı toparlanma

Konum: [website/src/data/studyGuide.ts:211](../../website/src/data/studyGuide.ts#L211). Karar: **Örnek sınır; etki garantisi kaldırıldı**.

Önce: 'Birikmiş kartları Filtrelenmiş Deste ile 100 kartlık oturumlara böl; sıralamayı hızlı toparlanma için Hatırlanabilirlik (azalan) veya gecikme önceliğiyle seç.',

Sonra: 'Birikmiş kartları örneğin 100 kartlık Filtrelenmiş Deste oturumlarına bölebilir, sıralama seçeneklerini ihtiyacına göre karşılaştırabilirsin. 100 kart örnek bir sınırdır; daha hızlı toparlanma garantisi değildir.',

100 kart için üstün toparlanma süresi gösterilmedi. Sınır seçimi örnektir; sıralama üstünlüğü ileri sürülmez.

Kanıt: [lib/filteredDeckQueue.ts](../../lib/filteredDeckQueue.ts) — Filtrelenmiş kuyruk API; [docs/ANKI_COMPATIBILITY.md](../../docs/ANKI_COMPATIBILITY.md) — Filtered decks; süre üstünlüğü deneyi yok.

Dış kaynak: Gerekmez; yerel sayım, metin kapsamı veya öneri kararı..

## GUIDE-04 — Ders oranlarından net artışı

Konum: [website/src/data/studyGuide.ts:228](../../website/src/data/studyGuide.ts#L228). Karar: **Tarihsel ön değerlendirme kapsamı**.

Önce: `İlk turda yüksek kart tabanı sunan Farmakoloji (${destekPct('Farmakoloji')}), Biyokimya (${destekPct('Biyokimya')}), Mikrobiyoloji (${destekPct('Mikrobiyoloji')}) ve Pediatri (${destekPct('Pediatri')}) ile sağlam net zemini kur.`,

Sonra: `Farmakoloji (${destekPct('Farmakoloji')}), Biyokimya (${destekPct('Biyokimya')}), Mikrobiyoloji (${destekPct('Mikrobiyoloji')}) ve Pediatri (${destekPct('Pediatri')}) için gösterilen çözüm desteği oranları tarihsel AI ön değerlendirmesidir; kişisel net artışını göstermez. Ders sırasını kendi eksiklerine göre seç.`,

Oranlar geçmiş AI eşlemeleridir. Kişisel net kazanımı ölçmez ve yeni katalogda bağımsız klinik onay değildir.

Kanıt: [website/src/data/generated/references-summary.json](../../website/src/data/generated/references-summary.json) — bySubject destekOran; [website/src/components/ReferenceProvenance.astro](../../website/src/components/ReferenceProvenance.astro) — Tarihsel AI ön değerlendirme kapsamı.

Dış kaynak: Gerekmez; yerel sayım, metin kapsamı veya öneri kararı..

## GUIDE-05 — Nöbet sonrası 15–20 dakika

Konum: [website/src/data/studyGuide.ts:246](../../website/src/data/studyGuide.ts#L246). Karar: **Öneri ve kişisel uygunluk**.

Önce: 'Nöbet ertesi düşük enerjide tam konu okumak yerine 15–20 dakikalık vadesi gelen kart tekrarını bitir; ritmi korumanın sıfırdan başlamaktan çok daha kolay olduğunu unutma.',

Sonra: 'Yoğun günlerde zamanın ve enerjin uygunsa 15–20 dakikalık kısa bir tekrar bloğu deneyebilirsin; süre örnektir. Dinlenme ihtiyacına ve programına göre ara verebilirsin.',

Ritmi korumanın yeniden başlamaktan çok daha kolay olduğu karşılaştırması için ölçüm yoktu. Süre örnektir; dinlenme ve program seçimi kişiye bırakıldı.

Kanıt: [website/src/lib/studyPlanner.ts](../../website/src/lib/studyPlanner.ts) — PLANNER_PRESETS, runPlanner; [website/scripts/test-study-planner.mjs](../../website/scripts/test-study-planner.mjs) — Deterministik model kontrolleri; insan deneyi değil.

Dış kaynak: Gerekmez; yerel sayım, metin kapsamı veya öneri kararı..

## GUIDE-06 — Kaynak sayısı ve alt çizme

Konum: [website/src/data/studyGuide.ts:257](../../website/src/data/studyGuide.ts#L257). Karar: **Evrensel sonuç daraltıldı**.

Önce: title: 'Çok fazla kaynak arasında boğulmak ve alt çizme yanılsaması', why: 'Aynı ders için farklı dershane kitapları, PDF özetler, video notları ve 25.000+ kartlık devasa paylaşımlı desteleri bir arada götürmeye çalışmak hiçbirinin bitmemesine yol açar. Üstelik metni fosforlu kalemle okumak tanıdıklık hissi verir ama şıklardaki klinik ayrımı hatırlatmaz.',

Sonra: title: 'Kaynak sayısını ve okuma–hatırlama dengesini planlamak', why: 'Aynı ders için çok sayıda kaynak kullanmak her birine ayırabildiğin süreyi azaltabilir. Genel öğrenme araştırmalarında yeniden okuma ve alt çizmenin yararı bağlama bağlıdır; bunlara kendini test etme alıştırmaları eklemeyi deneyebilirsin.',

Çok kaynak hiçbirini bitirememe ile zorunlu nedensellik kurmaz. Düşük utility sıfır yarar demek değildir; klinik ayrımı hiç hatırlatmaz sonucu çıkarılamaz.

Kanıt: [website/src/lib/studyPlanner.ts](../../website/src/lib/studyPlanner.ts) — PLANNER_PRESETS, runPlanner; [website/scripts/test-study-planner.mjs](../../website/scripts/test-study-planner.mjs) — Deterministik model kontrolleri; insan deneyi değil.

Dış kaynak: [GUIDE-SRC-DUNLOSKY](#guide-src-dunlosky); [GUIDE-SRC-TESTING](#guide-src-testing).

## GUIDE-07 — FSRS açılma koşulu

Konum: [website/src/data/studyGuide.ts:328](../../website/src/data/studyGuide.ts#L328). Karar: **Varsayılan kapalı olduğu açıklandı**.

Önce: summary: 'Aktif hatırlamayı FSRS-6 (%90 hedef hatırlama) ile yönet.',

Sonra: summary: 'FSRS-6’yı açarsan varsayılan %90 hedef hatırlamayla başlayabilirsin.',

settingsStore varsayılanı false. %90 varsayılan hedef, TUS için en iyi oran kararı değildir.

Kanıt: [lib/fsrs.ts](../../lib/fsrs.ts) — FsrsMemoryState; 21 parametre; 0,9 hedef; fsrsRetrievability; [lib/settingsStore.ts](../../lib/settingsStore.ts) — fsrsEnabled=false varsayılanı; [lib/fsrsAnkiParity.test.ts](../../lib/fsrsAnkiParity.test.ts) — Sabit zamanlama vektörleri; etkililik deneyi değil.

Dış kaynak: [GUIDE-SRC-ANKI](#guide-src-anki).

## GUIDE-08 — Yeni kartı sıfıra ayarlama

Konum: [website/src/data/studyGuide.ts:330](../../website/src/data/studyGuide.ts#L330). Karar: **Kota izlenimi kaldırıldı**.

Önce: 'Cevabı açmadan önce aklından üret; hatırlamadıysan Zor yerine her zaman Tekrar seç. Nöbet veya yoğun staj günlerinde yeni kartı 0’a indirip yalnızca vadesi gelen tekrarları tamamlamak düzeni korur.',

Sonra: 'Cevabı açmadan önce aklından üret; hatırlamadıysan Zor yerine Tekrar seç. Yoğun günlerde yeni kart açmaya ara verebilirsin; uygulama günlük yeni kart sınırı uygulamaz.',

Günlük yeni kart kotası uygulanmaz; yeni kart açmaya kullanıcı ara verir. Again unutulan cevaptır; Hard geçen nottur.

Kanıt: [docs/ANKI_COMPATIBILITY_NOTES.md](../../docs/ANKI_COMPATIBILITY_NOTES.md) — Günlük tekrar sınırları/yeni kart kapsamı; [lib/studyQueue.dailyLimits.test.ts](../../lib/studyQueue.dailyLimits.test.ts) — Review limitleri ve sınırsız yeni kart.

Dış kaynak: [GUIDE-SRC-ANKI](#guide-src-anki).

## GUIDE-09 — 12/9/6 aylık profiller

Konum: [website/src/data/studyGuide.ts:362](../../website/src/data/studyGuide.ts#L362). Karar: **Simülasyon kapsamı**.

Önce: a: `Tek bir standart süre yoktur; örnek bir yaklaşım hazırlığı iki faza (ilk tur + sınav öncesi 14–30 gün yalnız tekrar tamponu) bölmektir. 4.–5. sınıf stajyerleri 12 aylık pencerede stajına paralel günde ~${stajyerSim.activePace}–40 yeni kartla, intörnler 9 ayda haftada ${intornSim.input.studyDaysPerWeek} gün ~${intornSim.activePace}–60 yeni kartla, tam zamanlı mezunlar 6 ayda ~${mezunSim.activePace} yeni kartla ${totalCards} kartlık BKA TUS çekirdeğini bitirip deneme ve konu çalışmasına geniş zaman ayırabilir.`,

Sonra: a: `Tek bir standart süre yoktur. Planlayıcıdaki örnek profiller; 12 ayda günde ~${stajyerSim.activePace}–40, 9 ayda haftada ${intornSim.input.studyDaysPerWeek} gün ~${intornSim.activePace}–60 veya 6 ayda günde ~${mezunSim.activePace} yeni kart temposunu karşılaştırır. ${totalCards} kartın ilk tur süresi simülasyon varsayımlarına bağlıdır; bu profiller belirli bir sınıf veya çalışma durumundaki herkes için sürdürülebilirlik kanıtı değildir. Son 14–30 günü tekrar tamponu olarak ayırmak da bir öneridir; konu ve soru çalışması için kendi zaman bütçeni ayrıca değerlendir.`,

runPreset girdileri ve hızları model örnekleridir; sınıf/meslek gruplarında sürdürülebilirlik ya da geniş zaman kalması kanıtı değildir.

Kanıt: [website/src/lib/studyPlanner.ts](../../website/src/lib/studyPlanner.ts) — PLANNER_PRESETS, runPlanner; [website/scripts/test-study-planner.mjs](../../website/scripts/test-study-planner.mjs) — Deterministik model kontrolleri; insan deneyi değil.

Dış kaynak: Gerekmez; yerel sayım, metin kapsamı veya öneri kararı..

## GUIDE-10 — Web, Android ve depolama

Konum: [website/src/data/studyGuide.ts:390](../../website/src/data/studyGuide.ts#L390). Karar: **Tarayıcı/yayın kapsamı**.

Önce: a: 'TusAnkim iPhone için geliştirilmektedir ve bugün web tarayıcısında (Mac, Windows, iPad, Android tarayıcı) ücretsiz beta olarak çalışır; kartların ve çalışma geçmişin cihazında saklanır. Kişisel .apkg ve .colpkg destelerini içe ve dışa aktarabilirsin; hazır BKA TUS paketi ve ilerlemesi dışa aktarılmaz. Otomatik bulut eşitleme, yerel Android uygulaması ve Tercih Simülasyonu şu anda sunulmuyor.',

Sonra: a: 'TusAnkim iPhone için geliştirilmektedir. Web önizlemesini Mac, Windows, iPad veya Android cihazda uyumlu bir tarayıcıyla ücretsiz beta olarak kullanabilirsin; kartların ve çalışma geçmişin cihazın tarayıcı deposunda saklanır. Kişisel .apkg ve .colpkg destelerini içe ve dışa aktarabilirsin; hazır BKA TUS paketi ve ilerlemesi dışa aktarılmaz. Otomatik bulut eşitleme, yayımlanmış bir yerel Android sürümü ve Tercih Simülasyonu şu anda sunulmuyor.',

Web tarayıcı deposu iPhone yerel depolamasından ayrıldı. Android kodu olması yayımlanmış Android ürünü sunulduğu anlamına gelmez.

Kanıt: [AGENTS.md](../../AGENTS.md) — iPhone hedefi, web önizlemesi, tutulan Android kodu; [lib/webDb.ts](../../lib/webDb.ts) — openIdb, idbSave, persistToIdb.

Dış kaynak: Gerekmez; yerel sayım, metin kapsamı veya öneri kararı..

## GUIDE-11 — 2022 yönetmelik metni

Konum: [website/src/data/studyGuide.ts:408](../../website/src/data/studyGuide.ts#L408). Karar: **Sürüm kapsamı**.

Önce: note: 'Güncel %5 puan kesintisi ve yerleştirme hükümleri',

Sonra: note: '3 Eylül 2022 tarihli yönetmelik metni; sınav dönemindeki uygulama için ilgili güncel ÖSYM kılavuzu da kontrol edilmelidir.',

2022 metni tek başına sonraki dönemlerdeki bütün uygulamayı kanıtlamaz; ilgili ÖSYM kılavuzu da kontrol edilir.

Kanıt: [website/src/data/exams.json](../../website/src/data/exams.json) — Döneme bağlı resmî takvim bağlantıları.

Dış kaynak: Gerekmez; yerel sayım, metin kapsamı veya öneri kararı..

## GUIDE-12 — KDD 2022 atfı

Konum: [website/src/data/studyGuide.ts:418](../../website/src/data/studyGuide.ts#L418). Karar: **Uygulama/puan çıkarımı kaldırıldı**.

Önce: note: 'FSRS algoritmasının akademik bellek ve optimizasyon temeli',

Sonra: note: 'Aralıklı tekrar optimizasyonuna ilişkin akademik çalışma; TusAnkim’in FSRS-6 uygulamasının veya TUS puan etkisinin doğrulaması değildir.',

Yayıncı DOI 403 verdi. Bibliyografik atıf korunur; makale sonuçları, FSRS-6 uygulaması veya TUS etkisi bu erişimle doğrulanmış sayılmaz.

Kanıt: [lib/fsrs.ts](../../lib/fsrs.ts) — FsrsMemoryState; 21 parametre; 0,9 hedef; fsrsRetrievability; [lib/settingsStore.ts](../../lib/settingsStore.ts) — fsrsEnabled=false varsayılanı; [lib/fsrsAnkiParity.test.ts](../../lib/fsrsAnkiParity.test.ts) — Sabit zamanlama vektörleri; etkililik deneyi değil.

Dış kaynak: [GUIDE-SRC-KDD](#guide-src-kdd).

## GUIDE-13 — Arama özeti: okuma

Konum: [website/src/data/studyGuide.ts:464](../../website/src/data/studyGuide.ts#L464). Karar: **İkili üstünlük anlatımı daraltıldı**.

Önce: sub: 'Pasif okuma vs aktif hatırlama, FSRS-6 DSR modeli, %85/%90/%93 hedef hatırlama ve Kronometre iş akışı.',

Sonra: sub: 'Öğrenme araştırmalarının kapsamı, FSRS-6 DSR modeli, %85/%90/%93 hedef hatırlama ve Kronometre iş akışı.',

Okuma ve hatırlama her bağlamda birbirinin alternatifi değildir. Arama özeti araştırma kapsamını işaret eder.

Kanıt: [website/src/data/studyGuide.ts](../../website/src/data/studyGuide.ts) — GUIDE_SEARCH_ENTRIES; [website/scripts/verify-search-output.mjs](../../website/scripts/verify-search-output.mjs) — Gerçek HTML/schema ve arama kapsamı kontrolleri.

Dış kaynak: [GUIDE-SRC-DUNLOSKY](#guide-src-dunlosky).

## GUIDE-14 — Arama başlığı: en çok zorlanılan

Konum: [website/src/data/studyGuide.ts:470](../../website/src/data/studyGuide.ts#L470). Karar: **Ölçülmemiş sıklık kaldırıldı**.

Önce: title: 'TUS Çalışırken En Çok Zorlanılan 7 Alan ve Çözümleri',

Sonra: title: 'TUS Çalışması için 7 Başlık ve Örnek Öneriler',

Yedi başlık editoryal seçimdir. Popülasyon anketi/sıklık sayımı ve kanıtlanmış çözüm başarısı yoktur.

Kanıt: [website/src/data/studyGuide.ts](../../website/src/data/studyGuide.ts) — GUIDE_SEARCH_ENTRIES; [website/scripts/verify-search-output.mjs](../../website/scripts/verify-search-output.mjs) — Gerçek HTML/schema ve arama kapsamı kontrolleri.

Dış kaynak: Gerekmez; yerel sayım, metin kapsamı veya öneri kararı..

## GUIDE-15 — Pasif okuma başlığı

Konum: [website/src/components/guide/GuideFsrsAndWorkflow.astro:20](../../website/src/components/guide/GuideFsrsAndWorkflow.astro#L20). Karar: **Mutlak yetersizlik kaldırıldı**.

Önce: Pasif okuma neden yetersiz kalır? FSRS-6 ve SM-2 farkı

Sonra: Hatırlama alıştırması, okuma ve zamanlama seçenekleri

Yeniden okuma araştırmaları bütün okuma faaliyetlerinin yetersizliğini göstermez.

Kanıt: [lib/fsrs.ts](../../lib/fsrs.ts) — FsrsMemoryState; 21 parametre; 0,9 hedef; fsrsRetrievability; [lib/settingsStore.ts](../../lib/settingsStore.ts) — fsrsEnabled=false varsayılanı; [lib/fsrsAnkiParity.test.ts](../../lib/fsrsAnkiParity.test.ts) — Sabit zamanlama vektörleri; etkililik deneyi değil.

Dış kaynak: [GUIDE-SRC-DUNLOSKY](#guide-src-dunlosky); [GUIDE-SRC-TESTING](#guide-src-testing).

## GUIDE-16 — FSRS D/S durumu ve R

Konum: [website/src/components/guide/GuideFsrsAndWorkflow.astro:26](../../website/src/components/guide/GuideFsrsAndWorkflow.astro#L26). Karar: **Model/gerçek hatırlama ayrıldı**.

Önce: Klasik SM-2 algoritması cevaplarla değişen kolaylık çarpanlarıyla çalışırken <strong>FSRS-6</strong>, her kartı üç değişkenli <strong>DSR modeliyle</strong> izler: <strong>Kararlılık (Stability)</strong> (hatırlama olasılığının %100’den %90’a düşme süresi), <strong>Zorluk (Difficulty)</strong> ve <strong>Hatırlanabilirlik (Retrievability)</strong>.

Sonra: Klasik SM-2 zamanlaması kolaylık çarpanını kullanır. <strong>FSRS-6</strong> ise <strong>DSR modelinde</strong> kartın <strong>Kararlılık (Stability)</strong> ve <strong>Zorluk (Difficulty)</strong> durumlarını günceller; <strong>Hatırlanabilirlik (Retrievability)</strong> tahminini kararlılık ve geçen süreden hesaplar. Kararlılık, modelde hatırlama olasılığının %90’a indiği süredir; kişinin ölçülmüş unutma süresi değildir.

FSRS-6 bölümünde S/D durumu ve R(t,S) vardır. R(S,S)=0,90 model tanımıdır. Bireyin doğrudan ölçülmüş unutma süresi değildir. FSRS-7 bölümü bu sürüm kararına taşınmadı.

Kanıt: [lib/fsrs.ts](../../lib/fsrs.ts) — FsrsMemoryState; 21 parametre; 0,9 hedef; fsrsRetrievability; [lib/settingsStore.ts](../../lib/settingsStore.ts) — fsrsEnabled=false varsayılanı; [lib/fsrsAnkiParity.test.ts](../../lib/fsrsAnkiParity.test.ts) — Sabit zamanlama vektörleri; etkililik deneyi değil.

Dış kaynak: [GUIDE-SRC-FSRS6](#guide-src-fsrs6).

## GUIDE-17 — Parametre optimizasyonu

Konum: [website/src/components/guide/GuideFsrsAndWorkflow.astro:31](../../website/src/components/guide/GuideFsrsAndWorkflow.astro#L31). Karar: **Geçmişe uydurma kapsamı**.

Önce: zamanlama kendi hafıza eğrine uyarlanabilir.

Sonra: model parametreleri geçmiş yanıtlara uydurulabilir; gelecekteki hatırlamayı garanti etmez.

Yanıt geçmişine model uydurulur; tek bir kişisel hafıza eğrisinin kesin öğrenilmesi veya gelecek başarı garantisi değildir.

Kanıt: [lib/fsrsTraining.ts](../../lib/fsrsTraining.ts) — Tekrar geçmişinden optimizasyon; [lib/fsrsTraining.test.ts](../../lib/fsrsTraining.test.ts) — Eğitim fixture kontrolleri.

Dış kaynak: [GUIDE-SRC-ANKI](#guide-src-anki).

## GUIDE-18 — %90 denge başlığı

Konum: [website/src/components/guide/GuideFsrsAndWorkflow.astro:43](../../website/src/components/guide/GuideFsrsAndWorkflow.astro#L43). Karar: **Uygulama varsayılanı**.

Önce: <dt class="font-bold text-ink">%90 (0,90) — Varsayılan Denge</dt>

Sonra: <dt class="font-bold text-ink">%90 (0,90) — Uygulama varsayılanı</dt>

Koddaki 0,9 doğrulandı. TUS adaylarında optimum karşılaştırması yok; denge kişisel optimum gibi sunulmaz.

Kanıt: [lib/fsrs.ts](../../lib/fsrs.ts) — FsrsMemoryState; 21 parametre; 0,9 hedef; fsrsRetrievability; [lib/settingsStore.ts](../../lib/settingsStore.ts) — fsrsEnabled=false varsayılanı; [lib/fsrsAnkiParity.test.ts](../../lib/fsrsAnkiParity.test.ts) — Sabit zamanlama vektörleri; etkililik deneyi değil.

Dış kaynak: [GUIDE-SRC-ANKI](#guide-src-anki).

## GUIDE-19 — %85 intörn/ağır nöbet

Konum: [website/src/components/guide/GuideFsrsAndWorkflow.astro:49](../../website/src/components/guide/GuideFsrsAndWorkflow.astro#L49). Karar: **Gruba özel uygunluk kaldırıldı**.

Önce: <dt class="font-bold text-ink">%85 (0,85) — İntörnlük / Ağır Nöbet</dt>

Sonra: <dt class="font-bold text-ink">%85 (0,85) — Daha düşük hedef örneği</dt>

%85’in intörnler/nöbet tutanlar için en iyi olduğu gösterilmedi. Modelde iş yükü/unutma takasıdır.

Kanıt: [lib/fsrs.ts](../../lib/fsrs.ts) — FsrsMemoryState; 21 parametre; 0,9 hedef; fsrsRetrievability; [lib/settingsStore.ts](../../lib/settingsStore.ts) — fsrsEnabled=false varsayılanı; [lib/fsrsAnkiParity.test.ts](../../lib/fsrsAnkiParity.test.ts) — Sabit zamanlama vektörleri; etkililik deneyi değil.

Dış kaynak: [GUIDE-SRC-ANKI](#guide-src-anki).

## GUIDE-20 — Takvim ve öğrenme ilerlemesi

Konum: [website/src/components/guide/GuideFsrsAndWorkflow.astro:71](../../website/src/components/guide/GuideFsrsAndWorkflow.astro#L71). Karar: **Ölçülen büyüklük açıklandı**.

Önce: Kart tekrarını konu, soru ve deneme çalışmalarıyla aynı takvimde toplamak gerçek ilerlemeyi görünür kılar.

Sonra: Kart tekrarını konu, soru ve deneme çalışmalarıyla aynı takvimde toplamak kaydedilen çalışma süresini görünür kılar; süre tek başına öğrenme sonucunu ölçmez.

Takvim süre ve oturumları toplar; süre tek başına öğrenme veya sınav başarısı değildir.

Kanıt: [lib/studyCalendar.ts](../../lib/studyCalendar.ts) — Oturum ve kart sürelerini birleştirme; [lib/studyCalendar.test.ts](../../lib/studyCalendar.test.ts) — Oturum/takvim fixture kontrolleri.

Dış kaynak: Gerekmez; yerel sayım, metin kapsamı veya öneri kararı..

## GUIDE-21 — Platform paragrafı

Konum: [website/src/components/guide/GuideFsrsAndWorkflow.astro:102](../../website/src/components/guide/GuideFsrsAndWorkflow.astro#L102). Karar: **Tarayıcı/yayın kapsamı**.

Önce: <strong class="text-ink">Platform notu:</strong> TusAnkim iPhone için geliştirilmekte olup bugün web tarayıcıda (Mac, Windows, iPad, Android tarayıcı) ücretsiz beta olarak çalışır. Kişisel desteler <code>.apkg</code> / <code>.colpkg</code> dosyalarıyla taşınır; hazır TUS paketi ve ilerlemesi dışa aktarılmaz. Otomatik bulut eşitleme, yerel Android uygulaması ve Tercih Simülasyonu şu anda sunulmuyor.

Sonra: <strong class="text-ink">Platform notu:</strong> TusAnkim iPhone için geliştirilmektedir. Web önizlemesi Mac, Windows, iPad veya Android cihazda uyumlu bir tarayıcıyla ücretsiz beta olarak kullanılabilir. Kişisel desteler <code>.apkg</code> / <code>.colpkg</code> dosyalarıyla taşınır; hazır TUS paketi ve ilerlemesi dışa aktarılmaz. Otomatik bulut eşitleme, yayımlanmış bir yerel Android sürümü ve Tercih Simülasyonu şu anda sunulmuyor.

Uyumlu tarayıcı gerekir; her cihaz/sürüm için doğrulama yoktur. Android kodunun yokluğu değil yayın kapsamı belirtilir.

Kanıt: [AGENTS.md](../../AGENTS.md) — iPhone hedefi, web önizlemesi, tutulan Android kodu; [lib/webDb.ts](../../lib/webDb.ts) — openIdb, idbSave, persistToIdb.

Dış kaynak: Gerekmez; yerel sayım, metin kapsamı veya öneri kararı..

## GUIDE-22 — Deste seçenekleri yönlendirmesi

Konum: [website/src/components/guide/GuideFaqAndSources.astro:27](../../website/src/components/guide/GuideFaqAndSources.astro#L27). Karar: **Tekrar sınırı olarak düzeltildi**.

Önce: { title: 'Deste seçenekleri', text: 'Günlük kart limitleri, Kolay günler ve sülük (leech) ayarı.', href: '/yardim/deste-secenekleri/' },

Sonra: { title: 'Deste seçenekleri', text: 'Günlük tekrar sınırları, Kolay günler ve sülük (leech) ayarı.', href: '/yardim/deste-secenekleri/' },

Tekrar kotası uygulanır, yeni kart günlük kotası uygulanmaz. Günlük kart limitleri gereğinden genişti.

Kanıt: [docs/ANKI_COMPATIBILITY_NOTES.md](../../docs/ANKI_COMPATIBILITY_NOTES.md) — Günlük tekrar sınırları/yeni kart kapsamı; [lib/studyQueue.dailyLimits.test.ts](../../lib/studyQueue.dailyLimits.test.ts) — Review limitleri ve sınırsız yeni kart.

Dış kaynak: Gerekmez; yerel sayım, metin kapsamı veya öneri kararı..

## GUIDE-23 — Kaynak listesi başlığı

Konum: [website/src/components/guide/GuideFaqAndSources.astro:80](../../website/src/components/guide/GuideFaqAndSources.astro#L80). Karar: **Kaynak türü açıklandı**.

Önce: İlgili kullanım rehberleri ve resmî kaynaklar

Sonra: İlgili kullanım rehberleri ve kaynaklar

ÖSYM/Anki belgeleri yanında akademik yayınlar da vardır. Hepsine kurumsal resmiyet atfedilmez.

Kanıt: [website/src/data/exams.json](../../website/src/data/exams.json) — Döneme bağlı resmî takvim bağlantıları.

Dış kaynak: Gerekmez; yerel sayım, metin kapsamı veya öneri kararı..

## GUIDE-24 — Genel öğrenme araştırması

Konum: [website/src/components/guide/GuideFsrsAndWorkflow.astro:23](../../website/src/components/guide/GuideFsrsAndWorkflow.astro#L23). Karar: **Genel destek; TUS etkisi göstermez**.

Önce: Genel öğrenme araştırmalarında kendini test etme ve zamana yayılmış çalışma desteklenir. Yeniden okuma ve alt çizmenin yararı bağlama bağlıdır. Bu sonuçlar belirli bir TUS puan artışını veya FSRS ile unutmanın tamamen önlendiğini göstermez. <a href="https://doi.org/10.1177/1529100612453266" class="text-link">Dunlosky ve ark., 2013</a>.

Sonra: Genel öğrenme araştırmalarında kendini test etme ve zamana yayılmış çalışma desteklenir. Yeniden okuma ve alt çizmenin yararı bağlama bağlıdır. Bu sonuçlar belirli bir TUS puan artışını veya FSRS ile unutmanın tamamen önlendiğini göstermez. <a href="https://doi.org/10.1177/1529100612453266" class="text-link">Dunlosky ve ark., 2013</a>.

Dunlosky derlemesi test etme ve dağıtılmış çalışmayı destekler; kesin TUS etkisi veya unutmanın önlenmesi sonucu çıkarılmaz.

Kanıt: [lib/fsrs.ts](../../lib/fsrs.ts) — FsrsMemoryState; 21 parametre; 0,9 hedef; fsrsRetrievability; [lib/settingsStore.ts](../../lib/settingsStore.ts) — fsrsEnabled=false varsayılanı; [lib/fsrsAnkiParity.test.ts](../../lib/fsrsAnkiParity.test.ts) — Sabit zamanlama vektörleri; etkililik deneyi değil.

Dış kaynak: [GUIDE-SRC-DUNLOSKY](#guide-src-dunlosky); [GUIDE-SRC-SPACING](#guide-src-spacing).

## GUIDE-25 — %90 açıklaması

Konum: [website/src/components/guide/GuideFsrsAndWorkflow.astro:45](../../website/src/components/guide/GuideFsrsAndWorkflow.astro#L45). Karar: **Kodla doğrulandı; optimum açık**.

Önce: Uygulamanın varsayılanıdır. Kendi tekrar yükünü izle; TUS adayları için en iyi oran olduğu gösterilmiş değildir.

Sonra: Uygulamanın varsayılanıdır. Kendi tekrar yükünü izle; TUS adayları için en iyi oran olduğu gösterilmiş değildir.

0,9 varsayılandır; TUS için en iyi hedef olduğuna dair kullanıcı karşılaştırması yoktur.

Kanıt: [lib/fsrs.ts](../../lib/fsrs.ts) — FsrsMemoryState; 21 parametre; 0,9 hedef; fsrsRetrievability; [lib/settingsStore.ts](../../lib/settingsStore.ts) — fsrsEnabled=false varsayılanı; [lib/fsrsAnkiParity.test.ts](../../lib/fsrsAnkiParity.test.ts) — Sabit zamanlama vektörleri; etkililik deneyi değil.

Dış kaynak: [GUIDE-SRC-ANKI](#guide-src-anki).

## GUIDE-26 — %85 iş yükü takası

Konum: [website/src/components/guide/GuideFsrsAndWorkflow.astro:51](../../website/src/components/guide/GuideFsrsAndWorkflow.astro#L51). Karar: **Model eğilimi**.

Önce: Modelde tekrar sıklığını azaltabilir; buna karşılık daha fazla unutma hedeflenir. Kişisel sonucu garanti etmez.

Sonra: Modelde tekrar sıklığını azaltabilir; buna karşılık daha fazla unutma hedeflenir. Kişisel sonucu garanti etmez.

Daha düşük hedef daha uzun aralık/daha çok unutma takasına yönelir; kişisel sonuç ölçümü değildir.

Kanıt: [lib/fsrs.ts](../../lib/fsrs.ts) — FsrsMemoryState; 21 parametre; 0,9 hedef; fsrsRetrievability; [lib/settingsStore.ts](../../lib/settingsStore.ts) — fsrsEnabled=false varsayılanı; [lib/fsrsAnkiParity.test.ts](../../lib/fsrsAnkiParity.test.ts) — Sabit zamanlama vektörleri; etkililik deneyi değil.

Dış kaynak: [GUIDE-SRC-ANKI](#guide-src-anki).

## GUIDE-27 — Yüksek hedef iş yükü

Konum: [website/src/components/guide/GuideFsrsAndWorkflow.astro:57](../../website/src/components/guide/GuideFsrsAndWorkflow.astro#L57). Karar: **Genel eğilim; büyüklük kişisel**.

Önce: Daha yüksek hedef daha sık tekrar planlatır. Artış miktarı geçmişe ve parametrelere bağlıdır; simülasyonda karşılaştırabilirsin.

Sonra: Daha yüksek hedef daha sık tekrar planlatır. Artış miktarı geçmişe ve parametrelere bağlıdır; simülasyonda karşılaştırabilirsin.

Manuel iş yükü artışını açıklar; sabit kat veya herkes için optimum hedef verilmez.

Kanıt: [lib/fsrs.ts](../../lib/fsrs.ts) — FsrsMemoryState; 21 parametre; 0,9 hedef; fsrsRetrievability; [lib/settingsStore.ts](../../lib/settingsStore.ts) — fsrsEnabled=false varsayılanı; [lib/fsrsAnkiParity.test.ts](../../lib/fsrsAnkiParity.test.ts) — Sabit zamanlama vektörleri; etkililik deneyi değil.

Dış kaynak: [GUIDE-SRC-ANKI](#guide-src-anki).

## GUIDE-28 — Deneme sıklığı

Konum: [website/src/components/guide/GuideFsrsAndWorkflow.astro:99](../../website/src/components/guide/GuideFsrsAndWorkflow.astro#L99). Karar: **Örnek öneri**.

Önce: Örnek bir düzen olarak iki haftada bir, son iki ayda haftada bir tam süreli deneme deneyebilirsin. Denemeden sonra yanlışlarını sınıflandırıp benzer hataları takip et; uygun sıklık ve sonuç kişiye göre değişir.

Sonra: Örnek bir düzen olarak iki haftada bir, son iki ayda haftada bir tam süreli deneme deneyebilirsin. Denemeden sonra yanlışlarını sınıflandırıp benzer hataları takip et; uygun sıklık ve sonuç kişiye göre değişir.

Bu sıklığı alternatiflerinden üstün gösteren TUS denemesi incelenmedi. Sıklık/sonuç kişiye göre değişir.

Kanıt: [website/src/lib/studyPlanner.ts](../../website/src/lib/studyPlanner.ts) — PLANNER_PRESETS, runPlanner; [website/scripts/test-study-planner.mjs](../../website/scripts/test-study-planner.mjs) — Deterministik model kontrolleri; insan deneyi değil.

Dış kaynak: Gerekmez; yerel sayım, metin kapsamı veya öneri kararı..

## Dış kaynaklar ve gerçekten okunan bölümler

### GUIDE-SRC-DUNLOSKY

[Dunlosky ve ark. (2013), DOI 10.1177/1529100612453266 — makale PDF kopyası](https://www.wku.edu/senate/documents/improving_student_learning_dunlosky_2013.pdf)

Erişim: Makale kimliği, PDF özeti ve overall assessments okundu; yayıncı DOI/stoken timeout, PubMed 26173288 yalnız HHS kabuğu. Bölüm: PDF s.1–2 (dergi s.4–5), Summary ve utility classifications.

Test etme ve zamana yayma için genel destek. Düşük utility her koşulda yararsız demek değildir. TusAnkim/TUS puanı veya günlük süre deneyi değildir.

### GUIDE-SRC-TESTING

[Roediger & Karpicke (2006), Test-enhanced learning — WashU kurumsal özeti](https://profiles.wustl.edu/en/publications/test-enhanced-learning-taking-memory-tests-improves-long-term-ret/)

Erişim: Yazar kurumu bibliyografyası ve abstract okundu; tam makale okunmuş sayılmadı. Bölüm: Abstract; iki deney, 5 dakika/2 gün/1 hafta; DOI 10.1111/j.1467-9280.2006.01693.x.

Gecikmiş ölçümde test avantajı; çok kısa aralıkta yeniden çalışma avantajı da vardır. Her bağlamda okuma başarısızdır veya TUS neti artar çıkarımı yapılamaz.

### GUIDE-SRC-SPACING

[Cepeda ve ark. (2006), Distributed Practice in Verbal Recall Tasks — kurumsal yazar nüshası](https://escholarship.org/content/qt3rr6q10c/qt3rr6q10c_noSplash_2440ea21aa88b3b0722b0afa9171f88b.pdf)

Erişim: PDF başlık, ön yayın uyarısı, abstract ve Terminology okundu; HTML bot kontrolü. Bölüm: PDF s.1; in-press manuscript, final yayınla farklı olabilir.

Sözel hatırlamada çalışma aralığı ve ölçüme kadar geçen süre birlikte önemlidir. Sabit 14–30 gün, haftalık deneme veya FSRS-6 için TUS doğrulaması değildir.

### GUIDE-SRC-FSRS6

[Open Spaced Repetition — The Algorithm, FSRS-6 bölümü](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm#fsrs-6)

Erişim: FSRS-6 formül ve default parameters bölümü okundu. Bölüm: 21 parameters; S/D; R(t,S); factor; R(S,S)=90%.

Sürüm 6 teknik modelidir. Sayfanın başındaki FSRS-7 farklıdır. Uygulamaya sürüm yükseltmesi veya kişisel doğruluk onayı değildir.

### GUIDE-SRC-ANKI

[Anki Manual — Deck Options](https://docs.ankiweb.net/manual/deck-options)

Erişim: Desired Retention, FSRS Parameters ve Hard misuse okundu. Bölüm: Desired Retention; FSRS Parameters; Hard is a passing grade.

Hedef/iş yükü takası ve geçmişten parametre uydurma semantiği; tüm Anki özelliklerinin TusAnkim’de bulunduğunu veya TUS için optimum oranı kanıtlamaz.

### GUIDE-SRC-KDD

[KDD 2022 — A Stochastic Shortest Path Algorithm for Optimizing Spaced Repetition Scheduling](https://dl.acm.org/doi/10.1145/3534678.3539081)

Erişim: Yayıncı DOI 403; tam metin bu tur erişilemedi. Bölüm: Rehberde mevcut bibliyografik DOI; makale içi konum doğrulanmadı.

Makale sonuçları doğrulanmış sayılmadı. FSRS-6 uygulaması veya TusAnkim TUS başarısı için doğrulayan kanıt olarak kullanılmaz.
