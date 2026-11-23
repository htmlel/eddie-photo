// Where each photo sits on its page, in percent of the page, so layouts survive any window size.
import { PAGE_ASPECT, clamp } from './motion.js';

const MIN_SIZE = 8;
const PHOTO_AREA = { x: 13, y: 12, w: 74, h: 68 }; // leaves the bottom margin free for the page number

// The largest centred box that shows a whole photo of this width/height ratio.
export function fittedBox(ratio) {
  const wide = ratio > (PHOTO_AREA.w * PAGE_ASPECT) / PHOTO_AREA.h;
  const w = Math.max(MIN_SIZE, wide ? PHOTO_AREA.w : (PHOTO_AREA.h * ratio) / PAGE_ASPECT);
  const h = Math.max(MIN_SIZE, wide ? (PHOTO_AREA.w * PAGE_ASPECT) / ratio : PHOTO_AREA.h);
  return { x: PHOTO_AREA.x + (PHOTO_AREA.w - w) / 2, y: PHOTO_AREA.y + (PHOTO_AREA.h - h) / 2, w, h, z: 0 };
}

export const moved = (box, dx, dy) => ({
  ...box,
  x: clamp(box.x + dx, 0, 100 - box.w),
  y: clamp(box.y + dy, 0, 100 - box.h),
});

export const resized = (box, dw, dh) => ({
  ...box,
  w: clamp(box.w + dw, MIN_SIZE, 100 - box.x),
  h: clamp(box.h + dh, MIN_SIZE, 100 - box.y),
});

// Saved data can be stale or edited, so anything unusable falls back to the default position.
export function readSaved(text, defaults) {
  let saved = {};
  try {
    saved = JSON.parse(text) ?? {};
  } catch {
    saved = {};
  }
  const boxes = {};
  for (const [id, fallback] of Object.entries(defaults)) {
    const box = saved[id];
    const valid = box && [box.x, box.y, box.w, box.h].every(Number.isFinite)
      && box.w >= MIN_SIZE && box.h >= MIN_SIZE && box.w <= 100 && box.h <= 100;
    boxes[id] = valid
      ? { ...moved({ x: box.x, y: box.y, w: box.w, h: box.h }, 0, 0), z: Number.isInteger(box.z) ? box.z : 0 }
      : { ...fallback, z: 0 };
  }
  return boxes;
}

// Saved words can be stale or edited, so only known pieces of text, within their length, are kept.
export function readTexts(text, limits) {
  let saved = null;
  try {
    saved = JSON.parse(text);
  } catch {
    saved = null;
  }
  const texts = {};
  for (const [key, limit] of Object.entries(limits)) {
    if (typeof saved?.[key] === 'string') texts[key] = saved[key].slice(0, limit);
  }
  return texts;
}
