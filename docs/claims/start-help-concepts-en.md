# concepts — en: metin birimleri

[Kapsam ve ana dizin](start-help-claims.md) · [Kanıt grupları](start-help-evidence.md)

## START-CONCEPTS-EN-01

[docs/user-guide/en/02-key-concepts.md:16](../../docs/user-guide/en/02-key-concepts.md#L16) — **Editoryal giriş**.

Metin: This page explains the words you will meet all over the app. If you have used Anki, most of them will be familiar; the places where TusAnkiM differs are pointed out.

Kavram rehberi açıklaması; bütün Anki davranışı eşitliği iddia edilmez.

Kanıt: [START-HELP](start-help-evidence.md#start-help).

## START-CONCEPTS-EN-02

[docs/user-guide/en/02-key-concepts.md:22](../../docs/user-guide/en/02-key-concepts.md#L22) — **Bilimsel kapsam düzeltildi**.

Metin: General learning research supports self-testing and distributing study over time. This does not mean the app knows your exact forgetting moment or produces a particular TUS score improvement. TusAnkiM calculates review times from your answers and settings:

Genel retrieval/distributed practice desteği vardır; tam unutma anı/özel TUS etkisi yoktur.

Kanıt: [START-LEARNING](start-help-evidence.md#start-learning); [START-MODEL](start-help-evidence.md#start-model).

Önce: Trying to recall something just before you forget it makes it stick far better than rereading it every day. TusAnkiM estimates that moment for every card:

## START-CONCEPTS-EN-03

[docs/user-guide/en/02-key-concepts.md:26](../../docs/user-guide/en/02-key-concepts.md#L26) — **Yöntem adımı**.

Metin: 1. You see the question on the card and try to answer it in your head.

Cevabı reveal öncesi düşünme önerisi; uygulama zihinsel cevabı ölçmez.

Kanıt: [START-REVIEW](start-help-evidence.md#start-review).

## START-CONCEPTS-EN-04

[docs/user-guide/en/02-key-concepts.md:27](../../docs/user-guide/en/02-key-concepts.md#L27) — **Kod karşılığı**.

Metin: 2. You reveal the answer with **Show Answer** and tap a button to say how well you remembered.

Reveal ve grade kontrolleri vardır; değerlendirme öz bildirime dayanır.

Kanıt: [START-REVIEW](start-help-evidence.md#start-review).

## START-CONCEPTS-EN-05

[docs/user-guide/en/02-key-concepts.md:28](../../docs/user-guide/en/02-key-concepts.md#L28) — **Mutlak aralık iddiası düzeltildi**.

Metin: 3. The next interval depends on card state, your answer and settings; not every successful answer necessarily lengthens it, and a forgotten card is not guaranteed to return immediately in every setup.

Grade/state/settings/cap/fuzz nedeniyle her başarı aralığı büyütmez; her lapse hemen gelmez.

Kanıt: [START-MODEL](start-help-evidence.md#start-model).

Önce: 3. Cards you remember well come back after longer and longer gaps (a few days, a few weeks, a few months). Cards you forgot come back soon.

## START-CONCEPTS-EN-06

[docs/user-guide/en/02-key-concepts.md:31](../../docs/user-guide/en/02-key-concepts.md#L31) — **Öneri/kuyruk ayrıldı**.

Metin: Due reviews you do not complete keep waiting on later days. Choose a new-card pace that fits your time; studying daily is a routine suggestion, not a proven best schedule for everyone.

Due kart bekler; düzenli günlük çalışma evrensel üstün program olarak sunulmaz.

Kanıt: [START-LEARNING](start-help-evidence.md#start-learning); [START-REVIEW](start-help-evidence.md#start-review).

Önce: This way most of your time goes to the cards you actually struggle with. For the best results, study a little every day: reviews you skip carry over to the next day and the load grows.

## START-CONCEPTS-EN-07

[docs/user-guide/en/02-key-concepts.md:37](../../docs/user-guide/en/02-key-concepts.md#L37) — **Veri modeli**.

Metin: - A **note** is the piece of information itself. You write it in **fields**; for example, the question in the **Front** field and the answer in the **Back** field.

Note alanlardan oluşur; Ön/Arka Basic örneğidir.

Kanıt: [START-EDITOR](start-help-evidence.md#start-editor).

## START-CONCEPTS-EN-08

[docs/user-guide/en/02-key-concepts.md:39](../../docs/user-guide/en/02-key-concepts.md#L39) — **Kart üretimi kapsamı**.

Metin: - A **card** is a question generated from a note by a template. Fields and templates control generation; these are typical examples with populated fields, and a note need not have any cards:

Template ve alanlara bağlı üretim; sıfır kartlı not mümkün olduğundan en az bir kart garantisi kaldırıldı.

Kanıt: [START-EDITOR](start-help-evidence.md#start-editor).

Önce: - A **card** is what you see of a note while studying. One note can produce one or more cards:

## START-CONCEPTS-EN-09

[docs/user-guide/en/02-key-concepts.md:41](../../docs/user-guide/en/02-key-concepts.md#L41) — **Tipik örnek**.

Metin: - A basic note produces one card (front → back).

Dolu standart Basic alanlarıyla tek kart; özel şablonlar için evrensel sayı değildir.

Kanıt: [START-EDITOR](start-help-evidence.md#start-editor).

## START-CONCEPTS-EN-10

[docs/user-guide/en/02-key-concepts.md:42](../../docs/user-guide/en/02-key-concepts.md#L42) — **Tipik örnek**.

Metin: - A "reversed" note produces two cards (front → back and back → front).

Dolu standart reversed model iki yön üretir; özelleştirilmiş model kapsamı farklı olabilir.

Kanıt: [START-EDITOR](start-help-evidence.md#start-editor).

## START-CONCEPTS-EN-11

[docs/user-guide/en/02-key-concepts.md:43](../../docs/user-guide/en/02-key-concepts.md#L43) — **Distinct cloze kapsamı**.

Metin: - A cloze note produces one card per distinct valid cloze number; reusing a number does not create a separate card.

Pozitif/geçerli cloze numaraları Set ile ayrılır; aynı numaranın tekrarları tek karttır.

Kanıt: [START-EDITOR](start-help-evidence.md#start-editor).

Önce: - A cloze (fill-in-the-blank) note produces one card for each cloze number.

## START-CONCEPTS-EN-12

[docs/user-guide/en/02-key-concepts.md:45](../../docs/user-guide/en/02-key-concepts.md#L45) — **Paylaşılan not kapsamı**.

Metin: - Cards made from the same note are called **siblings**. When you edit a note, all of its siblings are updated together.

Siblings aynı not alanlarını okur; not alanı düzenlemesi bu kartlara yansır, scheduling ayrı kalır.

Kanıt: [START-EDITOR](start-help-evidence.md#start-editor); [START-STATE](start-help-evidence.md#start-state).

## START-CONCEPTS-EN-13

[docs/user-guide/en/02-key-concepts.md:48](../../docs/user-guide/en/02-key-concepts.md#L48) — **Sınırsızlık daraltıldı**.

Metin: You can write a piece of information once and test it through different cards.

Farklı soru yönleri template örneğidir; sınırsız kart sayısı taahhüdü verilmez.

Kanıt: [START-EDITOR](start-help-evidence.md#start-editor).

Önce: Because of this, you write a piece of information once and can test it from as many directions as you like.

## START-CONCEPTS-EN-14

[docs/user-guide/en/02-key-concepts.md:53](../../docs/user-guide/en/02-key-concepts.md#L53) — **Kod/test kapsamı**.

Metin: A **note type** sets which fields a note has, and which cards are made from those fields and how they look. You can start with the built-in types that come with the app, or create your own. See Note types and card templates.

Note type alan ve template tanımıdır; hazır/kendi türü yolları var.

Kanıt: [START-EDITOR](start-help-evidence.md#start-editor).

## START-CONCEPTS-EN-15

[docs/user-guide/en/02-key-concepts.md:60](../../docs/user-guide/en/02-key-concepts.md#L60) — **Tanım/örnek**.

Metin: - A **deck** is a group of cards you want to study together; for example, "Pharmacology".

Deck kart grubudur; örnek ders adı zorunlu sınıflama değildir.

Kanıt: [START-DECKS](start-help-evidence.md#start-decks).

## START-CONCEPTS-EN-16

[docs/user-guide/en/02-key-concepts.md:61](../../docs/user-guide/en/02-key-concepts.md#L61) — **Kod/test kapsamı**.

Metin: - Decks can be nested. A deck whose name contains `::` is a subdeck: `Pharmacology::Autonomic nervous system` appears under the "Pharmacology" deck.

:: hiyerarşisi deck tree ve source scope testleriyle karşılaştırıldı.

Kanıt: [START-DECKS](start-help-evidence.md#start-decks).

## START-CONCEPTS-EN-17

[docs/user-guide/en/02-key-concepts.md:63](../../docs/user-guide/en/02-key-concepts.md#L63) — **Uygun kart kapsamı**.

Metin: - Selecting a parent deck also puts eligible subdeck cards in the study scope.

Parent kapsamına alt deck girer; suspended/future/limits nedeniyle hepsi hemen gösterilmez.

Kanıt: [START-DECKS](start-help-evidence.md#start-decks); [START-REVIEW](start-help-evidence.md#start-review).

Önce: - When you study a parent deck, the cards in its subdecks come too.

## START-CONCEPTS-EN-18

[docs/user-guide/en/02-key-concepts.md:64](../../docs/user-guide/en/02-key-concepts.md#L64) — **Veri modeli**.

Metin: - Every card is in exactly one deck. Sibling cards from the same note can be in different decks.

Card deckId tek home deck; siblings farklı home decklerde olabilir. Filtered üyelik virtualdır.

Kanıt: [START-DECKS](start-help-evidence.md#start-decks); [START-STATE](start-help-evidence.md#start-state).

## START-CONCEPTS-EN-19

[docs/user-guide/en/02-key-concepts.md:66](../../docs/user-guide/en/02-key-concepts.md#L66) — **Yönlendirme**.

Metin: See Decks.

Deck rehberine link; bütün hedef metni doğrulamaz.

Kanıt: [START-HELP](start-help-evidence.md#start-help).

## START-CONCEPTS-EN-20

[docs/user-guide/en/02-key-concepts.md:71](../../docs/user-guide/en/02-key-concepts.md#L71) — **Yedek kapsamı düzeltildi**.

Metin: Your **collection** comprises decks, notes, cards, note types and review history. Local JSON backups and Anki `.colpkg` packages have different scopes. A `.colpkg` does not carry all app data; the ready-made TUS pack, its progress and Stopwatch sessions are excluded from that export.

Collection kavramı .colpkg tüm app kopyası değildir. JSON overlay ve Stopwatch dahil alanlar paket exportunda farklıdır.

Kanıt: [START-BACKUP](start-help-evidence.md#start-backup); [START-IMPORT](start-help-evidence.md#start-import).

Önce: Your **collection** is everything on your device put together: decks, notes, cards, note types, review history and settings. Backups and `.colpkg` exports cover the whole collection.

## START-CONCEPTS-EN-21

[docs/user-guide/en/02-key-concepts.md:78](../../docs/user-guide/en/02-key-concepts.md#L78) — **Not etiketi modeli**.

Metin: - A **tag** is a free-form label you give to notes; for example, `high-yield` or `mock-exam-3`. Tags can also be nested with `::`: `pharmacology::antibiotics`. Use tags to group cards without moving them to another deck.

Tag note düzeyidir, :: hiyerarşisi var; örnek kişisel kullanım öneridir.

Kanıt: [START-LABELS](start-help-evidence.md#start-labels).

## START-CONCEPTS-EN-22

[docs/user-guide/en/02-key-concepts.md:81](../../docs/user-guide/en/02-key-concepts.md#L81) — **Kart bayrağı modeli**.

Metin: - A **flag** is a colored marker you put on a single card (red, orange, green, blue…). Flags suit personal lists such as "look at this later" or "ask my teacher".

Flag card düzeyinde; renkli kişisel liste örnekleri etki/öncelik üstünlüğü değildir.

Kanıt: [START-LABELS](start-help-evidence.md#start-labels).

## START-CONCEPTS-EN-23

[docs/user-guide/en/02-key-concepts.md:83](../../docs/user-guide/en/02-key-concepts.md#L83) — **Not işareti modeli**.

Metin: - A **mark** (star) is a quick way to highlight a note; behind the scenes it is stored as the `marked` tag.

marked tag not düzeyinde saklanır; ayrı her card mark durum alanı değildir.

Kanıt: [START-LABELS](start-help-evidence.md#start-labels).

## START-CONCEPTS-EN-24

[docs/user-guide/en/02-key-concepts.md:89](../../docs/user-guide/en/02-key-concepts.md#L89) — **İddia olmayan başlık**.

Metin: | State | What it means |

Tablonun kolon etiketi; bilimsel/ürün yeteneği değildir.

Kanıt: [START-STATE](start-help-evidence.md#start-state).

## START-CONCEPTS-EN-25

[docs/user-guide/en/02-key-concepts.md:91](../../docs/user-guide/en/02-key-concepts.md#L91) — **Yeni tanımı düzeltildi**.

Metin: | **New** | An unstudied card, or one reset into the new queue. |

Reset mevcut geçmişi saklayabilir; new queue sıfır görülmüşlük garantisi değildir.

Kanıt: [START-STATE](start-help-evidence.md#start-state).

Önce: | **New** | A card you have never seen. |

## START-CONCEPTS-EN-26

[docs/user-guide/en/02-key-concepts.md:92](../../docs/user-guide/en/02-key-concepts.md#L92) — **Durum örneği**.

Metin: | **Learning** | A card you have just seen, repeated in short steps (for example, 1 minute, 10 minutes). |

Learning kısa adım örnekleri; özel adımlar/FSRS daha farklı süre verebilir.

Kanıt: [START-STATE](start-help-evidence.md#start-state); [START-MODEL](start-help-evidence.md#start-model).

## START-CONCEPTS-EN-27

[docs/user-guide/en/02-key-concepts.md:93](../../docs/user-guide/en/02-key-concepts.md#L93) — **Review/due ayrıldı**.

Metin: | **Review** | A card that has finished learning; it stays in this state even if its due date is in the future. |

Review durumu öğrenme sonrası türdür; bugün due olma şartı değildir.

Kanıt: [START-STATE](start-help-evidence.md#start-state).

Önce: | **Review** | A card that has finished learning and comes due after days or weeks. |

## START-CONCEPTS-EN-28

[docs/user-guide/en/02-key-concepts.md:94](../../docs/user-guide/en/02-key-concepts.md#L94) — **Durum tanımı**.

Metin: | **Relearning** | A card you forgot during review that is being studied again in short steps. |

Lapse ardından yeniden öğrenme; süre/step konfigürasyonuna bağlıdır.

Kanıt: [START-STATE](start-help-evidence.md#start-state); [START-MODEL](start-help-evidence.md#start-model).

## START-CONCEPTS-EN-29

[docs/user-guide/en/02-key-concepts.md:95](../../docs/user-guide/en/02-key-concepts.md#L95) — **Askıya alma kapsamı**.

Metin: | **Suspended** | A card that is never shown until you turn it back on. |

Normal kuyruktan çıkartır; elle durum değiştirme eylemleri kapsamındadır.

Kanıt: [START-STATE](start-help-evidence.md#start-state).

## START-CONCEPTS-EN-30

[docs/user-guide/en/02-key-concepts.md:96](../../docs/user-guide/en/02-key-concepts.md#L96) — **Gömme/due ayrıldı**.

Metin: | **Buried** | A card set aside until the study day changes; unburying does not guarantee immediate availability if other restrictions apply. |

Gömme rollover ile kalkar; future/limits/başka engel varsa hemen çalışma garantisi yok.

Kanıt: [START-STATE](start-help-evidence.md#start-state); [START-REVIEW](start-help-evidence.md#start-review).

Önce: | **Buried** | A card set aside for today only; it comes back by itself the next day. |

## START-CONCEPTS-EN-31

[docs/user-guide/en/02-key-concepts.md:98](../../docs/user-guide/en/02-key-concepts.md#L98) — **Kuyruk sayımı**.

Metin: The numbers in the deck list are split by these states: the new, learning and review cards you can study today.

Deck sayıları bugün uygun new/learn/review kapsamını gösterir; tüm durumlardaki toplam kart demek değildir.

Kanıt: [START-STATE](start-help-evidence.md#start-state).

## START-CONCEPTS-EN-32

[docs/user-guide/en/02-key-concepts.md:101](../../docs/user-guide/en/02-key-concepts.md#L101) — **Terminoloji düzeltildi**.

Metin: > **Two words for one in Turkish:** In English, **Review** is a card state (a card you already > learned, whether due or not) and **Again** is the answer button you tap when you could not remember. > In the Turkish interface both are called "Tekrar", so keep this in mind if you switch the app's > language or read Turkish help.

Türkçe state Review ve Again aynı etiket olabilir; Review için due gerekliliği kaldırıldı.

Kanıt: [START-STATE](start-help-evidence.md#start-state); [START-REVIEW](start-help-evidence.md#start-review).

Önce: > **Two words for one in Turkish:** In English, **Review** is a card state (a card you already > learned that is now due) and **Again** is the answer button you tap when you could not remember. > In the Turkish interface both are called "Tekrar", so keep this in mind if you switch the app's > language or read Turkish help.

## START-CONCEPTS-EN-33

[docs/user-guide/en/02-key-concepts.md:109](../../docs/user-guide/en/02-key-concepts.md#L109) — **Görünüm koşulları eklendi**.

Metin: By default there are four grading buttons; **Hide Hard and Easy buttons** shows only Again and Good. With next-review times enabled, the planned delay appears above each button (for example, 10m, 3d, 1.5mo).

Varsayılan dört, hideHardAndEasy ile iki; showNextReviewTimes kapalıysa zamanlar görünmez.

Kanıt: [START-REVIEW](start-help-evidence.md#start-review); [START-PRESET](start-help-evidence.md#start-preset).

Önce: After you see the answer, you tap one of four buttons. Each button shows when the card will come back if you choose it (for example, 10m, 3d, 1.5mo).

## START-CONCEPTS-EN-34

[docs/user-guide/en/02-key-concepts.md:113](../../docs/user-guide/en/02-key-concepts.md#L113) — **İddia olmayan başlık**.

Metin: | Button | When to tap it |

Grade tablosu kolon etiketi.

Kanıt: [START-REVIEW](start-help-evidence.md#start-review).

## START-CONCEPTS-EN-35

[docs/user-guide/en/02-key-concepts.md:115](../../docs/user-guide/en/02-key-concepts.md#L115) — **Grade tanımı**.

Metin: | **Again** | You could not remember, or remembered wrongly. |

Again başarısız/yanlış; koşulsuz kısa aralık vaadi çıkarıldı.

Kanıt: [START-REVIEW](start-help-evidence.md#start-review); [START-MODEL](start-help-evidence.md#start-model).

Önce: | **Again** | You could not remember, or remembered wrongly. The card comes back soon. |

## START-CONCEPTS-EN-36

[docs/user-guide/en/02-key-concepts.md:116](../../docs/user-guide/en/02-key-concepts.md#L116) — **Grade tanımı**.

Metin: | **Hard** | You remembered correctly but struggled. |

Hard geçen nottur; her durumda az aralık büyümesi garantisi çıkarıldı.

Kanıt: [START-REVIEW](start-help-evidence.md#start-review); [START-MODEL](start-help-evidence.md#start-model).

Önce: | **Hard** | You remembered, but it was a real struggle. The interval grows a little. |

## START-CONCEPTS-EN-37

[docs/user-guide/en/02-key-concepts.md:117](../../docs/user-guide/en/02-key-concepts.md#L117) — **Grade tanımı**.

Metin: | **Good** | You remembered correctly with some thought. |

Good doğru hatırlama; kullanıcının en sık kullanacağına ait ölçüm iddiası çıkarıldı.

Kanıt: [START-REVIEW](start-help-evidence.md#start-review).

Önce: | **Good** | You remembered correctly after some thought. This is the button you will tap most often. |

## START-CONCEPTS-EN-38

[docs/user-guide/en/02-key-concepts.md:118](../../docs/user-guide/en/02-key-concepts.md#L118) — **Grade tanımı**.

Metin: | **Easy** | You remembered correctly without effort. |

Easy rahat doğru hatırlama; her ayarda daha uzun aralık garantisi çıkarıldı.

Kanıt: [START-REVIEW](start-help-evidence.md#start-review); [START-MODEL](start-help-evidence.md#start-model).

Önce: | **Easy** | It took no effort at all. The interval grows more. |

## START-CONCEPTS-EN-39

[docs/user-guide/en/02-key-concepts.md:120](../../docs/user-guide/en/02-key-concepts.md#L120) — **Öz değerlendirme yönergesi**.

Metin: Compare your answer with the revealed answer. **Hard** means you recalled correctly with effort; if you forgot or answered incorrectly, choose **Again**.

Hard unutma değildir, Again yanlış/unutma içindir; kişinin hatırlamasını uygulama bağımsız ölçmez.

Kanıt: [START-REVIEW](start-help-evidence.md#start-review).

Önce: Be honest: counting a card you were unsure of as **Good** brings it back too late. **Hard** does not mean "I forgot"; if you forgot, tap **Again**.

## START-CONCEPTS-EN-40

[docs/user-guide/en/02-key-concepts.md:126](../../docs/user-guide/en/02-key-concepts.md#L126) — **Kod karşılığı**.

Metin: The **scheduler** works out when a card comes back. The app offers two options:

Klasik ve FSRS-6 seçenekleri var.

Kanıt: [START-MODEL](start-help-evidence.md#start-model); [START-PRESET](start-help-evidence.md#start-preset).

## START-CONCEPTS-EN-41

[docs/user-guide/en/02-key-concepts.md:128](../../docs/user-guide/en/02-key-concepts.md#L128) — **Hesap genellemesi düzeltildi**.

Metin: - **Classic scheduler:** Intervals use ease, the answer, elapsed time and settings; not every successful answer simply multiplies by ease.

Classic sadece ease ile her başarıyı çarpmaz.

Kanıt: [START-MODEL](start-help-evidence.md#start-model).

Önce: - **Classic scheduler:** Every card has an ease factor; the interval grows by this factor after each successful review.

## START-CONCEPTS-EN-42

[docs/user-guide/en/02-key-concepts.md:130](../../docs/user-guide/en/02-key-concepts.md#L130) — **Model kapsamı**.

Metin: - **FSRS-6:** Updates a stability/difficulty model from past answers and calculates intervals for the target recall rate. Model predictions do not guarantee actual recall.

FSRS tahmin ve hedef durumudur; gerçekleşecek recall/puan garantisi değildir.

Kanıt: [START-MODEL](start-help-evidence.md#start-model).

Önce: - **FSRS:** Estimates from your review history how difficult each card is and how firmly it sits in your memory, then picks an interval based on the recall rate you aim for.

## START-CONCEPTS-EN-43

[docs/user-guide/en/02-key-concepts.md:133](../../docs/user-guide/en/02-key-concepts.md#L133) — **Yönlendirme**.

Metin: You choose in the deck settings. See Deck options and FSRS.

Seçenek normal deck options formundadır; FSRS switch collection genelini etkiler.

Kanıt: [START-PRESET](start-help-evidence.md#start-preset); [START-HELP](start-help-evidence.md#start-help).

## START-CONCEPTS-EN-44

[docs/user-guide/en/02-key-concepts.md:138](../../docs/user-guide/en/02-key-concepts.md#L138) — **Preset/deck/collection ayrıldı**.

Metin: Learning steps and many options are shared through a **preset**. Review limits and desired retention also support per-deck overrides; the FSRS on/off switch is collection-wide. To separate other options, assign a different preset. See Deck options.

Ortak preset her ayarda deck override’ı engellemez; FSRS toggle collection-wide.

Kanıt: [START-PRESET](start-help-evidence.md#start-preset).

Önce: Daily limits, learning steps and scheduler options are not set on each deck one by one, but through a **preset**. All decks that use the same preset follow the same rules; if you want different rules for a deck, you give it a new preset. See Deck options.

## START-CONCEPTS-EN-45

[docs/user-guide/en/02-key-concepts.md:146](../../docs/user-guide/en/02-key-concepts.md#L146) — **Rollover kapsamı**.

Metin: The study day changes at the configurable **Start of next day** hour (**04:00** by default). At the default setting, studying at 01:00 belongs to the previous study day. Daily limits, the return of buried cards and "today" in the statistics all follow this hour. You can change it under **Settings › Reviewing**.

Varsayılan 04:00 ayarlanabilir; 01:00 örneği yalnız bu varsayılanda önceki study day.

Kanıt: [START-STATE](start-help-evidence.md#start-state); [START-PRESET](start-help-evidence.md#start-preset).

Önce: In the app the day changes not at midnight but at the **Start of next day** hour (**04:00** by default). If you study at 01:00, it still counts as "today". Daily limits, the return of buried cards and "today" in the statistics all follow this hour. You can change it under **Settings › Reviewing**.

## START-CONCEPTS-EN-46

[docs/user-guide/en/02-key-concepts.md:154](../../docs/user-guide/en/02-key-concepts.md#L154) — **Leech/öneri ayrıldı**.

Metin: - If you forget a card many times, the app marks it as a **Leech**. The card may benefit from a review of its wording; the mark does not prove the card is written wrongly. The threshold and suspension action are configurable. See Deck options.

Ayarlı eşik/action var; leech kartın mutlaka yanlış yazıldığını kanıtlamaz.

Kanıt: [START-STATE](start-help-evidence.md#start-state); [START-PRESET](start-help-evidence.md#start-preset).

Önce: - If you forget a card many times, the app marks it as a **Leech**. This usually means the card needs to be rewritten. See Deck options.

## START-CONCEPTS-EN-47

[docs/user-guide/en/02-key-concepts.md:157](../../docs/user-guide/en/02-key-concepts.md#L157) — **Sibling gömme koşulu**.

Metin: - If sibling cards from the same note come one after another on the same day, one can give away the other's answer. So, depending on your settings, when one sibling is shown the others can be **buried** until the next day.

Bury toggles ile mümkün; her cevapta bütün siblings zorunlu gömülmez.

Kanıt: [START-STATE](start-help-evidence.md#start-state).

## START-CONCEPTS-EN-48

[docs/user-guide/en/02-key-concepts.md:164](../../docs/user-guide/en/02-key-concepts.md#L164) — **Virtual üyelik kapsamı**.

Metin: A **filtered deck** is a special deck that temporarily gathers the cards matching a search; for example, "cards I forgot in the last 7 days" or "cards tagged pharmacology that are flagged". In TusAnkiM the home deck does not change; finishing or emptying ends the temporary membership. See Filtered decks and Custom Study.

Home deckId değişmez; filtered search geçici üyelik sağlar.

Kanıt: [START-DECKS](start-help-evidence.md#start-decks); [START-REVIEW](start-help-evidence.md#start-review).

Önce: A **filtered deck** is a special deck that temporarily gathers the cards matching a search; for example, "cards I forgot in the last 7 days" or "cards tagged pharmacology that are flagged". The cards go back to their own decks when you finish studying or empty the deck. See Filtered decks and Custom Study.

## START-CONCEPTS-EN-49

[docs/user-guide/en/02-key-concepts.md:169](../../docs/user-guide/en/02-key-concepts.md#L169) — **Uyumluluk sınırı**.

Metin: > **Different from Anki:** TusAnkiM has no daily limit for new cards; you can open as many new > cards as you want to study. Review limits are applied; supported scope and differences are documented separately. > See Deck options.

Unlimited new policy açık; review caps var fakat full Anki davranış eşitliği vaat edilmez.

Kanıt: [START-REVIEW](start-help-evidence.md#start-review).

Önce: > **Different from Anki:** TusAnkiM has no daily limit for new cards; you can open as many new > cards as you want to study. The daily limit for review cards works as it does in Anki. > See Deck options.

## START-CONCEPTS-EN-50

[docs/user-guide/en/02-key-concepts.md:175](../../docs/user-guide/en/02-key-concepts.md#L175) — **Yönlendirme**.

Metin: - Quick start

İlgili doküman hedefi; hedef içeriğinin tümünü doğrulamaz.

Kanıt: [START-HELP](start-help-evidence.md#start-help).

## START-CONCEPTS-EN-51

[docs/user-guide/en/02-key-concepts.md:176](../../docs/user-guide/en/02-key-concepts.md#L176) — **Yönlendirme**.

Metin: - Studying

İlgili doküman hedefi; hedef içeriğinin tümünü doğrulamaz.

Kanıt: [START-HELP](start-help-evidence.md#start-help).

## START-CONCEPTS-EN-52

[docs/user-guide/en/02-key-concepts.md:177](../../docs/user-guide/en/02-key-concepts.md#L177) — **Yönlendirme**.

Metin: - Glossary

İlgili doküman hedefi; hedef içeriğinin tümünü doğrulamaz.

Kanıt: [START-HELP](start-help-evidence.md#start-help).
