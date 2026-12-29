import { clamp, DT, ICE, LEVELS, SWEEP } from './config.js';
import { cloneGlaze, glazeUnder, polishGlaze } from './glaze.js';

const REST = 0.042;
const CURL_RESPONSE = 0.66;
const CONTACT = ICE.stone * 2;
const BOUNCE = 0.87;
export const SHOT_LIMIT = 120 * 24;

export function restStone(team, number, x, y) {
  return { id: `${team}-${number}`, team, number, x, y, vx: 0, vy: 0, turn: 0, angle: 0 };
}

export function createWorld(hall, stones = [], glaze = new Map()) {
  return {
    hall, stones: stones.map(stone => ({ ...stone })), glaze: cloneGlaze(glaze),
    active: null, tick: 0, stamina: 100, mask: 0, visited: new Set(),
    trace: [], brushed: [], impacts: [], removed: [],
  };
}

// Weight is a stopping-distance dial. Hall friction and prior glaze still
// affect the actual slide; using the same weight on both sheets is a choice.
export function launchSpeed(weight) {
  const distance = 3.3 + 25 * clamp(weight, 0, 1);
  return Math.sqrt(2 * 0.68 * distance);
}

export function launchStone(world, delivery) {
  const rock = restStone(delivery.team, delivery.number, delivery.release ?? ICE.release, ICE.hack);
  const angle = clamp(delivery.aim, -0.22, 0.22);
  const speed = launchSpeed(delivery.weight);
  rock.vx = Math.sin(angle) * speed;
  rock.vy = Math.cos(angle) * speed;
  rock.turn = delivery.turn === -1 ? -1 : 1;
  world.stones.push(rock);
  world.active = rock.id;
  world.tick = 0;
  world.stamina = 100;
  world.mask = 0;
  world.visited = new Set();
  world.runningGlaze = cloneGlaze(world.glaze);
  world.burnCarry = 0;
  world.trace = [{ x: rock.x, y: rock.y, tick: 0 }];
  world.brushed = [];
  world.impacts = [];
  world.removed = [];
  return rock;
}

export function sweepMode(mask, stamina) {
  if (stamina <= 0) return { friction: 1, curl: 1, steer: 0, cost: 0, mask: 0 };
  if (mask & SWEEP.burn) return { friction: 0.58, curl: 0.62, steer: 0, cost: 45, mask: SWEEP.burn };
  const left = Boolean(mask & SWEEP.left);
  const right = Boolean(mask & SWEEP.right);
  return {
    friction: left || right ? 1 / 1.1 : 1,
    curl: 1, steer: (Number(right) - Number(left)) * 0.35,
    cost: (Number(left) + Number(right)) * 22, mask: mask & 3,
  };
}

const IDLE = sweepMode(0, 0);

function integrateStone(rock, world, move) {
  const speed = Math.hypot(rock.vx, rock.vy);
  if (speed <= REST) {
    rock.vx = rock.vy = 0;
    return;
  }
  const dx = rock.vx / speed;
  const dy = rock.vy / speed;
  // The broom's immediate effect is in `move`; engraved glaze is available
  // from the next delivery. This avoids stacking a pass on itself.
  const glaze = 1 - LEVELS[glazeUnder(world.runningGlaze ?? world.glaze, rock.x, rock.y)];
  let friction = move.friction;
  if (move.mask === SWEEP.burn) {
    const demand = (1 - friction) * speed * DT;
    const savings = Math.min(demand, Math.max(0, 2.4 - world.burnCarry));
    world.burnCarry += savings;
    friction = 1 - (1 - friction) * savings / demand;
  }
  const drag = world.hall.friction * glaze * friction;
  const turn = world.hall.curl * rock.turn * Math.min(speed, 1.8) / (CURL_RESPONSE + speed) * glaze * move.curl;
  const carry = Math.max(0, speed - drag * DT);
  rock.vx = dx * carry + (dy * turn + move.steer) * DT;
  rock.vy = dy * carry - dx * turn * DT;
  rock.x += rock.vx * DT;
  rock.y += rock.vy * DT;
  rock.angle += rock.turn * DT * (0.3 + speed * 0.35);
}

export function resolveContacts(world) {
  const { stones } = world;
  for (let pass = 0; pass < 14; pass++) {
    let corrected = false;
    for (let i = 0; i < stones.length; i++) {
      for (let j = i + 1; j < stones.length; j++) {
        const a = stones[i], b = stones[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const distance = Math.hypot(dx, dy);
        if (distance >= CONTACT - 1e-10) continue;
        corrected = true;
        const nx = distance > 1e-10 ? dx / distance : 1;
        const ny = distance > 1e-10 ? dy / distance : 0;
        const correction = (CONTACT - distance + 1e-9) * 0.5;
        a.x -= nx * correction;
        a.y -= ny * correction;
        b.x += nx * correction;
        b.y += ny * correction;
        const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (closing <= 0) continue;
        const impulse = (1 + BOUNCE) * closing * 0.5;
        a.vx -= nx * impulse;
        a.vy -= ny * impulse;
        b.vx += nx * impulse;
        b.vy += ny * impulse;
        if (closing > 0.13) world.impacts.push({
          tick: world.tick, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
          a: a.id, b: b.id, vectors: [[a.x, a.y, a.vx, a.vy], [b.x, b.y, b.vx, b.vy]],
        });
      }
    }
    if (!corrected) break;
  }
}

export function offSheet(rock) {
  return Math.abs(rock.x) + ICE.stone >= ICE.half || rock.y - ICE.stone > ICE.back || rock.y + ICE.stone < ICE.near;
}

export function tickWorld(world, input = 0) {
  world.tick++;
  const active = world.stones.find(rock => rock.id === world.active);
  const mask = active && Math.hypot(active.vx, active.vy) > REST ? input : 0;
  const move = sweepMode(mask, world.stamina);
  world.mask = move.mask;
  world.stamina = Math.max(0, world.stamina - move.cost * DT);
  for (const rock of world.stones) {
    const sweep = rock === active ? move : IDLE;
    integrateStone(rock, world, sweep);
  }
  if (active && move.mask) {
    const sign = move.mask === SWEEP.left ? -1 : move.mask === SWEEP.right ? 1 : 0;
    polishGlaze(world.glaze, active.x + sign * 0.11, active.y + 0.23, active.team, world.visited, world.hall.memory);
    if (world.tick % 4 === 0) world.brushed.push({ x: active.x, y: active.y + 0.23, tick: world.tick, mask: move.mask, team: active.team });
  }
  resolveContacts(world);
  if (active && world.tick % 5 === 0) world.trace.push({ x: active.x, y: active.y, tick: world.tick });
  world.stones = world.stones.filter(rock => {
    if (!offSheet(rock)) return true;
    world.removed.push({ ...rock, reason: 'boundary' });
    return false;
  });
  const settled = world.tick >= SHOT_LIMIT || !world.stones.some(rock => rock.vx || rock.vy);
  if (settled) {
    const short = world.stones.find(rock => rock.id === world.active && rock.y - ICE.stone < ICE.hog);
    if (short && !world.impacts.some(hit => hit.a === short.id || hit.b === short.id)) {
      world.stones = world.stones.filter(rock => rock !== short);
      world.removed.push({ ...short, reason: 'hog' });
    }
    world.stones.forEach(rock => { rock.vx = rock.vy = 0; });
    world.mask = 0;
  }
  return settled;
}
