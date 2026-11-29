// The 11 ÖSYM TUS branches with their catalog course and question counts, for the
// /tus-cikmis-sorular-ve-analiz/ table and the site search index.
import refSummary from './generated/references-summary.json';
import catalog from './generated/catalog.json';

export interface BranchInfo {
  slug: string;
  name: string;
  catalogCourseId: string;
  catalogCourseName: string;
  group: 'Temel Bilimler' | 'Klinik Bilimler';
  summary: {
    soru: number;
    dogrudan: number;
    dolayli: number;
    destek: number;
    destekOran: number;
    konu: number;
    konuKapsami: number;
    konuKapsamiOran: number;
    yok: number;
  };
  catalogCourse: {
    notes: number;
    cards: number;
    topicSubdecks: number;
    topTopics: { name: string; cards: number }[];
  };
}

interface BranchMeta {
  slug: string;
  name: string;
  catalogCourseId: string;
  group: 'Temel Bilimler' | 'Klinik Bilimler';
}

const BRANCH_META: BranchMeta[] = [
  {
    slug: 'anatomi',
    name: 'Anatomi',
    catalogCourseId: 'bka-anatomi',
    group: 'Temel Bilimler',
  },
  {
    slug: 'fizyoloji-histoloji-embriyoloji',
    name: 'Fizyoloji-Histoloji-Embriyoloji',
    catalogCourseId: 'bka-fhe',
    group: 'Temel Bilimler',
  },
  {
    slug: 'biyokimya',
    name: 'Biyokimya',
    catalogCourseId: 'bka-biyokimya',
    group: 'Temel Bilimler',
  },
  {
    slug: 'mikrobiyoloji',
    name: 'Mikrobiyoloji',
    catalogCourseId: 'bka-mikrobiyoloji',
    group: 'Temel Bilimler',
  },
  {
    slug: 'patoloji',
    name: 'Patoloji',
    catalogCourseId: 'bka-patoloji',
    group: 'Temel Bilimler',
  },
  {
    slug: 'farmakoloji',
    name: 'Farmakoloji',
    catalogCourseId: 'bka-farmakoloji',
    group: 'Temel Bilimler',
  },
  {
    slug: 'dahiliye',
    name: 'Dahiliye',
    catalogCourseId: 'bka-dahiliye',
    group: 'Klinik Bilimler',
  },
  {
    slug: 'pediatri',
    name: 'Pediatri',
    catalogCourseId: 'bka-pediatri',
    group: 'Klinik Bilimler',
  },
  {
    slug: 'genel-cerrahi',
    name: 'Genel Cerrahi',
    catalogCourseId: 'bka-genel-cerrahi',
    group: 'Klinik Bilimler',
  },
  {
    slug: 'kadin-dogum',
    name: 'Kadın Doğum',
    catalogCourseId: 'bka-kadin-dogum',
    group: 'Klinik Bilimler',
  },
  {
    slug: 'kucuk-stajlar',
    name: 'Küçük Stajlar',
    catalogCourseId: 'bka-kucuk-stajlar',
    group: 'Klinik Bilimler',
  },
];

let cachedBranches: BranchInfo[] | null = null;

export function getBranches(): BranchInfo[] {
  if (cachedBranches) return cachedBranches;
  cachedBranches = BRANCH_META.map((meta) => {
    const subj = refSummary.bySubject.find((s) => s.ders === meta.name);
    if (!subj) throw new Error(`Missing subject "${meta.name}" in references-summary.json`);
    const course = catalog.courses.find((c) => c.id === meta.catalogCourseId);
    if (!course) throw new Error(`Missing course "${meta.catalogCourseId}" in catalog.json`);
    return {
      slug: meta.slug,
      name: meta.name,
      catalogCourseId: meta.catalogCourseId,
      catalogCourseName: course.name,
      group: meta.group,
      summary: {
        soru: subj.soru,
        dogrudan: subj.dogrudan,
        dolayli: subj.dolayli,
        destek: subj.destek,
        destekOran: subj.destekOran,
        konu: subj.konu,
        konuKapsami: subj.konuKapsami,
        konuKapsamiOran: subj.konuKapsamiOran,
        yok: subj.yok,
      },
      catalogCourse: {
        notes: course.notes,
        cards: course.cards,
        topicSubdecks: course.topicSubdecks,
        topTopics: course.topTopics,
      },
    };
  });
  return cachedBranches;
}
