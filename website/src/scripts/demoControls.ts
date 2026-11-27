import { dialogMotion } from '../lib/dialogMotion';

export type DemoGrade = 'again' | 'hard' | 'good' | 'easy';
export interface DemoDeckChoice { id: string; title: string; depth?: number; parentId?: string | null; counts?: string }
export interface DemoCardChoice { id: string; deckId: string; title: string }
interface Adapter {
  decks: () => DemoDeckChoice[];
  selectedDeck: () => string;
  selectDeck: (id: string) => void;
  cards: () => DemoCardChoice[];
  selectCard: (id: string) => void;
  addCard: (deckId: string, front: string, back: string) => void;
  createDeck: (name: string) => string;
}

/** Browser-only sandbox. Never writes to the visitor's app collection or localStorage. */
export function setupDemoControls(root: HTMLElement, adapter: Adapter) {
  const dialog = root.querySelector<HTMLDialogElement>('[data-demo-dialog]')!;
  const heading = dialog.querySelector<HTMLElement>('[data-demo-dialog-title]')!;
  const body = dialog.querySelector<HTMLElement>('[data-demo-dialog-body]')!;
  const motion = dialogMotion(dialog);
  const viewport = root.querySelector<HTMLElement>('.demo-viewport');
  // Native modal focus/keyboard behavior, visually contained in the simulated device.
  function fitDialog() {
    if (!viewport) return;
    const rect = viewport.getBoundingClientRect();
    const gap = 8;
    const top = Math.max(gap, rect.top + gap);
    const bottom = Math.min(window.innerHeight - gap, rect.bottom - gap);
    dialog.style.setProperty('--demo-dialog-left', `${rect.left + gap}px`);
    dialog.style.setProperty('--demo-dialog-top', `${top}px`);
    dialog.style.setProperty('--demo-dialog-width', `${rect.width - gap * 2}px`);
    dialog.style.setProperty('--demo-dialog-height', `${Math.max(0, bottom - top)}px`);
  }
  if (viewport) {
    dialog.classList.add('demo-screen-dialog');
    new ResizeObserver(() => { if (dialog.open) fitDialog(); }).observe(viewport);
    window.addEventListener('resize', () => { if (dialog.open) fitDialog(); });
    window.addEventListener('scroll', () => { if (dialog.open) fitDialog(); }, { passive: true });
  }
  const answers: DemoGrade[] = [];
  const labels = { again: 'Tekrar', hard: 'Zor', good: 'İyi', easy: 'Kolay' };
  let opener: HTMLElement | null = null;
  let trigger: HTMLElement | null = null;
  let timerStarted: number | null = null;
  let elapsed = 0;
  let timerPaint: number | undefined;
  let fontSize = 100;
  let showExtra = true;
  const collapsed = new Set<string>();

  function el<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') {
    const node = document.createElement(tag);
    node.textContent = text;
    node.className = className;
    return node;
  }
  function button(text: string, action: () => void, className = 'demo-tool-button') {
    const node = el('button', text, className);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }
  function field(label: string, input: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement) {
    const wrap = el('label', '', 'demo-tool-field');
    wrap.append(el('span', label), input);
    return wrap;
  }
  function open(title: string) {
    window.clearInterval(timerPaint);
    heading.textContent = title;
    body.replaceChildren();
    if (!dialog.open) {
      opener = trigger ?? document.activeElement as HTMLElement | null;
      trigger = null;
      // Bring the device into view only after an explicit user action.
      if (viewport) {
        const rect = viewport.getBoundingClientRect();
        if (rect.top < 0 || rect.bottom > window.innerHeight) viewport.scrollIntoView({ block: 'center', behavior: 'instant' });
        fitDialog();
      }
      motion.open();
      fitDialog();
    }
  }
  dialog.querySelector('[data-demo-dialog-close]')?.addEventListener('click', () => motion.close());
  dialog.addEventListener('close', () => {
    window.clearInterval(timerPaint);
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  });
  // Modal keystrokes belong to the modal, never the reviewer behind it.
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Escape') { event.preventDefault(); motion.close(); }
  });

  function picker() {
    open('Deste seç');
    const search = el('input');
    search.type = 'search';
    search.placeholder = 'Deste ara';
    search.setAttribute('aria-label', 'Deste ara');
    const tools = el('div', '', 'demo-picker-tools');
    tools.append(search, button('Yeni deste', createDeck));
    const list = el('div', '', 'demo-picker-list');
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', 'Desteler');
    body.append(tools, list);
    function render() {
      list.replaceChildren();
      const query = search.value.trim().toLocaleLowerCase('tr');
      const all = adapter.decks();
      const byId = new Map(all.map((deck) => [deck.id, deck]));
      for (const deck of all) {
        let parent = deck.parentId;
        let visible = true;
        while (parent) {
          if (collapsed.has(parent)) visible = false;
          parent = byId.get(parent)?.parentId;
        }
        const path: string[] = [deck.title];
        parent = deck.parentId;
        while (parent) { const item = byId.get(parent); if (!item) break; path.unshift(item.title); parent = item.parentId; }
        if (query ? !path.join(' ').toLocaleLowerCase('tr').includes(query) : !visible) continue;
        const row = el('div', '', 'demo-picker-row');
        row.style.paddingInlineStart = `${Math.min(deck.depth ?? 0, 4) * 16}px`;
        const hasChildren = all.some((item) => item.parentId === deck.id);
        if (hasChildren && !query) {
          const toggle = button('', () => { collapsed.has(deck.id) ? collapsed.delete(deck.id) : collapsed.add(deck.id); render(); });
          const glyph = root.querySelector('[data-demo-scope] svg')?.cloneNode(true);
          if (glyph) toggle.append(glyph);
          toggle.className = 'demo-picker-toggle';
          toggle.setAttribute('aria-label', `${deck.title} alt destelerini aç veya kapat`);
          toggle.setAttribute('aria-expanded', String(!collapsed.has(deck.id)));
          row.append(toggle);
        } else row.append(el('span', '', 'demo-picker-spacer'));
        const selected = adapter.selectedDeck() === deck.id;
        const select = button('', () => { adapter.selectDeck(deck.id); motion.close(); });
        select.className = 'demo-picker-option';
        select.setAttribute('aria-pressed', String(selected));
        const copy = el('span');
        copy.append(el('span', deck.title));
        if (deck.counts) copy.append(el('small', deck.counts));
        select.append(copy);
        if (selected) {
          const mark = el('span', '', 'demo-picker-selected');
          const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          icon.setAttribute('viewBox', '0 0 24 24'); icon.setAttribute('width', '20'); icon.setAttribute('height', '20'); icon.setAttribute('aria-hidden', 'true');
          const path = document.createElementNS(icon.namespaceURI, 'path');
          path.setAttribute('d', 'm5 12 4 4L19 6'); path.setAttribute('fill', 'none'); path.setAttribute('stroke', 'currentColor'); path.setAttribute('stroke-width', '2');
          icon.append(path); mark.append(icon); select.append(mark);
        }
        row.append(select); list.append(row);
      }
      if (!list.children.length) list.append(el('p', 'Eşleşen deste bulunamadı.', 'demo-tool-muted'));
    }
    search.addEventListener('input', render);
    render();
    search.focus({ preventScroll: true });
  }
  function createDeck() {
    open('Yeni deste');
    const form = el('form');
    const input = el('input'); input.required = true; input.maxLength = 80; input.placeholder = 'Örneğin: Kendi notlarım';
    const message = el('p', '', 'demo-tool-muted'); message.setAttribute('role', 'status');
    const submit = el('button', 'Deste oluştur', 'demo-tool-button demo-tool-primary'); submit.type = 'submit';
    form.append(field('Deste adı', input), message, submit);
    form.addEventListener('submit', (event) => {
      event.preventDefault(); const name = input.value.trim();
      if (!name) { input.setCustomValidity('Bir deste adı yaz.'); input.reportValidity(); return; }
      if (adapter.decks().some((deck) => deck.title.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr'))) {
        message.textContent = 'Bu adda bir deste var. Başka bir ad seç.'; return;
      }
      const id = adapter.createDeck(name); adapter.selectDeck(id); addCard(id);
    });
    input.addEventListener('input', () => input.setCustomValidity(''));
    body.append(form, button('Deste seçimine dön', picker)); input.focus({ preventScroll: true });
  }
  function cards() {
    open('Kartlarım');
    const search = el('input'); search.type = 'search'; search.placeholder = 'Kartlarda ara'; search.setAttribute('aria-label', 'Kartlarda ara');
    const count = el('p', '', 'demo-tool-muted'); count.setAttribute('role', 'status');
    const list = el('div', '', 'demo-card-list');
    function render() {
      list.replaceChildren();
      const query = search.value.trim().toLocaleLowerCase('tr');
      const filtered = adapter.cards().filter((card) => card.title.toLocaleLowerCase('tr').includes(query));
      count.textContent = `${filtered.length} kart · Bir kart seçerek çalışmaya geç.`;
      for (const card of filtered) {
        const item = button('', () => { adapter.selectCard(card.id); motion.close(); }, 'demo-card-option');
        item.append(el('small', adapter.decks().find((deck) => deck.id === card.deckId)?.title ?? ''), el('span', card.title));
        list.append(item);
      }
      if (!filtered.length) list.append(el('p', 'Eşleşen kart bulunamadı.', 'demo-tool-muted'));
    }
    search.addEventListener('input', render); body.append(search, count, list); render(); search.focus({ preventScroll: true });
  }
  const time = () => elapsed + (timerStarted === null ? 0 : performance.now() - timerStarted);
  function formatTime(ms: number) {
    const seconds = Math.floor(ms / 1000);
    return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map((n) => String(n).padStart(2, '0')).join(':');
  }
  function timer() {
    open('Kronometre');
    const display = el('p', '', 'demo-timer'); display.setAttribute('aria-label', 'Geçen çalışma süresi');
    const status = el('p', '', 'demo-tool-muted'); status.setAttribute('role', 'status');
    const toggle = button('', () => {
      if (timerStarted === null) timerStarted = performance.now();
      else { elapsed = time(); timerStarted = null; }
      paint();
    }, 'demo-tool-button demo-tool-primary');
    function paint() {
      display.textContent = formatTime(time());
      toggle.textContent = timerStarted === null ? (elapsed ? 'Devam et' : 'Başlat') : 'Duraklat';
      const text = timerStarted === null ? 'Hazır · Süreyi sen yönet.' : 'Çalışıyor · Pencereyi kapatıp kart çalışabilirsin.';
      if (status.textContent !== text) status.textContent = text;
    }
    const actions = el('div', '', 'demo-tool-actions');
    actions.append(toggle, button('Sıfırla', () => { elapsed = 0; timerStarted = null; paint(); }));
    body.append(display, status, actions); paint(); timerPaint = window.setInterval(paint, 250);
  }
  function addCard(selected = adapter.selectedDeck()) {
    open('Kart ekle');
    const form = el('form');
    const deck = el('select'); deck.setAttribute('aria-label', 'Kartın destesi');
    for (const item of adapter.decks()) { const option = el('option', item.title); option.value = item.id; deck.append(option); }
    deck.value = selected;
    const front = el('textarea'); front.required = true; front.maxLength = 2000; front.rows = 3; front.placeholder = 'Hatırlamak istediğin soruyu yaz.';
    const back = el('textarea'); back.required = true; back.maxLength = 4000; back.rows = 3; back.placeholder = 'Cevabı yaz.';
    const status = el('p', '', 'demo-tool-muted'); status.setAttribute('role', 'status');
    const submit = el('button', 'Kaydet ve dene', 'demo-tool-button demo-tool-primary'); submit.type = 'submit';
    form.append(field('Deste', deck), field('Ön yüz', front), field('Arka yüz', back), status, submit);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      for (const input of [front, back]) { input.setCustomValidity(input.value.trim() ? '' : 'Bu alanı doldur.'); }
      if (!form.reportValidity()) return;
      adapter.addCard(deck.value, front.value.trim(), back.value.trim()); motion.close();
    });
    for (const input of [front, back]) input.addEventListener('input', () => input.setCustomValidity(''));
    body.append(form); front.focus({ preventScroll: true });
  }
  function stats() {
    open('İstatistik');
    const summary = el('div', '', 'demo-stats-summary');
    summary.append(el('strong', String(answers.length)), el('span', 'Bu denemede değerlendirme'), el('small', `Kronometre: ${formatTime(time())}`));
    body.append(summary);
    for (const grade of Object.keys(labels) as DemoGrade[]) {
      const count = answers.filter((answer) => answer === grade).length;
      const row = el('div', '', 'demo-stat-row'); row.dataset.grade = grade;
      const label = el('div'); label.append(el('span', labels[grade]), el('strong', String(count)));
      const track = el('div', '', 'demo-stat-track'); const fill = el('span'); fill.style.width = `${answers.length ? count / answers.length * 100 : 0}%`;
      track.append(fill); row.append(label, track); body.append(row);
    }
    body.append(el('p', 'Yalnızca bu sayfadaki denemenin sonuçlarıdır. Gerçek uygulamadaki çalışma geçmişine eklenmez.', 'demo-tool-muted'));
  }
  function settings() {
    open('Ayarlar');
    const size = el('input'); size.type = 'range'; size.min = '85'; size.max = '140'; size.step = '5'; size.value = String(fontSize);
    const output = el('output', `%${fontSize}`);
    size.setAttribute('aria-label', 'Kart yazı boyutu');
    size.addEventListener('input', () => { fontSize = Number(size.value); output.value = `%${fontSize}`; root.style.setProperty('--demo-card-scale', String(fontSize / 100)); });
    const extra = el('input'); extra.type = 'checkbox'; extra.checked = showExtra;
    extra.addEventListener('change', () => { showExtra = extra.checked; root.dataset.demoHideExtra = String(!showExtra); });
    const preview = el('p', 'Kart metni bu boyutta görünür.', 'demo-settings-preview');
    body.append(field('Kart yazı boyutu', size), output, preview, field('Cevap açılınca ek bilgiyi göster', extra), el('p', 'Bu ayarlar yalnızca deneme ekranına uygulanır.', 'demo-tool-muted'));
  }
  const actions = { cards, timer, add: () => addCard(), stats, settings };
  root.querySelectorAll<HTMLButtonElement>('[data-demo-tool]').forEach((control) => {
    control.disabled = false;
    control.addEventListener('click', () => { trigger = control; actions[control.dataset.demoTool as keyof typeof actions]?.(); });
  });
  root.querySelector<HTMLButtonElement>('[data-demo-scope]')?.addEventListener('click', (event) => { trigger = event.currentTarget as HTMLElement; picker(); });
  return {
    recordGrade: (grade: DemoGrade) => answers.push(grade),
    undoGrade: () => answers.pop(),
    reset: () => { answers.length = 0; },
  };
}
