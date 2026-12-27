import {
  activeRangeCount,
  compareRows,
  describeRange,
  FILTER_COLUMNS,
  FILTER_MENUS,
  formatNumber,
  parseNumber,
  rangeFromParam,
  rangeToParam,
  rowMatches,
  SORT_OPTIONS,
  scoreReach,
  searchGroups,
  toCsv,
  type Range,
  type Ranges,
  type SortDir,
  type SortKey,
  type TableRow,
} from '../lib/branchTable';

// The table's state lives in the address (?ara=…&donem=…&kucuk=60~70&sirala=…&puanim=…), so a filtered
// view can be shared or bookmarked. Updates use replaceState: filtering is not navigation.
const SORT_KEYS: SortKey[] = ['branch', 'period', 'min', 'max', 'delta', 'quota', 'placed', 'empty', 'fill', 'programs', 'gap'];
const SORT_NAMES: Record<SortKey, string> = {
  branch: 'uzmanlık dalına',
  period: 'döneme',
  min: 'en küçük puana',
  max: 'en büyük puana',
  delta: 'puan değişimine',
  quota: 'kontenjana',
  placed: 'yerleşene',
  empty: 'boş kadroya',
  fill: 'doluluğa',
  programs: 'program sayısına',
  gap: 'puan farkına',
};

export function initBranchScoreTable(root: HTMLElement) {
  if (root.dataset.ready) return;
  root.dataset.ready = '1';

  const $ = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
  const tools = $<HTMLElement>('[data-st-tools]');
  const search = $<HTMLInputElement>('#st-search');
  const scoreInput = $<HTMLInputElement>('#st-score');
  const periodRadios = [...root.querySelectorAll<HTMLInputElement>('input[name="st-period"]')];
  const sortRadios = [...root.querySelectorAll<HTMLInputElement>('input[name="st-sort"]')];
  const drops = [...root.querySelectorAll<HTMLElement>('[data-st-drop]')].map((el) => ({
    el,
    btn: el.querySelector<HTMLButtonElement>('[data-st-drop-btn]')!,
    label: el.querySelector<HTMLElement>('[data-st-drop-label]')!,
    menu: el.querySelector<HTMLElement>('[data-st-menu]')!,
  }));
  const dropOf = (key: string) => drops.find((d) => d.el.dataset.stDrop === key)!;
  const countEl = $<HTMLElement>('[data-st-count]');
  const live = $<HTMLElement>('[data-st-live]');
  const resetBtn = $<HTMLButtonElement>('[data-st-reset]');
  const csvBtn = $<HTMLButtonElement>('[data-st-csv]');
  const reachWrap = $<HTMLElement>('[data-st-reach-wrap]');
  const reachOnly = $<HTMLInputElement>('[data-st-reach-only]');
  const body = $<HTMLElement>('[data-st-body]');
  const emptyNote = $<HTMLElement>('[data-st-empty]');
  const heads = [...root.querySelectorAll<HTMLTableCellElement>('[data-st-head]')];
  const gapHead = $<HTMLTableCellElement>('[data-st-head="gap"]');
  const paramOf = (key: string) => FILTER_COLUMNS.find((c) => c.key === key)!.param;
  const menus = FILTER_MENUS.map((m) => {
    const drop = dropOf(m.key);
    return {
      m,
      drop,
      radios: [...drop.menu.querySelectorAll<HTMLInputElement>(`input[name="st-${m.key}"]`)],
      from: drop.menu.querySelector<HTMLInputElement>('[data-st-from]')!,
      to: drop.menu.querySelector<HTMLInputElement>('[data-st-to]')!,
    };
  });
  const chosen = (radios: HTMLInputElement[]) => radios.find((r) => r.checked)?.value ?? '';

  const num = (v: string | undefined) => Number(v);
  const items = [...body.querySelectorAll<HTMLTableRowElement>('[data-st-row]')].map((tr) => {
    const d = tr.dataset;
    const row: TableRow = {
      idx: num(d.idx),
      period: d.period!,
      branch: d.branch!,
      search: d.search!,
      programs: num(d.programs),
      quota: num(d.quota),
      placed: num(d.placed),
      empty: num(d.empty),
      fill: num(d.fill),
      min: num(d.min),
      max: num(d.max),
      delta: d.delta === '' ? null : num(d.delta),
    };
    return { tr, row, gap: tr.querySelector<HTMLTableCellElement>('[data-st-gap]')! };
  });

  let period = 'all';
  let sortKey: SortKey | null = null;
  let sortDir: SortDir = 'desc';
  let myScore: number | null = null;
  let visibleRows: TableRow[] = items.map((i) => i.row);
  let liveTimer = 0;

  function announce(text: string, delay = 600) {
    window.clearTimeout(liveTimer);
    liveTimer = window.setTimeout(() => {
      live.textContent = text;
    }, delay);
  }

  // A preset is read from its value ("60~65"); "Özel aralık" from its two fields. A field that holds
  // text but no number is marked, never silently ignored.
  function readRanges(): Ranges {
    const ranges: Ranges = {};
    for (const x of menus) {
      const v = chosen(x.radios);
      let range: Range | null = null;
      if (v === 'custom') {
        range = { from: parseNumber(x.from.value), to: parseNumber(x.to.value) };
        x.from.setAttribute('aria-invalid', String(x.from.value.trim() !== '' && range.from === null));
        x.to.setAttribute('aria-invalid', String(x.to.value.trim() !== '' && range.to === null));
      } else if (v) range = rangeFromParam(v);
      if (range && (range.from !== null || range.to !== null)) ranges[x.m.key] = range;
      const text = v === 'custom' ? (range ? describeRange(range, x.m.unit) : '') : x.m.presets.find(([pv]) => pv === v)?.[1] ?? '';
      x.drop.label.textContent = text ? `${x.m.label}: ${text}` : x.m.label;
      x.drop.btn.toggleAttribute('data-active', Boolean(text));
    }
    return ranges;
  }

  function renderGapCells() {
    const show = myScore !== null;
    gapHead.hidden = !show;
    reachWrap.hidden = !show;
    if (!show && sortKey === 'gap') sortKey = null;
    for (const { row, gap } of items) {
      gap.hidden = !show;
      if (!show) continue;
      const reach = scoreReach(row, myScore!);
      const diff = myScore! - row.min;
      gap.className = `st-td text-right whitespace-nowrap ${reach === 'none' ? 'text-inkMuted' : 'text-teal font-semibold'}`;
      gap.textContent =
        reach === 'all'
          ? 'Hepsine yeterli'
          : reach === 'some'
            ? `Bazılarına yeterli (+${formatNumber(diff, 2)})`
            : `${formatNumber(-diff, 2)} puan eksik`;
    }
  }

  // Each choice shows how many rows it would leave with every other filter kept, like a shop's
  // filter list; a choice that would leave nothing stays readable but greyed.
  function renderCounts(groups: string[][], ranges: Ranges, onlyReach: boolean) {
    const base = (row: TableRow, skipPeriod: boolean, rs: Ranges) =>
      (skipPeriod || period === 'all' || row.period === period) &&
      rowMatches(row, groups, rs) &&
      (!onlyReach || myScore! >= row.min);
    const countWhere = (test: (row: TableRow) => boolean) => items.reduce((n, i) => n + (test(i.row) ? 1 : 0), 0);
    for (const r of periodRadios) {
      const n = countWhere((row) => base(row, true, ranges) && (r.value === 'all' || row.period === r.value));
      setCount(r, n);
    }
    for (const x of menus) {
      const others: Ranges = { ...ranges };
      delete others[x.m.key];
      for (const r of x.radios) {
        if (r.value === 'custom') continue;
        const own = r.value ? { ...others, [x.m.key]: rangeFromParam(r.value) } : others;
        setCount(r, countWhere((row) => base(row, false, own)));
      }
    }
  }
  function setCount(radio: HTMLInputElement, n: number) {
    const el = radio.closest('label')?.querySelector<HTMLElement>('[data-st-n]');
    if (el) el.textContent = String(n);
    radio.closest('label')?.toggleAttribute('data-none', n === 0 && !radio.checked);
  }

  function writeUrl(ranges: Ranges) {
    const url = new URL(window.location.href);
    const set = (k: string, v: string | null) => (v ? url.searchParams.set(k, v) : url.searchParams.delete(k));
    set('ara', search.value.trim() || null);
    set('donem', period === 'all' ? null : period);
    for (const x of menus) {
      const r = ranges[x.m.key];
      set(paramOf(x.m.key), r ? rangeToParam(r) : null);
    }
    set('sirala', sortKey ? `${sortKey}-${sortDir}` : null);
    set('puanim', myScore === null ? null : String(myScore).replace('.', ','));
    set('yeten', myScore !== null && reachOnly.checked ? '1' : null);
    if (url.href !== window.location.href) history.replaceState(history.state, '', url);
  }

  function update(opts: { announceSort?: boolean } = {}) {
    const groups = searchGroups(search.value);
    const ranges = readRanges();
    const onlyReach = myScore !== null && reachOnly.checked;

    const sorted = [...items].sort((a, b) => compareRows(a.row, b.row, sortKey, sortDir, myScore));
    const frag = document.createDocumentFragment();
    visibleRows = [];
    for (const item of sorted) {
      const show =
        (period === 'all' || item.row.period === period) &&
        rowMatches(item.row, groups, ranges) &&
        (!onlyReach || myScore! >= item.row.min);
      item.tr.hidden = !show;
      if (show) visibleRows.push(item.row);
      frag.append(item.tr);
    }
    emptyNote.hidden = visibleRows.length > 0;
    body.append(frag);
    renderCounts(groups, ranges, onlyReach);

    for (const th of heads) {
      if (th.dataset.stHead === sortKey) th.setAttribute('aria-sort', sortDir === 'asc' ? 'ascending' : 'descending');
      else th.removeAttribute('aria-sort');
    }

    const active = activeRangeCount(ranges);
    const periodDrop = dropOf('period');
    periodDrop.label.textContent = period === 'all' ? 'Dönem' : `Dönem: ${period}`;
    periodDrop.btn.toggleAttribute('data-active', period !== 'all');
    const sortValue = sortKey ? `${sortKey}-${sortDir}` : '';
    for (const r of sortRadios) r.checked = r.value === sortValue;
    const sortDrop = dropOf('sort');
    const headLabel = () => root.querySelector(`[data-st-sort="${sortKey}"] span`)?.textContent ?? '';
    const sortLabel = SORT_OPTIONS.find(([v]) => v === sortValue)?.[1] ?? `${headLabel()} (${sortDir === 'asc' ? 'artan' : 'azalan'})`;
    sortDrop.label.textContent = sortKey ? `Sırala: ${sortLabel}` : 'Sırala';
    sortDrop.btn.toggleAttribute('data-active', Boolean(sortKey));

    countEl.replaceChildren();
    const strong = document.createElement('strong');
    strong.className = 'text-ink';
    strong.textContent = String(visibleRows.length);
    countEl.append(strong, visibleRows.length !== items.length ? ` / ${items.length} kayıt gösteriliyor` : ' kayıt');
    resetBtn.hidden = !(search.value.trim() || period !== 'all' || sortKey || myScore !== null || active);
    csvBtn.disabled = visibleRows.length === 0;

    writeUrl(ranges);
    const sortText = sortKey ? ` ${SORT_NAMES[sortKey]} göre ${sortDir === 'asc' ? 'artan' : 'azalan'} sıralı.` : '';
    announce(`${visibleRows.length} kayıt gösteriliyor.${opts.announceSort ? sortText : ''}`, opts.announceSort ? 0 : 600);
  }

  function setPeriod(p: string) {
    period = periodRadios.some((r) => r.value === p) ? p : 'all';
    for (const r of periodRadios) r.checked = r.value === period;
  }

  function setScore(raw: string) {
    const n = parseNumber(raw);
    myScore = n !== null && n >= 0 && n <= 100 ? n : null;
    scoreInput.setAttribute('aria-invalid', String(raw.trim() !== '' && myScore === null));
    renderGapCells();
  }

  // Menus: one open at a time; outside click, Escape or leaving with Tab closes it.
  let openDrop: (typeof drops)[number] | null = null;
  function closeDrop(focusButton = false) {
    if (!openDrop) return;
    const d = openDrop;
    openDrop = null;
    d.menu.hidden = true;
    d.menu.classList.remove('st-menu-flip', 'st-menu-start');
    d.btn.setAttribute('aria-expanded', 'false');
    if (focusButton) d.btn.focus();
  }
  function openMenu(d: (typeof drops)[number]) {
    closeDrop();
    openDrop = d;
    d.menu.hidden = false;
    d.btn.setAttribute('aria-expanded', 'true');
    // Its full width: the box itself is still at 95%, growing in from the corner it hangs from.
    const rect = d.menu.getBoundingClientRect();
    const width = d.menu.offsetWidth;
    if (d.menu.classList.contains('st-menu-end')) {
      if (rect.right - width < 8) d.menu.classList.add('st-menu-start');
    } else if (rect.left + width > window.innerWidth - 8) d.menu.classList.add('st-menu-flip');
    (d.menu.querySelector<HTMLInputElement>('input:checked') ?? d.menu.querySelector<HTMLInputElement>('input'))?.focus();
  }
  for (const d of drops) {
    d.btn.addEventListener('click', () => (openDrop === d ? closeDrop() : openMenu(d)));
    d.el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && openDrop === d) {
        e.preventDefault();
        closeDrop(true);
      }
    });
    d.el.addEventListener('focusout', (e) => {
      if (openDrop === d && !d.el.contains(e.relatedTarget as Node | null)) closeDrop();
    });
  }
  document.addEventListener('pointerdown', (e) => {
    if (openDrop && !openDrop.el.contains(e.target as Node)) closeDrop();
  });
  // Picking a choice closes its menu (the radio covers its whole row, so a click anywhere on the row
  // lands on it, also on the choice already picked). Arrow keys only move the choice; Enter closes.
  let arrowMove = false;
  for (const d of drops) {
    d.menu.addEventListener('keydown', (e) => {
      const t = e.target as HTMLInputElement;
      if (e.key.startsWith('Arrow')) {
        arrowMove = true;
        window.setTimeout(() => (arrowMove = false));
      } else if (e.key === 'Enter' && t.type === 'radio') {
        e.preventDefault();
        closeDrop(true);
      }
    });
    for (const r of d.menu.querySelectorAll<HTMLInputElement>('input[type="radio"]')) {
      r.addEventListener('click', () => {
        if (!arrowMove && r.value !== 'custom') closeDrop(true);
      });
    }
  }

  // Sorting: first click on a number sorts high to low, on a name A to Z; the next click reverses.
  for (const btn of root.querySelectorAll<HTMLButtonElement>('[data-st-sort]')) {
    btn.addEventListener('click', () => {
      const key = btn.dataset.stSort as SortKey;
      if (sortKey === key) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
      else {
        sortKey = key;
        sortDir = key === 'branch' ? 'asc' : 'desc';
      }
      update({ announceSort: true });
    });
  }

  for (const r of periodRadios) {
    r.addEventListener('change', () => {
      setPeriod(r.value);
      update();
    });
  }
  for (const r of sortRadios) {
    r.addEventListener('change', () => {
      const [k, d] = r.value.split('-');
      sortKey = (k as SortKey) || null;
      sortDir = d === 'asc' ? 'asc' : 'desc';
      update({ announceSort: true });
    });
  }
  for (const x of menus) {
    for (const r of x.radios) {
      r.addEventListener('change', () => {
        update();
        if (r.value === 'custom') x.from.focus();
      });
    }
    const typed = () => {
      const custom = x.radios.find((r) => r.value === 'custom')!;
      custom.checked = true;
      update();
    };
    x.from.addEventListener('input', typed);
    x.to.addEventListener('input', typed);
  }

  search.addEventListener('input', () => update());
  search.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && search.value) {
      e.preventDefault();
      search.value = '';
      update();
    }
  });
  scoreInput.addEventListener('input', () => {
    setScore(scoreInput.value);
    update();
  });
  reachOnly.addEventListener('change', () => update());

  resetBtn.addEventListener('click', () => {
    search.value = '';
    scoreInput.value = '';
    reachOnly.checked = false;
    for (const x of menus) {
      x.from.value = '';
      x.to.value = '';
      x.radios[0].checked = true;
    }
    setScore('');
    setPeriod('all');
    sortKey = null;
    update();
    search.focus();
  });

  csvBtn.addEventListener('click', () => {
    const blob = new Blob([toCsv(visibleRows, myScore)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `tus-taban-puanlari${period === 'all' ? '' : '-' + period.replace('/', '-')}.csv`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    announce(`${visibleRows.length} kayıt CSV dosyası olarak indirildi.`, 0);
  });

  // The table scrolls inside the page. A browser keeps one trackpad gesture on the element it began
  // on, so at the table's last row the page would stand still: what the table cannot take goes to
  // the page in the same movement, up and down.
  const scroller = $<HTMLElement>('.st-scroll');
  scroller.addEventListener('wheel', (event) => {
    if (!event.cancelable || event.ctrlKey || event.deltaMode !== 0 || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    event.preventDefault();
    const end = scroller.scrollHeight - scroller.clientHeight;
    const next = Math.min(end, Math.max(0, scroller.scrollTop + event.deltaY));
    const rest = scroller.scrollTop + event.deltaY - next;
    scroller.scrollTop = next;
    if (rest) window.scrollBy({ top: rest, behavior: 'instant' });
  }, { passive: false });

  // Restore a shared view.
  const params = new URLSearchParams(window.location.search);
  search.value = params.get('ara') ?? '';
  setPeriod(params.get('donem') ?? 'all');
  for (const x of menus) {
    const raw = params.get(paramOf(x.m.key));
    if (!raw) continue;
    const preset = x.radios.find((r) => r.value === raw && r.value !== 'custom' && r.value !== '');
    if (preset) {
      preset.checked = true;
      continue;
    }
    const r = rangeFromParam(raw);
    if (r.from === null && r.to === null) continue;
    const text = (n: number | null) => (n === null ? '' : String(n).replace('.', ','));
    x.from.value = text(r.from);
    x.to.value = text(r.to);
    x.radios.find((r) => r.value === 'custom')!.checked = true;
  }
  const [k, d] = (params.get('sirala') ?? '').split('-');
  if (SORT_KEYS.includes(k as SortKey) && (d === 'asc' || d === 'desc')) {
    sortKey = k as SortKey;
    sortDir = d;
  }
  scoreInput.value = params.get('puanim') ?? '';
  reachOnly.checked = params.get('yeten') === '1';
  setScore(scoreInput.value);
  tools.hidden = false;
  update();
  live.textContent = '';
}
