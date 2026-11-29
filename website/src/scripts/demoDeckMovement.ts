import { demoButton, demoElement } from './demoDeckViews';
import { projections, planDemoDeckMove, isDemoDescendant, type DemoDeckDestination } from './demoDeckMoveState';

type Item = { id: string; title: string; parent: string | null; locked: boolean; row: HTMLElement };
type Destination = DemoDeckDestination;
/** Page-local demo only: the app collection and visitor storage are never accessed. */
export function setupDemoDeckMovement(screen: HTMLElement) {
  const root = screen.closest<HTMLElement>('[data-demo-simulator], [data-live-demo]');
  const list = screen.querySelector<HTMLElement>('[data-demo-deck-rows]');
  const dialog = screen.querySelector<HTMLDialogElement>('[data-deck-movement-dialog]');
  if (!root || !list || !dialog || screen.dataset.movementReady) return;
  screen.dataset.movementReady = 'true';
  const items = new Map<string, Item>();
  const parents = new Map<string, string | null>();
  const projection = { parents, order: [] as string[] };
  projections.set(root, projection);
  let enabled = false;
  let opener: HTMLElement | null = null;
  let suppressClickUntil = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pointer: { id: number; x: number; y: number; item: Item; button: HTMLElement; active: boolean } | null = null;
  let preview: HTMLElement | null = null;
  let target: Destination | null = null;
  let frame = 0;
  let pointerY = 0;
  const title = (item: Item) => item.title;
  const descendants = (item: Item, ancestor: string) => isDemoDescendant([...items.values()], item.id, ancestor);
  function close() { dialog!.close(); }
  function show(heading: string, controls: HTMLElement[]) {
    if (!dialog!.open) opener = document.activeElement as HTMLElement | null;
    dialog!.replaceChildren();
    const header = demoElement('div', '', 'demo-dialog-header');
    const h = demoElement('h2', heading); h.id = `${root!.id || 'tablet'}-deck-movement-title`;
    dialog!.setAttribute('aria-labelledby', h.id);
    const closeButton = demoButton('', close, 'demo-icon-button'); closeButton.setAttribute('aria-label', 'Kapat');
    const icon = screen.querySelector<HTMLTemplateElement>('[data-deck-close-icon]')!;
    closeButton.append(icon.content.cloneNode(true));
    header.append(h, closeButton);
    const body = demoElement('div', '', 'demo-dialog-body'); body.append(...controls);
    dialog!.append(header, body);
    const viewport = root!.querySelector<HTMLElement>('.demo-viewport')!.getBoundingClientRect();
    dialog!.style.setProperty('--demo-dialog-left', `${viewport.left + 16}px`);
    dialog!.style.setProperty('--demo-dialog-top', `${Math.max(16, viewport.top + 32)}px`);
    dialog!.style.setProperty('--demo-dialog-width', `${viewport.width - 32}px`);
    dialog!.style.setProperty('--demo-dialog-height', `${Math.min(viewport.height - 64, 440)}px`);
    if (!dialog!.open) dialog!.showModal();
  }
  function settings() {
    const label = demoElement('label', '', 'demo-setting-row');
    label.append(demoElement('span', 'Destelerini taşımaya izin ver'));
    let draft = enabled;
    const input = demoElement('input'); input.type = 'checkbox'; input.checked = draft;
    input.setAttribute('role', 'switch'); input.setAttribute('aria-checked', String(enabled));
    input.addEventListener('change', () => { draft = input.checked; input.setAttribute('aria-checked', String(draft)); });
    label.append(input);
    show('Ayarlar · Genel', [label, demoElement('p', 'Deste adına basılı tutup sürükleyerek taşıyın. TUS Kartları desteleri taşınamaz.'), demoButton('Kaydet', () => { enabled = draft; close(); })]);
    input.focus();
  }
  function allow(item: Item) {
    if (item.locked) {
      show('Bu deste taşınamaz', [demoElement('p', 'TUS Kartları destelerini taşıyamazsınız.'), demoButton('Tamam', close)]);
      return false;
    }
    if (!enabled) {
      show('Destelerini taşıma kapalı', [demoElement('p', 'Destelerini taşımak için Ayarlar’dan deste taşımayı açabilirsin.'), demoButton('Ayara git', settings)]);
      return false;
    }
    return true;
  }
  function refresh() {
    const append = (parent: string | null, depth: number) => {
      for (const item of [...items.values()].filter((entry) => entry.parent === parent)) {
        item.row.dataset.parent = parent ?? ''; item.row.dataset.depth = String(depth);
        item.row.style.setProperty('--depth', String(depth));
        list!.append(item.row);
        if (!item.locked) {
          const hidden = parent ? items.get(parent)!.row.hidden || items.get(parent)!.row.dataset.folded === 'true' : false;
          if (item.row.hidden !== hidden) item.row.hidden = hidden;
          const hasChildren = [...items.values()].some((child) => child.parent === item.id);
          const toggle = item.row.querySelector<HTMLButtonElement>('[data-personal-toggle]');
          if (toggle) { toggle.hidden = !hasChildren; toggle.setAttribute('aria-expanded', String(item.row.dataset.folded !== 'true')); }
        }
        append(item.id, depth + 1);
      }
    };
    append(null, 0);
  }
  function move(item: Item, destination: Destination) {
    if (!allow(item)) return;
    const plan = planDemoDeckMove([...items.values()], item.id, destination);
    if (!plan) return;
    parents.set(item.id, destination.parent);
    items.clear(); plan.forEach((entry) => items.set(entry.id, entry));
    projection.order = plan.map((entry) => entry.id);
    if (destination.parent) items.get(destination.parent)!.row.dataset.folded = 'false';
    refresh();
  }
  function choose(item: Item) {
    if (!allow(item)) return;
    const choices = [demoButton('Ana seviye', () => { close(); move(item, { parent: null }); })];
    for (const parent of items.values()) {
      if (parent.locked || parent.id === item.id || descendants(parent, item.id)) continue;
      choices.push(demoButton(`${parent.title} altına taşı`, () => { close(); move(item, { parent: parent.id }); }));
      choices.push(demoButton(`${parent.title} üstüne yerleştir`, () => { close(); move(item, { parent: parent.parent, anchor: parent.id, placement: 'before' }); }));
      choices.push(demoButton(`${parent.title} altına yerleştir`, () => { close(); move(item, { parent: parent.parent, anchor: parent.id, placement: 'after' }); }));
    }
    show('Desteyi taşı', choices);
  }
  function scan() {
    // The home demo recreates only visible rows; never resurrect a collapsed branch's old DOM.
    for (const [id, item] of items) if (!list!.contains(item.row)) items.delete(id);
    if (pointer && !pointer.button.isConnected) cancel();
    for (const row of list!.querySelectorAll<HTMLElement>('[data-deck-row]')) {
      const id = row.dataset.deckRow!;
      if (items.get(id)?.row === row) continue;
      const item = { id, title: row.querySelector('.demo-deck-title')?.textContent ?? id,
        parent: row.dataset.parent || null, locked: !id.startsWith('personal-'), row };
      items.set(id, item);
      projection.order = [...items.keys()];
      const menu = demoButton('', () => show(item.title, [demoButton('Desteyi taşı', () => choose(item))]), 'demo-icon-button');
      menu.setAttribute('aria-label', `${item.title} deste menüsü`);
      menu.setAttribute('aria-haspopup', 'dialog');
      menu.append(screen.querySelector<HTMLTemplateElement>('[data-deck-menu-icon]')!.content.cloneNode(true));
      row.append(menu);
      if (!item.locked) {
        const toggle = demoButton('', () => { row.dataset.folded = String(row.dataset.folded !== 'true'); refresh(); }, 'demo-deck-toggle');
        toggle.dataset.personalToggle = ''; toggle.hidden = true;
        toggle.setAttribute('aria-label', `${item.title} alt destelerini aç veya kapat`);
        toggle.append(screen.querySelector<HTMLTemplateElement>('[data-deck-toggle-icon]')!.content.cloneNode(true)); row.prepend(toggle);
      }
    }
  }
  function cancel() {
    clearTimeout(timer); timer = undefined;
    if (frame) cancelAnimationFrame(frame); frame = 0;
    if (pointer?.active) suppressClickUntil = performance.now() + 500;
    preview?.remove(); preview = null;
    for (const item of items.values()) item.row.classList.remove('demo-deck-drag-source', 'demo-deck-drop-target');
    pointer = null; target = null;
  }
  function update(y: number) {
    if (!pointer?.active || !preview) return;
    pointerY = y; preview.style.top = `${y + 16}px`;
    target = null;
    for (const item of items.values()) {
      item.row.classList.remove('demo-deck-drop-target');
      const rect = item.row.getBoundingClientRect();
      if (item.row.hidden || y < rect.top || y > rect.bottom || item.locked || item.id === pointer.item.id || descendants(item, pointer.item.id)) continue;
      const edge = (y - rect.top) / rect.height;
      target = edge < .25 || edge > .75
        ? { parent: item.parent, anchor: item.id, placement: edge < .25 ? 'before' : 'after' }
        : { parent: item.id };
      item.row.classList.add('demo-deck-drop-target');
      preview.textContent = target.anchor ? `${item.title} ${target.placement === 'before' ? 'üstüne' : 'altına'} yerleşecek` : `${item.title} alt destesi olacak`;
    }
    const rect = list!.getBoundingClientRect();
    if (y < rect.top && pointer.item.parent) { target = { parent: null }; preview.textContent = 'Ana seviyeye taşınacak'; }
    if (!target) preview.textContent = `${title(pointer.item)} taşınıyor`;
  }
  function autoScroll() {
    if (!pointer?.active) return;
    const rect = list!.getBoundingClientRect();
    const delta = pointerY < rect.top + 40 ? -6 : pointerY > rect.bottom - 40 ? 6 : 0;
    if (delta) { list!.scrollTop += delta; update(pointerY); }
    frame = requestAnimationFrame(autoScroll);
  }
  screen.querySelector('[data-deck-movement-settings]')?.addEventListener('click', settings);
  list.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLElement>('[data-demo-study]');
    const item = items.get(button?.dataset.demoStudy ?? '');
    if (!item || !button) return;
    cancel(); pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, item, button, active: false };
    timer = setTimeout(() => {
      if (!pointer) return;
      suppressClickUntil = performance.now() + 1000;
      if (!allow(item)) { pointer = null; return; }
      pointer.active = true; button.setPointerCapture(event.pointerId);
      item.row.classList.add('demo-deck-drag-source');
      preview = demoElement('div', item.title, 'demo-deck-drag-preview'); preview.setAttribute('aria-live', 'polite'); document.body.append(preview);
      preview.style.left = `${Math.min(event.clientX, window.innerWidth - 260)}px`;
      update(event.clientY); frame = requestAnimationFrame(autoScroll);
    }, 450);
  });
  window.addEventListener('pointermove', (event) => {
    if (!pointer || event.pointerId !== pointer.id) return;
    if (pointer.active) { event.preventDefault(); update(event.clientY); }
    else if (Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 10) { suppressClickUntil = performance.now() + 500; cancel(); }
  }, { passive: false });
  window.addEventListener('pointerup', (event) => {
    if (!pointer || event.pointerId !== pointer.id) return;
    if (pointer.active) update(event.clientY);
    const item = pointer.active ? items.get(pointer.item.id) ?? null : null; const destination = target;
    cancel(); if (item && destination) move(item, destination);
  });
  list.addEventListener('touchmove', (event) => { if (pointer?.active) event.preventDefault(); }, { passive: false });
  window.addEventListener('pointercancel', cancel); window.addEventListener('blur', cancel);
  window.addEventListener('keydown', (event) => { if (event.key === 'Escape' && pointer) cancel(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
  list.addEventListener('click', (event) => {
    if (performance.now() < suppressClickUntil && event.target instanceof Element && event.target.closest('[data-demo-study]')) { event.preventDefault(); event.stopImmediatePropagation(); }
  }, true);
  list.addEventListener('contextmenu', (event) => {
    const row = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-deck-row]') : null;
    const item = items.get(row?.dataset.deckRow ?? '');
    if (item) { event.preventDefault(); cancel(); show(item.title, [demoButton('Desteyi taşı', () => choose(item))]); }
  });
  dialog.addEventListener('click', (event) => { if (event.target === dialog) close(); });
  dialog.addEventListener('close', () => {
    const target = opener?.isConnected ? opener : screen.querySelector<HTMLElement>('[data-deck-movement-settings]');
    target?.focus({ preventScroll: true });
  });
  new MutationObserver((records) => {
    scan();
    // The existing simulator rebuilds visibility on return from study; preserve personal folds.
    if (records.some((record) => record.type === 'attributes' && (record.target as HTMLElement).dataset.deckRow?.startsWith('personal-'))) refresh();
  }).observe(list, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  scan();
}
