import type { useI18n } from '../../hooks/useI18n';
import type { DeckOptionsWarningId } from '../../lib/deckOptionsRules';
import type { OptionHelp } from './types';

type Localize = ReturnType<typeof useI18n>['l'];

/** Anki's warning lines, in this app's two languages. */
export function deckOptionsWarningText(id: DeckOptionsWarningId, l: Localize): string {
    switch (id) {
        case 'reviewsTooLow':
            return l(
                'Tekrar limiti, yeni kart limitine göre düşüktür. Dengeli bir iş yükü için tekrar limitinin günlük yeni kart sayısının yaklaşık 10 katı olması önerilmektedir.',
                'The review limit is low for this many new cards. For a balanced workload keep it around ten times the daily new-card count.',
            );
        case 'learningStepsAboveGraduating':
            return l(
                'Son öğrenme adımı mezuniyet aralığından uzundur; bu nedenle kart mezun olduğunda daha erken geri gelmektedir.',
                'Your final learning step is longer than the graduating interval, so the card comes back sooner once it graduates.',
            );
        case 'learningStepsTooLargeForFsrs':
        case 'relearningStepsTooLargeForFsrs':
            return l(
                'FSRS açıkken bir gün veya daha uzun adımlar önerilmemektedir, çünkü bu uzunluktaki aralıkları FSRS belirlemektedir.',
                'Steps of a day or more are not recommended with FSRS; choosing the interval is its job.',
            );
        case 'goodAboveEasy':
            return l(
                'Kolay aralığı mezuniyet aralığından kısadır; bu durumda Kolay yanıtı kartı İyi yanıtından daha erken geri getirmektedir.',
                'The Easy interval is shorter than the graduating interval, so Easy brings the card back sooner than Good.',
            );
        case 'insertionOrderRandom':
            return l(
                'Rastgele seçiliyken ve yeni kart toplama sırası Deste iken yeni kartlar her gün karışık sırayla gelmektedir. Kartların konum numaraları değişmemektedir.',
                'With Random, new cards come in a shuffled order each day when the new card gather order is Deck. Card position numbers do not change.',
            );
        case 'relearningStepsAboveMinimum':
            return l(
                'Son yeniden öğrenme adımı en az aralıktan uzundur; bu nedenle en az aralık bu kartlar için bir değişiklik yapmamaktadır.',
                'Your final relearning step is longer than the minimum interval, so the minimum changes nothing for those cards.',
            );
        case 'maximumIntervalTooShort':
            return l(
                'En fazla aralık kısadır; iyi hatırlanan kartlar da sık geri geldiği için tekrar yükü artmaktadır.',
                'A short maximum interval brings well-remembered cards back often, which raises your daily reviews.',
            );
        case 'maximumAnswerSecsAboveRecommended':
            return l(
                'On dakikanın üzerindeki cevap süreleri bu sınıra kadar istatistiklere yazılmaktadır; bu nedenle verilen bir mola da çalışma süresi olarak kaydedilebilmektedir.',
                'Times above ten minutes are recorded as they are, so a break gets logged as study time.',
            );
        case 'desiredRetentionTooLow':
            return l(
                'Düşük hedef daha az tekrar gerektirmekte, ancak belirgin biçimde daha fazla unutmaya yol açmaktadır.',
                'A low target means fewer reviews, and noticeably more forgetting.',
            );
        case 'desiredRetentionTooHigh':
            return l(
                'Yüksek hedef, günlük tekrar sayısını hızla artırmaktadır. Varsayılan hedef 0,90’dır.',
                'A high target raises your daily reviews quickly. The default target is 0.90.',
            );
        case 'easyDaysNoNormalDays':
            return l(
                'En az bir günün Normal kalması gerekmektedir; aksi hâlde tekrarların kaydırılabileceği gün kalmamaktadır.',
                'Keep at least one day Normal, or there is nowhere left to move reviews to.',
            );
        case 'easyDaysNotRescheduled':
            return l(
                'Bu değişiklik yalnızca bundan sonra hesaplanan aralıkları etkilemektedir; mevcut vadeler yerinde kalmaktadır.',
                'This change only affects intervals calculated from now on; existing due dates stay where they are.',
            );
        case 'fsrsParamsStale':
            return l(
                'Parametreler bir aydan uzun süredir optimize edilmemiştir; yeniden optimize edilmeleri önerilmektedir.',
                'These parameters were last optimized over a month ago; running the optimizer again is worthwhile.',
            );
    }
}

import { CONTEXTUAL_HELP_TARGETS } from '../../lib/helpSearch';

/** The guide behind each option card's "?" button, in this app's two languages. */
export function buildOptionHelp(l: Localize) {
    const helpChrome = {
        noteLabel: l('Not', 'Note'),
        dismissLabel: l('Anladım', 'Got it'),
    };
    return {
        fsrs: {
            more: CONTEXTUAL_HELP_TARGETS.deckOptionsFsrs,
            title: l('FSRS nasıl çalışır?', 'How FSRS works'),
            summary: l(
                'FSRS, her kartın hafıza gücünü (stability) ve zorluğunu takip etmekte ve aralığı bu iki değerden hesaplamaktadır; klasik zamanlayıcının kolaylık çarpanı kullanılmamaktadır.',
                'FSRS tracks each card’s memory strength (stability) and difficulty, and derives the interval from those two numbers instead of the classic scheduler’s ease multiplier.',
            ),
            points: [
                l('Stability, modelde hatırlama olasılığının %90’a indiği süredir. Hedef 0,90 olduğunda temel aralık bu süreye eşittir; yuvarlama, en fazla aralık ve günlere dağıtım gerçek vadeyi değiştirebilmektedir.', 'Stability is the time until the model’s recall probability falls to 90%. At a 0.90 target the base interval equals it; rounding, maximum interval and day distribution can change the actual due date.'),
                l('Öğrenme adımları yazılmışsa bu adımlar kullanılmaktadır. Adımlar boş bırakıldığında ve parametreler izin verdiğinde FSRS gün içi aralık da seçebilmektedir.', 'Configured learning steps are used. With empty steps and supporting parameters, FSRS can also choose within-day intervals.'),
                l('Hedeflenen hatırlama oranı yükseldikçe tekrar yükü hızla artmaktadır; 0,97 hedefi, 0,90 hedefine göre belirgin biçimde daha fazla günlük tekrar gerektirmektedir.', 'Raising the desired retention increases the workload quickly: 0.97 needs noticeably more daily reviews than 0.90.'),
                l('“Parametreleri optimize et” komutu modeli tekrar geçmişine uydurmaktadır. Her çalıştırmada hatanın azalması garanti olmadığından sonuçta gösterilen hata değerleri karşılaştırılmalıdır. Yeni parametreler Kaydet ile uygulanmaktadır.', '“Optimize parameters” fits the model to your review history. Compare the reported errors; an error decrease is not guaranteed on every run. Save is required to apply it.'),
            ],
            note: l(
                'FSRS açıldığında uygun kartların hafıza durumu tekrar geçmişinden hesaplanmaktadır. Geçmişi eksik kartlarda hafıza durumu aralık ve kolaylıktan tahmin edilmektedir. Model değerleri gerçekleşecek hatırlamayı garanti etmemektedir.',
                'Switching FSRS on recomputes eligible cards’ memory states from history. Incomplete history may require an estimate from interval and ease. Model values do not guarantee actual recall.',
            ),
            ...helpChrome,
        },
        dailyLimits: {
            more: CONTEXTUAL_HELP_TARGETS.deckOptionsDailyLimits,
            title: l('Günlük limitler nasıl uygulanır?', 'How daily limits are applied'),
            summary: l(
                'Yeni kartlar için günlük sınır bulunmamaktadır; bu bölüm yalnızca günlük tekrar sınırını belirlemektedir.',
                'New cards have no daily limit. This section controls only the daily review limit.',
            ),
            points: [
                l('Ayar grubundaki değer, gruba bağlı bütün destelerin temel değeridir. “Bu deste” seçeneği desteye kalıcı bir istisna, “Yalnızca bugün” seçeneği ise bir sonraki çalışma gününde sıfırlanan geçici bir istisna tanımlamaktadır.', 'The preset is the base value for every linked deck. “This deck” is a permanent deck override; “Today only” resets on the next study day.'),
                l('Tekrar limiti dolduğunda da yeni kartlar çalışılabilmektedir.', 'New cards remain available after the review limit is reached.'),
                l('“Limitler en üst desteden başlasın” açıkken bir alt deste doğrudan çalışıldığında da üst destelerin tekrar sınırları uygulanmaktadır.', 'When “Limits start from top” is on, parent-deck review limits still apply when you study a subdeck directly.'),
            ],
            note: l('Gün sınırını aşmış öğrenme kartları tekrar limitine dahildir. Limitler bekleyen kartları silmemekte, yalnızca o gün gösterilecek kart sayısını sınırlamaktadır.', 'Interday learning cards count toward the review limit. Limits do not delete waiting cards; they only cap what is shown today.'),
            ...helpChrome,
        },
        newCards: {
            more: CONTEXTUAL_HELP_TARGETS.deckOptionsNewCards,
            title: l('Yeni kartların öğrenme akışı', 'New-card learning flow'),
            summary: l('Bu seçenekler yalnızca yeni kartları ve öğrenme aşamasındaki kartları etkilemektedir.', 'These options affect only new cards and cards still in learning.'),
            points: [
                l('Adımlar boşlukla ayrılarak yazılmaktadır. Örneğin “1m 10m” yazıldığında kart önce 1 dakika, İyi yanıtından sonra ise 10 dakika içinde yeniden gösterilmektedir. s, m, h ve d birimleri desteklenmektedir.', 'Enter space-separated steps: “1m 10m” shows the card after 1 minute, then 10 minutes after Good. s, m, h, and d units are supported.'),
                l('Tekrar yanıtı kartı ilk adıma döndürmektedir. Son adımda verilen İyi yanıtı kartı mezun etmekte, Kolay yanıtı ise kalan adımları atlayarak kolay aralığını kullanmaktadır.', 'Again returns to the first step. Good on the final step graduates the card; Easy skips the remaining steps and uses the Easy interval.'),
                l('Ekleniş sırası kartların konum numaralarını değiştirmemektedir. “Rastgele” seçiliyken ve yeni kart toplama sırası “Deste” iken yeni kartlar her gün karışık sırayla gelmektedir. Diğer sıralamalar “Görüntüleme sırası” bölümünden ayarlanmaktadır.', 'Insertion order does not change card position numbers. With “Random” and the new card gather order set to “Deck”, new cards come in a shuffled order each day. Use “Display Order” for other orders.'),
            ],
            note: l('Bu değişiklikler, daha önce zamanlanmış öğrenme gecikmelerini geriye dönük olarak değiştirmemektedir.', 'These changes do not retroactively alter learning delays that were already scheduled.'),
            ...helpChrome,
        },
        lapses: {
            more: CONTEXTUAL_HELP_TARGETS.deckOptionsLapses,
            title: l('Unutulan kartlara ne olur?', 'What happens to forgotten cards'),
            summary: l('Bir tekrar kartında verilen Tekrar yanıtı unutma olarak sayılmakta ve bu bölümdeki ayarlar uygulanmaktadır.', 'Pressing Again on a review card counts as a lapse and activates this section.'),
            points: [
                l('Yeniden öğrenme adımları, unutulan kartın kısa aralıklarla yeniden gösterilmesini sağlamaktadır. Alan boş bırakıldığında kart yeniden öğrenmeye girmeden doğrudan yeni aralığını almaktadır.', 'Relearning steps repeat the forgotten card at short delays. Leave the field empty to assign a new interval without entering relearning.'),
                l('En az aralık, yeniden öğrenme tamamlandıktan sonra verilebilecek en kısa gün aralığıdır.', 'Minimum interval is the shortest day-based delay allowed after relearning finishes.'),
                l('Unutma sayısı eşiğe ulaşan karta “leech” etiketi eklenmektedir. “Etiketle ve askıya al” seçiliyse kart ayrıca askıya alınarak çalışma kuyruğundan çıkarılmaktadır.', 'A card reaching the threshold receives the “leech” tag. It can also be suspended and removed from the study queue.'),
            ],
            note: l('Sürekli unutulan kartlar Kartlarım’da “tag:leech” aramasıyla bulunabilmekte ve oradan sadeleştirilip yeniden yazılabilmektedir.', 'Repeatedly forgotten cards can be found in the Card Browser with “tag:leech” and simplified or rewritten there.'),
            ...helpChrome,
        },
        displayOrder: {
            more: CONTEXTUAL_HELP_TARGETS.deckOptionsDisplayOrder,
            title: l('Toplama ve sıralama farkı', 'Gathering versus sorting'),
            summary: l('Toplama sırası bugün hangi kartların alınacağını, sıralama ise toplanan kartların hangi sırayla gösterileceğini belirlemektedir.', 'Gathering chooses which cards enter today; sorting decides the order of the cards already gathered.'),
            points: [
                l('Yeni kart toplama sırası, bugünkü yeni kart havuzunu desteye, konuma, rastgele nota veya rastgele karta göre oluşturmaktadır.', 'New-card gather order builds today’s pool by deck, position, random note, or random card.'),
                l('Yeni / tekrar sırası, yeni kartların tekrarlarla karıştırılmasını ya da tekrarlardan önce veya sonra gösterilmesini belirlemektedir. Gün aşan öğrenme / tekrar sırası aynı seçimi gün sınırını aşmış öğrenme kartları için yapmaktadır.', 'New/review order mixes new cards with reviews or places them before/after. Interday learning/review order does the same for learning cards that crossed a day boundary.'),
                l('Tekrar sıralaması yalnızca zamanı gelmiş kartların gösterilme önceliğini değiştirmekte, vade tarihlerini ve aralıkları değiştirmemektedir.', 'Review sort order only changes priority among due cards; it does not alter due dates or intervals.'),
            ],
            note: l('Bir üst deste çalışılırken görüntüleme sırası, seçilen üst destenin ayar grubundan alınmaktadır; alt destelerin görüntüleme ayarları kullanılmamaktadır.', 'When studying a parent deck, display order comes from the selected parent deck’s preset, not its subdecks.'),
            ...helpChrome,
        },
        burying: {
            more: CONTEXTUAL_HELP_TARGETS.deckOptionsBurying,
            title: l('Kardeş kartları gömme', 'Burying sibling cards'),
            summary: l('Aynı nottan üretilen kartlar kardeş kartlardır; ön→arka ve arka→ön kartları ile aynı notun farklı cloze kartları bunlara örnektir.', 'Cards generated from the same note are siblings, such as front→back and back→front cards, or the cloze cards of one note.'),
            points: [
                l('Bir kardeş kart gösterildiğinde, gömmesi açık olan türdeki diğer kardeşler bir sonraki çalışma gününe kadar gizlenmektedir.', 'After one sibling is shown, enabled sibling types are hidden until the next study day.'),
                l('Kuyruk önceliği sırasıyla gün içi öğrenme, gün aşan öğrenme, tekrar ve yeni karttır; kardeşler arasında önceliği yüksek türdeki kart korunmaktadır.', 'Queue priority is intraday learning, interday learning, review, then new; the earlier card type is kept.'),
                l('Bu davranış, aynı oturumda bir kartın kardeşinin cevabını ele vermesini önlemektedir.', 'This prevents one card in a session from revealing the answer to a sibling.'),
            ],
            note: l('Gömme, askıya alma değildir; gömülen kartlar otomatik olarak geri gelmekte ve çalışma geçmişleri değişmemektedir.', 'Burying is not suspension. Cards return automatically and review history is unchanged.'),
            ...helpChrome,
        },
        audio: {
            more: CONTEXTUAL_HELP_TARGETS.deckOptionsAudio,
            title: l('Kart sesi', 'Card audio'),
            summary: l('Ses seçenekleri, kart açıldığında sesin otomatik oynatılmasını ve cevap tarafındaki elle yeniden oynatmayı ayrı ayrı yönetmektedir.', 'Audio options separately control card-side autoplay and manual replay on the answer side.'),
            points: [
                l('Otomatik oynatma açıkken kartın görünen yüzündeki ses, o yüz ekrana gelir gelmez başlamaktadır.', 'With autoplay enabled, audio on the current side starts as soon as that side appears.'),
                l('Otomatik oynatma kapalıyken ses yalnızca elle başlatılmaktadır.', 'With autoplay disabled, audio starts only when played manually.'),
                l('“Cevabı yeniden oynatırken soruyu atla” açıkken cevap tarafında yeniden oynatma kullanıldığında soru yüzünün sesleri tekrar çalınmamaktadır.', '“Skip question when replaying answer” prevents question-side audio from replaying when Replay is used on the answer side.'),
            ],
            note: l('Soruyu atlama seçeneği otomatik oynatmayı etkilememekte, yalnızca elle yeniden oynatmayı değiştirmektedir.', 'Skipping the question does not affect autoplay; it only changes manual replay behavior.'),
            ...helpChrome,
        },
        timers: {
            more: CONTEXTUAL_HELP_TARGETS.deckOptionsTimers,
            title: l('Cevap zamanlayıcısı', 'Answer timer'),
            summary: l('Zamanlayıcı çalışma süresini ölçmektedir; kartın yanıtını veya zamanlama aralığını değiştirmemektedir.', 'The timer measures study time; it does not change a card’s grade or scheduling interval.'),
            points: [
                l('En fazla cevap süresi, tek bir cevap için istatistiklere yazılabilecek süreyi sınırlamaktadır.', 'Maximum answer time caps the time recorded for a single review.'),
                l('Ekran zamanlayıcısı aynı sayacı çalışma ekranında göstermekte ve en fazla cevap süresine ulaştığında durmaktadır.', 'The on-screen timer displays the same counter during study and stops at the maximum.'),
                l('“Cevap gösterilince ekran zamanlayıcısını durdur” açıkken yalnızca ekrandaki sayaç durmaktadır; istatistiklere yazılan süre yanıt düğmesine basılana kadar ölçülmeye devam etmektedir.', '“Stop on answer” freezes only the visible timer; the time recorded for statistics continues until a grade is pressed.'),
            ],
            note: l('En fazla cevap süresinin varsayılan değeri 60 saniyedir.', 'The default maximum answer time is 60 seconds.'),
            ...helpChrome,
        },
        autoAdvance: {
            more: CONTEXTUAL_HELP_TARGETS.deckOptionsAutoAdvance,
            title: l('Otomatik ilerleme nasıl çalışır?', 'How Auto Advance works'),
            summary: l('Otomatik ilerleme, belirlenen süre dolduğunda cevabı gösterebilmekte ve ardından seçilen işlemi uygulayabilmektedir.', 'Auto Advance can reveal the answer after a delay and then perform the selected action.'),
            points: [
                l('Soru veya cevap süresinin 0 yapılması o aşamayı kapatmaktadır. Soru süresi dolduğunda cevap gösterilebilmekte ya da yalnızca süre uyarısı verilebilmektedir.', 'Setting the question or answer time to 0 disables that stage. The question action can reveal the answer or only show a time reminder.'),
                l('“Sesin bitmesini bekle” açıkken işlem, o yüzdeki ses tamamlanana kadar ertelenmektedir.', 'When Wait for audio is on, the action is delayed until audio on that side finishes.'),
                l('Cevap süresi dolduğunda kart gömülebilmekte, Tekrar, Zor veya İyi olarak yanıtlanabilmekte ya da yalnızca süre uyarısı verilebilmektedir.', 'The answer action can bury the card, grade it Again/Hard/Good, or only show a time reminder.'),
            ],
            note: l('Bu ayarlar yalnızca süreleri tanımlamaktadır. Otomatik ilerlemenin çalışması için “Ayarlar › Yeni çalışma ekranı › Yanıt düğmeleri › Otomatik ilerleme” seçeneğinin de açık olması gerekmektedir. Otomatik verilen cevaplar tekrar geçmişine normal cevap olarak kaydedilmektedir.', 'These options set the timings. For them to run, “Settings › New study screen › Answer buttons › Auto advance” must be on as well. Automatic answers are saved in the review history like normal answers.'),
            ...helpChrome,
        },
        easyDays: {
            more: CONTEXTUAL_HELP_TARGETS.deckOptionsEasyDays,
            title: l('Kolay günler neyi değiştirir?', 'How Easy Days work'),
            summary: l('Yeni bir aralık hesaplanırken vade günü küçük bir miktar kaydırılmakta ve seçilen günlerdeki tekrar yükü bu yolla azaltılmaktadır.', 'When a new interval is calculated, its due day is shifted slightly to reduce review load on selected weekdays.'),
            points: [
                l('Normal seçeneği günü değiştirmemektedir. Azaltılmış seçeneği o güne düşen tekrarların bir bölümünü, Yok seçeneği ise kaydırılabilen tekrarların tamamını yakın günlere taşımaktadır.', 'Normal leaves the day unchanged; Reduced shifts some reviews away, and None shifts all eligible reviews to nearby days.'),
                l('Bir güne dokunulduğunda seçenek Normal → Azaltılmış → Yok sırasıyla değişmektedir.', 'Tap a day to cycle Normal → Reduced → None.'),
                l('Değişiklik yalnızca bundan sonra hesaplanan aralıklara uygulanmaktadır; mevcut vadeler, FSRS açıkken “Değişiklikte kartları yeniden zamanla” seçilmedikçe taşınmamaktadır.', 'The change applies only to intervals calculated from now on; existing due dates are not moved unless FSRS is on and “Reschedule cards on change” is selected.'),
            ],
            note: l('Kolay günler toplam iş yükünü azaltmamakta, yalnızca tekrarların günler arasındaki dağılımını değiştirmektedir.', 'Easy Days do not lower the total workload; they only change how reviews are spread across days.'),
            ...helpChrome,
        },
        advanced: {
            more: CONTEXTUAL_HELP_TARGETS.deckOptionsAdvanced,
            title: l('Gelişmiş aralık ayarları', 'Advanced interval settings'),
            summary: l('Bu bölümdeki değerler tekrar aralıklarını doğrudan değiştirmektedir; En fazla aralık dışındaki değerler yalnızca klasik zamanlayıcıda (SM-2) kullanılmaktadır.', 'These values directly change review intervals; all but Maximum interval are used only by the classic (SM-2) scheduler.'),
            points: [
                l('Başlangıç kolaylığı, kart mezun olduğunda atanan katsayıdır. Kolay bonusu ve Zor aralık çarpanı ise ilgili yanıtların aralıklarını etkilemektedir.', 'Starting ease is assigned when a card graduates. Easy bonus and Hard multiplier affect their respective answer intervals.'),
                l('Aralık düzenleyici bütün tekrar aralıklarına ek bir çarpan uygulamaktadır; En fazla aralık ise aralığın ulaşabileceği üst sınırdır.', 'Interval modifier applies an extra multiplier to all review intervals; Maximum interval is the final upper bound.'),
                l('Yeni aralık yüzdesi, Tekrar yanıtından sonra eski aralığın ne kadarının korunacağını belirlemektedir; 0 değeri kartı en az aralığa döndürmektedir.', 'New interval percentage controls how much of the old interval remains after Again. 0 resets the card to the minimum interval.'),
            ],
            note: l(
                'Kolaylık çarpanları yalnızca FSRS kapalıyken gösterilmektedir; FSRS açıkken aralıkları kartın hafıza durumu belirlemekte ve bu çarpanlar kullanılmamaktadır. Zamanlamaya etkisi bilinmeyen değerlerde varsayılanların korunması önerilmektedir.',
                'The ease multipliers are shown only while FSRS is off: with FSRS on, intervals come from each card’s memory state and the multipliers are unused. Keep the defaults unless you understand the scheduling impact.',
            ),
            ...helpChrome,
        },
    } satisfies Record<string, OptionHelp>;
}
