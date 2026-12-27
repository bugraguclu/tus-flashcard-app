// The site header leaves with the page: it moves up by exactly the distance scrolled down and comes
// back by the distance scrolled up. The header is `position: sticky`, so near the top of a page it
// simply scrolls away with the text. A page's section menu never leaves: it hangs under the header
// and rests at the window's top edge while the header is away.
//
// The header stays put while the keyboard is inside it, while a menu or a dialog is open, and while a
// jump to a section runs (its target is placed below both by `scroll-padding-top`).

const root = document.documentElement;
const header = document.querySelector<HTMLElement>('.site-header');
const bar = document.querySelector<HTMLElement>('[data-section-nav]');

/** The page opens on a photo: over it the header is see-through (Header.astro, data-solid). */
const hero = 'heroHeader' in root.dataset;

let shift = 0;
let last = 0;
let headerHeight = 0;
let jumping = 0;

const top = () => Math.max(0, Math.min(scrollY, root.scrollHeight - innerHeight));

const held = () => {
  if (jumping || document.body.style.position === 'fixed' || document.querySelector('dialog[open]')) return true;
  if (header?.querySelector('.nav-panel:not([hidden])') || bar?.querySelector('details[open]')) return true;
  const focus = document.activeElement;
  return Boolean(focus?.matches(':focus-visible') && (header?.contains(focus) || bar?.contains(focus)));
};

const paint = () => {
  if (header) {
    header.style.translate = shift > 0 ? `0 ${-shift}px` : '';
    // Until it is drawn over other content, the header still lies where the page put it.
    const lifted = last - shift > 8;
    header.toggleAttribute('data-scrolled', lifted);
    if (hero) header.toggleAttribute('data-solid', lifted);
  }
  if (bar) bar.style.top = `${headerHeight - shift}px`;
};

const measure = () => {
  // On a very short window the header is not sticky at all (Header.astro).
  headerHeight = header && getComputedStyle(header).position === 'sticky' ? header.offsetHeight : 0;
  shift = Math.min(shift, headerHeight);
  paint();
};

const onScroll = () => {
  const now = top();
  const moved = now - last;
  last = now;
  if (moved !== 0 && !held()) shift += moved;
  shift = Math.max(0, Math.min(shift, headerHeight, now));
  paint();
};

const show = () => {
  if (shift === 0) return;
  shift = 0;
  paint();
};

if (header) {
  last = top();
  measure();
  addEventListener('scroll', onScroll, { passive: true });
  new ResizeObserver(measure).observe(header);

  const reveal = (event: FocusEvent) => {
    if ((event.target as Element).matches(':focus-visible')) show();
  };
  header.addEventListener('focusin', reveal);
  bar?.addEventListener('focusin', reveal);

  // A jump inside the page: bring the header and the menu back and keep them until it lands, which
  // is when no scrolling has been seen for a moment.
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
