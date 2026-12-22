import { escapeIcsText, formatIcsDateUtc, formatIcsStampUtc } from './ics.ts';

export interface CalendarExam {
  id: string;
  name: string;
  examDate: string;
  applicationLabel: string;
  resultDate: string | null;
}

const DAY_MS = 86_400_000;
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

/**
 * First and last day of an `applicationLabel` as scripts/osymCalendar.mjs writes it:
 * "2–10 Şubat 2027", "28 Ocak–5 Şubat 2027" or "28 Aralık 2027–5 Ocak 2028".
 * Null for a period ÖSYM has not dated yet.
 */
export function parseDayRange(label: string): { start: number; end: number } | null {
  const ends = label.split('–').map((part) => part.trim().split(/\s+/));
  const last = ends.at(-1)!;
  const first = ends[0];
  if (ends.length > 2 || last.length !== 3) return null;
  const utc = (day: string, month: string, year: string) => {
    const m = MONTHS.indexOf(month);
    return m < 0 || !/^\d{1,2}$/.test(day) || !/^\d{4}$/.test(year) ? NaN : Date.UTC(Number(year), m, Number(day));
  };
  const end = utc(last[0], last[1], last[2]);
  const start = utc(first[0], first[1] ?? last[1], first[2] ?? last[2]);
  return Number.isFinite(start) && Number.isFinite(end) && start <= end ? { start, end } : null;
}

/** Application period, exam day and result day of each exam as all-day events. */
export function buildExamCalendarIcs(exams: readonly CalendarExam[], stampUtcMs: number): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TusAnkim//TUS Takvimi//TR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:TUS sınav takvimi',
  ];
  const add = (uid: string, start: number, end: number, summary: string) => {
    lines.push(
      'BEGIN:VEVENT',
      `UID:tus-${uid}@tusankim.com`,
      `DTSTAMP:${formatIcsStampUtc(stampUtcMs)}`,
      `DTSTART;VALUE=DATE:${formatIcsDateUtc(start)}`,
      // DTEND is exclusive: the day after the last one.
      `DTEND;VALUE=DATE:${formatIcsDateUtc(end + DAY_MS)}`,
      `SUMMARY:${escapeIcsText(summary)}`,
      `DESCRIPTION:${escapeIcsText('Tarihler ÖSYM takviminden alınmıştır. Değişiklikler osym.gov.tr adresinden izlenmelidir.')}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    );
  };
  for (const exam of exams) {
    const application = parseDayRange(exam.applicationLabel);
    if (application) add(`${exam.id}-basvuru`, application.start, application.end, `${exam.name} başvuruları`);
    const day = Date.parse(`${exam.examDate}T00:00:00Z`);
    if (Number.isFinite(day)) add(`${exam.id}-sinav`, day, day, `${exam.name} sınavı`);
    const result = exam.resultDate ? Date.parse(`${exam.resultDate}T00:00:00Z`) : NaN;
    if (Number.isFinite(result)) add(`${exam.id}-sonuc`, result, result, `${exam.name} sonuçları`);
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

/** RFC 5545 §3.1: a line is at most 75 octets; the rest continues after a line break and a space. */
function foldLine(line: string): string {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = '';
  for (const ch of line) {
    if (encoder.encode(current + ch).length > 74) {
      parts.push(current);
      current = '';
    }
    current += ch;
  }
  return [...parts, current].join('\r\n ');
}
