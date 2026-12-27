/**
 * The home demo's five-option questions. They are our own questions, written from the cards and
 * picked from the free sample set; none of them is an ÖSYM question.
 */
export interface DemoChoice {
  qid: string;
  ders: string;
  /** The question is shown right after this many cloze cards. */
  after: number;
  stem: string;
  options: [string, string, string, string, string];
  /** Index of the correct option (0 = A). */
  answer: number;
}

export const DEMO_CHOICES: DemoChoice[] = [
  {
    qid: 'soru-pediatri-1',
    ders: 'Pediatri',
    after: 1,
    stem: 'Kızamık döküntüsü vücudun hangi bölgesinde başlar?',
    options: ['Kalça ve perine bölgesi', 'Bel ve sakral bölge', 'Baş-boyun ve kulak arkası', 'Karın ve inguinal bölge', 'Avuç içi ve ayak tabanı'],
    answer: 2,
  },
  {
    qid: 'soru-dahiliye-1',
    ders: 'Dahiliye',
    after: 4,
    stem: 'Tip 2 diyabet nedeniyle uzun süredir tedavi alan hastada B12 düzeyi düşük saptanıyor. Bu yan etkiyle ilişkili ilaç hangisidir?',
    options: ['Glipizid', 'Pioglitazon', 'Akarboz', 'Empagliflozin', 'Metformin'],
    answer: 4,
  },
  {
    qid: 'soru-farmakoloji-1',
    ders: 'Farmakoloji',
    after: 8,
    stem: 'Aşağıdaki beta blokörlerden hangisi intrinsik sempatomimetik aktiviteye (İSA) sahiptir?',
    options: ['Esmolol', 'Bisoprolol', 'Pindolol', 'Atenolol', 'Metoprolol'],
    answer: 2,
  },
];
