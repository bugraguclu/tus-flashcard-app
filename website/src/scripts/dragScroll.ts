// Press-and-drag for the site's swiped rows (pricing cards, home slider, Anki screenshot viewer).
// A finger already swipes them natively; this gives a mouse the same gesture in a narrow window,
// where the row scrolls but has no scroll bar. While the button is held the row follows the
// pointer with snapping off; on release it glides to the snap point the throw points at (one
// card at a time where the slides use `scroll-snap-stop: always`) and snapping comes back.
// A drag never also clicks the link or card it started on. Rows that fit (the desktop pricing
// grid) are left alone, and touch and pen input keep the browser's own scrolling.

const MOVE_THRESHOLD = 6;

const FORM_FIELD = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]';

interface SnapPoint { left: number; stop: boolean }

function snapPoints(row: HTMLElement): SnapPoint[] {
  const rowBox = row.getBoundingClientRect();
  const style = getComputedStyle(row);
  const padStart = parseFloat(style.scrollPaddingInlineStart) || parseFloat(style.scrollPaddingLeft) || 0;
  const max = row.scrollWidth - row.clientWidth;
  const points: SnapPoint[] = [];
  for (const child of row.children) {
    const childStyle = getComputedStyle(child);
    const align = childStyle.scrollSnapAlign.split(' ').pop();
    if (!align || align === 'none') continue;
    const box = child.getBoundingClientRect();
    const start = box.left - rowBox.left + row.scrollLeft;
    const left = align === 'center' ? start + box.width / 2 - row.clientWidth / 2
      : align === 'end' ? start + box.width - row.clientWidth
      : start - padStart;
    points.push({ left: Math.max(0, Math.min(max, Math.round(left))), stop: childStyle.scrollSnapStop === 'always' });
  }
  return points;
}

function nearest(points: SnapPoint[], left: number): number {
  let best = 0;
  points.forEach((point, i) => {
    if (Math.abs(point.left - left) < Math.abs(points[best].left - left)) best = i;
  });
  return best;
}

export function dragScroll(row: HTMLElement): void {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pointerId: number | null = null;
  let startX = 0;
  let startY = 0;
  let startLeft = 0;
  let dragging = false;
  let samples: { x: number; t: number }[] = [];
  let restoreTimer = 0;

  const overflows = () => row.scrollWidth - row.clientWidth > 1;
  const markDraggable = () => row.toggleAttribute('data-draggable', overflows());
  new ResizeObserver(markDraggable).observe(row);
  markDraggable();

  const restoreSnap = () => {
    window.clearTimeout(restoreTimer);
    row.style.scrollSnapType = '';
    row.removeEventListener('scrollend', restoreSnap);
  };

  const finish = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;
    pointerId = null;
    if (!dragging) return;
    dragging = false;
    row.removeAttribute('data-dragging');
    if (row.hasPointerCapture(event.pointerId)) row.releasePointerCapture(event.pointerId);

    // The click that follows this release lands on whatever the drag started on: swallow it.
    const swallow = (click: Event) => { click.preventDefault(); click.stopPropagation(); };
    row.addEventListener('click', swallow, { capture: true, once: true });
    window.setTimeout(() => row.removeEventListener('click', swallow, { capture: true }), 0);

    // Speed over the last ~80 ms decides how far the throw carries.
    const now = event.timeStamp;
    const recent = samples.filter((s) => now - s.t < 80);
    const first = recent[0] ?? samples[samples.length - 1];
    const velocity = first && now > first.t ? (event.clientX - first.x) / (now - first.t) : 0;
    const points = snapPoints(row);
    if (points.length === 0) { restoreSnap(); return; }

    const from = nearest(points, startLeft);
    let to = nearest(points, row.scrollLeft - velocity * 180);
    const moved = startLeft - row.scrollLeft;
    // A deliberate drag or flick always reaches the next card, even when it stops short of halfway.
    if (to === from && (Math.abs(moved) > row.clientWidth * 0.12 || Math.abs(velocity) > 0.35)) {
      to = from + Math.sign(moved || -velocity);
    }
    // A throw carries one card past where the row was let go, never several.
    const here = nearest(points, row.scrollLeft);
    to = Math.max(here - 1, Math.min(here + 1, to));
    if (points.some((p) => p.stop)) to = Math.max(from - 1, Math.min(from + 1, to));
    to = Math.max(0, Math.min(points.length - 1, to));

    const target = points[to].left;
    if (Math.abs(row.scrollLeft - target) < 1 || reduce.matches) {
      row.scrollTo({ left: target, behavior: 'instant' });
      restoreSnap();
      return;
    }
    row.addEventListener('scrollend', restoreSnap, { once: true });
    restoreTimer = window.setTimeout(restoreSnap, 700);
    row.scrollTo({ left: target, behavior: 'smooth' });
  };

  row.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || !overflows()) return;
    if ((event.target as Element).closest(FORM_FIELD)) return;
    restoreSnap();
    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    startLeft = row.scrollLeft;
    samples = [{ x: event.clientX, t: event.timeStamp }];
  });

  row.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointerId) return;
    const dx = event.clientX - startX;
    if (!dragging) {
      if (Math.abs(dx) < MOVE_THRESHOLD) return;
      // A mostly vertical move is text selection or a page scroll, not a drag of the row.
      if (Math.abs(event.clientY - startY) > Math.abs(dx)) { pointerId = null; return; }
      dragging = true;
      row.setPointerCapture(event.pointerId);
      row.setAttribute('data-dragging', '');
      row.style.scrollSnapType = 'none';
      window.getSelection()?.removeAllRanges();
    }
    row.scrollLeft = startLeft - dx;
    samples.push({ x: event.clientX, t: event.timeStamp });
    if (samples.length > 12) samples.shift();
  });

  row.addEventListener('pointerup', finish);
  row.addEventListener('pointercancel', finish);
  row.addEventListener('lostpointercapture', (event) => { if (dragging) finish(event); });
  // Pictures and links would otherwise start the browser's own drag-and-drop under the pointer.
  row.addEventListener('dragstart', (event) => { if (overflows()) event.preventDefault(); });
}
