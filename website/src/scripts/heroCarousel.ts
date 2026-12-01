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
  let index = 0;
  let hovered = false;
  let focused = false;
  let visible = false;
  let timer: number | undefined;

  const schedule = () => {
    window.clearTimeout(timer);
    root.removeAttribute('data-playing');
    if (hovered || focused || !visible || document.hidden || reduce.matches) return;
    void root.offsetWidth;
    root.setAttribute('data-playing', '');
    timer = window.setTimeout(() => go(index + 1), 7000);
  };
  const mark = (next: number) => {
    index = Math.max(0, Math.min(slides.length - 1, next));
    slides.forEach((slide, i) => { slide.inert = i !== index; });
    dots.forEach((dot, i) => {
      if (i === index) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  };
  const go = (to: number) => {
    mark((to + slides.length) % slides.length);
    track.scrollTo({ left: index * track.clientWidth, behavior: reduce.matches ? 'instant' : 'smooth' });
    schedule();
  };
  let raf = 0;
  track.addEventListener('scroll', () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const next = Math.round(track.scrollLeft / track.clientWidth);
      if (next !== index) { mark(next); schedule(); }
    });
  }, { passive: true });
  root.querySelector('[data-prev]')!.addEventListener('click', () => go(index - 1));
  root.querySelector('[data-next]')!.addEventListener('click', () => go(index + 1));
  dots.forEach((dot, i) => dot.addEventListener('click', () => go(i)));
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
    const next = e.key === 'ArrowRight' ? (index + 1) % slides.length
      : e.key === 'ArrowLeft' ? (index + slides.length - 1) % slides.length
      : e.key === 'Home' ? 0 : e.key === 'End' ? slides.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    go(next);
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
    track.scrollTo({ left: index * width, behavior: 'instant' });
  }).observe(track);
  document.addEventListener('visibilitychange', schedule);
  reduce.addEventListener('change', schedule);
  mark(0);
  schedule();
}
