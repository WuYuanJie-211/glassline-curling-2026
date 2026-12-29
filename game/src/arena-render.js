import { TEAMS, ICE, HALLS, SWEEP } from './config.js';
import { buttonDistance, inFreeGuard, measureHouse } from './rules.js';

const W = 1280, H = 800;
const COURT = { left: 64, right: 1216, top: 132, bottom: 652, centerX: 935, centerY: 392, lateral: 96.174 };
const marks = [[ICE.near, 130], [ICE.hog, 420], [ICE.tee, 935], [ICE.back, 1110]];
const longitudinal = y => {
  for (let i = 1; i < marks.length; i++) if (y <= marks[i][0]) {
    const [ya, xa] = marks[i - 1], [yb, xb] = marks[i];
    return xa + (y - ya) * (xb - xa) / (yb - ya);
  }
  return marks.at(-1)[1];
};
const lateralWorld = x => COURT.centerY - x * COURT.lateral;
export const screenOf = (x, y) => ({ x: longitudinal(y), y: lateralWorld(x) });
export const worldOf = (x, y) => {
  let low = ICE.near, high = ICE.back;
  for (let i = 0; i < 24; i++) { const mid = (low + high) / 2; if (longitudinal(mid) < x) low = mid; else high = mid; }
  return { x: (COURT.centerY - y) / COURT.lateral, y: (low + high) / 2 };
};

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
  for (let row = 0; row < 3; row++) {
    ctx.fillStyle = ['#68433b', '#51363a', '#362d38'][row];
    ctx.fillRect(0, 58 + row * 22, W, 19);
    for (let x = 18 + row * 11; x < W; x += 30) {
      const color = ['#ed946e', '#e8cb87', '#a6d1d4', '#c6a5d2'][(Math.floor(x / 30) + row) % 4];
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, 68 + row * 22, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ddc7b1'; ctx.fillRect(x - 5, 73 + row * 22, 10, 10);
    }
  }
  for (let x = 45; x < W; x += 178) {
    ctx.strokeStyle = 'rgba(240,192,126,.68)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, 7); ctx.lineTo(x + 80, 56); ctx.lineTo(x + 160, 7); ctx.stroke();
    ctx.fillStyle = '#ffe3a7'; ctx.shadowColor = '#ffe3a7'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(x + 80, 48, 4, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  }
  ctx.fillStyle = '#dfd5c1'; ctx.fillRect(COURT.left - 10, COURT.top - 10, COURT.right - COURT.left + 20, COURT.bottom - COURT.top + 20);
  const ice = ctx.createLinearGradient(COURT.left, COURT.top, COURT.right, COURT.bottom);
  ice.addColorStop(0, '#b8e4e8'); ice.addColorStop(.49, '#f1f6ef'); ice.addColorStop(1, '#c9d6f0');
  ctx.fillStyle = ice; ctx.fillRect(COURT.left, COURT.top, COURT.right - COURT.left, COURT.bottom - COURT.top);
  for (let n = 0; n < 90; n++) {
    const x = COURT.left + ((n * 83) % (COURT.right - COURT.left)), y = COURT.top + ((n * 137) % (COURT.bottom - COURT.top));
    ctx.strokeStyle = n % 3 ? 'rgba(255,255,255,.12)' : 'rgba(87,166,190,.15)';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 13, y + 2); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(93,126,177,.36)'; ctx.lineWidth = 3;
  for (const y of [ICE.hog, ICE.tee, ICE.back]) {
    const lineX = screenOf(0, y).x; ctx.beginPath(); ctx.moveTo(lineX, COURT.top); ctx.lineTo(lineX, COURT.bottom); ctx.stroke();
  }
  text(ctx, hall.name.toUpperCase(), 31, 33, 15, '#f9d69b', 'left', 800);
  text(ctx, `${hall.pebble}  / friction ${hall.friction.toFixed(2)} / curl ${hall.curl.toFixed(3)}`, 1248, 33, 13, '#e6d6d4', 'right', 500);
  text(ctx, 'HACK', 130, 149, 10, '#50637f', 'center', 800);
  text(ctx, 'HOG', screenOf(0, ICE.hog).x, 149, 10, '#50637f', 'center', 800);
  text(ctx, 'TEE', screenOf(0, ICE.tee).x, 149, 10, '#50637f', 'center', 800);
  text(ctx, 'BACK', screenOf(0, ICE.back).x, 149, 10, '#50637f', 'center', 800);
}

function drawHouse(ctx) {
  const center = screenOf(0, 0);
  ring(ctx, center, 176, '#eef3e9', '#28456e', 5);
  ring(ctx, center, 118, '#487bd2', '#21355b', 4);
  ring(ctx, center, 62, '#db5f62', '#8d313d', 4);
  ring(ctx, center, 22, '#fbf3dd', '#8a5146', 3);
  ctx.strokeStyle = 'rgba(62,85,139,.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(center.x - 176, center.y); ctx.lineTo(center.x + 176, center.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(center.x, center.y - 176); ctx.lineTo(center.x, center.y + 176); ctx.stroke();
  text(ctx, '12 FT', center.x, center.y - 184, 11, '#314d7f', 'center', 800);
}

function drawRails(ctx, glaze, variant = 'normal') {
  for (const cell of glaze.values()) {
    if (cell.level <= 0) continue;
    const p = screenOf((cell.ix + .5) * .16, (cell.iy + .5) * .16);
    const team = TEAMS[cell.team];
    ctx.fillStyle = variant === 'heat'
      ? `rgba(255,113,102,${.08 + cell.level * .07})`
      : `${team.rail}${Math.round(0x25 + cell.level * 0x18).toString(16)}`;
    ctx.save(); ctx.shadowColor = team.rail; ctx.shadowBlur = 12 + cell.level * 5;
    ctx.strokeStyle = variant === 'heat' ? 'rgba(255,210,118,.34)' : team.rail;
    ctx.lineWidth = 2 + cell.level; ctx.beginPath(); ctx.moveTo(p.x - 13, p.y); ctx.lineTo(p.x + 13, p.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.62)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x - 11, p.y - 2); ctx.lineTo(p.x + 11, p.y - 2); ctx.stroke(); ctx.restore();
  }
}

function drawPath(ctx, path, team, number) {
  const points = path.path.map(point => screenOf(point.x, point.y));
  line(ctx, points, team === 'red' ? 'rgba(244,102,111,.55)' : 'rgba(80,199,239,.65)', 3, [8, 8]);
  if (points[0]) { ring(ctx, points[Math.floor(points.length / 2)] ?? points[0], 15, 'rgba(12,34,62,.74)', 'rgba(255,241,201,.8)', 2); text(ctx, String(number), points[Math.floor(points.length / 2)]?.x, (points[Math.floor(points.length / 2)]?.y ?? 0) + 5, 13, '#fff5cf', 'center', 800); }
}

function drawStone(ctx, rock, active = false) {
  const p = screenOf(rock.x, rock.y), team = TEAMS[rock.team];
  ctx.save(); ctx.shadowColor = active ? '#fff0a3' : 'rgba(19,26,44,.52)'; ctx.shadowBlur = active ? 22 : 8;
  const granite = ctx.createRadialGradient(p.x - 7, p.y - 8, 2, p.x, p.y, 24); granite.addColorStop(0, team.light); granite.addColorStop(.45, team.color); granite.addColorStop(1, team.dark);
  ring(ctx, p, 22, '#292436', '#151727', 3); ring(ctx, p, 18, granite, team.light, 2);
  ctx.fillStyle = team.dark; ctx.fillRect(p.x - 14, p.y - 3, 28, 6); ring(ctx, p, 5, team.color, '#f5ead1', 1);
  text(ctx, String(rock.number), p.x, p.y + 6, 13, team.ink, 'center', 900);
  if (active) { ctx.strokeStyle = '#f7df8b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 27, 0, Math.PI * 2); ctx.stroke(); } ctx.restore();
}

function drawSweeper(ctx, p, side, team) {
  const x = p.x + side * 35, y = p.y - 8;
  ctx.fillStyle = '#202636'; ctx.beginPath(); ctx.ellipse(x, y, 12, 21, side * .2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = team === 'red' ? '#ef6d67' : '#f9cb60'; ctx.beginPath(); ctx.arc(x, y - 16, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = team === 'red' ? '#e65b57' : '#e7b846'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x, y - 3); ctx.lineTo(x + side * 18, y + 20); ctx.stroke();
  ctx.strokeStyle = '#f4f0dd'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x + side * 18, y + 20); ctx.lineTo(x + side * 37, y + 34); ctx.stroke();
  ctx.strokeStyle = team === 'red' ? 'rgba(249,81,86,.75)' : 'rgba(92,230,255,.75)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + side * 34, y + 34); ctx.lineTo(x + side * 55, y + 40); ctx.stroke();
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
    ctx.beginPath(); ctx.arc(to.x, to.y, (options.aim.radius ?? .25) * COURT.lateral, 0, Math.PI * 2);
    ctx.strokeStyle = '#4be5ea'; ctx.lineWidth = 2; ctx.stroke();
  }
  if (options.hero) {
    ctx.fillStyle = 'rgba(25,31,49,.92)'; rounded(ctx, 454, 184, 250, 40, 12);
    text(ctx, 'GLAZE LV.3 / -38% CURL', 579, 209, 13, '#96f0f4', 'center', 900);
    line(ctx, [{ x: 579, y: 224 }, { x: 620, y: 255 }], '#96f0f4', 2, [5, 4]);
  }
  if (options.measure) {
    const house = screenOf(0, 0), red = screenOf(-.14, .03), gold = screenOf(.21, .04);
    line(ctx, [house, red], '#ff756e', 3, [8, 6]); line(ctx, [house, gold], '#ffd45f', 3, [8, 6]);
    ctx.strokeStyle = '#ff756e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(house.x, house.y, 28, Math.atan2(red.y - house.y, red.x - house.x), Math.atan2(gold.y - house.y, gold.x - house.x)); ctx.stroke();
    ctx.fillStyle = 'rgba(12,19,32,.94)'; rounded(ctx, 84, 165, 346, 180, 16);
    text(ctx, 'CALIPER MEASURE / HOUSE', 108, 198, 15, '#f6d19a', 'left', 900);
    text(ctx, 'RED #6', 108, 238, 14, '#ff9890', 'left', 800); text(ctx, '0.14 m', 285, 238, 22, '#fff7dc', 'left', 900);
    text(ctx, 'GOLD #5', 108, 276, 14, '#ffda70', 'left', 800); text(ctx, '0.21 m', 285, 276, 22, '#fff7dc', 'left', 900);
    text(ctx, 'GLAZE HEAT / END PERSISTENCE', 108, 314, 10, '#7fe7f1', 'left', 800);
  }
}

export function renderHallPreview(ctx, current) {
  ctx.fillStyle = '#121825'; ctx.fillRect(0, 0, W, H);
  const cards = HALLS.map((hall, index) => ({ hall, x: 42 + index * 606 }));
  for (const { hall, x } of cards) {
    ctx.fillStyle = '#2d1c25'; rounded(ctx, x, 36, 570, 550, 20); ctx.fillStyle = '#f1f4e8'; rounded(ctx, x + 24, 132, 522, 370, 18);
    text(ctx, hall.name, x + 30, 85, 28, '#ffe7bc', 'left', 800);
    text(ctx, hall.place, x + 30, 111, 13, '#d2c2be', 'left', 700);
    ctx.save(); ctx.beginPath(); ctx.roundRect(x + 24, 132, 522, 370, 18); ctx.clip();
    ctx.fillStyle = hall.id === 'oslo' ? '#f5f0df' : '#dce8f5'; ctx.fillRect(x + 24, 132, 522, 370);
    ctx.fillStyle = hall.id === 'oslo' ? 'rgba(173,122,71,.16)' : 'rgba(83,110,194,.22)';
    ctx.fillRect(x + 24, 132, 522, 370);
    ctx.fillStyle = hall.id === current ? '#5ce6ff' : '#b78edb'; ctx.fillRect(x + 24, 132, 522, 7);
    const center = { x: x + 285, y: 307 };
    for (const [r, fill] of [[184, '#ebf0e9'], [122, '#4b7bd1'], [61, '#db6163'], [18, '#fff2d4']]) ring(ctx, center, r, fill, hall.id === 'oslo' ? '#76523d' : '#31456f', 4);
    for (let i = 0; i < 12; i++) { ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,.23)' : 'rgba(72,142,183,.23)'; ctx.beginPath(); ctx.moveTo(x + 40 + i * 44, 156); ctx.lineTo(x + 32 + i * 40, 476); ctx.stroke(); }
    ctx.restore();
    text(ctx, `${hall.pebble} / friction ${hall.friction.toFixed(2)}`, x + 30, 536, 15, '#f7eacc', 'left', 700);
    text(ctx, `curl ${hall.curl.toFixed(3)} / memory ${hall.memory.toFixed(2)} m`, x + 30, 560, 14, '#c8e8f0', 'left', 600);
    if (hall.id === current) { ctx.fillStyle = '#6ff2df'; rounded(ctx, x + 414, 54, 130, 30, 14); text(ctx, 'SELECTED', x + 479, 75, 12, '#152d31', 'center', 900); }
  }
  text(ctx, 'GLASSLINE CUP / 8 RIVAL SKIPS', 40, 635, 23, '#f9d69b', 'left', 800);
}

export function renderPuzzle(ctx, puzzle, replay, match) {
  renderMatch(ctx, match, {});
  ctx.fillStyle = 'rgba(9,14,25,.95)'; rounded(ctx, 84, 155, 386, 170, 18);
  text(ctx, `PUZZLE #5 ${puzzle.name.toUpperCase()}`, 108, 190, 18, '#f7d69c', 'left', 900);
  text(ctx, puzzle.clue, 108, 220, 13, '#c7dbe1', 'left', 500);
  text(ctx, 'DOUBLE TAKEOUT / BOUNCE VECTORS', 108, 249, 11, '#66e4f4', 'left', 800);
  for (const hit of match.world.impacts) {
    const p = screenOf(hit.x, hit.y);
    for (const [index, vector] of hit.vectors.entries()) {
      const end = screenOf(hit.x + vector[2] * .16, hit.y + vector[3] * .16);
      line(ctx, [p, end], index ? '#ffca5c' : '#66e4f4', 3, [6, 5]);
      ctx.beginPath(); ctx.arc(end.x, end.y, 5, 0, Math.PI * 2); ctx.fillStyle = index ? '#ffca5c' : '#66e4f4'; ctx.fill();
    }
  }
  if (puzzle.id === 'double' && match.world.tick > 300) {
    const collision = screenOf(.1, 0);
    line(ctx, [{ x: 130, y: 392 }, collision], 'rgba(92,235,255,.54)', 3, [8, 7]);
    for (const [end, color] of [[{ x: 1000, y: 280 }, '#5ce6ff'], [{ x: 865, y: 530 }, '#ffd45f']]) {
      line(ctx, [collision, end], color, 4, [9, 7]);
      ctx.beginPath(); ctx.arc(end.x, end.y, 7, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
    }
  }
  if (replay) {
    text(ctx, 'INPUT REPLAY / COMMITTED CONTROLS', 108, 278, 11, '#c9d7e6', 'left', 800);
    ctx.fillStyle = '#172333'; rounded(ctx, 108, 288, 330, 9, 5);
    ctx.fillStyle = '#5ce6ff'; rounded(ctx, 108, 288, 330 * replay.position, 9, 5);
    text(ctx, `t = ${(replay.position * replay.duration * (1 / 120)).toFixed(2)}s / ${(replay.duration / 120).toFixed(2)}s`, 108, 312, 11, '#f9efcf', 'left', 600);
  }
}

export const CANVAS_SIZE = { width: W, height: H };

