import test from 'node:test';
import assert from 'node:assert/strict';
import { sessionNet, scoreAfterPenalty, rawScoreForTarget } from '../src/lib/tusScore.ts';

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
