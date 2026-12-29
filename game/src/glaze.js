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
