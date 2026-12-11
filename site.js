// Eddie Cisneros — the long wall. Without this file the page still scrolls and every photo still opens.
const wall = document.getElementById('wall');
const cams = [...wall.querySelectorAll('.cam')];
const photos = [...wall.querySelectorAll('.ph')];
const end = wall.querySelector('.end');
const map = document.querySelector('.map');
const links = [...map.querySelectorAll('a')];
const here = map.querySelector('.here');
const narrow = matchMedia('(max-width: 760px), (max-aspect-ratio: 1/1)');
const still = matchMedia('(prefers-reduced-motion: reduce)');

// On wide screens the wall runs sideways inside #wall; on narrow ones it runs down the page.
const sideways = () => !narrow.matches;
const pos = () => (sideways() ? wall.scrollLeft : scrollY);
const span = () => (sideways() ? wall.clientWidth : innerHeight);
const lead = () => (sideways() ? parseFloat(getComputedStyle(wall).paddingLeft) : 20);
const at = (el) => (sideways() ? el.offsetLeft : el.getBoundingClientRect().top + scrollY) - lead();
const go = (to, smooth = !still.matches) => {
  const opts = { [sideways() ? 'left' : 'top']: Math.max(0, to), behavior: smooth ? 'smooth' : 'instant' };
  (sideways() ? wall : window).scrollTo(opts);
};

/* ------------------------------------------------ the map is the scrollbar */

let stops = []; // where each camera starts on the wall, plus where the last one ends
const measure = () => {
  stops = [...cams.map(at), at(end)];
  // Each camera's segment is as long as its real stretch of the wall.
  links.forEach((a, i) => a.style.setProperty('--n', Math.round(stops[i + 1] - stops[i])));
};

// Wall position -> x on the map. Each camera's segment covers exactly that camera's stretch.
const toMap = (p) => {
  let i = stops.findLastIndex((s) => p >= s);
  if (i < 0) return links[0].offsetLeft;
  if (i >= cams.length) i = cams.length - 1;
  const t = Math.min(1, (p - stops[i]) / (stops[i + 1] - stops[i]));
  return links[i].offsetLeft + t * links[i].offsetWidth;
};
// x on the map -> wall position.
const toWall = (x) => {
  let i = links.findLastIndex((a) => x >= a.offsetLeft);
  if (i < 0) return 0;
  const t = Math.min(1, (x - links[i].offsetLeft) / links[i].offsetWidth);
  return stops[i] + t * (stops[i + 1] - stops[i]);
};

let current = -1;
let ready = false; // leave an incoming #camera link alone until the page has settled
const draw = () => {
  const p = pos();
  const x0 = toMap(p);
  const x1 = Math.max(x0 + 14, toMap(p + span() - 2 * lead()));
  here.style.setProperty('--x', `${x0}px`);
  here.style.setProperty('--w', `${x1 - x0}px`);

  const i = Math.max(0, Math.min(cams.length - 1, stops.findLastIndex((s) => p + span() * 0.3 >= s)));
  if (i === current) return;
  current = i;
  links.forEach((a, n) => (n === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  if (map.scrollWidth > map.clientWidth) map.scrollTo({ left: links[i].offsetLeft - 20, behavior: 'smooth' });
  if (ready) history.replaceState(null, '', i ? `#${cams[i].id}` : location.pathname); // a link straight to this camera
};

let queued = false;
const onScroll = () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; draw(); });
};
const relayout = () => { measure(); current = -1; draw(); };

wall.addEventListener('scroll', onScroll, { passive: true });
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', relayout);
narrow.addEventListener('change', relayout);
addEventListener('load', () => { relayout(); ready = true; });
document.fonts?.ready.then(relayout);
relayout();

links.forEach((a, i) => a.addEventListener('click', (e) => {
  e.preventDefault();
  if (dragged) return;
  go(stops[i]);
}));

// Drag anywhere on the map to walk the wall.
let dragging = false;
let dragged = false;
let downX = 0;
const mapX = (e) => e.clientX - map.getBoundingClientRect().left + map.scrollLeft;
map.addEventListener('pointerdown', (e) => {
  if (!sideways() || e.button !== 0) return;
  dragging = true;
  dragged = false;
  downX = e.clientX;
});
addEventListener('pointermove', (e) => {
  if (!dragging) return;
  if (!dragged && Math.abs(e.clientX - downX) < 5) return;
  if (!dragged) { dragged = true; map.classList.add('is-dragging'); map.setPointerCapture(e.pointerId); }
  go(toWall(mapX(e)) - span() / 2 + lead(), false);
});
const drop = () => { dragging = false; map.classList.remove('is-dragging'); setTimeout(() => { dragged = false; }); };
addEventListener('pointerup', drop);
addEventListener('pointercancel', drop);
map.addEventListener('dragstart', (e) => e.preventDefault());

/* ------------------------------------------------------------ walking it */

// A mouse wheel walks the wall sideways.
wall.addEventListener('wheel', (e) => {
  if (!sideways() || e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
  e.preventDefault();
  wall.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 32 : 1);
}, { passive: false });

// Arrow keys step one whole frame; number keys jump to a camera.
const frames = [...wall.querySelectorAll('.plate, .ph, .end')];
let aim = null; // where a step in flight is heading, so quick presses add up
let settle;
wall.addEventListener('scroll', () => { clearTimeout(settle); settle = setTimeout(() => { aim = null; }, 150); }, { passive: true });
const step = (dir) => {
  const p = aim ?? pos();
  const marks = frames.map(at);
  const next = dir > 0 ? marks.find((m) => m > p + 4) : marks.findLast((m) => m < p - 4);
  if (next === undefined) return;
  aim = next;
  go(next);
};
addEventListener('keydown', (e) => {
  if (viewer.open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (/^[1-9]$/.test(e.key) && cams[e.key - 1]) return go(stops[e.key - 1]);
  if (!sideways()) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  else if (e.key === 'Home') { e.preventDefault(); go(0); }
  else if (e.key === 'End') { e.preventDefault(); go(at(end)); }
});

end.querySelector('a').addEventListener('click', (e) => { e.preventDefault(); go(0); });

// Drag the wall with a mouse; letting go settles on the next whole frame that way.
let grab = null;
let pulled = false; // true for the click that ends a drag, so it does not open a photo
wall.addEventListener('pointerdown', (e) => {
  if (!sideways() || e.pointerType !== 'mouse' || e.button !== 0) return;
  grab = { x: e.clientX, from: wall.scrollLeft, moved: false };
});
addEventListener('pointermove', (e) => {
  if (!grab) return;
  const dx = e.clientX - grab.x;
  if (!grab.moved && Math.abs(dx) < 6) return;
  grab.moved = true;
  wall.classList.add('is-dragging');
  wall.scrollLeft = grab.from - dx;
});
const letGo = (e) => {
  if (!grab) return;
  const { moved, x } = grab;
  grab = null;
  if (!moved) return;
  wall.classList.remove('is-dragging');
  pulled = true;
  setTimeout(() => { pulled = false; });
  aim = null;
  step(e.clientX < x ? 1 : -1);
};
addEventListener('pointerup', letGo);
addEventListener('pointercancel', letGo);
wall.addEventListener('click', (e) => { if (pulled) { e.preventDefault(); e.stopPropagation(); } }, true);
wall.addEventListener('dragstart', (e) => e.preventDefault());

/* ----------------------------------------------------------------- viewer */

const viewer = document.getElementById('viewer');
const big = viewer.insertBefore(new Image(), viewer.firstChild);
const camName = document.getElementById('viewer-cam');
const count = document.getElementById('viewer-count');
let shown = -1;

const show = (i) => {
  shown = (i + photos.length) % photos.length;
  const a = photos[shown];
  const small = a.querySelector('img');
  const cam = a.closest('.cam');
  const set = [...cam.querySelectorAll('.ph')];
  // The wall copy shows at once; the full file replaces it when it has arrived.
  big.width = a.dataset.w;
  big.height = a.dataset.h;
  big.alt = small.alt;
  big.src = small.currentSrc || small.src;
  const full = new Image();
  full.onload = () => { if (photos[shown] === a) big.src = full.src; };
  full.src = a.href;
  camName.textContent = cam.dataset.name;
  count.textContent = `${set.indexOf(a) + 1} / ${set.length}`;
};

// Run a change as a view transition where the browser can, with the photo as the shared element.
const morph = (from, change) => {
  if (!document.startViewTransition || still.matches) return change();
  from.style.viewTransitionName = 'shot';
  const t = document.startViewTransition(() => { from.style.viewTransitionName = ''; change(); });
  t.finished.finally(() => { big.style.viewTransitionName = ''; photos.forEach((p) => (p.firstChild.style.viewTransitionName = '')); });
};

const open = (i) => {
  show(i);
  morph(photos[i].firstChild, () => { big.style.viewTransitionName = 'shot'; viewer.showModal(); });
};
const close = () => {
  const a = photos[shown];
  // Leave the visitor on the wall at the photo they were last looking at.
  go(at(a) - (span() - a.offsetWidth) / 2 + lead(), false);
  morph(big, () => { big.style.viewTransitionName = ''; a.firstChild.style.viewTransitionName = 'shot'; viewer.close(); });
  a.focus({ preventScroll: true });
};

photos.forEach((a, i) => a.addEventListener('click', (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return; // let people open the file in a new tab
  e.preventDefault();
  open(i);
}));
document.getElementById('viewer-prev').addEventListener('click', () => show(shown - 1));
document.getElementById('viewer-next').addEventListener('click', () => show(shown + 1));
document.getElementById('viewer-close').addEventListener('click', close);
big.addEventListener('click', () => { if (!flicked) close(); });
big.draggable = false;

// Drag sideways with a mouse to step, the same as a swipe.
let flickX = null;
let flicked = false;
viewer.addEventListener('pointerdown', (e) => { flickX = e.pointerType === 'mouse' && e.button === 0 ? e.clientX : null; });
viewer.addEventListener('pointerup', (e) => {
  if (flickX === null) return;
  const dx = e.clientX - flickX;
  flickX = null;
  if (Math.abs(dx) < 50) return;
  flicked = true;
  setTimeout(() => { flicked = false; });
  show(shown + (dx < 0 ? 1 : -1));
});
viewer.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
// Swipe sideways to step on touch screens.
let touchX = null;
viewer.addEventListener('touchstart', (e) => { touchX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
viewer.addEventListener('touchend', (e) => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  touchX = null;
  if (Math.abs(dx) > 50) show(shown + (dx < 0 ? 1 : -1));
}, { passive: true });
viewer.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') show(shown + 1);
  else if (e.key === 'ArrowLeft') show(shown - 1);
});
