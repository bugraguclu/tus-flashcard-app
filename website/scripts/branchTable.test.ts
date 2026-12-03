import assert from 'node:assert/strict';
import test from 'node:test';
import {
  activeRangeCount,
  compareRows,
  describeRange,
  FILTER_MENUS,
  inRange,
  parseNumber,
  rangeFromParam,
  rangeToParam,
  rowMatches,
  scoreReach,
  searchGroups,
  toCsv,
  type TableRow,
} from '../src/lib/branchTable.ts';

const row = (over: Partial<TableRow>): TableRow => ({
  idx: 0,
  period: '2026/2',
  branch: 'Göz Hastalıkları',
  search: 'goz hastaliklari goz oftalmoloji 2026/2',
  programs: 40,
  quota: 120,
  placed: 120,
  empty: 0,
  fill: 100,
  min: 70.12345,
  max: 76.5,
  delta: 1.2,
  ...over,
});

test('search folds Turkish letters and treats commas as "or"', () => {
  assert.deepEqual(searchGroups('KBB, Göz Hast.'), [['kbb'], ['goz', 'hast']]);
  assert.deepEqual(searchGroups('  ,  '), []);
  const r = row({});
  assert.ok(rowMatches(r, searchGroups('kbb, göz'), {}));
  assert.ok(!rowMatches(r, searchGroups('kbb göz'), {}));
  assert.ok(rowMatches(r, searchGroups('oftalmoloji'), {}));
});

test('number fields read Turkish decimals and ignore anything else', () => {
  assert.equal(parseNumber('65,5'), 65.5);
  assert.equal(parseNumber(' -1,2 '), -1.2);
  assert.equal(parseNumber('−3'), -3);
  assert.equal(parseNumber(''), null);
  assert.equal(parseNumber('abc'), null);
});

test('en az / en çok keep the edges and allow one open end', () => {
  assert.ok(inRange(70.12345, { from: 70.12, to: null }), 'a limit equal to the shown value keeps the row');
  assert.ok(inRange(70.12345, { from: null, to: 70.12 }));
  assert.ok(!inRange(70.12345, { from: 70.2, to: null }));
  assert.ok(inRange(5, { from: 10, to: 1 }), 'reversed limits still mean the range between them');
  assert.ok(!inRange(null, { from: 0, to: null }), 'a row with no value fails an active filter');
  assert.ok(inRange(null, undefined));
});

test('filters on several columns all have to pass', () => {
  const r = row({});
  assert.ok(rowMatches(r, [], { min: { from: 70, to: null }, quota: { from: null, to: 150 } }));
  assert.ok(!rowMatches(r, [], { min: { from: 70, to: null }, quota: { from: null, to: 100 } }));
  assert.ok(!rowMatches(row({ delta: null }), [], { delta: { from: -5, to: null } }));
  assert.equal(activeRangeCount({ min: { from: 1, to: null }, max: { from: null, to: null } }), 1);
});

test('filters round-trip through the address', () => {
  assert.equal(rangeToParam({ from: 60.5, to: null }), '60,5~');
  assert.deepEqual(rangeFromParam('60,5~'), { from: 60.5, to: null });
  assert.deepEqual(rangeFromParam('~-1'), { from: null, to: -1 });
});

test('the reader score is compared with the lowest and highest placement', () => {
  const r = row({});
  assert.equal(scoreReach(r, 80), 'all');
  assert.equal(scoreReach(r, 72), 'some');
  assert.equal(scoreReach(r, 60), 'none');
});

test('sorting puts missing changes last in both directions', () => {
  const rows = [row({ idx: 0, delta: null }), row({ idx: 1, delta: -2 }), row({ idx: 2, delta: 3 })];
  const order = (dir: 'asc' | 'desc') => [...rows].sort((a, b) => compareRows(a, b, 'delta', dir, null)).map((r) => r.idx);
  assert.deepEqual(order('asc'), [1, 2, 0]);
  assert.deepEqual(order('desc'), [2, 1, 0]);
});

test('CSV opens in Turkish Excel and keeps every decimal', () => {
  const csv = toCsv([row({ branch: 'Plastik; Estetik' })], 71);
  assert.ok(csv.startsWith('﻿Uzmanlık dalı;Dönem;'));
  const line = csv.split('\r\n')[1];
  assert.equal(line, '"Plastik; Estetik";2026/2;70,12345;76,5;1,2;120;120;0;100;40;0,87655');
});

test('menu presets are valid ranges and custom ranges read naturally', () => {
  for (const m of FILTER_MENUS) {
    for (const [value] of m.presets) {
      const r = rangeFromParam(value);
      assert.ok(r.from !== null || r.to !== null, `${m.key} ${value}`);
    }
  }
  assert.ok(inRange(100.3, rangeFromParam('100~')), 'tied placements above %100 still count as full');
  assert.ok(!inRange(0, rangeFromParam('0,01~')), 'an unchanged score is neither up nor down');
  assert.equal(describeRange({ from: 65, to: 70 }), '65–70');
  assert.equal(describeRange({ from: 62.5, to: null }), '62,5 ve üstü');
  assert.equal(describeRange({ from: null, to: 100 }, '%'), '%100 ve altı');
});
