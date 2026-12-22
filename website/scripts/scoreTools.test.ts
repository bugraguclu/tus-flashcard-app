import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildExamCalendarIcs, parseDayRange } from '../src/lib/examCalendarIcs.ts';
import { courseChanges, parseLog, type ScoreEntry } from '../src/lib/scoreLog.ts';

const entry = (id: string, date: string, courses?: Record<string, number>): ScoreEntry =>
  ({ id, date, name: '', temel: 50, klinik: 55, k: 58, penalty: false, ...(courses ? { courses } : {}) });

test('application ranges are read in every form the ÖSYM watcher writes', () => {
  const days = (label: string) => {
    const r = parseDayRange(label);
    return r && [r.start, r.end].map((ms) => new Date(ms).toISOString().slice(0, 10));
  };
  assert.deepEqual(days('2–10 Şubat 2027'), ['2027-02-02', '2027-02-10']);
  assert.deepEqual(days('28 Ocak–5 Şubat 2027'), ['2027-01-28', '2027-02-05']);
  assert.deepEqual(days('28 Aralık 2027–5 Ocak 2028'), ['2027-12-28', '2028-01-05']);
  assert.equal(days('ÖSYM tarihi henüz açıklamadı'), null);
});

test('the calendar file carries the three dates of every exam, with exclusive ends and short lines', () => {
  const { exams } = JSON.parse(readFileSync(new URL('../src/data/exams.json', import.meta.url), 'utf8'));
  const ics = buildExamCalendarIcs(exams, Date.UTC(2026, 11, 22));
  assert.equal(ics.match(/BEGIN:VEVENT/g)!.length, exams.length * 3);
  assert.match(ics, /DTSTART;VALUE=DATE:20270202\r\nDTEND;VALUE=DATE:20270211/);
  assert.match(ics, /DTSTART;VALUE=DATE:20270327\r\nDTEND;VALUE=DATE:20270328/);
  for (const line of ics.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75, line);
  assert.ok(ics.replaceAll('\r\n ', '').includes('osym.gov.tr adresinden izlenmelidir.'));
});

test('the log survives damaged storage and sorts by date', () => {
  assert.deepEqual(parseLog(null), []);
  assert.deepEqual(parseLog('{bozuk'), []);
  assert.deepEqual(parseLog('{"a":1}'), []);
  const good = entry('b', '2027-01-10');
  const mixed = [good, entry('x', '2027-02-31'), { id: 'y' }, null, { ...good, id: 'z', temel: 500 }, entry('a', '2027-01-02')];
  assert.deepEqual(parseLog(JSON.stringify(mixed)).map((e) => e.id), ['a', 'b']);
});

test('course comparison uses the last two exams that have course nets', () => {
  assert.equal(courseChanges([entry('a', '2027-01-01', { anatomi: 8 })]), null);
  const result = courseChanges([
    entry('a', '2027-01-01', { anatomi: 8, patoloji: 9 }),
    entry('b', '2027-01-08', { anatomi: 6, patoloji: 12 }),
    entry('c', '2027-01-15'),
  ])!;
  assert.deepEqual([result.before.id, result.after.id], ['a', 'b']);
  assert.deepEqual(result.rows.map((r) => [r.id, r.change]), [['anatomi', -2], ['patoloji', 3]]);
});
