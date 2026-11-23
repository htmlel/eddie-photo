import {
  FAN_LEAVES, OPEN_FOLD, PAGE_ASPECT, STRIPS, clamp, createDeck, fanPose, foldAngles, pageHeight,
  releaseGoal, riffleTo, snap, step, turn, turnedCount,
} from './motion.js';
import { fittedBox, moved, readSaved, readTexts, resized } from './layout.js';
import { deletePhoto, loadPhotos, savePhoto } from './photo-store.js';
import { bookLeaves, leaves as allLeaves } from './art.js';

// A published copy is view-only and carries its photos and words in album.json.
const published = document.documentElement.hasAttribute('data-published');
const album = published
  ? await fetch(new URL('album.json', import.meta.url)).then((response) => response.json()).catch(() => ({}))
  : null;
const albumPhotos = (album?.photos ?? []).filter(({ folio, file, ratio }) => Number.isInteger(folio) && typeof file === 'string' && ratio > 0);
// Visitors never see the sample pictures: a published book is built from its own photos.
const leaves = published ? bookLeaves(Math.max(0, ...albumPhotos.map(({ folio }) => folio))) : allLeaves;
if (published) leaves.filter((leaf) => !leaf.board).flatMap((leaf) => [leaf.front, leaf.back]).forEach((side, i) => { side.label = i + 1; });

const root = document.getElementById('book');
const rig = root.querySelector('.rig');
const announcer = root.querySelector('.sr');
const deck = createDeck(leaves.length);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const last = leaves.length - 1;
const TILT = 0; // top-down: the book doesn't lean toward the pointer
const SHADOW = 0.6;
const BLOCK = 0.02; // thickness of all the paper, in page heights
const BOARD = 0.004; // thickness of each cover
const LAYOUT_KEY = 'album-layout-v1';
const TEXT_KEY = 'album-text-v1';
let arranging = false;

const div = (className, parent) => {
  const node = document.createElement('div');
  node.className = className;
  parent?.append(node);
  return node;
};

function face(side, which) {
  const node = div(`face ${side.kind} ${which}`);
  if (side.folio) node.dataset.folio = side.folio;
  for (const { id } of side.photos ?? []) {
    const slot = div('slot', node);
    slot.dataset.photo = id;
    // Every copy of a photo reads the same variables, so a change updates the turning strips too.
    for (const [prop, key] of [['left', 'x'], ['top', 'y'], ['width', 'w'], ['height', 'h'], ['z-index', 'z'], ['background-image', 'art'], ['display', 'show']]) {
      slot.style.setProperty(prop, `var(--p${id}-${key})`);
    }
  }
  const text = (className, key, placeholder) => {
    const element = div(className, node);
    element.dataset.text = key;
    element.dataset.placeholder = placeholder;
  };
  if (side.kind === 'cover') text('title', 'cover', 'Add a title');
  if (side.text) text('note', side.text, 'Add text');
  if (side.caption) {
    text('caption', `caption-${side.folio}`, 'Add a caption');
    div('folio', node).textContent = String(side.label ?? side.folio).padStart(2, '0');
  }
  return node;
}

const castRight = div('cast right', rig);
const castLeft = div('cast left', rig);
const ground = div('ground', rig);
// The solid part of the book under each open page: its bottom and outer edges show the paper and cover.
const stack = (side) => {
  const node = div(`stack ${side}`, rig);
  node.sheets = div('sheets', node);
  div('edge bottom', node);
  div('edge outer', node);
  return node;
};
// Each layer is a 1px offset, so the paper reads as fine lines along the outer and bottom edges.
function showSheets(node, pages, hasBoard, side) {
  const count = pages ? 2 + Math.round((6 * pages) / Math.max(1, leaves.length - 2)) : 0;
  const key = `${count}-${hasBoard}`;
  if (node.edgeKey === key) return;
  node.edgeKey = key;
  node.sheets.hidden = !count && !hasBoard;
  const layers = [];
  for (let k = 1; k <= count; k++) layers.push(`${side * k}px ${k}px 0 ${k % 2 ? '#f4f0e7' : '#c8c2b5'}`);
  if (hasBoard) for (let k = count + 1; k <= count + 2; k++) layers.push(`${side * k}px ${k}px 0 #141414`);
  node.sheets.style.boxShadow = layers.length ? layers.join(',') : 'none';
}
const stackRight = stack('right');
const stackLeft = stack('left');

const nodes = leaves.map((leaf) => {
  const node = div(leaf.board ? 'leaf board' : 'leaf', rig);
  node.hidden = true;
  div('flat front', node).append(face(leaf.front, 'front'));
  div('flat back', node).append(face(leaf.back, 'back'));
  const strips = [];
  const fronts = [];
  const backs = [];
  let parent = node;
  for (let k = 0; k < STRIPS; k++) {
    const strip = div(k ? 'strip' : 'strip first', parent);
    const frontSide = div('side', strip);
    const frontFace = face(leaf.front, 'front');
    frontFace.style.left = `calc(var(--lw) * ${-k / STRIPS})`;
    frontSide.append(frontFace);
    fronts.push(div('shade', frontSide));
    const backSide = div('side b', strip);
    const backFace = face(leaf.back, 'back');
    backFace.style.left = `calc(var(--lw) * ${-(STRIPS - 1 - k) / STRIPS})`;
    backSide.append(backFace);
    backs.push(div('shade', backSide));
    strips.push(strip);
    parent = strip;
  }
  return { node, strips, fronts, backs };
});

const angles = Array(STRIPS);
const isMoving = (i) => i === deck.drag || i === deck.hover || (deck.p[i] > 0 && deck.p[i] < 1);
// The V only exists while the book is open; a shut book lies flat.
const openFold = () => OPEN_FOLD * clamp(deck.p[0] - deck.p[last], 0, 1);
const darkness = (angle) => 0.5 * SHADOW * (angle <= 90 ? (angle / 90) ** 1.35 : 1);

function paintLeaf(i) {
  const { p, bend, skew } = deck;
  const n = nodes[i];
  const stiffness = leaves[i].board || i === closing?.leaf ? 0.22 : 1; // covers are board, so they barely bend
  foldAngles(p[i], bend[i] * stiffness, angles, openFold());
  const lift = (p[i] < 0.5 ? leaves.length - i : i + 1) * 0.35 + 0.6;
  const shear = skew[i] * 5 * Math.sin(Math.PI * p[i]) * (leaves[i].board ? 0.3 : 1);
  n.node.style.transform = `translateZ(${lift.toFixed(2)}px) skewY(${shear.toFixed(3)}deg)`;
  // Repainting shading is the slow part, and nobody can see it on pages flying past in a riffle.
  const shaded = deck.p.filter((value) => value > 0 && value < 1).length <= 2;
  if (!shaded && n.shaded) {
    for (const shade of [...n.fronts, ...n.backs]) shade.style.background = 'none';
  }
  n.shaded = shaded;
  let previous = 0;
  for (let k = 0; k < STRIPS; k++) {
    n.strips[k].style.transform = `rotateY(${(previous - angles[k]).toFixed(3)}deg)`;
    previous = angles[k];
    if (!shaded) continue;
    const inner = k ? (angles[k - 1] + angles[k]) / 2 : angles[0];
    const outer = k < STRIPS - 1 ? (angles[k] + angles[k + 1]) / 2 : angles[k];
    const curve = Math.abs((k < STRIPS - 1 ? angles[k + 1] : angles[k]) - (k ? angles[k - 1] : angles[k]));
    const shine = `linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,${(Math.min(0.32, curve * 0.02) * SHADOW).toFixed(3)}), rgba(255,255,255,0))`;
    n.fronts[k].style.background = `linear-gradient(90deg, rgba(0,0,0,${darkness(inner).toFixed(3)}), rgba(0,0,0,${darkness(outer).toFixed(3)})), ${shine}`;
    n.backs[k].style.background = `linear-gradient(90deg, rgba(0,0,0,${darkness(180 - outer).toFixed(3)}), rgba(0,0,0,${darkness(180 - inner).toFixed(3)})), ${shine}`;
  }
}

function castShadow(target, i, onRight) {
  let background = 'none';
  if (i >= 0 && i <= last && isMoving(i)) {
    foldAngles(deck.p[i], deck.bend[i] * (leaves[i].board ? 0.22 : 1), angles, openFold());
    const reach = Math.cos((angles[STRIPS - 1] * Math.PI) / 180);
    const alpha = (SHADOW * 0.5 * Math.sin(Math.PI * deck.p[i]) ** 0.6).toFixed(3);
    if (onRight && reach > 0) {
      const at = reach * 100;
      background = `linear-gradient(90deg, transparent ${Math.max(0, at - 1).toFixed(2)}%, rgba(0,0,0,${alpha}) ${at.toFixed(2)}%, transparent ${Math.min(100, at + 24).toFixed(2)}%)`;
    } else if (!onRight && reach < 0) {
      const at = (1 + reach) * 100;
      background = `linear-gradient(90deg, transparent ${Math.max(0, at - 24).toFixed(2)}%, rgba(0,0,0,${alpha}) ${at.toFixed(2)}%, transparent ${Math.min(100, at + 1).toFixed(2)}%)`;
    }
  }
  target.style.background = background;
}

function paint() {
  const { p } = deck;
  const swing = closing ? p[closing.leaf] : 0;
  const shift = closing ? closing.from + (-0.5 - closing.from) * (1 - swing) : -0.5 * (1 - p[0]) + 0.5 * p[last];
  root.style.setProperty('--shift', shift.toFixed(4));
  root.style.setProperty('--tilt', `${deck.tilt.toFixed(3)}deg`);
  root.style.setProperty('--open', (p[0] - p[last]).toFixed(4));
  const fold = openFold();
  root.style.setProperty('--fold', `${fold.toFixed(3)}deg`);
  const share = p.reduce((sum, value) => sum + value, 0) / p.length;
  const block = size.ph * BLOCK;
  const board = size.ph * BOARD;
  const leftBoard = p[0] > 0.5 ? board : 0;
  const rightBoard = p[last] < 0.5 ? board : 0;
  stackLeft.style.setProperty('--t', `${(block * share + leftBoard).toFixed(2)}px`);
  stackLeft.style.setProperty('--c', `${leftBoard.toFixed(2)}px`);
  stackRight.style.setProperty('--t', `${(block * (1 - share) + rightBoard).toFixed(2)}px`);
  stackRight.style.setProperty('--c', `${rightBoard.toFixed(2)}px`);
  const reachLeft = closing ? swing : p[0];
  const reachRight = closing ? (closing.from ? 1 - swing : 1) : 1 - p[last];
  ground.style.left = `${(-reachLeft * size.pw).toFixed(2)}px`;
  ground.style.width = `${((reachLeft + reachRight) * size.pw).toFixed(2)}px`;
  // Only sheets that have landed count, and a cover only counts while it is lying on that side.
  let pagesLeft = 0;
  let pagesRight = 0;
  for (let i = 1; i < last; i++) {
    if (p[i] === 1) pagesLeft++;
    else if (p[i] === 0) pagesRight++;
  }
  const landing = closing && swing < 0.12; // the book is nearly shut, so its full block is under the cover again
  showSheets(stackRight, landing ? leaves.length - 2 : pagesRight, landing || p[last] === 0, 1);
  showSheets(stackLeft, closing ? 0 : pagesLeft, !closing && p[0] === 1, -1);
  ground.style.setProperty('--drop', `${(block + board + 1).toFixed(2)}px`);

  let topRight = -1;
  let topLeft = -1;
  for (let i = 0; i <= last; i++) {
    if (isMoving(i)) continue;
    if (p[i] === 0 && topRight < 0) topRight = i;
    if (p[i] === 1) topLeft = i;
  }

  nodes.forEach(({ node }, i) => {
    const moving = isMoving(i);
    const onLeft = p[i] === 1;
    const behind = moving ? -1 : onLeft ? topLeft - i : i - topRight;
    // In a long riffle only every few flying pages are drawn: nobody can count them, and each one is costly.
    const drawn = stride === 1 || i === deck.drag || leaves[i].board || i % stride === 0;
    node.hidden = i < closing?.leaf || !(moving ? drawn : behind >= 0 && behind <= FAN_LEAVES);
    node.inert = behind !== 0; // only the open pages can be arranged
    node.classList.toggle('moving', moving);
    node.classList.toggle('at-left', !moving && onLeft);
    if (node.hidden) return;
    if (!nodes[i].near) {
      nodes[i].near = true;
      for (const side of [leaves[i].front, leaves[i].back]) for (const { id } of side.photos ?? []) place(id);
    }
    if (moving) {
      node.style.setProperty('--dim', 1);
      paintLeaf(i);
      return;
    }
    const pose = fanPose(behind, onLeft ? -1 : 1, fold);
    node.style.setProperty('--dim', pose.dim);
    node.style.transform = behind
      ? `translate3d(${(pose.x * size.pw).toFixed(2)}px, 0, ${(pose.z * size.ph).toFixed(2)}px) rotateY(${pose.angle}deg)`
      : `translateZ(.2px) rotateY(${(onLeft ? fold : -fold).toFixed(3)}deg)`;
  });

  castShadow(castRight, topRight >= 0 ? topRight - 1 : -1, true);
  castShadow(castLeft, topLeft >= 0 ? topLeft + 1 : -1, false);

  const spread = `Spread ${turnedCount(deck) + 1} of ${leaves.length + 1}`;
  if (announcer.textContent !== spread) {
    announcer.textContent = spread;
    syncTools();
  }
}

let frame = 0;
let stride = 1;
let closing = null; // while the book shuts: the one sheet swinging over, and where the book started
let clock = 0;
function tick(now) {
  frame = 0;
  // Small fixed steps keep the page speed the same when a slower device drops frames.
  let left = clamp((now - clock) / 1000, 1 / 240, 0.12);
  clock = now;
  let busy = false;
  while (left > 0) {
    const slice = Math.min(left, 1 / 60);
    busy = step(deck, slice, now);
    left -= slice;
  }
  if (!busy) stride = 1;
  if (!busy && closing) finishClosing();
  paint();
  if (busy) frame = requestAnimationFrame(tick);
}
function wake() {
  if (frame) return;
  clock = performance.now();
  frame = requestAnimationFrame(tick);
}

// Shuts the book in one motion: the open left page swings over and becomes the front cover as it lands.
function closeBook() {
  if (closing) return;
  if (calm.matches) { goTo(0); return; }
  stride = 1;
  snap(deck);
  const turned = turnedCount(deck);
  if (!turned) { paint(); return; }
  closing = { leaf: turned - 1, from: turned === leaves.length ? 0.5 : 0 };
  nodes[closing.leaf].node.classList.add('closing');
  deck.goal[closing.leaf] = 0;
  deck.v[closing.leaf] = -0.5;
  wake();
}
function finishClosing() {
  nodes[closing.leaf].node.classList.remove('closing');
  closing = null;
  deck.goal.fill(0);
  snap(deck);
}

function go(direction) {
  if (closing) return;
  if (!turn(deck, direction)) return;
  if (calm.matches) { snap(deck); paint(); } else wake();
}
function goTo(target) {
  if (closing) return;
  stride = Math.max(1, Math.ceil(Math.abs(target - turnedCount(deck)) / 7));
  riffleTo(deck, target, performance.now());
  if (calm.matches) {
    deck.goal.forEach((_, i) => { deck.goal[i] = i < target ? 1 : 0; });
    snap(deck);
    paint();
  } else wake();
}

let size = { ph: 1, pw: 1 };
function measure() {
  const ph = pageHeight(root.clientWidth, root.clientHeight);
  size = { ph, pw: ph * PAGE_ASPECT };
  root.style.setProperty('--ph', `${ph}px`);
  root.style.setProperty('--pw', `${size.pw}px`);
}

// Pointer position in book terms: u is page-widths from the spine, v is -1..1 down the page.
function locate(event) {
  const box = root.getBoundingClientRect();
  const shift = -0.5 * (1 - deck.p[0]) + 0.5 * deck.p[last];
  const u = (event.clientX - box.left - box.width / 2 - shift * size.pw) / size.pw;
  const v = (event.clientY - box.top - box.height / 2) / (size.ph / 2);
  let side = 0;
  if (Math.abs(v) <= 1) {
    if (u >= 0 && u <= 1 && deck.p[last] < 0.5) side = 1;
    else if (u < 0 && u >= -1 && deck.p[0] > 0.5) side = -1;
  }
  return { u, v, side, height: (event.clientY - box.top - box.height / 2) / Math.max(1, box.height / 2) };
}

const cursor = (value) => { if (root.style.cursor !== value) root.style.cursor = value; };
let press = null;

root.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || arranging || closing) return;
  const at = locate(event);
  if (!at.side) return;
  press = { id: event.pointerId, side: at.side, x: event.clientX, y: event.clientY, u: at.u, v: clamp(at.v, -1, 1), live: false, leaf: -1, edge: 0, speed: 0, time: performance.now() };
  try { root.setPointerCapture(event.pointerId); } catch { /* the pointer is already gone */ }
});

root.addEventListener('pointermove', (event) => {
  const at = locate(event);
  const mouse = event.pointerType === 'mouse';
  if (mouse && !calm.matches && !arranging) {
    const tilt = clamp(-at.height, -1, 1) * TILT;
    if (Math.abs(tilt - deck.tiltGoal) > 0.05) { deck.tiltGoal = tilt; wake(); }
  }

  if (press && press.id === event.pointerId) {
    if (!press.live) {
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) < 6 || calm.matches) return;
      const turned = turnedCount(deck);
      const leaf = press.side > 0 ? turned : turned - 1;
      if (leaf < 0 || leaf > last) { press = null; return; }
      deck.queue.length = 0;
      deck.hover = -1;
      deck.drag = leaf;
      Object.assign(press, { live: true, leaf, edge: Math.cos(Math.PI * deck.p[leaf]), u: at.u, time: performance.now() });
      deck.dragSkew = press.v;
      cursor('grabbing');
    }
    const progress = Math.acos(clamp(press.edge + at.u - press.u, -1, 1)) / Math.PI;
    const now = performance.now();
    press.speed = press.speed * 0.55 + ((progress - deck.p[press.leaf]) / (Math.max(1, now - press.time) / 1000)) * 0.45;
    press.time = now;
    deck.p[press.leaf] = progress;
    deck.v[press.leaf] = press.speed;
    deck.dragBend = press.side * 0.8 + clamp(press.speed * 0.25, -0.7, 0.7);
    wake();
    return;
  }

  if (!mouse || calm.matches || press || arranging) return;
  const turned = turnedCount(deck);
  const nearCorner = Math.abs(at.v) > 0.5;
  let leaf = -1;
  let lifted = 0;
  if (at.side > 0 && at.u > 0.78 && nearCorner && turned <= last && (deck.hover === turned || (deck.p[turned] === 0 && deck.goal[turned] === 0))) {
    leaf = turned;
    lifted = 0.05;
  } else if (at.side < 0 && at.u < -0.78 && nearCorner && turned > 0 && (deck.hover === turned - 1 || (deck.p[turned - 1] === 1 && deck.goal[turned - 1] === 1))) {
    leaf = turned - 1;
    lifted = 0.95;
  }
  if (leaf !== deck.hover || (leaf >= 0 && Math.abs(deck.hoverSkew - at.v) > 0.05)) {
    deck.hover = leaf;
    deck.hoverP = lifted;
    deck.hoverSkew = leaf >= 0 ? clamp(at.v, -1, 1) : 0;
    wake();
  }
  cursor(leaf >= 0 ? 'grab' : at.side ? 'pointer' : '');
});

root.addEventListener('pointerup', (event) => {
  if (!press || press.id !== event.pointerId) return;
  const released = press;
  press = null;
  const dx = event.clientX - released.x;
  if (released.live) {
    // The book recentres under a finger as it opens, so a clear swipe must count even if the page is short of halfway.
    const swiped = event.pointerType === 'touch' && -dx * released.side > size.pw * 0.35;
    deck.goal[released.leaf] = swiped ? (released.side > 0 ? 1 : 0) : releaseGoal(deck.p[released.leaf], released.speed);
    deck.v[released.leaf] = clamp(released.speed, -6, 6);
    deck.drag = -1;
    cursor('');
    wake();
    return;
  }
  if (calm.matches && Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
  else if (Math.hypot(dx, event.clientY - released.y) < 6) go(released.side);
});

root.addEventListener('pointercancel', (event) => {
  if (!press || press.id !== event.pointerId) return;
  if (press.live) {
    deck.goal[press.leaf] = deck.p[press.leaf] > 0.5 ? 1 : 0;
    deck.drag = -1;
  }
  press = null;
  cursor('');
  wake();
});

root.addEventListener('pointerleave', () => {
  if (press?.live) return;
  deck.hover = -1;
  deck.tiltGoal = 0;
  cursor('');
  wake();
});

root.addEventListener('dblclick', (event) => { if (!arranging && !locate(event).side) closeBook(); });

// Stops the browser scrolling or swiping back while a page is held.
root.addEventListener('touchmove', (event) => { if (press?.live && event.cancelable) event.preventDefault(); }, { passive: false });

root.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') go(1);
  else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') go(-1);
  else if (event.key === 'Home') closeBook();
  else if (event.key === 'End') goTo(leaves.length);
  else return;
  event.preventDefault();
});

// Arranging photos
const photos = leaves.flatMap((leaf, index) => [leaf.front, leaf.back].flatMap((side) => (
  (side.photos ?? []).map((photo) => ({ ...photo, index, side }))
)));
const byId = new Map(photos.map((photo) => [photo.id, photo]));
const defaults = Object.fromEntries(photos.map(({ id, x, y, w, h }) => [id, { x, y, w, h }]));
const readStore = () => { try { return localStorage.getItem(LAYOUT_KEY); } catch { return null; } };
const boxes = readSaved(album ? JSON.stringify(album.boxes ?? {}) : readStore(), defaults);
const save = () => { try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(boxes)); } catch { /* private browsing: the layout lasts until reload */ } };

const pages = leaves.flatMap((leaf) => [leaf.front, leaf.back]).filter((side) => side.photos);
const own = new Map(); // page number -> the person's photo on that page
for (const { folio, file, ratio } of albumPhotos) own.set(folio, { ratio, url: new URL(file, import.meta.url).href });

const textLimits = { cover: 40, 'inside-front': 600, 'inside-back': 600, rear: 600 };
for (const side of pages) textLimits[`caption-${side.folio}`] = 36;
const readTextStore = () => { try { return localStorage.getItem(TEXT_KEY); } catch { return null; } };
const texts = readTexts(album ? JSON.stringify(album.texts ?? {}) : readTextStore(), textLimits);
const saveTexts = () => { try { localStorage.setItem(TEXT_KEY, JSON.stringify(texts)); } catch { /* private browsing: the words last until reload */ } };

function defaultText(key) {
  if (key === 'cover') return leaves[0].front.title;
  if (!key.startsWith('caption-')) return '';
  const folio = Number(key.slice('caption-'.length));
  // The sample captions describe the sample pictures, so they go when a real photo arrives.
  return own.has(folio) || published ? '' : pages.find((side) => side.folio === folio).caption;
}

// The flat page and every turning strip hold their own copy of the words.
function showText(key, except) {
  const words = texts[key] ?? defaultText(key);
  for (const node of rig.querySelectorAll(`[data-text="${key}"]`)) {
    if (node !== except) node.textContent = words;
  }
}

function place(id) {
  const photo = byId.get(id);
  const style = nodes[photo.index].node.style;
  const box = boxes[id];
  for (const key of ['x', 'y', 'w', 'h']) style.setProperty(`--p${id}-${key}`, `${box[key]}%`);
  style.setProperty(`--p${id}-z`, box.z);
  const mine = own.get(photo.side.folio);
  const lead = photo.side.photos[0].id === id;
  // A photo's address is only set once its page is near the open one, so the rest don't download yet.
  style.setProperty(`--p${id}-art`, nodes[photo.index].near ? `url("${mine && lead ? mine.url : photo.art}")` : 'none');
  style.setProperty(`--p${id}-show`, (mine ? !lead : published) ? 'none' : 'block');
  showText(`caption-${photo.side.folio}`);
}

function layOut(side) {
  for (const { id } of side.photos) boxes[id] = { ...defaults[id], z: 0 };
  const mine = own.get(side.folio);
  if (mine) boxes[side.photos[0].id] = fittedBox(mine.ratio);
  side.photos.forEach(({ id }) => place(id));
}

// Puts a photo on top of the others on its page, keeping the stacking numbers small.
function raise(id) {
  const peers = byId.get(id).side.photos.map((photo) => photo.id).filter((other) => other !== id);
  peers.sort((a, b) => boxes[a].z - boxes[b].z);
  [...peers, id].forEach((other, rank) => { boxes[other].z = rank + 1; place(other); });
}

const flatSlots = [...rig.querySelectorAll('.flat .slot')];
let held = null;
for (const slot of flatSlots) {
  const id = slot.dataset.photo;
  div('grip', slot);
  slot.setAttribute('aria-label', `Page ${byId.get(id).side.folio}, photo ${Number(id.split('-')[1]) + 1}. Arrow keys move it, Shift and arrow keys resize it.`);
  slot.addEventListener('pointerdown', (event) => {
    if (!arranging || event.button !== 0) return;
    event.stopPropagation();
    slot.setPointerCapture(event.pointerId);
    raise(id);
    const pageBox = slot.parentElement.getBoundingClientRect();
    held = { pointer: event.pointerId, resize: event.target !== slot, x: event.clientX, y: event.clientY, width: pageBox.width, height: pageBox.height, box: { ...boxes[id] } };
  });
  slot.addEventListener('pointermove', (event) => {
    if (held?.pointer !== event.pointerId) return;
    const dx = ((event.clientX - held.x) / held.width) * 100;
    const dy = ((event.clientY - held.y) / held.height) * 100;
    boxes[id] = held.resize ? resized(held.box, dx, dy) : moved(held.box, dx, dy);
    place(id);
  });
  const drop = (event) => {
    if (held?.pointer !== event.pointerId) return;
    held = null;
    save();
  };
  slot.addEventListener('pointerup', drop);
  slot.addEventListener('pointercancel', drop);
  slot.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!arranging || !step) return;
    event.preventDefault();
    event.stopPropagation();
    boxes[id] = (event.shiftKey ? resized : moved)(boxes[id], step[0], step[1]);
    place(id);
    save();
  });
}
photos.forEach(({ id }) => place(id));
Object.keys(textLimits).forEach((key) => showText(key));

const textLabels = { cover: 'Cover title', 'inside-front': 'Inside front cover text', 'inside-back': 'Inside back cover text', rear: 'Back cover text' };
const editableTexts = [...rig.querySelectorAll('.flat [data-text]')];
for (const node of editableTexts) {
  const key = node.dataset.text;
  const singleLine = key === 'cover' || key.startsWith('caption-');
  node.setAttribute('aria-label', textLabels[key] ?? `Caption for page ${key.slice('caption-'.length)}`);
  node.addEventListener('input', () => {
    if (node.textContent.length > textLimits[key]) {
      node.textContent = node.textContent.slice(0, textLimits[key]);
      getSelection().selectAllChildren(node);
      getSelection().collapseToEnd();
    }
    texts[key] = node.textContent;
    saveTexts();
    showText(key, node);
  });
  node.addEventListener('keydown', (event) => {
    event.stopPropagation(); // typing must not turn the page
    if (event.key === 'Escape' || (event.key === 'Enter' && singleLine)) {
      event.preventDefault();
      node.blur();
    }
  });
  node.addEventListener('blur', () => {
    if (!(key in texts)) return; // clicked in and out without changing anything
    texts[key] = node.textContent.trim();
    saveTexts();
    showText(key);
  });
}

const arrangeButton = document.getElementById('arrange');
const prevButton = document.getElementById('prev');
const nextButton = document.getElementById('next');
const closeButton = document.getElementById('close-book');
const resetButton = document.getElementById('reset');
const hint = document.querySelector('.hint');

function syncTools() {
  const turned = turnedCount(deck);
  prevButton.disabled = turned <= 0;
  nextButton.disabled = turned >= leaves.length;
  closeButton.hidden = turned === 0;
  resetButton.hidden = !arranging || turned === 0 || turned === leaves.length; // closed covers have no photos to reset
  clearCoverButton.hidden = !(coverUrl && turned === 0); // only offered while looking at the cover
}

function setArranging(on) {
  if (document.activeElement?.isContentEditable) document.activeElement.blur();
  arranging = on;
  root.classList.toggle('arranging', on);
  deck.hover = -1;
  deck.tiltGoal = 0;
  cursor('');
  arrangeButton.querySelector('span').textContent = on ? 'Done' : 'Edit';
  arrangeButton.title = on ? 'Done editing' : 'Edit photos and text';
  arrangeButton.setAttribute('aria-label', arrangeButton.title);
  arrangeButton.setAttribute('aria-pressed', String(on));
  hint.hidden = !on;
  for (const node of editableTexts) {
    if (on) node.setAttribute('contenteditable', 'plaintext-only');
    else node.removeAttribute('contenteditable');
  }
  for (const slot of flatSlots) {
    if (on) { slot.tabIndex = 0; slot.setAttribute('role', 'button'); }
    else { slot.removeAttribute('tabindex'); slot.removeAttribute('role'); }
  }
  syncTools();
  wake();
}

arrangeButton.addEventListener('click', () => setArranging(!arranging));
prevButton.addEventListener('click', () => go(-1));
nextButton.addEventListener('click', () => go(1));
closeButton.addEventListener('click', closeBook);
resetButton.addEventListener('click', () => {
  const turned = turnedCount(deck);
  const open = [leaves[turned - 1]?.back, leaves[turned]?.front];
  for (const side of open) if (side?.photos) layOut(side);
  save();
});

// The person's own photos
const MAX_PHOTO_SIDE = 1800; // keeps page turns smooth and storage small; still sharp at full-screen book size
const picker = document.getElementById('picker');
const addButton = document.getElementById('add');
const statusLine = document.querySelector('.status');
const removeButtons = new Map();
const coverButton = document.getElementById('cover');
const clearCoverButton = document.getElementById('clear-cover');
const COVER = 0; // the cover is stored like a page, under a page number no real page uses
let coverUrl = null;
let coverBlob = null;
let pickFor = null;
let adding = false;
let statusTimer = 0;

function say(message, lasting = false) {
  clearTimeout(statusTimer);
  statusLine.textContent = message;
  if (!lasting) statusTimer = setTimeout(() => { statusLine.textContent = ''; }, 9000);
}

async function prepare(file) {
  const bitmap = await createImageBitmap(file); // also applies a phone photo's rotation
  try {
    const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d');
    context.fillStyle = '#fbfaf6'; // JPEG has no transparency, so see-through areas become paper
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', 0.9); });
    if (!blob) throw new Error('could not encode');
    return { blob, ratio: bitmap.width / bitmap.height };
  } finally {
    bitmap.close();
  }
}

function showOwn(folio, image) {
  const previous = own.get(folio);
  if (image) own.set(folio, { ...image, url: URL.createObjectURL(image.blob) });
  else own.delete(folio);
  if (previous) URL.revokeObjectURL(previous.url);
  removeButtons.get(folio).hidden = !image;
}

async function addPhotos(files, folio) {
  adding = true;
  addButton.disabled = true;
  say('Adding your photos…', true);
  let added = 0;
  let unreadable = 0;
  let unsaved = 0;
  let firstPage = null;
  let full = false;
  for (const file of files) {
    const target = folio ?? pages.find((side) => !own.has(side.folio))?.folio;
    if (target === undefined) { full = true; break; }
    let image;
    try {
      image = await prepare(file);
    } catch {
      unreadable += 1;
      continue;
    }
    showOwn(target, image);
    layOut(pages.find((side) => side.folio === target));
    save();
    try { await savePhoto(target, image); } catch { unsaved += 1; }
    added += 1;
    firstPage ??= target;
  }
  adding = false;
  addButton.disabled = false;
  const notes = [];
  if (added) notes.push(`Added ${added} ${added === 1 ? 'photo' : 'photos'}.`);
  if (unreadable) notes.push(`${unreadable} ${unreadable === 1 ? 'file' : 'files'} couldn't be opened. Try JPG or PNG.`);
  if (full) notes.push(added ? `${files.length - added - unreadable} didn't fit: all 12 pages are full.` : 'All 12 pages already have your photos. Use Edit to replace one.');
  if (unsaved) notes.push('Your browser could not save them, so they will be gone after a reload.');
  say(notes.join(' '), unsaved > 0);
  if (firstPage !== null && folio === undefined) goTo(Math.floor(firstPage / 2) + 1);
}

function showCover(image) {
  const previous = coverUrl;
  coverUrl = image ? URL.createObjectURL(image.blob) : null;
  coverBlob = image?.blob ?? null;
  const { style } = nodes[0].node;
  if (coverUrl) style.setProperty('--cover-art', `url("${coverUrl}")`);
  else style.removeProperty('--cover-art');
  if (previous) URL.revokeObjectURL(previous);
  syncTools();
}

async function setCoverPhoto(file) {
  adding = true;
  addButton.disabled = true;
  coverButton.disabled = true;
  say('Adding your cover…', true);
  let note = 'Cover photo added.';
  let lasting = false;
  try {
    const image = await prepare(file);
    showCover(image);
    goTo(0);
    try {
      await savePhoto(COVER, image);
    } catch {
      note = 'Your browser could not save the cover, so it will be gone after a reload.';
      lasting = true;
    }
  } catch {
    note = "That file couldn't be opened. Try JPG or PNG.";
  }
  adding = false;
  addButton.disabled = false;
  coverButton.disabled = false;
  say(note, lasting);
}

function choose(folio) {
  if (adding) return;
  pickFor = folio;
  picker.multiple = folio === undefined;
  picker.click();
}

for (const side of pages) {
  const face = rig.querySelector(`.flat .face[data-folio="${side.folio}"]`);
  const tools = div('page-tools', face);
  const pick = document.createElement('button');
  pick.type = 'button';
  pick.textContent = 'Choose photo';
  pick.setAttribute('aria-label', `Choose a photo for page ${side.folio}`);
  pick.addEventListener('click', () => choose(side.folio));
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.textContent = 'Remove';
  remove.hidden = true;
  remove.setAttribute('aria-label', `Remove your photo from page ${side.folio}`);
  remove.addEventListener('click', async () => {
    if (adding) return;
    showOwn(side.folio, null);
    layOut(side);
    save();
    try { await deletePhoto(side.folio); } catch { say('Your browser could not delete it, so it may come back after a reload.', true); }
  });
  tools.append(pick, remove);
  removeButtons.set(side.folio, remove);
}

addButton.addEventListener('click', () => choose(undefined));
coverButton.addEventListener('click', () => choose(COVER));
clearCoverButton.addEventListener('click', async () => {
  if (adding) return;
  showCover(null);
  try {
    await deletePhoto(COVER);
    say('Cover photo removed.');
  } catch {
    say('Your browser could not delete it, so it may come back after a reload.', true);
  }
});
picker.addEventListener('change', () => {
  const files = [...picker.files];
  picker.value = ''; // so choosing the same file again still counts as a change
  if (files.length && pickFor === COVER) setCoverPhoto(files[0]);
  else if (files.length) addPhotos(files, pickFor);
});

if (!published) loadPhotos().then((saved) => {
  for (const { folio, blob, ratio } of saved) {
    if (folio === COVER) {
      if (blob instanceof Blob && !coverUrl) showCover({ blob });
      continue;
    }
    const side = pages.find((candidate) => candidate.folio === folio);
    if (!side || !(blob instanceof Blob) || !(ratio > 0) || own.has(folio)) continue;
    showOwn(folio, { blob, ratio });
    side.photos.forEach(({ id }) => place(id));
  }
}).catch(() => say('Your browser is blocking saved photos, so new ones will be gone after a reload.', true));

const publishButton = document.getElementById('publish');
publishButton.addEventListener('click', async () => {
  if (adding) return;
  if (!own.size && !coverBlob) {
    say('Add a photo first, then publish.');
    return;
  }
  if (document.activeElement?.isContentEditable) document.activeElement.blur();
  adding = true;
  publishButton.disabled = true;
  say('Getting your site ready…', true);
  try {
    const { buildSite } = await import('./publish.js');
    const zip = await buildSite({ own, coverBlob, boxes, texts });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(zip);
    link.download = 'journal-site.zip';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    say('Saved journal-site.zip. Unzip it and upload everything inside to your website.', true);
  } catch {
    say("Your site couldn't be prepared. Please try again.", true);
  }
  adding = false;
  publishButton.disabled = false;
});

if (published) {
  for (const id of ['add', 'cover', 'clear-cover', 'arrange', 'reset', 'publish', 'picker']) document.getElementById(id).remove();
  hint.remove();
  // Without a saved position, a photo is fitted whole instead of cropped to the sample layout.
  for (const side of pages) if (own.has(side.folio) && !album.boxes?.[side.photos[0].id]) layOut(side);
  if (typeof album.cover === 'string') nodes[0].node.style.setProperty('--cover-art', `url("${new URL(album.cover, import.meta.url).href}")`);
}

calm.addEventListener('change', () => { if (calm.matches) { snap(deck); paint(); } });
new ResizeObserver(() => { measure(); paint(); }).observe(root); // fanned pages are positioned in pixels
measure();
paint();
