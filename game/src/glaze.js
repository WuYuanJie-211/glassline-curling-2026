import { ICE } from './config.js';

export const CELL = 0.16;
const keyOf = (ix, iy) => `${ix}:${iy}`;
const indexOf = coordinate => Math.floor(coordinate / CELL);

export function cloneGlaze(glaze) {
  return new Map([...glaze].map(([key, value]) => [key, { ...value }]));
}

export function polishGlaze(glaze, x, y, team, visited, memory) {
  const cx = indexOf(x);
  const cy = indexOf(y);
  const reach = Math.ceil(memory / CELL);
  for (let ix = cx - reach; ix <= cx + reach; ix++) {
    for (let iy = cy - reach; iy <= cy + reach; iy++) {
      if (Math.abs((ix + 0.5) * CELL) >= ICE.half) continue;
      if (Math.hypot((ix + 0.5) * CELL - x, (iy + 0.5) * CELL - y) > memory) continue;
      const key = keyOf(ix, iy);
      if (visited.has(key)) continue;
      visited.add(key);
      const cell = glaze.get(key);
      glaze.set(key, { ix, iy, level: Math.min(3, (cell?.level ?? 0) + 1), team });
    }
  }
}

export function glazeUnder(glaze, x, y) {
  return glaze.get(keyOf(indexOf(x), indexOf(y)))?.level ?? 0;
}

// A channel's centerline follows the sheet axis through each engraved cell.
// Attraction is deliberately bounded and deterministic so a stone gently
// catches a nearby rail without jumping across a cell or tunneling.
export function railPull(glaze, x, y, dx, dy, strength = 0.7) {
  let best = null;
  for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) {
    const ix = indexOf(x) + ox, iy = indexOf(y) + oy;
    const cell = glaze.get(keyOf(ix, iy));
    if (!cell?.level) continue;
    const cx = (ix + 0.5) * CELL, cy = (iy + 0.5) * CELL;
    const lateral = cx - x, distance = Math.abs(lateral);
    if (distance > 0.30 || Math.abs(dy) < 0.82) continue;
    if (!best || distance < best.distance) best = { lateral, distance, level: cell.level };
  }
  if (!best) return { x: 0, y: 0, captured: false };
  const attraction = Math.sign(best.lateral) * Math.min(0.78, best.distance * 5.2) * strength * (0.55 + best.level * 0.15);
  const tangent = Math.sign(dy) * Math.min(0.16, strength * 0.12 * best.level);
  return { x: attraction * Math.abs(dy), y: tangent, captured: true };
}
