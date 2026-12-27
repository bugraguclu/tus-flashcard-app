import { daysUntil, followingTusPeriods, millisecondsUntilTurkeyMidnight, readRememberedDays, shownExamSlots } from '../lib/examCountdown';

const STORAGE_PREFIX = 'tusankim:exam-countdown:last-seen:v1:';
const HOLD_MS = 1000;
const DESCENT_MS = 550;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

type Counter = {
  item: HTMLElement;
  output: HTMLElement | null;
  accessible: HTMLElement | null;
  date: string;
  remember: boolean;
  current: number;
  previous: number | null;
  inView: boolean;
  completed: boolean;
  hold: number;
  frame: number;
};

function readPrevious(date: string): number | null {
  try {
    return readRememberedDays(date, localStorage.getItem(STORAGE_PREFIX + date));
  } catch {
    return null; // Private/blocked storage must not prevent the live count.
  }
}

// An undated period's slot, as ExamCountdown.astro renders it.
function undatedSlot(name: string): HTMLLIElement {
  const item = document.createElement('li');
  item.dataset.examUndated = '';
  item.hidden = true;
  const title = Object.assign(document.createElement('h3'), { className: 'display', textContent: name });
  const dash = Object.assign(document.createElement('p'), { className: 'plan-count-days display', textContent: '–' });
  dash.setAttribute('aria-hidden', 'true');
  const note = Object.assign(document.createElement('p'), { className: 'plan-count-date', textContent: 'ÖSYM tarihi henüz açıklamadı' });
  item.append(title, dash, note);
  return item;
}

// Add the undated periods the page did not render, so any of them can take a place later.
for (const list of document.querySelectorAll<HTMLElement>('[data-exam-group] [data-exam-after]')) {
  const limit = Number(list.closest<HTMLElement>('[data-exam-group]')!.dataset.examLimit) || 0;
  const names = followingTusPeriods(list.dataset.examAfter!, limit);
  for (const name of names.slice(list.querySelectorAll('[data-exam-undated]').length)) list.append(undatedSlot(name));
}

// A group shows at most `data-exam-limit` slots (the "next" strip one, otherwise all still ahead);
// periods without a date yet (`data-exam-undated`) fill the places the dated exams leave.
const groups = [...document.querySelectorAll<HTMLElement>('[data-exam-group]')].map(group => ({
  element: group,
  limit: group.dataset.examGroup === 'next' ? 1 : Number(group.dataset.examLimit) || Infinity,
  slots: [...group.querySelectorAll<HTMLElement>('[data-exam-date], [data-exam-undated]')],
  counters: [...group.querySelectorAll<HTMLElement>('[data-exam-date]')].map((item): Counter => {
    const date = item.dataset.examDate!;
    const remember = group.hasAttribute('data-exam-remember');
    return { item, date, remember, output: item.querySelector('[data-exam-days]'),
      accessible: item.querySelector('[data-exam-current]'), current: NaN,
      previous: remember ? readPrevious(date) : null, inView: false, completed: false, hold: 0, frame: 0 };
  }),
}));
const remembered = groups.flatMap(group => group.counters).filter(counter => counter.remember);

function cancelReplay(counter: Counter): void {
  window.clearTimeout(counter.hold);
  window.cancelAnimationFrame(counter.frame);
  counter.hold = counter.frame = 0;
}

function display(counter: Counter, days: number): void {
  if (counter.output) counter.output.textContent = String(days);
}

function rememberCurrent(counter: Counter): void {
  if (!counter.inView || document.hidden || counter.item.hidden) return;
  counter.previous = counter.current;
  try {
    localStorage.setItem(STORAGE_PREFIX + counter.date, JSON.stringify({ days: counter.current, seenAt: Date.now() }));
  } catch { /* The current count still works without persistence. */ }
}

function finish(counter: Counter): void {
  cancelReplay(counter);
  display(counter, counter.current);
  counter.completed = true;
  rememberCurrent(counter);
}

function replay(counter: Counter): void {
  if (!counter.inView || document.hidden || counter.item.hidden || counter.hold || counter.frame) return;
  if (counter.completed || reducedMotion.matches || counter.previous === null || counter.previous <= counter.current) {
    finish(counter);
    return;
  }
  const start = counter.previous;
  display(counter, start);
  counter.hold = window.setTimeout(() => {
    counter.hold = 0;
    const began = performance.now();
    const tick = (time: number): void => {
      if (!counter.inView || document.hidden || counter.item.hidden) { cancelReplay(counter); return; }
      const progress = Math.min(Math.max((time - began) / DESCENT_MS, 0), 1);
      // A bounded duration skips intermediate integers after a long absence.
      const value = Math.max(counter.current, Math.round(counter.current + (start - counter.current) * (1 - progress) ** 3));
      if (value === counter.current) finish(counter);
      else {
        display(counter, value);
        counter.frame = window.requestAnimationFrame(tick);
      }
    };
    counter.frame = window.requestAnimationFrame(tick);
  }, HOLD_MS);
}

let midnightTimer = 0;
function refresh(): void {
  const now = new Date();
  for (const { element, limit, slots, counters } of groups) {
    const shown = shownExamSlots(slots.map(slot => slot.dataset.examDate ?? null), limit, now);
    slots.forEach((slot, index) => { slot.hidden = !shown[index]; });
    const ahead = counters.filter(counter => daysUntil(counter.date, now) >= 0).length;
    for (const counter of counters) {
      const current = Math.max(daysUntil(counter.date, now), 0);
      if (counter.accessible) counter.accessible.textContent = String(current);
      if (counter.current !== current) {
        const wasCompleted = counter.completed;
        counter.current = current;
        cancelReplay(counter);
        if (!counter.remember) display(counter, current);
        else {
          const canReplay = !reducedMotion.matches && counter.previous !== null && counter.previous > current;
          // Midnight changes are immediate for a learner already watching the live value.
          counter.completed = !canReplay || (wasCompleted && counter.inView && !document.hidden);
          display(counter, counter.completed ? current : counter.previous!);
          replay(counter);
        }
      }
      if (counter.item.hidden) cancelReplay(counter);
    }
    const fallback = element.querySelector<HTMLElement>('[data-exam-fallback]');
    if (fallback) fallback.hidden = ahead > 0;
    if (element.hasAttribute('data-exam-hide-empty')) element.hidden = ahead === 0;
  }
  window.clearTimeout(midnightTimer);
  if (!document.hidden) midnightTimer = window.setTimeout(refresh, millisecondsUntilTurkeyMidnight());
}

refresh();
if ('IntersectionObserver' in window) {
  const byOutput = new Map(remembered.filter(counter => counter.output).map(counter => [counter.output!, counter]));
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const counter = byOutput.get(entry.target as HTMLElement)!;
      counter.inView = entry.isIntersecting && entry.intersectionRatio >= .6;
      if (counter.inView) replay(counter);
      else if (!counter.completed) {
        cancelReplay(counter);
        display(counter, counter.previous ?? counter.current);
      }
    }
  }, { threshold: .6, rootMargin: '0px 0px -8% 0px' });
  for (const output of byOutput.keys()) observer.observe(output);
} else {
  // Older engines get the correct current value without a decorative replay.
  for (const counter of remembered) { counter.completed = true; display(counter, counter.current); }
}

function resume(): void {
  refresh();
  for (const counter of remembered) replay(counter);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    window.clearTimeout(midnightTimer);
    for (const counter of remembered) cancelReplay(counter);
  } else resume();
});
window.addEventListener('pageshow', resume);
window.addEventListener('focus', resume);
window.addEventListener('pagehide', () => {
  window.clearTimeout(midnightTimer);
  for (const counter of remembered) cancelReplay(counter);
});
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) for (const counter of remembered) finish(counter);
});
