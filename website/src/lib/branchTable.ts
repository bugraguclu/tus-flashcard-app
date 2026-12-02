// Pure logic behind the closing-score table on /tus-taban-puanlari-ve-kontenjan/:
// branch search, per-column "en az / en çok" filters, sorting and the CSV export.
// The page renders every row on the server; the browser script only reorders and hides them.

export type NumericKey = 'min' | 'max' | 'delta' | 'quota' | 'placed' | 'empty' | 'fill' | 'programs' | 'gap';
export type FilterKey = Exclude<NumericKey, 'gap'>;
export type SortKey = NumericKey | 'branch' | 'period';
export type SortDir = 'asc' | 'desc';

export interface TableRow {
  idx: number;
  period: string;
  branch: string;
  search: string;
  programs: number;
  quota: number;
  placed: number;
  empty: number;
  fill: number;
  min: number;
  max: number;
  /** Change of the lowest score against the same branch in the previous period; null when unknown. */
  delta: number | null;
}

export interface ColumnInfo {
  key: FilterKey;
  label: string;
  /** Short name used in the shareable address. */
  param: string;
}

export const FILTER_COLUMNS: ColumnInfo[] = [
  { key: 'min', label: 'En küçük puan', param: 'kucuk' },
  { key: 'max', label: 'En büyük puan', param: 'buyuk' },
  { key: 'delta', label: 'Değişim', param: 'degisim' },
  { key: 'quota', label: 'Kontenjan', param: 'kontenjan' },
  { key: 'placed', label: 'Yerleşen', param: 'yerlesen' },
  { key: 'empty', label: 'Boş', param: 'bos' },
  { key: 'fill', label: 'Doluluk (%)', param: 'doluluk' },
  { key: 'programs', label: 'Program', param: 'program' },
];

/** At least / at most for one column; either end may be open. */
export interface Range {
  from: number | null;
  to: number | null;
}
export type Ranges = Partial<Record<FilterKey, Range>>;

/** Lower-case, drop Turkish diacritics, so "Göz", "GOZ" and "göz" all match. */
export function foldTr(s: string): string {
  return s
    .toLocaleLowerCase('tr-TR')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .replace(/â/g, 'a')
    .replace(/î/g, 'i')
    .replace(/û/g, 'u');
}

/** Reads "65", "65,5" or "-1,2"; anything else (including an empty field) is no limit. */
export function parseNumber(s: string): number | null {
  const t = s.trim().replace(/\s/g, '').replace('−', '-').replace(',', '.');
  if (!t || !/^-?\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}

/** Branch search: commas separate alternatives ("kbb, göz"); every word of one alternative must match. */
export function searchGroups(text: string): string[][] {
  return foldTr(text)
    .split(/[,;]/)
    .map((part) =>
      part
        .split(/\s+/)
        .map((w) => w.replace(/^[^\p{L}\d]+|[^\p{L}\d/]+$/gu, ''))
        .filter(Boolean),
    )
    .filter((g) => g.length > 0);
}

export function inRange(value: number | null, r: Range | undefined): boolean {
  if (!r || (r.from === null && r.to === null)) return true;
  if (value === null || Number.isNaN(value)) return false;
  // Scores keep five decimals while the table shows two: a limit of 66,19 keeps a row shown as 66,19.
  const lo = r.from === null ? -Infinity : r.from - 0.005;
  const hi = r.to === null ? Infinity : r.to + 0.005;
  return value >= Math.min(lo, hi) && value <= Math.max(lo, hi);
}

export function activeRangeCount(ranges: Ranges): number {
  return Object.values(ranges).filter((r) => r && (r.from !== null || r.to !== null)).length;
}

export type ScoreReach = 'all' | 'some' | 'none';

export function scoreReach(row: Pick<TableRow, 'min' | 'max'>, myScore: number): ScoreReach {
  if (myScore >= row.max) return 'all';
  if (myScore >= row.min) return 'some';
  return 'none';
}

export function valueOf(row: TableRow, key: NumericKey, myScore: number | null): number | null {
  if (key === 'gap') return myScore === null ? null : myScore - row.min;
  return row[key];
}

export function rowMatches(row: TableRow, groups: string[][], ranges: Ranges): boolean {
  if (groups.length && !groups.some((g) => g.every((w) => row.search.includes(w)))) return false;
  return FILTER_COLUMNS.every((c) => inRange(row[c.key], ranges[c.key]));
}

/** Rows without a value (the first period has no earlier change) always go last. */
export function compareRows(a: TableRow, b: TableRow, key: SortKey | null, dir: SortDir, myScore: number | null): number {
  if (!key) return a.idx - b.idx;
  const sign = dir === 'asc' ? 1 : -1;
  if (key === 'branch') {
    return sign * a.branch.localeCompare(b.branch, 'tr-TR') || b.period.localeCompare(a.period);
  }
  if (key === 'period') {
    return sign * a.period.localeCompare(b.period) || b.min - a.min;
  }
  const x = valueOf(a, key, myScore);
  const y = valueOf(b, key, myScore);
  if (x === null && y === null) return a.idx - b.idx;
  if (x === null) return 1;
  if (y === null) return -1;
  return sign * (x - y) || a.idx - b.idx;
}

export function formatNumber(n: number, decimals: number): string {
  const s = Math.abs(n).toLocaleString('tr-TR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return n < 0 ? `−${s}` : s;
}

export function formatSigned(n: number, decimals: number): string {
  if (Math.abs(n) < 0.5 * 10 ** -decimals) return formatNumber(0, decimals);
  return n > 0 ? `+${formatNumber(n, decimals)}` : formatNumber(n, decimals);
}

/** "60-70", "60-" or "-70" in the address; open ends stay empty. */
export function rangeToParam(r: Range): string {
  const n = (x: number | null) => (x === null ? '' : String(x).replace('.', ','));
  return `${n(r.from)}~${n(r.to)}`;
}

export function rangeFromParam(s: string): Range {
  const [from = '', to = ''] = s.split('~');
  return { from: parseNumber(from), to: parseNumber(to) };
}

/**
 * Semicolon-separated, comma decimals and a byte-order mark: Excel in Turkish opens it as columns
 * without an import wizard. Scores keep every decimal ÖSYM published.
 */
export function toCsv(rows: TableRow[], myScore: number | null): string {
  const head = [
    'Uzmanlık dalı',
    'Dönem',
    'En küçük puan',
    'En büyük puan',
    'En küçük puan değişimi (önceki döneme göre)',
    'Kontenjan',
    'Yerleşen',
    'Boş',
    'Doluluk (%)',
    'Program',
  ];
  if (myScore !== null) head.push(`Puan farkı (${String(myScore).replace('.', ',')})`);
  const cell = (v: string | number | null) => {
    if (v === null) return '';
    const s = typeof v === 'number' ? String(Math.round(v * 1e5) / 1e5).replace('.', ',') : v;
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = rows.map((r) => {
    const cells: Array<string | number | null> = [r.branch, r.period, r.min, r.max, r.delta, r.quota, r.placed, r.empty, r.fill, r.programs];
    if (myScore !== null) cells.push(valueOf(r, 'gap', myScore));
    return cells.map(cell).join(';');
  });
  return '﻿' + [head.map(cell).join(';'), ...lines].join('\r\n') + '\r\n';
}

/** One filter menu in the bar above the table: ready-made ranges plus "Özel aralık". */
export interface FilterMenu {
  key: FilterKey;
  label: string;
  /** [address value ("60~65"), label]. */
  presets: Array<[string, string]>;
  /** Unit shown in the button when a custom range is chosen. */
  unit?: '%';
}

export const FILTER_MENUS: FilterMenu[] = [
  {
    key: 'min',
    label: 'En küçük puan',
    presets: [
      ['65~', '65 ve üstü'],
      ['60~65', '60–65'],
      ['55~60', '55–60'],
      ['50~55', '50–55'],
      ['~50', '50’nin altı'],
    ],
  },
  {
    key: 'max',
    label: 'En büyük puan',
    presets: [
      ['75~', '75 ve üstü'],
      ['70~75', '70–75'],
      ['65~70', '65–70'],
      ['~65', '65’in altı'],
    ],
  },
  {
    key: 'quota',
    label: 'Kontenjan',
    presets: [
      ['~9', '10’dan az'],
      ['10~49', '10–49'],
      ['50~199', '50–199'],
      ['200~', '200 ve üstü'],
    ],
  },
  {
    key: 'fill',
    label: 'Doluluk',
    unit: '%',
    presets: [
      ['100~', 'Tamamı doldu'],
      ['~99,9', 'Boş kadro kaldı'],
    ],
  },
  {
    key: 'delta',
    label: 'Değişim',
    presets: [
      ['0,01~', 'Taban puan yükseldi'],
      ['~-0,01', 'Taban puan düştü'],
    ],
  },
];

export const SORT_OPTIONS: Array<[string, string]> = [
  ['', 'Varsayılan'],
  ['min-desc', 'En küçük puan (azalan)'],
  ['min-asc', 'En küçük puan (artan)'],
  ['max-desc', 'En büyük puan (azalan)'],
  ['delta-desc', 'En çok yükselen'],
  ['delta-asc', 'En çok düşen'],
  ['quota-desc', 'Kontenjan (çoktan aza)'],
  ['fill-asc', 'Doluluk (düşükten yükseğe)'],
  ['branch-asc', 'Dal adı (A–Z)'],
];

/** Button text for a custom range: "65–70", "65 ve üstü", "70 ve altı". */
export function describeRange(r: Range, unit = ''): string {
  const n = (x: number) => `${unit}${formatNumber(x, Number.isInteger(x) ? 0 : 2).replace(/(,\d*?)0+$/, '$1').replace(/,$/, '')}`;
  if (r.from !== null && r.to !== null) return `${n(Math.min(r.from, r.to))}–${n(Math.max(r.from, r.to))}`;
  if (r.from !== null) return `${n(r.from)} ve üstü`;
  if (r.to !== null) return `${n(r.to)} ve altı`;
  return '';
}
