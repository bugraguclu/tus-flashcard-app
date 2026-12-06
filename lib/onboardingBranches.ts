/**
 * The target-branch table of the first-run flow: ÖSYM 2026-TUS 2. Dönem placement results, copied
 * from the website's `website/src/data/osymPlacement.ts` (OSYM_BRANCH_PLACEMENTS, period
 * "2026/2"), which was checked against ÖSYM's placement PDFs. Scores are each branch's smallest
 * and largest placement score over all its programmes. Regenerate when the website's table moves
 * to a new period; never edit a number by hand. Import-free data.
 */

export interface OnboardingBranch {
    id: string;
    /** The everyday name learners search for. */
    name: string;
    /** ÖSYM's name for the branch. */
    officialName: string;
    quota: number;
    placed: number;
    minScore: number;
    maxScore: number;
    programs: number;
    /** Other names the search accepts, lower case. */
    aliases: string;
}

export const ONBOARDING_BRANCH_PERIOD = '2026/2';
export const ONBOARDING_BRANCH_SOURCE = 'ÖSYM 2026-TUS 2. Dönem';

export const ONBOARDING_BRANCHES: readonly OnboardingBranch[] = [
    { id: 'plastik', name: 'Plastik Cerrahi', officialName: 'Plastik, Rekonstrüktif ve Estetik Cerrahi', quota: 98, placed: 98, minScore: 64.8212, maxScore: 85, programs: 30, aliases: 'estetik' },
    { id: 'enfeksiyon', name: 'Enfeksiyon Hastalıkları', officialName: 'Enfeksiyon Hastalıkları ve Klinik Mikrobiyoloji', quota: 114, placed: 113, minScore: 60.87964, maxScore: 71.86926, programs: 86, aliases: 'intaniye' },
    { id: 'radyoloji', name: 'Radyoloji', officialName: 'Radyoloji', quota: 326, placed: 324, minScore: 59.71836, maxScore: 79.64883, programs: 97, aliases: '' },
    { id: 'cocukpsik', name: 'Çocuk Psikiyatrisi', officialName: 'Çocuk ve Ergen Ruh Sağlığı ve Hastalıkları', quota: 88, placed: 88, minScore: 57.33341, maxScore: 79.24097, programs: 62, aliases: 'ergen' },
    { id: 'kbb', name: 'KBB', officialName: 'Kulak Burun Boğaz Hastalıkları', quota: 225, placed: 225, minScore: 56.90583, maxScore: 80.24808, programs: 74, aliases: 'kulak burun boğaz' },
    { id: 'goz', name: 'Göz Hastalıkları', officialName: 'Göz Hastalıkları', quota: 267, placed: 267, minScore: 55.2721, maxScore: 84.52802, programs: 87, aliases: 'oftalmoloji' },
    { id: 'dermatoloji', name: 'Dermatoloji', officialName: 'Deri ve Zührevi Hastalıkları', quota: 212, placed: 212, minScore: 54.74232, maxScore: 84.43883, programs: 65, aliases: 'cildiye deri' },
    { id: 'ftr', name: 'Fizik Tedavi', officialName: 'Fiziksel Tıp ve Rehabilitasyon', quota: 141, placed: 141, minScore: 49.53144, maxScore: 79.10652, programs: 89, aliases: 'ftr fiziksel tıp' },
    { id: 'uroloji', name: 'Üroloji', officialName: 'Üroloji', quota: 171, placed: 169, minScore: 49.21411, maxScore: 75.34918, programs: 109, aliases: '' },
    { id: 'patoloji', name: 'Tıbbi Patoloji', officialName: 'Tıbbi Patoloji', quota: 163, placed: 160, minScore: 48.81161, maxScore: 77.79413, programs: 82, aliases: '' },
    { id: 'psikiyatri', name: 'Psikiyatri', officialName: 'Ruh Sağlığı ve Hastalıkları', quota: 213, placed: 213, minScore: 48.10613, maxScore: 81.5219, programs: 75, aliases: 'ruh sağlığı' },
    { id: 'cocukcer', name: 'Çocuk Cerrahisi', officialName: 'Çocuk Cerrahisi', quota: 120, placed: 62, minScore: 46.32675, maxScore: 68.70897, programs: 52, aliases: '' },
    { id: 'gogus', name: 'Göğüs Hastalıkları', officialName: 'Göğüs Hastalıkları', quota: 197, placed: 187, minScore: 45.44919, maxScore: 69.70173, programs: 79, aliases: '' },
    { id: 'ortopedi', name: 'Ortopedi', officialName: 'Ortopedi ve Travmatoloji', quota: 264, placed: 256, minScore: 45.38064, maxScore: 73.24481, programs: 112, aliases: 'travmatoloji' },
    { id: 'kadin', name: 'Kadın Doğum', officialName: 'Kadın Hastalıkları ve Doğum', quota: 468, placed: 381, minScore: 45.19322, maxScore: 74.33757, programs: 109, aliases: 'jinekoloji obstetri' },
    { id: 'nukleer', name: 'Nükleer Tıp', officialName: 'Nükleer Tıp', quota: 42, placed: 41, minScore: 45.14662, maxScore: 77.64714, programs: 35, aliases: '' },
    { id: 'gcerrahi', name: 'Genel Cerrahi', officialName: 'Genel Cerrahi', quota: 413, placed: 323, minScore: 45.12241, maxScore: 77.44139, programs: 110, aliases: '' },
    { id: 'acil', name: 'Acil Tıp', officialName: 'Acil Tıp', quota: 533, placed: 433, minScore: 45.11523, maxScore: 65.11613, programs: 130, aliases: '' },
    { id: 'aile', name: 'Aile Hekimliği', officialName: 'Aile Hekimliği', quota: 864, placed: 837, minScore: 45.10001, maxScore: 73.84524, programs: 90, aliases: '' },
    { id: 'kardiyoloji', name: 'Kardiyoloji', officialName: 'Kardiyoloji', quota: 314, placed: 298, minScore: 45.08566, maxScore: 81.83923, programs: 118, aliases: '' },
    { id: 'beyin', name: 'Beyin Cerrahisi', officialName: 'Beyin ve Sinir Cerrahisi', quota: 199, placed: 158, minScore: 45.06299, maxScore: 78.52832, programs: 91, aliases: 'nöroşirürji sinir' },
    { id: 'ic', name: 'İç Hastalıkları', officialName: 'İç Hastalıkları', quota: 620, placed: 557, minScore: 45.03618, maxScore: 82.36901, programs: 120, aliases: 'dahiliye' },
    { id: 'noroloji', name: 'Nöroloji', officialName: 'Nöroloji', quota: 292, placed: 278, minScore: 45.02786, maxScore: 74.93098, programs: 108, aliases: '' },
    { id: 'pediatri', name: 'Pediatri', officialName: 'Çocuk Sağlığı ve Hastalıkları', quota: 827, placed: 602, minScore: 45.0247, maxScore: 79.54978, programs: 110, aliases: 'çocuk' },
    { id: 'anestezi', name: 'Anesteziyoloji', officialName: 'Anesteziyoloji ve Reanimasyon', quota: 490, placed: 422, minScore: 45.01618, maxScore: 73.59668, programs: 117, aliases: 'reanimasyon' },
    { id: 'kvc', name: 'Kalp Damar Cerrahisi', officialName: 'Kalp ve Damar Cerrahisi', quota: 165, placed: 134, minScore: 45.01272, maxScore: 74.87136, programs: 83, aliases: 'kvc' },
];

/** The whole placement of the same period, for a learner who has not picked a branch yet. */
export const ONBOARDING_ALL_BRANCHES = {
    branchCount: 40,
    programs: 2941,
    quota: 8637,
    placed: 7625,
    minScore: 45.01272,
    maxScore: 85,
} as const;
