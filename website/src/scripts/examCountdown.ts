import { daysUntil } from '../lib/examCountdown';

// The page is built once and read for months: recount the days in the reader's browser.
// A group marked "next" shows only the nearest exam; any other group shows every exam still ahead.
for (const group of document.querySelectorAll<HTMLElement>('[data-exam-group]')) {
  const onlyNext = group.dataset.examGroup === 'next';
  let ahead = 0;
  for (const item of group.querySelectorAll<HTMLElement>('[data-exam-date]')) {
    const days = daysUntil(item.dataset.examDate!);
    const daysEl = item.querySelector<HTMLElement>('[data-exam-days]');
    if (daysEl) daysEl.textContent = String(Math.max(days, 0));
    const show = days >= 0 && !(onlyNext && ahead > 0);
    item.hidden = !show;
    if (days >= 0) ahead += 1;
  }
  const fallback = group.querySelector<HTMLElement>('[data-exam-fallback]');
  if (fallback) fallback.hidden = ahead > 0;
  if (group.dataset.examHideEmpty !== undefined) group.hidden = ahead === 0;
}
