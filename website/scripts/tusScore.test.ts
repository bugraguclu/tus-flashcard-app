import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateScores, gapToTarget, rawScoreForTarget, scoreAfterPenalty, sessionNet, totalNetForTarget } from '../src/lib/tusScore.ts';

test('ÖSYM net arithmetic preserves negative nets and rejects invalid sessions', () => {
  assert.equal(sessionNet(65, 20), 60);
  assert.equal(sessionNet(0, 100), -25);
  assert.equal(sessionNet(100, 0), 100);
  for (const [correct, wrong] of [[80, 21], [-1, 0], [1.5, 0], [NaN, 0], [0, Infinity]]) {
    assert.equal(sessionNet(correct, wrong), null);
  }
});

test('5% applies to a supplied score, and inverse respects the official 85 ceiling', () => {
  assert.equal(scoreAfterPenalty(65, true), 61.75);
  assert.equal(scoreAfterPenalty(65, false), 65);
  assert.equal(rawScoreForTarget(65, false), 65);
  assert.ok(Math.abs(rawScoreForTarget(65, true)! - 68.42105263157895) < 1e-12);
  assert.equal(rawScoreForTarget(81, true), null);
  assert.equal(rawScoreForTarget(0, true), 0);
  assert.equal(scoreAfterPenalty(86, true), null);
});

test('the estimate weighs the two tests as the guide does', () => {
  const { k, t } = estimateScores(60, 63.5);
  assert.equal(k.toFixed(1), '63.3');
  assert.equal(t.toFixed(1), '62.9');
  assert.equal(estimateScores(0, 0).k, 28.5);
  assert.equal(estimateScores(100, 100).k, 84.5);
});

test('the extra nets reported for a target do reach it, and one net fewer does not', () => {
  for (const penalty of [false, true]) {
    for (const target of [50, 59.72, 66.19, 72]) {
      const [temel, klinik] = [30, 32];
      const factor = penalty ? 0.95 : 1;
      const gap = gapToTarget(estimateScores(temel, klinik).k, target, penalty);
      assert.equal(gap.kind, 'short');
      if (gap.kind !== 'short') continue;
      const withKlinik = (extra: number) => estimateScores(temel, klinik + extra).k * factor;
      const withTemel = (extra: number) => estimateScores(temel + extra, klinik).k * factor;
      assert.ok(withKlinik(gap.klinikNet) >= target - 1e-9);
      assert.ok(withKlinik(gap.klinikNet - 1) < target);
      assert.ok(withTemel(gap.temelNet) >= target - 1e-9);
      assert.ok(withTemel(gap.temelNet - 1) < target);
    }
  }
  assert.equal(gapToTarget(70, 65, false).kind, 'reached');
  assert.equal(gapToTarget(70, 82, true).kind, 'impossible');
});

test('the total net for a target counts the 5% cut', () => {
  assert.equal(totalNetForTarget(65, false), 130);
  assert.equal(totalNetForTarget(65, true), 143);
  assert.equal(totalNetForTarget(45, false), 59);
  assert.equal(totalNetForTarget(85, false), null);
});
