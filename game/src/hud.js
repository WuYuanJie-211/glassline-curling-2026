import { CALLS, SKIPS } from './ai.js';
import { TEAMS, ZONES, clamp } from './config.js';

function rounded(ctx, x, y, width, height, radius = 10) {
  ctx.beginPath(); ctx.roundRect(x, y, width, height, radius); ctx.fill();
}
function text(ctx, value, x, y, size, color = '#f8f4df', align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px "Arial", sans-serif`; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(value, x, y);
}
export function zoneFor(weight) {
  return ZONES.find(zone => weight >= zone.min && weight <= zone.max) ?? ZONES.at(-1);
}
export function drawBroadcast(ctx, match, state) {
  ctx.fillStyle = 'rgba(10,15,27,.91)'; rounded(ctx, 20, 68, 620, 58, 14);
  text(ctx, `${TEAMS.red.name} ${match.scores.red}`, 42, 105, 22, TEAMS.red.light, 'left', 900);
  text(ctx, '—', 216, 103, 19, '#f7dfbc', 'center', 800);
  text(ctx, `${match.scores.gold} ${TEAMS.gold.name}`, 242, 105, 22, TEAMS.gold.light, 'left', 900);
  text(ctx, `END ${match.end}/4`, 424, 91, 12, '#d4e4ef', 'left', 800);
  text(ctx, `HAMMER ${match.hammer === 'gold' ? '🟡' : '🔴'}  ·  STONE ${Math.min(16, match.delivered + 1)}/16`, 424, 111, 12, '#f7e9bd', 'left', 800);
  if (state && state.notice) {
    ctx.fillStyle = 'rgba(21,33,51,.92)'; rounded(ctx, 649, 68, 440, 58, 14);
    text(ctx, state.notice, 869, 102, 13, '#fff0b4', 'center', 900);
  }
}
export function drawBottomHud(ctx, match, state) {
  ctx.fillStyle = 'rgba(12,18,30,.96)'; rounded(ctx, 20, 671, 1240, 110, 16);
  text(ctx, 'AIM Mouse / ← →', 40, 700, 12, '#bfdae7', 'left', 700);
  text(ctx, 'THROW Hold LMB / ↑↓ + Enter', 40, 724, 12, '#bfdae7', 'left', 700);
  text(ctx, 'TURN Q ↺   E ↻', 40, 748, 12, '#bfdae7', 'left', 700);
  const zone = zoneFor(state.weight);
  text(ctx, `WEIGHT ${Math.round(state.weight * 100)}% · ${zone.name}`, 274, 701, 13, zone.name === 'HIT' || zone.name === 'PEEL' ? '#ffcc6d' : '#a3edec', 'left', 900);
  ctx.fillStyle = '#26374b'; rounded(ctx, 274, 714, 255, 9, 5);
  ctx.fillStyle = '#65e6df'; rounded(ctx, 274, 714, 255 * state.weight, 9, 5);
  for (const band of ZONES) { const x = 274 + 255 * band.min; text(ctx, band.name, x, 741, 9, '#9db6c9', 'left', 800); }
  text(ctx, 'SWEEP', 548, 700, 12, '#f2d8a4', 'left', 900);
  text(ctx, `A LEFT  ·  D RIGHT  ·  SPACE BURN`, 548, 722, 12, '#c5eced', 'left', 700);
  ctx.fillStyle = '#26374b'; rounded(ctx, 548, 738, 265, 8, 4); ctx.fillStyle = '#e9bf58'; rounded(ctx, 548, 738, 265 * (match.world.stamina / 100), 8, 4);
  text(ctx, `STAMINA ${Math.round(match.world.stamina)}%`, 825, 747, 10, '#f5e9bf', 'left', 800);
  text(ctx, 'CALLED SHOTS', 840, 700, 12, '#f2d8a4', 'left', 900);
  for (let index = 0; index < 6; index++) {
    const x = 840 + index * 65, active = state.called === index + 1;
    ctx.fillStyle = active ? '#4fe6df' : '#26374b'; rounded(ctx, x, 714, 57, 28, 8);
    text(ctx, `${index + 1} ${CALLS[index].name.split(' ')[0]}`, x + 28, 732, 9, active ? '#132232' : '#e7f1ef', 'center', 900);
  }
  text(ctx, 'GLAZE RAIL · SHARED / CELLS REPAINT ON SWEEP', 840, 760, 10, '#78dfed', 'left', 700);
}
export function drawSkipStrip(ctx, selected = 0) {
  ctx.fillStyle = 'rgba(12,18,30,.95)'; rounded(ctx, 40, 650, 1200, 105, 16);
  text(ctx, 'GLASSLINE CUP · DETERMINISTIC RIVAL SKIPS', 64, 678, 16, '#f8d6a1', 'left', 800);
  SKIPS.forEach((skip, index) => {
    const x = 64 + index * 145, active = selected === index;
    ctx.fillStyle = active ? '#5ce6ff' : '#26374b'; rounded(ctx, x, 695, 130, 42, 10);
    text(ctx, skip.code, x + 10, 721, 15, active ? '#142533' : skip.color, 'left', 900);
    text(ctx, skip.style.toUpperCase(), x + 43, 719, 8, active ? '#142533' : '#e7e1cb', 'left', 800);
  });
}
export function drawMiniHud(ctx, puzzle, state) {
  ctx.fillStyle = 'rgba(9,15,26,.92)'; rounded(ctx, 745, 468, 485, 130, 16);
  text(ctx, `TACTICAL PUZZLE ${puzzle.id.toUpperCase()}`, 770, 500, 16, '#f4d09a', 'left', 900);
  text(ctx, puzzle.name, 770, 527, 19, '#f0f4e8', 'left', 800);
  text(ctx, puzzle.clue, 770, 552, 12, '#b9d3dd', 'left', 500);
  text(ctx, state.solved ? 'SOLVED · TRACE SAVED' : 'PLAYABLE · INPUTS ARE LIVE', 770, 579, 12, state.solved ? '#70efcc' : '#ffe59a', 'left', 900);
}
