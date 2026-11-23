// The book's physics, with no page or browser code, so it can be tested on its own.
export const STRIPS = 12;
export const PAGE_ASPECT = 0.76;
export const FAN_LEAVES = 2; // pages kept drawn under the open spread, so a turn reveals the next one
export const OPEN_FOLD = 0; // degrees each open page rises from the spine, so the spread sits in a V

const STIFFNESS = 90;
const DAMPING = 14.4;
const BOUNCE = 0.18;
const LEAF_GAP = 0.035; // leaves in a fast riffle stay this far apart instead of passing through each other
const MAX_FOLD = 78; // degrees of curl at full bend
const FLICK = 1.1; // release speed that turns the page whatever its position

export const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// Phones get a larger share of the width, leaving just enough room for the fanned pages.
// The height limit keeps the book clear of the title above and the buttons below.
export function pageHeight(width, height) {
  const share = width < 640 ? 0.56 : 0.36;
  return Math.max(120, Math.min(0.46 * height, height - 250, (share * width) / (2 * PAGE_ASPECT)));
}

// Where a resting page sits, `behind` pages under the top one; side is 1 (right) or -1 (left).
// x is in page widths and z in page heights.
export function fanPose(behind, side, fold = 0) {
  // Pages lie exactly under the top one, at its angle, so none stick out past the book.
  return { x: 0, z: -behind * 0.002, angle: -side * fold, dim: 1 };
}

export function createDeck(count) {
  const zeros = () => Array(count).fill(0);
  return {
    p: zeros(), v: zeros(), goal: zeros(), bend: zeros(), skew: zeros(),
    queue: [], drag: -1, dragBend: 0, dragSkew: 0,
    hover: -1, hoverP: 0, hoverSkew: 0, tilt: 0, tiltGoal: 0,
  };
}

export const turnedCount = (deck) => deck.goal.reduce((sum, goal) => sum + goal, 0);

export function turn(deck, direction) {
  const turned = turnedCount(deck);
  const leaf = direction > 0 ? turned : turned - 1;
  if (leaf < 0 || leaf >= deck.p.length) return false;
  deck.queue.length = 0;
  deck.hover = -1;
  deck.goal[leaf] = direction > 0 ? 1 : 0;
  deck.v[leaf] += direction * 0.5;
  return true;
}

export function riffleTo(deck, target, now) {
  const from = turnedCount(deck);
  const to = clamp(target, 0, deck.p.length);
  const direction = Math.sign(to - from);
  const gap = Math.min(72, 700 / Math.max(1, Math.abs(to - from))); // a long jump still takes under a second to start every page
  deck.queue.length = 0;
  deck.hover = -1;
  for (let n = 0; n < Math.abs(to - from); n++) {
    const leaf = direction > 0 ? from + n : from - 1 - n;
    deck.queue.push({ leaf, goal: direction > 0 ? 1 : 0, at: now + n * gap });
  }
}

export function snap(deck) {
  deck.queue.length = 0;
  deck.hover = -1;
  deck.p.forEach((_, i) => { deck.p[i] = deck.goal[i]; deck.v[i] = deck.bend[i] = deck.skew[i] = 0; });
  deck.tilt = 0;
}

// Where a dragged page goes when let go: a flick wins, otherwise the nearer side.
export function releaseGoal(progress, speed) {
  if (speed > FLICK) return 1;
  if (speed < -FLICK) return 0;
  return progress > 0.5 ? 1 : 0;
}

// Angle of each strip: the outer edge leads the turn and the spine lags, which reads as paper.
export function foldAngles(progress, bend, out = Array(STRIPS), fold = 0) {
  const curl = MAX_FOLD * bend * Math.sin(Math.PI * progress);
  for (let i = 0; i < STRIPS; i++) {
    out[i] = clamp(fold + (180 - 2 * fold) * progress + curl * (((i + 1) / STRIPS) ** 1.7 - 0.36), fold, 180 - fold);
  }
  return out;
}

// Advances the deck by dt seconds; returns true while anything is still moving.
export function step(deck, dt, now) {
  const { p, v, goal, bend, skew, queue } = deck;
  while (queue.length && queue[0].at <= now) {
    const next = queue.shift();
    goal[next.leaf] = next.goal;
    v[next.leaf] += next.goal ? 0.8 : -0.8;
  }
  let busy = queue.length > 0;

  for (let i = 0; i < p.length; i++) {
    if (i === deck.drag) continue;
    const target = i === deck.hover ? deck.hoverP : goal[i];
    v[i] += (STIFFNESS * (target - p[i]) - DAMPING * v[i]) * dt;
    p[i] += v[i] * dt;
    if (p[i] < 0) { p[i] = 0; if (v[i] < 0) v[i] *= -BOUNCE; }
    if (p[i] > 1) { p[i] = 1; if (v[i] > 0) v[i] *= -BOUNCE; }
  }

  for (let i = 0; i < p.length - 1; i++) {
    // The gap closes as a page lands, so the next page need not wait for it to stop completely.
    const limit = Math.max(0, p[i] - LEAF_GAP * Math.min(1, (1 - p[i]) * 4));
    if (p[i + 1] > limit) { p[i + 1] = limit; v[i + 1] = Math.min(v[i + 1], v[i]); }
  }

  for (let i = 0; i < p.length; i++) {
    const dragged = i === deck.drag;
    const hovered = i === deck.hover;
    const target = hovered ? deck.hoverP : goal[i];
    let wantBend = 0;
    let wantSkew = 0;
    if (dragged) { wantBend = deck.dragBend; wantSkew = deck.dragSkew; }
    else if (hovered) { wantBend = deck.hoverP < 0.5 ? 1.6 : -1.6; wantSkew = deck.hoverSkew; }
    else if (Math.abs(target - p[i]) > 0.002) wantBend = target > p[i] ? 1 : -1;

    bend[i] += (wantBend - bend[i]) * Math.min(1, dt * 9);
    skew[i] += (wantSkew - skew[i]) * Math.min(1, dt * 7);

    if (dragged) busy = true;
    else if (Math.abs(target - p[i]) < 8e-4 && Math.abs(v[i]) < 0.004) { p[i] = target; v[i] = 0; }
    else busy = true;

    if (Math.abs(wantBend - bend[i]) > 0.01 || Math.abs(wantSkew - skew[i]) > 0.01) busy = true;
    else { bend[i] = wantBend; skew[i] = wantSkew; }
  }

  deck.tilt += (deck.tiltGoal - deck.tilt) * Math.min(1, dt * 6);
  if (Math.abs(deck.tiltGoal - deck.tilt) > 0.02) busy = true;
  else deck.tilt = deck.tiltGoal;
  return busy;
}
