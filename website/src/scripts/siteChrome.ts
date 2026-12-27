// The site header, and the section menu of a long page under it.
//
// The header is sticky and stays. Only where a page has a section menu does it make room: once that
// menu reaches the header it pushes it up and out, and rests at the window's top edge itself.
// Scrolling up slides the header back in over the menu, scrolling down slides it out again. It never
// rests half open: when the scrolling stops, it settles on the nearer side.
//
// The header stays while the keyboard is inside either row, while a menu or a dialog is open, and
// while a jump to a section runs (its target is placed below both by `scroll-padding-top`).

const root = document.documentElement;
const header = document.querySelector<HTMLElement>('.site-header');
const bar = document.querySelector<HTMLElement>('[data-section-nav]');
const start = document.querySelector<HTMLElement>('[data-section-nav-start]');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** The page opens on a photo: over it the header is see-through (Header.astro, data-solid). */
const hero = 'heroHeader' in root.dataset;

const SLIDE = { duration: 320, easing: 'ease-in-out' };
/** How far to scroll one way before the header answers, so a trembling finger does nothing. */
const DOWN = 6;
const UP = 12;

let headerHeight = 0;
/** The menu has the top edge; the header is on its way out or gone. */
let away = false;
/** The header is fully out. Until then the menu is still pushing it. */
let parked = false;
let last = 0;
let travel = 0;
let jumping = 0;
let settling = 0;
const slides = new Map<HTMLElement, Animation>();

const top = () => Math.max(0, Math.min(scrollY, root.scrollHeight - innerHeight));
const locked = () => document.body.style.position === 'fixed';
/** Where the menu lies in the page itself, measured from the window's top. */
const menuTop = () => start?.getBoundingClientRect().top ?? Infinity;

const held = () => {
  if (jumping || document.querySelector('dialog[open]')) return true;
  if (header?.querySelector('.nav-panel:not([hidden])') || bar?.querySelector('details[open]')) return true;
  const focus = document.activeElement;
  return Boolean(focus?.matches(':focus-visible') && (header?.contains(focus) || bar?.contains(focus)));
};

const offset = () => {
  if (!away) return 0;
  return parked ? -headerHeight : -Math.max(0, Math.min(headerHeight, headerHeight - menuTop()));
};

const paint = () => {
  if (!header) return;
  const y = offset();
  header.style.translate = y ? `0 ${y}px` : '';
  header.toggleAttribute('data-scrolled', last > 8);
  // Under the header the menu carries the shadow, so none falls between the two.
  const docked = menuTop() <= headerHeight + 1;
  header.toggleAttribute('data-docked', docked);
  bar?.toggleAttribute('data-docked', docked);
  if (hero) header.toggleAttribute('data-solid', last > 8);
  if (bar) bar.style.top = `${away ? 0 : headerHeight}px`;
};

/** Changes the state and lets both rows slide from where they are seen to where they now belong. */
const slide = (change: () => void) => {
  const rows = [header, bar].filter((row) => row !== null);
  const from = rows.map((row) => row.getBoundingClientRect().top);
  rows.forEach((row) => slides.get(row)?.cancel());
  slides.clear();
  change();
  travel = 0;
  paint();
  if (calm.matches) return;
  rows.forEach((row, i) => {
    const by = from[i] - row.getBoundingClientRect().top;
    if (Math.abs(by) < 1) return;
    // Added to the row's own place, which may go on moving with the page meanwhile.
    slides.set(row, row.animate({ translate: [`0 ${by}px`, '0 0'] }, { ...SLIDE, composite: 'add' }));
  });
};

const show = () => { if (away) slide(() => { away = false; parked = false; }); };
const hide = (out: boolean) => slide(() => { away = true; parked = out; });

const settle = () => {
  if (!away || parked || locked()) return;
  const out = -offset();
  if (out >= headerHeight / 4) hide(true);
  else if (out > 0) show();
};

const onScroll = () => {
  if (locked()) return;
  const now = top();
  const moved = now - last;
  last = now;
  if (bar && headerHeight && moved !== 0) {
    travel = Math.sign(moved) === Math.sign(travel) ? travel + moved : moved;
    const at = menuTop();
    if (at >= headerHeight) {
      if (parked) show();
      away = false;
    } else if (!away && travel > 0 && !held()) {
      // The menu has only just arrived: it pushes the header from here on.
      if (at + moved >= headerHeight) { away = true; parked = false; }
      else if (travel >= DOWN) hide(at <= 0);
    } else if (parked && travel <= -UP) show();
    if (away && at <= 0) parked = true;
    clearTimeout(settling);
    settling = window.setTimeout(settle, 150);
  }
  paint();
};

if (header) {
  const measure = () => {
    // On a very short window the header is not sticky at all (Header.astro).
    headerHeight = getComputedStyle(header).position === 'sticky' ? header.offsetHeight : 0;
    paint();
  };
  last = top();
  measure();
  addEventListener('scroll', onScroll, { passive: true });
  new ResizeObserver(measure).observe(header);

  const reveal = (event: FocusEvent) => {
    if ((event.target as Element).matches(':focus-visible')) show();
  };
  header.addEventListener('focusin', reveal);
  bar?.addEventListener('focusin', reveal);

  // A jump inside the page: bring the header back and keep it until the jump lands, which is when
  // no scrolling has been seen for a moment.
  const hold = (ms: number) => { clearTimeout(jumping); jumping = window.setTimeout(() => { jumping = 0; }, ms); };
  addEventListener('scroll', () => { if (jumping) hold(180); }, { passive: true });
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href*="#"]');
    if (!link || link.hash.length < 2 || link.pathname !== location.pathname || link.target === '_blank') return;
    if (!document.getElementById(decodeURIComponent(link.hash.slice(1)))) return;
    show();
    hold(700);
  });
  if (location.hash.length > 1) hold(1200);
}

// Pictures further down wait until the page itself has loaded, then all start together, so none
// is still arriving when the reader scrolls to it. A reader who saves data keeps lazy loading.
const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
if (!connection?.saveData) {
  const fetchAll = () => {
    for (const image of document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]')) image.loading = 'eager';
  };
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(fetchAll, { timeout: 1500 }) : setTimeout(fetchAll, 300));
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
}

// A list chosen with the pointer lets go of its focus ring once a choice is made. From the keyboard
// the ring stays, because the next arrow key still changes the same list.
let pointerList: EventTarget | null = null;
addEventListener('pointerdown', (event) => { pointerList = (event.target as Element).closest?.('select') ?? null; }, true);
addEventListener('keydown', () => { pointerList = null; }, true);
document.addEventListener('change', (event) => {
  if (event.target !== pointerList || !(event.target instanceof HTMLSelectElement)) return;
  event.target.blur();
});

export {};
