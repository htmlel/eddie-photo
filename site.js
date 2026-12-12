// Eddie Cisneros — the photographs as a photo editor. The camera groups are "folders",
// each photograph is a frame you switch to. Built from the plain #data gallery, so the
// page still shows every photo if this script never runs.

const FORMAT = {
  'fujifilm-x100vi': 'APS-C digital',
  'fujifilm-x100v': 'APS-C digital',
  'ricoh-gr-ii': 'APS-C digital',
  'canon-5d-mark-iii': 'full-frame digital',
  'canon-a1300': 'compact digital',
  'canon-60d': 'APS-C digital',
  'nikon-p90': 'superzoom bridge',
  'iphone': 'phone',
  'film': '35 mm film',
  'polaroid': 'instant',
};

// ---- read the photographs out of the fallback markup ----
const cams = [...document.querySelectorAll('#data .cam')].map((sec) => ({
  id: sec.id,
  name: sec.dataset.name,
  fmt: FORMAT[sec.id] || '',
  photos: [...sec.querySelectorAll('a.ph')].map((a) => {
    const img = a.querySelector('img');
    return {
      full: a.getAttribute('href'),
      thumb: img.getAttribute('src'),
      w: +a.dataset.w,
      h: +a.dataset.h,
      alt: img.getAttribute('alt') || '',
    };
  }),
}));

const flat = [];
cams.forEach((c, ci) => c.photos.forEach((p, pi) => flat.push({ ...p, cam: c, ci, pi })));

const app = document.getElementById('app');
const shot = document.getElementById('shot');
const navimg = document.getElementById('navimg');
const navrect = document.getElementById('navrect');
const stage = document.getElementById('stage');
const foldersEl = document.getElementById('folders');
const filmEl = document.getElementById('film');
const libraryEl = document.getElementById('library');
const small = matchMedia('(max-width: 900px)');

let sel = 0;

// ---- folders (the cameras) ----
const folderIcon = '<svg class="fi" viewBox="0 0 24 24"><path d="M3 7l6 0 2 2 10 0 0 10-18 0z"/></svg>';
cams.forEach((c, ci) => {
  const first = flat.findIndex((f) => f.ci === ci);
  const b = document.createElement('button');
  b.className = 'folder';
  b.type = 'button';
  b.innerHTML = `${folderIcon}<span class="fn">${c.name}</span><span class="fc">${c.photos.length}</span>`;
  b.addEventListener('click', () => { show('develop'); pick(first); });
  foldersEl.appendChild(b);
});
document.getElementById('folders-n').textContent = cams.length + ' folders';

// ---- filmstrip (every frame) ----
flat.forEach((f, i) => {
  const c = document.createElement('button');
  c.className = 'cell';
  c.type = 'button';
  c.dataset.i = i;
  c.setAttribute('aria-label', `${f.cam.name}, frame ${f.pi + 1} of ${f.cam.photos.length}`);
  c.innerHTML = `<img src="${f.thumb}" alt="" loading="lazy">`;
  c.addEventListener('click', () => pick(i));
  filmEl.appendChild(c);
});

// ---- library (the grid "just look" view) ----
cams.forEach((c, ci) => {
  const g = document.createElement('section');
  g.className = 'lib-group';
  g.innerHTML = `<h2 class="lib-h">${c.name} <span class="n">${c.photos.length}</span></h2>`;
  const grid = document.createElement('div');
  grid.className = 'lib-grid';
  c.photos.forEach((p, pi) => {
    const i = flat.findIndex((f) => f.ci === ci && f.pi === pi);
    const cell = document.createElement('button');
    cell.className = 'lib-cell';
    cell.type = 'button';
    cell.innerHTML = `<img src="${p.thumb}" alt="${p.alt.replace(/"/g, '&quot;')}" loading="lazy">`;
    cell.addEventListener('click', () => { show('develop'); pick(i); });
    grid.appendChild(cell);
  });
  g.appendChild(grid);
  libraryEl.appendChild(g);
});

// ---- views ----
function show(view) {
  app.dataset.view = view;
  document.getElementById('tab-library').classList.toggle('on', view === 'library');
  document.getElementById('tab-develop').classList.toggle('on', view === 'develop');
}

// ---- pick a photograph ----
function pick(i) {
  sel = (i + flat.length) % flat.length;
  const f = flat[sel];
  shot.src = f.full;
  shot.alt = f.alt;
  navimg.src = f.thumb;
  document.querySelectorAll('.folder').forEach((b, bi) => {
    b.classList.toggle('on', bi === f.ci);
    b.setAttribute('aria-current', bi === f.ci ? 'true' : 'false');
  });
  document.querySelectorAll('.cell').forEach((c) => {
    const on = +c.dataset.i === sel;
    c.classList.toggle('sel', on);
    c.setAttribute('aria-current', on ? 'true' : 'false');
  });
  const sc = document.querySelector(`.cell[data-i="${sel}"]`);
  if (sc) sc.scrollIntoView({ inline: 'center', block: 'nearest' });
  document.getElementById('camname').textContent = f.cam.name;
  document.getElementById('camfmt').textContent = 'Shot on · ' + f.cam.fmt;
  document.getElementById('dims').textContent = f.w + ' × ' + f.h;
  document.getElementById('count').textContent = flat.length + ' photos';
  document.getElementById('fname').textContent = f.full.split('/').pop();
  drawHist(sel);
  resetZoom();
}

// ---- a stand-in histogram, steady per photograph ----
function histPath(seed, peak) {
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const pts = [[0, 40]];
  for (let x = 0; x <= 100; x += 4) {
    const base = Math.exp(-Math.pow((x - peak) / 26, 2)) * 34;
    pts.push([x, 40 - Math.max(1, base + (rnd() - 0.5) * 6)]);
  }
  pts.push([100, 40]);
  return 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
}
function drawHist(i) {
  const peaks = [32, 54, 70];
  const cols = ['#d85c5c', '#5fb06a', '#5f8fd8'];
  document.getElementById('hist').innerHTML = peaks
    .map((pk, k) => `<path d="${histPath(i * 7 + k * 31, pk)}" fill="${cols[k]}" fill-opacity="0.5" stroke="none" style="mix-blend-mode:screen"/>`)
    .join('');
}

// ---- zoom & pan on the canvas ----
let z = 1, tx = 0, ty = 0, zt = 2.6, moved = false, down = null;
function computeZt() {
  zt = (shot.naturalWidth && shot.clientWidth)
    ? Math.max(2, Math.min(shot.naturalWidth / shot.clientWidth, 4)) : 2.6;
}
function clampPan() {
  const mx = (z - 1) * shot.clientWidth / 2;
  const my = (z - 1) * shot.clientHeight / 2;
  tx = Math.max(-mx, Math.min(mx, tx));
  ty = Math.max(-my, Math.min(my, ty));
}
function applyZoom() {
  clampPan();
  shot.style.transform = `translate(${tx}px,${ty}px) scale(${z})`;
  stage.classList.toggle('zoomed', z > 1);
  stage.style.cursor = z > 1 ? 'grab' : 'zoom-in';
  drawNavRect();
}
function drawNavRect() {
  if (z <= 1) { navrect.style.display = 'none'; return; }
  const bw = navimg.clientWidth, bh = navimg.clientHeight;
  const na = navimg.naturalWidth / navimg.naturalHeight, ba = bw / bh;
  // the image is object-fit:contain inside the fixed box, so find its drawn rect
  let cw, ch, ox, oy;
  if (na > ba) { cw = bw; ch = bw / na; ox = 0; oy = (bh - ch) / 2; }
  else { ch = bh; cw = bh * na; ox = (bw - cw) / 2; oy = 0; }
  const rw = cw / z, rh = ch / z;
  const cx = 0.5 - tx / (shot.clientWidth * z);
  const cy = 0.5 - ty / (shot.clientHeight * z);
  navrect.style.display = 'block';
  navrect.style.width = rw + 'px';
  navrect.style.height = rh + 'px';
  navrect.style.left = (ox + cw * cx - rw / 2) + 'px';
  navrect.style.top = (oy + ch * cy - rh / 2) + 'px';
}
function resetZoom() {
  z = 1; tx = 0; ty = 0;
  if (shot.complete) computeZt();
  else shot.onload = () => { computeZt(); applyZoom(); };
  applyZoom();
}
function zoomTo(level, ex, ey) {
  if (level <= 1) { z = 1; tx = 0; ty = 0; }
  else {
    z = level;
    if (ex != null) {
      const r = shot.getBoundingClientRect();
      tx = -(ex - (r.left + r.width / 2)) * z;
      ty = -(ey - (r.top + r.height / 2)) * z;
    }
  }
  applyZoom();
}
stage.addEventListener('pointerdown', (e) => {
  if (z <= 1) return;
  e.preventDefault();
  down = { x: e.clientX, y: e.clientY, tx, ty };
  moved = false;
  stage.classList.add('grab');
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('dragstart', (e) => e.preventDefault());
addEventListener('pointermove', (e) => {
  if (!down) return;
  const dx = e.clientX - down.x, dy = e.clientY - down.y;
  if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
  tx = down.tx + dx; ty = down.ty + dy;
  applyZoom();
});
addEventListener('pointerup', () => {
  if (down) { down = null; stage.classList.remove('grab'); setTimeout(() => { moved = false; }, 0); }
});
stage.addEventListener('click', (e) => {
  if (moved) return;
  if (z > 1) zoomTo(1);
  else zoomTo(zt, e.clientX, e.clientY);
});
document.getElementById('zfit').addEventListener('click', () => zoomTo(1));
document.getElementById('z100').addEventListener('click', () => {
  zoomTo(Math.max(1.05, (shot.naturalWidth / shot.clientWidth) || zt));
});

// ---- tabs, grid shortcut ----
document.getElementById('tab-library').addEventListener('click', () => show('library'));
document.getElementById('tab-develop').addEventListener('click', () => show('develop'));
document.getElementById('to-library').addEventListener('click', () => show('library'));

// ---- theme ----
const lights = document.getElementById('lights');
function syncLights() {
  lights.textContent = document.documentElement.dataset.theme === 'light' ? 'Lights off' : 'Lights on';
}
lights.addEventListener('click', () => {
  const on = document.documentElement.dataset.theme === 'light';
  if (on) delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = 'light';
  try { localStorage.setItem('theme', on ? 'dark' : 'light'); } catch (e) {}
  syncLights();
});
syncLights();

// ---- decorative tool row: click to select, does nothing to the photo ----
const tools = document.querySelectorAll('.tools .tl');
tools.forEach((tl) => tl.addEventListener('click', () => {
  tools.forEach((t) => t.classList.remove('on'));
  tl.classList.add('on');
}));

// ---- decorative Basic sliders: draggable, but they do nothing to the photo ----
function fmtSlider(v, dec) {
  const f = dec ? v.toFixed(dec) : String(Math.round(v));
  if (v > 0) return '+' + f;
  if (v < 0) return '−' + f.slice(1);
  return f;
}
document.querySelectorAll('.basic .slider').forEach((sl) => {
  const max = +sl.dataset.max, dec = +(sl.dataset.dec || 0), step = dec ? 0.05 : 1;
  let val = +(sl.dataset.val || 0);
  const tk = sl.querySelector('.tk'), knob = sl.querySelector('i'), out = sl.querySelector('.v');
  const render = () => { knob.style.left = (50 + val / (2 * max) * 100) + '%'; out.textContent = fmtSlider(val, dec); };
  const setFromX = (x) => {
    const r = tk.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (x - r.left) / r.width));
    val = Math.round((frac - 0.5) * 2 * max / step) * step;
    render();
  };
  let dragging = false;
  tk.addEventListener('pointerdown', (e) => { dragging = true; knob.classList.add('drag'); tk.setPointerCapture(e.pointerId); setFromX(e.clientX); e.preventDefault(); });
  tk.addEventListener('pointermove', (e) => { if (dragging) setFromX(e.clientX); });
  const end = () => { dragging = false; knob.classList.remove('drag'); };
  tk.addEventListener('pointerup', end);
  tk.addEventListener('pointercancel', end);
  render();
});

// ---- keyboard ----
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (app.dataset.view === 'library') {
    if (e.key === 'Escape') { /* stay */ }
    return;
  }
  if (e.key === 'ArrowRight') { e.preventDefault(); pick(sel + 1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); pick(sel - 1); }
  else if (e.key === 'Escape') { if (z > 1) zoomTo(1); else show('library'); }
});

// ---- go ----
show(small.matches ? 'library' : 'develop');
pick(0);
