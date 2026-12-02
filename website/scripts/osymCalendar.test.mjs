import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calendarText, parseTusCalendar, planUpdate, rangeLabel, withKnownExams } from './osymCalendar.mjs';

// A hand-written slice in the shape of ÖSYM's calendar page (card view), not a copy of it.
const row = (period, kind, dates) => `<div class="kart"><span>TUS</span> <span>T&#x131;pta Uzmanl&#x131;k E&#x11F;itimi Giri&#x15F; S&#x131;nav&#x131;</span>
  <b>${period}</b> <i>${kind} Tarihi:</i> ${dates}</div>`;
const page = [
  row('2027-TUS 1. Dönem', 'Başvuru', '02.02.2027 10.02.2027'),
  row('2027-TUS 1. Dönem', 'Geç Başvuru', '17.02.2027 10:00 17.02.2027 23:59'),
  row('2027-TUS 1. Dönem', 'Sınav', '27.03.2027'),
  row('2027-TUS 1. Dönem', 'Sonuç', '22.04.2027'),
  '<div>TUS Tıpta Uzmanlık Eğitimi Giriş Sınavı 2027-TUS 1.Dönem Yerleştirme Tercih Tarihleri: 07.05.2027 11:00 14.05.2027 23:59</div>',
  row('2027-TUS 2. Dönem', 'Başvuru', '05.07.2027 13.07.2027'),
  row('2027-TUS 2. Dönem', 'Sınav', '22.08.2027'),
  row('2027-TUS 2. Dönem', 'Sonuç', '16.09.2027'),
].join('\n');
const site = [
  { id: '2027-1', name: '2027-TUS 1. Dönem', shortName: 'Mart 2027 TUS', examDate: '2027-03-27', examDateLabel: '27 Mart 2027',
    applicationLabel: '2–10 Şubat 2027', resultDate: '2027-04-22', resultLabel: '22 Nisan 2027', preferenceWindowDays: 35 },
  { id: '2027-2', name: '2027-TUS 2. Dönem', shortName: 'Ağustos 2027 TUS', examDate: '2027-08-22', examDateLabel: '22 Ağustos 2027',
    applicationLabel: '5–13 Temmuz 2027', resultDate: '2027-09-16', resultLabel: '16 Eylül 2027', preferenceWindowDays: 35 },
];

test('reads application, exam and result dates; skips late application and placement rows', () => {
  assert.deepEqual(parseTusCalendar(calendarText(page))[0], {
    name: '2027-TUS 1. Dönem', year: 2027, period: 1,
    applyStart: '2027-02-02', applyEnd: '2027-02-10', examDate: '2027-03-27', resultDate: '2027-04-22',
  });
});

test('an unchanged calendar reports nothing', () => {
  assert.deepEqual(planUpdate(site, parseTusCalendar(calendarText(page))).changes, []);
});

test('a moved exam is updated and a newly published period is appended', () => {
  const moved = page.replace('22.08.2027', '05.09.2027')
    + row('2028-TUS 1. Dönem', 'Başvuru', '28.01.2028 05.02.2028') + row('2028-TUS 1. Dönem', 'Sınav', '19.03.2028');
  const { exams, changes } = planUpdate(site, parseTusCalendar(calendarText(moved)));
  assert.equal(exams[1].examDate, '2027-09-05');
  assert.equal(exams[1].shortName, 'Eylül 2027 TUS');
  assert.equal(exams[2].name, '2028-TUS 1. Dönem');
  assert.equal(exams[2].applicationLabel, '28 Ocak–5 Şubat 2028');
  assert.equal(exams[2].resultLabel, 'ÖSYM henüz açıklamadı');
  assert.equal(changes.length, 3);
});

test('a period ÖSYM has named but not dated is not added', () => {
  const named = page + row('2028-TUS 1. Dönem', 'Başvuru', '28.01.2028 05.02.2028');
  assert.equal(planUpdate(site, parseTusCalendar(calendarText(named))).exams.length, 2);
});

test('range labels', () => {
  assert.equal(rangeLabel('2027-02-02', '2027-02-10'), '2–10 Şubat 2027');
  assert.equal(rangeLabel('2026-01-28', '2026-02-05'), '28 Ocak–5 Şubat 2026');
  assert.equal(rangeLabel('2027-12-28', '2028-01-05'), '28 Aralık 2027–5 Ocak 2028');
});

test('the app list is rewritten in place', () => {
  const source = "x\nexport const KNOWN_TUS_EXAMS: readonly TusExamDate[] = [\n    { ymd: '2027-03-27', name: '2027-TUS 1. Dönem' },\n];\ny";
  assert.equal(withKnownExams(source, site),
    "x\nexport const KNOWN_TUS_EXAMS: readonly TusExamDate[] = [\n    { ymd: '2027-03-27', name: '2027-TUS 1. Dönem' },\n    { ymd: '2027-08-22', name: '2027-TUS 2. Dönem' },\n];\ny");
});
