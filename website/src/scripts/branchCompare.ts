import {
  axisPercent,
  branchesFromParam,
  branchesToParam,
  branchSlug,
  COMPARE_LIMIT,
  compareSentence,
  type PlacementRow,
} from '../lib/branchCompare';
import { formatNumber, parseNumber } from '../lib/branchTable';

const PARAM = 'dallar';

/** The compare block reads its rows from the score table and shares that table's score field. */
export function initBranchCompare(root: HTMLElement) {
  const $ = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
  const add = $<HTMLSelectElement>('[data-cmp-add]');
  const score = $<HTMLInputElement>('[data-cmp-score]');
  const tableScore = document.querySelector<HTMLInputElement>('#st-score');
  const list = $<HTMLElement>('[data-cmp-list]');
  const live = $<HTMLElement>('[data-cmp-live]');

  // Newest period first, whatever order the table is sorted in.
  const byBranch = new Map<string, PlacementRow[]>();
  for (const { dataset: d } of document.querySelectorAll<HTMLElement>('[data-st-row]')) {
    const row = { branch: d.branch!, period: d.period!, min: Number(d.min), max: Number(d.max), quota: Number(d.quota), empty: Number(d.empty) };
    byBranch.set(row.branch, [...(byBranch.get(row.branch) ?? []), row]);
  }
  for (const rows of byBranch.values()) rows.sort((a, b) => b.period.localeCompare(a.period));
  const names = [...byBranch.keys()];
  const periods = [...new Set([...byBranch.values()].flat().map((r) => r.period))].sort((a, b) => b.localeCompare(a));

  const params = new URLSearchParams(window.location.search);
  let picked = branchesFromParam(params.get(PARAM), names) ?? branchesFromParam(root.dataset.examples ?? '', names) ?? [];

  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  function readScore(): number | null {
    const n = parseNumber(score.value);
    const valid = n !== null && n >= 0 && n <= 100;
    score.setAttribute('aria-invalid', String(score.value.trim() !== '' && !valid));
    return valid ? n : null;
  }

  function periodRow(period: string, r: PlacementRow | undefined, myScore: number | null): HTMLTableRowElement {
    const tr = el('tr');
    const head = el('th', '', period);
    head.scope = 'row';
    if (!r) {
      tr.append(head, el('td'), el('td', 'cmp-dim', 'Kayıt yok'));
      return tr;
    }
    const track = el('span', 'cmp-track');
    const bar = el('span', 'cmp-bar');
    bar.style.left = `${axisPercent(r.min)}%`;
    bar.style.width = `${axisPercent(r.max) - axisPercent(r.min)}%`;
    track.append(bar);
    if (myScore !== null) {
      const mark = el('span', 'cmp-score');
      mark.style.left = `${axisPercent(myScore)}%`;
      track.append(mark);
    }
    const chart = el('td');
    chart.setAttribute('aria-hidden', 'true');
    chart.append(track);
    tr.append(
      head,
      chart,
      el('td', '', `${formatNumber(r.min, 2)}–${formatNumber(r.max, 2)}`),
      el('td', 'cmp-quota', `${formatNumber(r.quota, 0)} kadro`),
      el('td', 'cmp-wide cmp-dim', r.empty > 0 ? `${formatNumber(r.empty, 0)} boş` : 'Doldu'),
    );
    return tr;
  }

  function branchBlock(branch: string, myScore: number | null): HTMLElement {
    const rows = byBranch.get(branch)!;
    const block = el('div', 'cmp-branch');
    const head = el('div', 'cmp-branch-head');
    const remove = el('button', 'cmp-remove', 'Çıkar');
    remove.type = 'button';
    remove.setAttribute('aria-label', `${branch} dalını karşılaştırmadan çıkar`);
    remove.addEventListener('click', () => {
      picked = picked.filter((b) => b !== branch);
      render(`${branch} çıkarıldı.`);
      add.focus();
    });
    head.append(el('h3', '', branch), remove);
    const table = el('table', 'cmp-table');
    table.append(el('caption', 'sr-only', `${branch}: dönemlere göre en küçük ve en büyük puan, kontenjan ve boş kadro`));
    const body = el('tbody');
    body.append(...periods.map((p) => periodRow(p, rows.find((r) => r.period === p), myScore)));
    table.append(body);
    block.append(head, table, el('p', 'cmp-note', compareSentence(rows, myScore)));
    return block;
  }

  function render(announce = '') {
    const myScore = readScore();
    list.replaceChildren(...picked.map((b) => branchBlock(b, myScore)));
    const full = picked.length >= COMPARE_LIMIT;
    add.disabled = full;
    $<HTMLElement>('[data-cmp-full]').hidden = !full;
    $<HTMLElement>('[data-cmp-mark-note]').hidden = myScore === null || picked.length === 0;
    $<HTMLElement>('[data-cmp-empty]').hidden = picked.length > 0;
    $<HTMLElement>('[data-cmp-axis]').hidden = picked.length === 0;
    for (const option of add.options) option.disabled = picked.some((b) => branchSlug(b) === option.value);
    if (announce) live.textContent = announce;
  }

  // Written only after a choice: opening the page leaves its address clean.
  function writeUrl() {
    const url = new URL(window.location.href);
    url.searchParams.set(PARAM, branchesToParam(picked));
    url.hash = root.id; // a shared link opens at the comparison
    history.replaceState(history.state, '', url);
  }

  add.addEventListener('change', () => {
    const branch = names.find((n) => branchSlug(n) === add.value);
    add.value = '';
    if (!branch || picked.includes(branch) || picked.length >= COMPARE_LIMIT) return;
    picked = [...picked, branch];
    render(`${branch} eklendi.`);
    writeUrl();
  });
  list.addEventListener('click', (e) => {
    if ((e.target as Element).closest('.cmp-remove')) writeUrl();
  });
  score.addEventListener('input', () => {
    if (tableScore && tableScore.value !== score.value) {
      tableScore.value = score.value;
      tableScore.dispatchEvent(new Event('input', { bubbles: true }));
    }
    render();
  });
  tableScore?.addEventListener('input', () => {
    if (score.value === tableScore.value) return;
    score.value = tableScore.value;
    render();
  });

  score.value = tableScore?.value || params.get('puanim') || '';
  root.hidden = false;
  document.querySelectorAll<HTMLElement>('[data-compare-link]').forEach((a) => (a.hidden = false));
  render();
}
