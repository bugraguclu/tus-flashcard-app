import { formatNumber, formatSigned } from '../lib/branchTable';
import type { ScorePair } from '../lib/tusScore';

/** Rows kept on each side of the visitor's score while the list is folded. */
const NEAR = 5;
/** A fold this small is not worth a button. */
const FEW = 3;
type End = 'up' | 'down';

export function initBranchLadder(root: HTMLElement) {
  const $ = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
  const body = $<HTMLElement>('[data-ladder-body]');
  const me = $<HTMLElement>('[data-ladder-me]');
  const summary = $<HTMLElement>('[data-ladder-summary]');
  const more = { up: $<HTMLButtonElement>('[data-ladder-more="up"]'), down: $<HTMLButtonElement>('[data-ladder-more="down"]') };
  const types = [...root.querySelectorAll<HTMLButtonElement>('[data-ladder-type]')];
  const rows = [...body.querySelectorAll<HTMLElement>('[data-ladder-row]')].map((tr) => ({
    tr,
    gap: tr.querySelector<HTMLElement>('[data-ladder-gap]')!,
    min: Number(tr.dataset.min),
  }));
  let type: 'k' | 't' = 'k';
  const open: Record<End, boolean> = { up: false, down: false };
  let scores: ScorePair | null = null;

  function render() {
    if (!scores) return;
    // The page shows one decimal, so the comparison is made on the number the visitor sees.
    const score = Math.round(scores[type] * 10) / 10;
    const text = formatNumber(score, 1);
    const name = type === 'k' ? 'Klinik' : 'Temel';
    const at = rows.findIndex((r) => r.min <= score);
    const split = at < 0 ? rows.length : at;
    const first = split - NEAR > FEW ? split - NEAR : 0;
    const last = rows.length - split - NEAR > FEW ? split + NEAR : rows.length;
    rows.forEach(({ tr, gap, min }, i) => {
      gap.textContent = formatSigned(score - min, 1);
      gap.dataset.reach = String(min <= score);
      tr.hidden = (!open.up && i < first) || (!open.down && i >= last);
    });
    body.insertBefore(me, rows[split]?.tr ?? null);
    me.querySelector('[data-ladder-me-label]')!.textContent = `Tahmini ${name} puanın`;
    me.querySelector('[data-ladder-me-score]')!.textContent = text;

    const strong = document.createElement('strong');
    strong.className = 'text-ink';
    strong.textContent = `${text} ${name} puanı`;
    const reached = rows.length - split;
    const rest = score < 45
      ? ', 45 barajının altındadır; bu puanla tercih yapılamamaktadır.'
      : reached === 0
        ? `, 2026/2 yerleştirmesindeki ${rows.length} dalın tamamında taban puanın altındadır.`
        : reached === rows.length
          ? `, 2026/2 yerleştirmesindeki ${rows.length} dalın tamamının taban puanını geçmektedir.`
          : `, 2026/2 yerleştirmesindeki ${rows.length} dalın ${reached} tanesinin taban puanını geçmektedir.`;
    summary.replaceChildren(strong, rest);

    const far = { up: first, down: rows.length - last };
    for (const end of ['up', 'down'] as const) {
      more[end].hidden = far[end] === 0;
      more[end].textContent = open[end] ? 'Daralt' : `Genişlet: ${end === 'up' ? 'daha yüksek' : 'daha düşük'} puanlı ${far[end]} dal`;
      more[end].setAttribute('aria-expanded', String(open[end]));
    }
  }

  function toggle(end: End) {
    const button = more[end];
    const hidden = rows.filter(({ tr }) => tr.hidden);
    const before = button.getBoundingClientRect().top;
    const page = document.documentElement;
    const at = window.scrollY;
    // Without this the browser keeps what stands under the list in view and carries the reader down with it.
    page.style.overflowAnchor = 'none';
    open[end] = !open[end];
    render();
    if (open[end]) {
      // New rows appear under the finger's place; nothing already read moves up or away.
      for (const { tr } of hidden) {
        if (tr.hidden) continue;
        tr.classList.add('is-new');
        tr.addEventListener('animationend', () => tr.classList.remove('is-new'), { once: true });
      }
      window.scrollTo({ top: at, behavior: 'instant' });
    } else {
      // Folding takes rows away above the lower button: keep that button where it was pressed.
      window.scrollBy({ top: button.getBoundingClientRect().top - before, behavior: 'instant' });
    }
    requestAnimationFrame(() => requestAnimationFrame(() => page.style.removeProperty('overflow-anchor')));
  }

  more.up.addEventListener('click', () => toggle('up'));
  more.down.addEventListener('click', () => toggle('down'));
  types.forEach((button) => button.addEventListener('click', () => {
    type = button.dataset.ladderType === 't' ? 't' : 'k';
    types.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
    render();
  }));

  return (next: ScorePair) => {
    scores = next;
    render();
  };
}
