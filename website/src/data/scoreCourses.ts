// Question counts of the 2026/2 TUS, with the example answers the calculator opens with.
export interface ScoreCourse { id: string; name: string; max: number; d: number; y: number }

export const TEMEL_COURSES: ScoreCourse[] = [
  { id: 'anatomi', name: 'Anatomi', max: 13, d: 8, y: 3 },
  { id: 'fhe', name: 'FHE (Fizyoloji-Histoloji-Embriyoloji)', max: 15, d: 10, y: 3 },
  { id: 'biyokimya', name: 'Biyokimya', max: 18, d: 12, y: 3 },
  { id: 'mikrobiyoloji', name: 'Mikrobiyoloji', max: 18, d: 12, y: 4 },
  { id: 'patoloji', name: 'Patoloji', max: 18, d: 11, y: 4 },
  { id: 'farmakoloji', name: 'Farmakoloji', max: 18, d: 12, y: 3 },
];

export const KLINIK_COURSES: ScoreCourse[] = [
  { id: 'dahiliye', name: 'Dahiliye', max: 24, d: 16, y: 4 },
  { id: 'pediatri', name: 'Pediatri', max: 25, d: 17, y: 5 },
  { id: 'genel-cerrahi', name: 'Genel Cerrahi', max: 20, d: 14, y: 4 },
  { id: 'kadin-dogum', name: 'Kadın Doğum', max: 10, d: 7, y: 2 },
  { id: 'kucuk-stajlar', name: 'Küçük Stajlar', max: 21, d: 14, y: 3 },
];
