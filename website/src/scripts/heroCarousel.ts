// Keep off-screen calls to action out of keyboard and assistive-technology navigation.
// Rotation stops for hover, focus, an off-screen or hidden page and Reduce Motion; the owner
// chose no pause button (3c485456).
import { dragScroll } from './dragScroll';

const root = document.querySelector<HTMLElement>('[data-hero-slider]');
const track = root?.querySelector<HTMLElement>('[data-track]');
if (root && track) {
  dragScroll(track);
  const slides = [...track.querySelectorAll<HTMLElement>('[data-slide]')];
  const dots = [...root.querySelectorAll<HTMLButtonElement>('[data-dot]')];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  // One visual neighbour at each end lets native touch/trackpad scrolling cross the seam.
  // Only the six originals take part in the accessibility tree or keyboard navigation.
  const clone = (slide: HTMLElement) => {
    const copy = slide.cloneNode(true) as HTMLElement;
    copy.removeAttribute('data-slide');
    copy.setAttribute('data-hero-clone', '');
    copy.setAttribute('aria-hidden', 'true');
    copy.inert = true;
    copy.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
    copy.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; img.removeAttribute('fetchpriority'); });
    return copy;
  };
  track.prepend(clone(slides[slides.length - 1]));
  track.append(clone(slides[0]));
  const positions = [...track.children] as HTMLElement[];
  const left = (slot: number) => positions[slot].offsetLeft - track.offsetLeft;
  const wrap = (value: number) => (value % slides.length + slides.length) % slides.length;
  type Move = { step: number } | { to: number };
  const queued: Move[] = [];
  let index = 0;
  let target: number | null = null;
  let hovered = false;
  let focused = false;
  let dragging = false;
  let visible = false;
  let timer: number | undefined;
  let settleTimer: number | undefined;

  const schedule = () => {
    window.clearTimeout(timer);
    root.removeAttribute('data-playing');
    if (hovered || focused || dragging || target !== null || !visible || document.hidden || reduce.matches) return;
    void root.offsetWidth;
    root.setAttribute('data-playing', '');
    timer = window.setTimeout(() => move({ step: 1 }), 7000);
  };
  const mark = (next: number) => {
    index = wrap(next);
    slides.forEach((slide, i) => { slide.inert = i !== index; });
    // The menu strip above the photo wears the shown slide's colour (Header.astro).
    const strip = slides[index].style.getPropertyValue('--tone');
    if (strip) document.documentElement.style.setProperty('--hero-strip', strip);
    dots.forEach((dot, i) => {
      if (i === index) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  };
  const settle = () => {
    window.clearTimeout(settleTimer);
    if (dragging || (target !== null && Math.abs(track.scrollLeft - left(target)) > 1)) return;
    const slot = Math.max(0, Math.min(positions.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
    target = null;
    mark(slot - 1);
    // The clone and its original look identical; move between them without an animation.
    if (slot === 0 || slot === positions.length - 1) {
      track.scrollTo({ left: left(index + 1), behavior: 'instant' });
    }
    const next = queued.shift();
    if (next) move(next);
    else schedule();
  };
  const move = (command: Move) => {
    if (target !== null) { queued.push(command); return; }
    const next = wrap('step' in command ? index + command.step : command.to);
    let slot = next + 1;
    if (index === slides.length - 1 && next === 0) slot = positions.length - 1;
    else if (index === 0 && next === slides.length - 1) slot = 0;
    target = slot;
    mark(next);
    schedule();
    track.scrollTo({ left: left(slot), behavior: reduce.matches ? 'instant' : 'smooth' });
    // An instant move or an already-selected dot may not emit a scroll event.
    if (reduce.matches || Math.abs(track.scrollLeft - left(slot)) <= 1) settle();
  };
  let raf = 0;
  track.addEventListener('scroll', () => {
    window.clearTimeout(settleTimer);
    // scrollend is available in current browsers; the debounce also covers older Safari.
    settleTimer = window.setTimeout(settle, 160);
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      if (target !== null) return;
      const next = wrap(Math.round(track.scrollLeft / track.clientWidth) - 1);
      if (next !== index) { mark(next); schedule(); }
    });
  }, { passive: true });
  track.addEventListener('scrollend', settle);
  const interrupt = () => { target = null; queued.length = 0; };
  track.addEventListener('wheel', interrupt, { passive: true });
  track.addEventListener('pointerdown', () => { interrupt(); dragging = true; schedule(); }, { passive: true });
  const release = () => {
    if (!dragging) return;
    dragging = false;
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(settle, 160);
  };
  window.addEventListener('pointerup', release, { passive: true });
  window.addEventListener('pointercancel', release, { passive: true });
  root.querySelector('[data-prev]')!.addEventListener('click', () => move({ step: -1 }));
  root.querySelector('[data-next]')!.addEventListener('click', () => move({ step: 1 }));
  dots.forEach((dot, i) => dot.addEventListener('click', () => move({ to: i })));
  root.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') { hovered = true; schedule(); }
  });
  root.addEventListener('pointerleave', () => { hovered = false; schedule(); });
  root.addEventListener('focusin', () => { focused = true; schedule(); });
  root.addEventListener('focusout', (e) => {
    if (!root.contains(e.relatedTarget as Node | null)) { focused = false; schedule(); }
  });
  // Keyboard and screen-reader users can deliberately move between slides without having to
  // traverse links hidden several screens to the right. Do not capture keys on the CTA links.
  root.querySelector('.hero-dots')!.addEventListener('keydown', (event) => {
    const e = event as KeyboardEvent;
    const planned = queued.reduce((value, command) => wrap('step' in command ? value + command.step : command.to), index);
    const next = e.key === 'ArrowRight' ? wrap(planned + 1)
      : e.key === 'ArrowLeft' ? wrap(planned - 1)
      : e.key === 'Home' ? 0 : e.key === 'End' ? slides.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    move({ to: next });
    dots[next].focus({ preventScroll: true });
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(root);
  let width = track.clientWidth;
  new ResizeObserver(() => {
    if (track.clientWidth === width) return;
    width = track.clientWidth;
    target = null;
    track.scrollTo({ left: left(index + 1), behavior: 'instant' });
    settle();
  }).observe(track);
  document.addEventListener('visibilitychange', schedule);
  reduce.addEventListener('change', () => {
    if (reduce.matches && target !== null) {
      track.scrollTo({ left: left(target), behavior: 'instant' });
      settle();
    }
    schedule();
  });
  mark(0);
  track.scrollTo({ left: left(1), behavior: 'instant' });
  schedule();
}
