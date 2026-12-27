// The home page's photo slider. One number, `pos`, says where the row stands (2.4 = 40% of the way
// from slot 2 to slot 3) and every frame draws the photos from it, so
// the buttons, the 7 s timer, a drag and a trackpad swipe all move the same way.
//
// Each slide is a layer of its own that only moves (`translate`), and its photo is decoded before it
// is needed: nothing is laid out or painted again while the slides travel.
//
// The timer runs on while the mouse rests on the banner (the owner's choice). A click on the banner
// freezes it, and the current bar with it, until the next one. While it is frozen a small play mark
// stands beside the bars.
// It also stops for keyboard focus, an off-screen or hidden page and Reduce Motion.

const root = document.querySelector<HTMLElement>('[data-hero-slider]');
const track = root?.querySelector<HTMLElement>('[data-track]');
if (root && track) {
  const PLAY_MS = 7000;
  /** How long the pause mark stays after the slides go on. */
  const MARK_MS = 2000;
  const MOVE_MS = 900;
  const slides = [...track.querySelectorAll<HTMLElement>('[data-slide]')];
  const dots = [...root.querySelectorAll<HTMLButtonElement>('[data-dot]')];
  const strip = document.querySelector<HTMLElement>('.top-bar');
  const pause = root.querySelector<HTMLButtonElement>('[data-pause]')!;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const count = slides.length;
  const wrap = (value: number) => ((value % count) + count) % count;
  const tones = slides.map((slide) => slide.style.getPropertyValue('--tone').trim());

  // ── Which slide stands in which slot ──────────────────────────────────────
  // Slots run on without end in both directions; the slides repeat in them. A jump to a far slide
  // puts it in the very next slot, so every move is one banner long.
  let slots = new Map<number, number>([[0, 0]]);
  const slideIn = (slot: number): number => {
    const known = slots.get(slot);
    if (known !== undefined) return known;
    const keys = [...slots.keys()];
    const last = Math.max(...keys);
    const first = Math.min(...keys);
    const slide = slot > last ? wrap(slots.get(last)! + slot - last) : wrap(slots.get(first)! - (first - slot));
    slots.set(slot, slide);
    return slide;
  };

  let pos = 0;
  /** The slot the row stands in, or is on its way to. */
  let target = 0;
  let index = 0;

  const paint = () => {
    const low = Math.floor(pos);
    const seen = new Map<number, number>();
    // The neighbours wait just outside the banner, already drawn.
    for (const slot of [low - 1, low + 2, low + 1, low]) seen.set(slideIn(slot), slot);
    slides.forEach((slide, i) => {
      const slot = seen.get(i);
      slide.toggleAttribute('data-near', slot !== undefined);
      if (slot !== undefined) slide.style.translate = `${((slot - pos) * 100).toFixed(4)}% 0`;
    });
  };

  // ── The timer and the bars ────────────────────────────────────────────────
  let timer = 0;
  let frame = 0;
  let held = false;
  let keyboard = false;
  let visible = false;
  let paused = false;
  let resumed = 0;
  /** How much of the current slide's time is left, counted from `since`. */
  let left = PLAY_MS;
  let since = 0;
  const run = () => {
    since = performance.now();
    timer = window.setTimeout(() => step(1), left);
  };
  const schedule = () => {
    // Frozen: a bar that stopped half full stays as it is.
    if (paused) return;
    window.clearTimeout(timer);
    root.removeAttribute('data-playing');
    if (keyboard || held || frame || !visible || document.hidden || reduce.matches) return;
    // Reading a size here restarts the current bar's fill animation.
    void root.offsetWidth;
    root.setAttribute('data-playing', '');
    left = PLAY_MS;
    run();
  };
  const setPaused = (next: boolean) => {
    if (next === paused || reduce.matches) return;
    paused = next;
    root.toggleAttribute('data-paused', paused);
    pause.setAttribute('aria-label', paused ? 'Slaytları oynat' : 'Slaytları durdur');
    // Going on, the play mark turns into a pause mark, which then fades on its own.
    window.clearTimeout(resumed);
    root.toggleAttribute('data-resumed', !paused);
    if (!paused) resumed = window.setTimeout(() => root.removeAttribute('data-resumed'), MARK_MS);
    if (paused) {
      window.clearTimeout(timer);
      left = Math.max(0, left - (performance.now() - since));
      return;
    }
    keyboard = false;
    // The same slide goes on from where its bar stopped; a slide chosen meanwhile starts anew.
    if (root.hasAttribute('data-playing') && visible && !document.hidden) run();
    else schedule();
  };
  const mark = (next: number) => {
    index = next;
    slides.forEach((slide, i) => { slide.inert = i !== index; });
    dots.forEach((dot, i) => {
      if (i === index) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
    // The menu strip above the photo wears the shown slide's colour (Header.astro).
    strip?.style.setProperty('--hero-strip', tones[index]);
  };

  // ── Moving ────────────────────────────────────────────────────────────────
  const stop = () => { cancelAnimationFrame(frame); frame = 0; };
  const settle = () => {
    stop();
    pos = target;
    slots = new Map([[target, slideIn(target)]]);
    paint();
    schedule();
  };
  /** Glide to `target`, leaving at the speed the row already has (slots per ms). */
  const glide = (speed = 0) => {
    stop();
    mark(slideIn(target));
    root.removeAttribute('data-playing');
    window.clearTimeout(timer);
    const from = pos;
    const distance = target - from;
    if (reduce.matches || Math.abs(distance) < 0.0005) { settle(); return; }
    // Hermite curve: it starts at the given speed, ends at rest and has no corner in between.
    const ms = Math.max(380, MOVE_MS * Math.min(1.25, Math.sqrt(Math.abs(distance))));
    const lead = Math.max(-3, Math.min(3, (speed * ms) / distance));
    let start = 0;
    const tick = (now: number) => {
      start ||= now;
      const t = Math.min(1, (now - start) / ms);
      // Without a push the row eases in and out; with one it only eases out.
      const eased = lead > 0
        ? lead * t * (1 - t) ** 2 + t * t * (3 - 2 * t)
        : t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      pos = from + distance * eased;
      if (t >= 1) { settle(); return; }
      paint();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  };
  let velocity = 0;
  const step = (by: number) => {
    // A second press while the row still moves carries it on from where it is.
    const moving = frame !== 0;
    target += by;
    ready(slideIn(target)).then(() => glide(moving ? Math.sign(by) * 0.001 : 0));
  };
  const jump = (to: number) => {
    const here = slideIn(target);
    if (to === here) { if (!frame) schedule(); return; }
    const ahead = wrap(to - here);
    let by = ahead <= count / 2 ? 1 : -1;
    // Mid-move the slot on that side may still be in view with another slide: go the other way.
    if (Math.abs(target + by - pos) < 1 && slideIn(target + by) !== to) by = -by;
    for (const slot of [...slots.keys()]) if ((slot - target) * by > 0) slots.delete(slot);
    slots.set(target + by, to);
    step(by);
  };

  // ── Photos ────────────────────────────────────────────────────────────────
  const decoded = new Map<number, Promise<void>>();
  const ready = (i: number): Promise<void> => {
    let promise = decoded.get(i);
    if (!promise) {
      const img = slides[i].querySelector('img');
      if (img) img.loading = 'eager';
      promise = img ? img.decode().catch(() => {}) : Promise.resolve();
      decoded.set(i, promise);
    }
    // A slow connection must not hold a press back: the slide's own colour stands in for the photo.
    return Promise.race([promise, new Promise<void>((done) => { setTimeout(done, 250); })]);
  };
  const warmUp = () => { slides.forEach((_, i) => { void ready(i); }); };

  // ── Drag (mouse and finger) ───────────────────────────────────────────────
  let pointer: number | null = null;
  let startX = 0;
  let startY = 0;
  let startPos = 0;
  let samples: { x: number; t: number }[] = [];
  const width = () => track.clientWidth || 1;

  track.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    pointer = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    samples = [{ x: event.clientX, t: event.timeStamp }];
  });
  track.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointer) return;
    if (!held) {
      const dx = Math.abs(event.clientX - startX);
      const dy = Math.abs(event.clientY - startY);
      if (dx < 6 && dy < 6) return;
      if (dy > dx) { pointer = null; return; }
      held = true;
      stop();
      startX = event.clientX;
      startPos = pos;
      track.setPointerCapture(event.pointerId);
      track.setAttribute('data-dragging', '');
      window.getSelection()?.removeAllRanges();
      schedule();
    }
    pos = startPos - (event.clientX - startX) / width();
    paint();
    samples.push({ x: event.clientX, t: event.timeStamp });
    if (samples.length > 12) samples.shift();
  });
  const release = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    if (!held) return;
    held = false;
    track.removeAttribute('data-dragging');
    // The click that follows this release would press the link the drag began on.
    const swallow = (click: Event) => { click.preventDefault(); click.stopPropagation(); };
    track.addEventListener('click', swallow, { capture: true, once: true });
    window.setTimeout(() => track.removeEventListener('click', swallow, { capture: true }), 0);

    const recent = samples.filter((sample) => event.timeStamp - sample.t < 80);
    const first = recent[0] ?? samples[samples.length - 1];
    const time = event.timeStamp - first.t;
    velocity = time > 0 ? -(event.clientX - first.x) / time / width() : 0;
    letGo(target);
  };
  /** After a drag or a swipe: on to the neighbour it reached for, or back to where it began. */
  const letGo = (origin: number) => {
    const moved = pos - origin;
    const thrown = Math.abs(velocity) * width() > 0.35;
    const forward = thrown ? Math.sign(velocity) : Math.abs(moved) > 0.18 ? Math.sign(moved) : 0;
    // A throw back toward the start only cancels the move.
    const next = forward !== 0 && Math.sign(moved) === forward ? Math.round(moved) || forward : Math.round(moved);
    target = origin + next;
    glide(velocity);
    velocity = 0;
  };
  track.addEventListener('pointerup', release);
  track.addEventListener('pointercancel', release);
  track.addEventListener('dragstart', (event) => event.preventDefault());

  // ── Trackpad: two fingers sideways ────────────────────────────────────────
  // The fingers move the row; once it has clearly left the slide it goes on by itself, and the rest
  // of that swipe (its momentum) is let pass.
  let wheeling = false;
  let spent = false;
  let quiet = 0;
  let lastDelta = 0;
  track.addEventListener('wheel', (event) => {
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    event.preventDefault();
    window.clearTimeout(quiet);
    quiet = window.setTimeout(() => {
      if (wheeling) { wheeling = false; held = false; velocity = 0; letGo(target); }
      spent = false;
      lastDelta = 0;
    }, 90);
    const size = Math.abs(event.deltaX);
    // A new swipe over the old one's momentum shows as the deltas growing again.
    if (spent && !frame && size > 8 && size > lastDelta * 1.6) spent = false;
    lastDelta = size;
    if (spent) return;
    if (!wheeling) { wheeling = true; held = true; stop(); schedule(); }
    pos += event.deltaX / width();
    paint();
    if (Math.abs(pos - target) > 0.16) {
      wheeling = false;
      held = false;
      spent = true;
      target += Math.sign(pos - target);
      glide(Math.sign(event.deltaX) * 0.0012);
    }
  }, { passive: false });

  // ── Buttons and keys ──────────────────────────────────────────────────────
  root.querySelector('[data-prev]')!.addEventListener('click', () => step(-1));
  root.querySelector('[data-next]')!.addEventListener('click', () => step(1));
  dots.forEach((dot, i) => dot.addEventListener('click', () => jump(i)));
  pause.addEventListener('click', () => setPaused(!paused));
  track.addEventListener('click', (event) => {
    if (event.defaultPrevented || (event.target as Element).closest('a, button')) return;
    setPaused(!paused);
  });
  root.addEventListener('focusin', (event) => {
    keyboard = (event.target as Element).matches(':focus-visible');
    if (keyboard) schedule();
  });
  root.addEventListener('focusout', (event) => {
    if (keyboard && !root.contains(event.relatedTarget as Node | null)) { keyboard = false; schedule(); }
  });
  // Keyboard and screen-reader users move between slides from the bars; the slides out of view are
  // inert, so their links are out of the tab order.
  root.querySelector('.hero-dots')!.addEventListener('keydown', (event) => {
    const { key } = event as KeyboardEvent;
    const next = key === 'ArrowRight' ? wrap(index + 1)
      : key === 'ArrowLeft' ? wrap(index - 1)
      : key === 'Home' ? 0 : key === 'End' ? count - 1 : null;
    if (next === null) return;
    event.preventDefault();
    if (key.startsWith('Arrow')) step(key === 'ArrowRight' ? 1 : -1);
    else jump(next);
    mark(next);
    dots[next].focus({ preventScroll: true });
  });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(root);
  document.addEventListener('visibilitychange', schedule);
  reduce.addEventListener('change', () => { if (frame) settle(); else schedule(); });

  mark(0);
  paint();
  schedule();
  if (document.readyState === 'complete') warmUp();
  else window.addEventListener('load', warmUp, { once: true });
}

export {};
