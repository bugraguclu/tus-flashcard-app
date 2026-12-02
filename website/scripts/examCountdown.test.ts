import assert from 'node:assert/strict';
import { test } from 'node:test';
import { daysUntil, examYearsLabel, followingTusPeriods, millisecondsUntilTurkeyMidnight, readRememberedDays, shownExamSlots } from '../src/lib/examCountdown.ts';

const EXAM = '2027-03-27';
const DAY_MS = 86_400_000;
const now = new Date('2026-12-06T12:00:00+03:00');
const seenAt = new Date('2026-12-03T12:00:00+03:00').getTime();
const memory = (days: unknown, timestamp: unknown = seenAt): string => JSON.stringify({ days, seenAt: timestamp });

test('remaining days change at Turkey midnight, down to the millisecond', () => {
  assert.equal(daysUntil(EXAM, new Date('2026-12-01T23:59:59.999+03:00')), 116);
  assert.equal(daysUntil(EXAM, new Date('2026-12-02T00:00:00.000+03:00')), 115);
});

test('the same instant has the same countdown regardless of its supplied timezone', () => {
  for (const instant of [
    '2026-12-01T23:59:59.999+03:00',
    '2026-12-01T20:59:59.999Z',
    '2026-12-01T12:59:59.999-08:00',
  ]) assert.equal(daysUntil(EXAM, new Date(instant)), 116, instant);
  for (const instant of [
    '2026-12-02T00:00:00+03:00',
    '2026-12-01T21:00:00Z',
    '2026-12-01T13:00:00-08:00',
  ]) assert.equal(daysUntil(EXAM, new Date(instant)), 115, instant);
});

test('the exam remains at zero all exam day and is past on the next Turkey day', () => {
  assert.equal(daysUntil(EXAM, new Date('2027-03-27T00:00:00+03:00')), 0);
  assert.equal(daysUntil(EXAM, new Date('2027-03-27T23:59:59.999+03:00')), 0);
  assert.equal(daysUntil(EXAM, new Date('2027-03-28T00:00:00+03:00')), -1);
  assert.equal(daysUntil(EXAM, new Date('2027-04-01T12:00:00+03:00')), -5);
});

test('midnight scheduling waits one millisecond before midnight and a whole day at midnight', () => {
  assert.equal(millisecondsUntilTurkeyMidnight(new Date('2026-12-01T23:59:59.999+03:00')), 1);
  assert.equal(millisecondsUntilTurkeyMidnight(new Date('2026-12-02T00:00:00+03:00')), DAY_MS);
  assert.equal(millisecondsUntilTurkeyMidnight(new Date('2026-12-02T12:00:00+03:00')), DAY_MS / 2);
  assert.equal(millisecondsUntilTurkeyMidnight(new Date('2026-12-01T00:00:00Z')), 21 * 60 * 60 * 1000);
});

test('midnight scheduling also crosses month and year boundaries in Turkey time', () => {
  assert.equal(millisecondsUntilTurkeyMidnight(new Date('2026-12-31T20:59:59.999Z')), 1);
  assert.equal(millisecondsUntilTurkeyMidnight(new Date('2026-12-31T21:00:00Z')), DAY_MS);
  assert.equal(millisecondsUntilTurkeyMidnight(new Date('2028-02-29T23:59:59.999+03:00')), 1);
});

test('remembered history returns the old 114 days while the real count is 111', () => {
  assert.equal(daysUntil(EXAM, now), 111);
  assert.equal(daysUntil(EXAM, new Date(seenAt)), 114);
  assert.equal(readRememberedDays(EXAM, memory(114), now), 114);
});

test('a valid visit earlier in the same Turkey day is retained', () => {
  const earlierToday = new Date('2026-12-06T00:00:00+03:00').getTime();
  assert.equal(readRememberedDays(EXAM, memory(111, earlierToday), now), 111);
  assert.equal(readRememberedDays(EXAM, memory(111, now.getTime()), now), 111);
});

test('missing, malformed and non-object stored history is ignored', () => {
  for (const raw of [null, '', '{', 'undefined', 'null', '[]', '114', 'true', '"114"', '{}']) {
    assert.equal(readRememberedDays(EXAM, raw, now), null, String(raw));
  }
});

test('stored days and timestamps must have the expected integer types and ranges', () => {
  const invalid = [
    memory('114'), memory(null), memory(true), memory(-1), memory(114.5),
    memory(114, String(seenAt)), memory(114, null), memory(114, true),
    memory(114, 0), memory(114, -1), memory(114, seenAt + 0.5),
    JSON.stringify({ days: 114 }), JSON.stringify({ seenAt }),
  ];
  for (const raw of invalid) assert.equal(readRememberedDays(EXAM, raw, now), null, raw);
});

test('future visits, inconsistent day counts and values below the current count are ignored', () => {
  assert.equal(readRememberedDays(EXAM, memory(111, now.getTime() + 1), now), null);
  assert.equal(readRememberedDays(EXAM, memory(113), now), null);
  assert.equal(readRememberedDays(EXAM, memory(115), now), null);
  assert.equal(readRememberedDays(EXAM, memory(110), now), null);
  // A stored value cannot be reused for a different or rescheduled exam date.
  assert.equal(readRememberedDays('2027-03-28', memory(114), now), null);
});

test('zero is a valid remembered value on and after the exam, while negative values are never stored', () => {
  const examDay = new Date('2027-03-27T12:00:00+03:00');
  const followingDay = new Date('2027-03-28T12:00:00+03:00');
  assert.equal(readRememberedDays(EXAM, memory(0, examDay.getTime()), examDay), 0);
  assert.equal(readRememberedDays(EXAM, memory(0, examDay.getTime()), followingDay), 0);
  assert.equal(readRememberedDays(EXAM, memory(0, followingDay.getTime()), followingDay), 0);
  assert.equal(readRememberedDays(EXAM, memory(-1, followingDay.getTime()), followingDay), null);
});

test('two slots: the right exam moves left once the left one passes, an undated period fills the right', () => {
  const slots = ['2027-03-27', '2027-08-22', null, null];
  assert.deepEqual(shownExamSlots(slots, 2, new Date('2026-12-06T12:00:00+03:00')), [true, true, false, false]);
  assert.deepEqual(shownExamSlots(slots, 2, new Date('2027-03-27T23:59:59+03:00')), [true, true, false, false]);
  assert.deepEqual(shownExamSlots(slots, 2, new Date('2027-03-28T00:00:00+03:00')), [false, true, true, false]);
  assert.deepEqual(shownExamSlots(slots, 2, new Date('2027-08-23T00:00:00+03:00')), [false, false, true, true]);
});

test('one slot shows only the nearest dated exam and nothing once all have passed', () => {
  const slots = ['2027-03-27', '2027-08-22'];
  assert.deepEqual(shownExamSlots(slots, 1, new Date('2026-12-06T12:00:00+03:00')), [true, false]);
  assert.deepEqual(shownExamSlots(slots, 1, new Date('2027-09-01T12:00:00+03:00')), [false, false]);
});

test('the periods after the last dated one alternate 1. and 2. Dönem across years', () => {
  assert.deepEqual(followingTusPeriods('2027-TUS 2. Dönem', 2), ['2028-TUS 1. Dönem', '2028-TUS 2. Dönem']);
  assert.deepEqual(followingTusPeriods('2028-TUS 1.Dönem', 1), ['2028-TUS 2. Dönem']);
  assert.throws(() => followingTusPeriods('TUS', 1));
});

test('calendar heading years follow the listed exams', () => {
  assert.equal(examYearsLabel(['2027-03-27', '2027-08-22']), '2027');
  assert.equal(examYearsLabel(['2027-08-22', '2028-03-19']), '2027–2028');
  assert.equal(examYearsLabel([]), '');
});
