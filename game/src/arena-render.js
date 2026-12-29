import { TEAMS, ICE, HALLS, SWEEP } from './config.js';
import { buttonDistance, inFreeGuard, measureHouse } from './rules.js';

const W = 1280, H = 800;
const sx = 420, sy = 29, xScale = 109, yScale = 35;
export const screenOf = (x, y) => ({ x: sx + x * xScale, y: sy + (y - ICE.near) * yScale });
export const worldOf = (x, y) => ({ x: (x - sx) / xScale, y: (y - sy) / yScale + ICE.near });

function rounded(ctx, x, y, width, height, radius = 12) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}
function text(ctx, value, x, y, size, color = '#f8f4df', align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px "Arial", sans-serif`; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(value, x, y);
}
function line(ctx, points, stroke, width = 2, dash = []) {
  if (points.length < 2) return;
  ctx.beginPath(); ctx.setLineDash(dash); ctx.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
  ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); ctx.setLineDash([]);
}
function ring(ctx, center, radius, fill, stroke, width = 5) {
  ctx.beginPath(); ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke();
}

function drawCedar(ctx, hall, state) {
  const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2f1d22'); bg.addColorStop(.52, '#161a29'); bg.addColorStop(1, '#201821');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#5b302b'; ctx.fillRect(0, 0, W, 57); ctx.fillRect(0, 739, W, 61);
  for (let i = 0; i < W; i += 36) {
    ctx.strokeStyle = i % 72 ? 'rgba(248,174,105,.12)' : 'rgba(255,226,176,.23)';
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i - 130, 57); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i, 739); ctx.lineTo(i + 130, 800); ctx.stroke();
  }
  ctx.fillStyle = '#dfd5c1'; ctx.fillRect(sx - 14, sy - 12, 540, 678);
  const ice = ctx.createLinearGradient(sx, sy, sx + 520, sy + 650);
  ice.addColorStop(0, '#b8e4e8'); ice.addColorStop(.49, '#f1f6ef'); ice.addColorStop(1, '#c9d6f0');
  ctx.fillStyle = ice; ctx.fillRect(sx - 7, sy - 7, 526, 664);
  for (let n = 0; n < 90; n++) {
    const x = sx + ((n * 83) % 506), y = sy + ((n * 137) % 650);
    ctx.strokeStyle = n % 3 ? 'rgba(255,255,255,.12)' : 'rgba(87,166,190,.15)';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 13, y + 2); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(93,126,177,.36)'; ctx.lineWidth = 3;
  for (const y of [ICE.hog, ICE.tee, ICE.back]) {
    const lineY = screenOf(0, y).y; ctx.beginPath(); ctx.moveTo(sx - 5, lineY); ctx.lineTo(sx + 524, lineY); ctx.stroke();
  }
  text(ctx, hall.name.toUpperCase(), 31, 33, 15, '#f9d69b', 'left', 800);
  text(ctx, `${hall.pebble}  ·  μ ${hall.friction.toFixed(2)}  ·  curl ${hall.curl.toFixed(3)}`, 1248, 33, 13, '#e6d6d4', 'right', 500);
  text(ctx, 'HOG', 138, screenOf(0, ICE.hog).y + 4, 10, '#6e5873', 'right', 800);
  text(ctx, 'TEE', 138, screenOf(0, ICE.tee).y + 4, 10, '#6e5873', 'right', 800);
  text(ctx, 'BACK', 138, screenOf(0, ICE.back).y + 4, 10, '#6e5873', 'right', 800);
}

function drawHouse(ctx) {
  const center = screenOf(0, 0);
  ring(ctx, center, 1.83 * yScale, '#eef3e9', '#28456e', 5);
  ring(ctx, center, 1.22 * yScale, '#487bd2', '#21355b', 4);
  ring(ctx, center, .61 * yScale, '#db5f62', '#8d313d', 4);
  ring(ctx, center, .175 * yScale, '#fbf3dd', '#8a5146', 3);
  ctx.strokeStyle = 'rgba(62,85,139,.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(center.x - 1.83 * yScale, center.y); ctx.lineTo(center.x + 1.83 * yScale, center.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(center.x, center.y - 1.83 * yScale); ctx.lineTo(center.x, center.y + 1.83 * yScale); ctx.stroke();
  text(ctx, '12 FT', center.x, center.y - 1.83 * yScale - 8, 11, '#314d7f', 'center', 800);
}

function drawRails(ctx, glaze, variant = 'normal') {
  for (const cell of glaze.values()) {
    if (cell.level <= 0) continue;
    const p = screenOf((cell.ix + .5) * .16, (cell.iy + .5) * .16);
    const team = TEAMS[cell.team];
    ctx.fillStyle = variant === 'heat'
      ? `rgba(255,113,102,${.08 + cell.level * .07})`
      : `${team.rail}${Math.round(0x25 + cell.level * 0x18).toString(16)}`;
    ctx.fillRect(p.x - 8, p.y - 4, 16, 8);
    ctx.strokeStyle = variant === 'heat' ? 'rgba(255,210,118,.34)' : `${team.rail}88`;
    ctx.lineWidth = 1.5; ctx.strokeRect(p.x - 8, p.y - 4, 16, 8);
  }
}

function drawPath(ctx, path, team, number) {
  const points = path.path.map(point => screenOf(point.x, point.y));
  line(ctx, points, team === 'red' ? 'rgba(244,102,111,.55)' : 'rgba(80,199,239,.65)', 3, [8, 8]);
  if (points[0]) { ring(ctx, points[Math.floor(points.length / 2)] ?? points[0], 15, 'rgba(12,34,62,.74)', 'rgba(255,241,201,.8)', 2); text(ctx, String(number), points[Math.floor(points.length / 2)]?.x, (points[Math.floor(points.length / 2)]?.y ?? 0) + 5, 13, '#fff5cf', 'center', 800); }
}

function drawStone(ctx, rock, active = false) {
  const p = screenOf(rock.x, rock.y), team = TEAMS[rock.team];
  ctx.save(); ctx.shadowColor = active ? '#fff0a3' : 'rgba(19,26,44,.42)'; ctx.shadowBlur = active ? 22 : 8;
  ring(ctx, p, 16, '#292436', '#151727', 3); ring(ctx, p, 12, team.color, team.light, 3);
  ctx.fillStyle = team.dark; ctx.fillRect(p.x - 11, p.y - 2.5, 22, 5);
  text(ctx, String(rock.number), p.x, p.y + 5, 12, team.ink, 'center', 900); ctx.restore();
}

function drawSweeper(ctx, p, side, team) {
  const x = p.x + side * 22, y = p.y - 15;
  ctx.strokeStyle = team === 'red' ? '#e65b57' : '#e7b846'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + side * 18, y - 25); ctx.stroke();
  ctx.strokeStyle = '#382b3f'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + side * 9, y + 27); ctx.stroke();
  ctx.strokeStyle = '#f4f0dd'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + side * 18, y - 25); ctx.lineTo(x + side * 19, y + 11); ctx.stroke();
  ctx.fillStyle = team === 'red' ? '#ef6d67' : '#f9cb60'; ctx.beginPath(); ctx.arc(x + side * 7, y - 4, 9, 0, Math.PI * 2); ctx.fill();
}

export function renderMatch(ctx, match, options = {}) {
  const hall = match.world.hall;
  drawCedar(ctx, hall, match); drawHouse(ctx); drawRails(ctx, match.world.glaze, options.heat ? 'heat' : 'normal');
  for (const path of match.paths) drawPath(ctx, path, path.team, path.number);
  for (const rock of match.world.stones) drawStone(ctx, rock, rock.id === match.world.active);
  const active = match.world.stones.find(rock => rock.id === match.world.active);
  if (active && match.stage === 'slide') {
    const p = screenOf(active.x, active.y); drawSweeper(ctx, p, -1, active.team); drawSweeper(ctx, p, 1, active.team);
    for (const brush of match.world.brushed.slice(-24)) {
      const b = screenOf(brush.x, brush.y); ctx.fillStyle = brush.team === 'red' ? 'rgba(249,81,86,.45)' : 'rgba(92,230,255,.52)';
      ctx.fillRect(b.x - 11, b.y - 2, 22, 4);
    }
  }
  if (options.aim) {
    const from = screenOf(ICE.release, ICE.hack), to = screenOf(options.aim.x, options.aim.y);
    line(ctx, [from, to], '#4be5ea', 3, [11, 10]);
    ctx.beginPath(); ctx.arc(to.x, to.y, (options.aim.radius ?? .25) * yScale, 0, Math.PI * 2);
    ctx.strokeStyle = '#4be5ea'; ctx.lineWidth = 2; ctx.stroke();
  }
  if (options.hero) {
    ctx.fillStyle = 'rgba(25,31,49,.88)'; rounded(ctx, 734, 144, 240, 39, 12);
    text(ctx, 'GLAZE LV.3 · −38% CURL', 854, 169, 13, '#96f0f4', 'center', 900);
  }
  if (options.measure) {
    ctx.fillStyle = 'rgba(12,19,32,.94)'; rounded(ctx, 744, 146, 460, 145, 16);
    text(ctx, 'CALIPER MEASURE · HOUSE READOUT', 770, 176, 15, '#f6d19a', 'left', 900);
    text(ctx, 'RED #6', 770, 209, 14, '#ff9890', 'left', 800);
    text(ctx, '0.14 m', 915, 209, 22, '#fff7dc', 'left', 900);
    text(ctx, 'GOLD #5', 770, 244, 14, '#ffda70', 'left', 800);
    text(ctx, '0.21 m', 915, 244, 22, '#fff7dc', 'left', 900);
    text(ctx, 'GLAZE HEAT · END PERSISTENCE', 770, 272, 10, '#7fe7f1', 'left', 800);
  }
}

export function renderHallPreview(ctx, current) {
  ctx.fillStyle = '#121825'; ctx.fillRect(0, 0, W, H);
  const cards = HALLS.map((hall, index) => ({ hall, x: 42 + index * 606 }));
  for (const { hall, x } of cards) {
    ctx.fillStyle = '#2d1c25'; rounded(ctx, x, 36, 570, 550, 20); ctx.fillStyle = '#f1f4e8'; rounded(ctx, x + 24, 132, 522, 370, 18);
    ctx.fillStyle = hall.id === current ? '#5ce6ff' : '#b78edb'; ctx.fillRect(x + 24, 132, 522, 7);
    text(ctx, hall.name, x + 30, 85, 28, '#ffe7bc', 'left', 800);
    text(ctx, hall.place, x + 30, 111, 13, '#d2c2be', 'left', 700);
    const center = { x: x + 285, y: 307 };
    for (const [r, fill] of [[184, '#ebf0e9'], [122, '#4b7bd1'], [61, '#db6163'], [18, '#fff2d4']]) ring(ctx, center, r, fill, '#31456f', 4);
    for (let i = 0; i < 12; i++) { ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,.23)' : 'rgba(72,142,183,.23)'; ctx.beginPath(); ctx.moveTo(x + 40 + i * 44, 156); ctx.lineTo(x + 32 + i * 40, 476); ctx.stroke(); }
    text(ctx, `${hall.pebble} · friction ${hall.friction.toFixed(2)}`, x + 30, 536, 15, '#f7eacc', 'left', 700);
    text(ctx, `curl ${hall.curl.toFixed(3)} · memory ${hall.memory.toFixed(2)} m`, x + 30, 560, 14, '#c8e8f0', 'left', 600);
    if (hall.id === current) { ctx.fillStyle = '#6ff2df'; rounded(ctx, x + 414, 54, 130, 30, 14); text(ctx, 'SELECTED', x + 479, 75, 12, '#152d31', 'center', 900); }
  }
  text(ctx, 'GLASSLINE CUP · 8 RIVAL SKIPS', 40, 635, 23, '#f9d69b', 'left', 800);
}

export function renderPuzzle(ctx, puzzle, replay, match) {
  renderMatch(ctx, match, {});
  ctx.fillStyle = 'rgba(9,14,25,.92)'; rounded(ctx, 735, 88, 505, 250, 18);
  text(ctx, `PUZZLE ${puzzle.id.toUpperCase()} · ${puzzle.name.toUpperCase()}`, 765, 125, 20, '#f7d69c', 'left', 800);
  text(ctx, puzzle.clue, 765, 154, 14, '#c7dbe1', 'left', 500);
  text(ctx, 'DOUBLE TAKEOUT IMPACT VECTORS', 765, 187, 12, '#66e4f4', 'left', 800);
  for (const hit of match.world.impacts) {
    const p = screenOf(hit.x, hit.y);
    for (const [index, vector] of hit.vectors.entries()) {
      const end = screenOf(hit.x + vector[2] * .16, hit.y + vector[3] * .16);
      line(ctx, [p, end], index ? '#ffca5c' : '#66e4f4', 3, [6, 5]);
      ctx.beginPath(); ctx.arc(end.x, end.y, 5, 0, Math.PI * 2); ctx.fillStyle = index ? '#ffca5c' : '#66e4f4'; ctx.fill();
    }
  }
  if (replay) {
    ctx.fillStyle = '#222c3e'; rounded(ctx, 735, 355, 505, 84, 16);
    text(ctx, 'INPUT REPLAY · COMMITTED CONTROLS', 765, 384, 13, '#c9d7e6', 'left', 800);
    ctx.fillStyle = '#172333'; rounded(ctx, 765, 404, 420, 10, 5);
    ctx.fillStyle = '#5ce6ff'; rounded(ctx, 765, 404, 420 * replay.position, 10, 5);
    text(ctx, `t = ${(replay.position * replay.duration * (1 / 120)).toFixed(2)}s / ${(replay.duration / 120).toFixed(2)}s`, 765, 427, 12, '#f9efcf', 'left', 600);
  }
}

export const CANVAS_SIZE = { width: W, height: H };
