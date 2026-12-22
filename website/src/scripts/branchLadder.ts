import { formatNumber, formatSigned } from '../lib/branchTable';
import type { ScorePair } from '../lib/tusScore';

/** Rows kept on each side of the visitor's score while the list is folded. */
const NEAR = 6;

export function initBranchLadder(root: HTMLElement) {
  const $ = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
  const body = $<HTMLElement>('[data-ladder-body]');
  const me = $<HTMLElement>('[data-ladder-me]');
  const summary = $<HTMLElement>('[data-ladder-summary]');
  const more = $<HTMLButtonElement>('[data-ladder-more]');
  const link = $<HTMLAnchorElement>('[data-ladder-link]');
  const types = [...root.querySelectorAll<HTMLButtonElement>('[data-ladder-type]')];
  const rows = [...body.querySelectorAll<HTMLElement>('[data-ladder-row]')].map((tr) => ({
    tr,
    gap: tr.querySelector<HTMLElement>('[data-ladder-gap]')!,
    min: Number(tr.dataset.min),
  }));
  let type: 'k' | 't' = 'k';
  let open = false;
  let scores: ScorePair | null = null;

  function render() {
    if (!scores) return;
    // The page shows one decimal, so the comparison is made on the number the visitor sees.
    const score = Math.round(scores[type] * 10) / 10;
    const text = formatNumber(score, 1);
    const at = rows.findIndex((r) => r.min <= score);
    const split = at < 0 ? rows.length : at;
    rows.forEach(({ tr, gap, min }, i) => {
      gap.textContent = formatSigned(score - min, 1);
      gap.dataset.reach = String(min <= score);
      tr.hidden = !open && (i < split - NEAR || i >= split + NEAR);
    });
    body.insertBefore(me, rows[split]?.tr ?? null);
    me.querySelector('[data-ladder-me-label]')!.textContent = `Tahmini ${type === 'k' ? 'Klinik' : 'Temel'} puanı`;
    me.querySelector('[data-ladder-me-score]')!.textContent = text;

    const strong = document.createElement('strong');
    strong.className = 'text-ink';
    strong.textContent = `${text} puan`;
    const reached = rows.length - split;
    const rest = score < 45
      ? ', 45 barajının altındadır; bu puanla tercih yapılamamaktadır.'
      : reached === 0
        ? `, 2026/2’deki ${rows.length} dalın tamamında en küçük yerleştirme puanının altındadır.`
        : reached === rows.length
          ? `, 2026/2’deki ${rows.length} dalın tamamında en küçük yerleştirme puanının üstündedir.`
          : `, 2026/2’deki ${rows.length} dalın ${reached} tanesinde en küçük yerleştirme puanının üstündedir.`;
    summary.replaceChildren(strong, rest);
    link.href = `/tus-taban-puanlari-ve-kontenjan/?puanim=${encodeURIComponent(text)}`;
    more.textContent = open ? 'Yalnız yakın dalları göster' : `${rows.length} dalın tamamını göster`;
    more.setAttribute('aria-expanded', String(open));
  }

  more.hidden = false;
  more.addEventListener('click', () => {
    open = !open;
    render();
  });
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
