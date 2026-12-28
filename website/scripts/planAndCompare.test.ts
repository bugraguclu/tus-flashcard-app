import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The planner's modules import each other without an extension, as the bundler expects.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('.') && context.parentURL && !/\.\w+$/.test(specifier)) {
      const url = new URL(`${specifier}.ts`, context.parentURL);
      if (existsSync(fileURLToPath(url))) return { url: url.href, shortCircuit: true };
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (!url.endsWith('.json')) return next(url, context);
    return { format: 'module', source: `export default ${readFileSync(fileURLToPath(url), 'utf8')}`, shortCircuit: true };
  },
});
const { DEFAULT_PLANNER_INPUT, runPlanner } = await import('../src/lib/studyPlanner.ts');
const { cardPlanLink, restorePlan, serializePlan } = await import('../src/lib/plannerLinks.ts');
const { AXIS, axisPercent, branchesFromParam, branchesToParam, compareSentence } = await import('../src/lib/branchCompare.ts');
const { OSYM_BRANCH_PLACEMENTS } = await import('../src/data/osymPlacement.ts');

const { formatTrDayRange } = await import('../src/lib/studyPlannerTypes.ts');

const DAY = 86_400_000;
const today = Date.UTC(2026, 11, 26);

test('the plan link carries what the app reads, with course ids shortened', () => {
  const all = new URL(cardPlanLink('https://ornek.test/uygulama/', runPlanner({ ...DEFAULT_PLANNER_INPUT, days: 91, newPerDay: 97 })));
  assert.equal(all.pathname, '/uygulama/card-plan');
  assert.deepEqual(Object.fromEntries(all.searchParams), { gun: '91', hiz: '97', hafta: '7', hedef: '90', kapsam: 'all' });
  const custom = new URL(cardPlanLink('https://ornek.test/uygulama/', runPlanner({ ...DEFAULT_PLANNER_INPUT, scope: 'custom', selectedCourseIds: ['bka-anatomi', 'bka-fhe'] })));
  assert.equal(custom.searchParams.get('dersler'), 'anatomi,fhe');
});

test('in "time" mode the link carries the pace the planner found, not the slider', () => {
  const result = runPlanner({ ...DEFAULT_PLANNER_INPUT, mode: 'time', maxMinutes: 60 });
  assert.equal(new URL(cardPlanLink('https://ornek.test/', result)).searchParams.get('hiz'), String(result.activePace));
});

test('a saved plan comes back with the days that are left now', () => {
  const input = { ...DEFAULT_PLANNER_INPUT, days: 91, newPerDay: 70, studyDaysPerWeek: 6 as const };
  const raw = serializePlan(input, today);
  const later = restorePlan(raw, today + 10 * DAY, DEFAULT_PLANNER_INPUT);
  assert.equal(later?.days, 81);
  assert.equal(later?.newPerDay, 70);
  assert.equal(later?.studyDaysPerWeek, 6);
  assert.equal(restorePlan(raw, today + 70 * DAY, DEFAULT_PLANNER_INPUT), null, 'too close to the exam');
});

test('damaged storage never becomes a plan', () => {
  for (const raw of [null, '', '{', '[]', 'null', '{"sinav":"2027-02-31","ayar":"gun=5"}', '{"sinav":"2027-03-27","ayar":""}']) {
    assert.equal(restorePlan(raw, today, DEFAULT_PLANNER_INPUT), null);
  }
});

test('every placement score fits the shared axis', () => {
  for (const r of OSYM_BRANCH_PLACEMENTS) assert.ok(r.minScore >= AXIS.from && r.maxScore <= AXIS.to, r.id);
  assert.equal(axisPercent(45), 0);
  assert.equal(axisPercent(65), 50);
  assert.equal(axisPercent(99), 100);
});

test('compared branches round-trip through the address', () => {
  const names = [...new Set(OSYM_BRANCH_PLACEMENTS.map((r) => r.branch))];
  assert.equal(new Set(names.map((n) => branchesToParam([n]))).size, names.length, 'slugs are unique');
  const picked = names.slice(0, 7);
  assert.deepEqual(branchesFromParam(branchesToParam(picked), names), picked);
  assert.deepEqual(branchesFromParam('yok,<script>', names), []);
  assert.equal(branchesFromParam(null, names), null);
  assert.deepEqual(branchesFromParam(branchesToParam(names), names), names, 'every branch can be compared at once');
});

test('the sentence under a branch states direction and distance', () => {
  const row = (period: string, min: number) => ({ branch: 'X', period, min, max: 80, quota: 1, empty: 0 });
  assert.equal(
    compareSentence([row('2026/2', 60.5), row('2025/2', 58)], 60),
    'En küçük puan 2025/2–2026/2 arasında 2,50 puan yükselmiştir. Girilen puan, 2026/2 en küçük puanının 0,50 puan altındadır.',
  );
  assert.equal(compareSentence([row('2026/1', 60)], null), '');
});

test('a course range in the calendar names the year only when it is not this one', () => {
  // Unbroken spaces: a narrow column may break the range after its dash only.
  assert.equal(formatTrDayRange(today, 1, 1), '26\u00a0Aralık');
  assert.equal(formatTrDayRange(today, 1, 8), '26\u00a0Aralık\u00a0– 2\u00a0Ocak\u00a02027');
});
