export const TAU = Math.PI * 2;
export const xy = (sx, sy) => ({ sx, sy });
export const mixPoint = (a, b, t) => xy(a.sx + (b.sx - a.sx) * t, a.sy + (b.sy - a.sy) * t);
export function path(ctx, points, closed = false) {
  ctx.beginPath();
  for (let i = 0; i < points.length; i++) {
    const { sx, sy } = points[i];
    if (i) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy);
  }
  if (closed) ctx.closePath();
}
export function polygon(ctx, points, fill, edge, width = 1) {
  path(ctx, points, true);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = width; ctx.stroke(); }
}
export const poly = (ctx, coords, fill, edge, width) =>
  polygon(ctx, coords.map(([x, y]) => xy(x, y)), fill, edge, width);
export function line(ctx, points, color, width = 1, dash = []) {
  if (points.length < 2) return;
  path(ctx, points);
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]);
}
export function round(ctx, x, y, w, h, r, fill, edge) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1; ctx.stroke(); }
}
export function oval(ctx, x, y, rx, ry, fill, edge, width = 1, angle = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), angle, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = width; ctx.stroke(); }
}
export function text(ctx, value, x, y, size, color = '#f1f7ff', align = 'left', weight = 700) {
  ctx.fillStyle = color; ctx.textAlign = align;
  ctx.font = `${weight} ${size}px Arial, sans-serif`; ctx.fillText(value, x, y);
}
export function gradient(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}
export function radial(ctx, x, y, r, inner, outer = 'transparent') {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, inner); g.addColorStop(1, outer);
  return g;
}

// Stable visual noise, independent of the physics and animation clocks.
export function noise(seed) {
  let n = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d);
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
  return ((n ^ (n >>> 15)) >>> 0) / 0x100000000;
}
