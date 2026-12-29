import { clamp, DT, ICE, other, SWEEP } from './config.js';
import { createWorld, launchStone, SHOT_LIMIT, tickWorld } from './physics.js';
import { buttonDistance, enforceFreeGuard, inFreeGuard, measureHouse, nextTeam, scoreHouse } from './rules.js';

export const SKIPS = [
  { name: 'Mara Kerr', code: 'MK', style: 'Guard builder', color: '#d05e59', order: [2, 6, 1, 3, 4, 5], bias: 0.71, sweep: SWEEP.left },
  { name: 'Soren Vik', code: 'SV', style: 'Power hitter', color: '#de9364', order: [4, 5, 1, 6, 3, 2], bias: 0.62, sweep: 0 },
  { name: 'Aya Mori', code: 'AM', style: 'Glaze rider', color: '#479ba9', order: [1, 6, 3, 2, 5, 4], bias: 0.44, sweep: SWEEP.burn },
  { name: 'Liv Nystad', code: 'LN', style: 'Freeze specialist', color: '#9365b9', order: [3, 2, 1, 6, 5, 4], bias: 0.58, sweep: SWEEP.right },
  { name: 'Ivo Senn', code: 'IS', style: 'Double hunter', color: '#bf7442', order: [5, 4, 6, 1, 3, 2], bias: 0.66, sweep: 0 },
  { name: 'Nia Roy', code: 'NR', style: 'Last-rock draw', color: '#8d9657', order: [1, 3, 2, 4, 6, 5], bias: 0.90, sweep: SWEEP.burn },
  { name: 'Edda Holm', code: 'EH', style: 'Raise artist', color: '#5e83b3', order: [6, 2, 3, 1, 5, 4], bias: 0.63, sweep: SWEEP.left },
  { name: 'Ren Ito', code: 'RI', style: 'Roll and hide', color: '#bf627f', order: [4, 3, 2, 5, 1, 6], bias: 0.68, sweep: SWEEP.right },
];

export const CALLS = [
  { id: 1, name: 'DRAW', zone: 'DRAW', weight: 0.445, drill: 'Die near the button' },
  { id: 2, name: 'GUARD', zone: 'GUARD', weight: 0.312, drill: 'Screen the house' },
  { id: 3, name: 'FREEZE', zone: 'DRAW', weight: 0.422, drill: 'Rest against a rock' },
  { id: 4, name: 'HIT & ROLL', zone: 'HIT', weight: 0.69, drill: 'Clip a shoulder and roll away' },
  { id: 5, name: 'DOUBLE', zone: 'PEEL', weight: 0.91, drill: 'Transfer through two rocks' },
  { id: 6, name: 'RAISE', zone: 'HIT', weight: 0.60, drill: 'Promote your own rock' },
];

export function callTarget(id, stones, team) {
  const order = measureHouse(stones);
  const rival = order.find(rock => rock.team !== team);
  const friends = stones.filter(rock => rock.team === team);
  const guard = friends.find(inFreeGuard);
  const friend = guard ?? friends.find(rock => rock.y < -0.6);
  switch (id) {
    case 2: return { x: (rival?.x ?? -0.42) * 0.65, y: -3.05, radius: 0.30 };
    case 3: return { x: rival?.x ?? 0.56, y: (rival?.y ?? -0.15) - 0.296, radius: 0.20, first: rival?.id };
    case 4: return { x: (rival?.x ?? -0.64) + 0.155, y: rival?.y ?? 0.14, radius: 0.24, first: rival?.id };
    case 5: {
      const pair = stones.filter(rock => rock.team !== team && rock.id !== rival?.id && rock.y < 1.5 && rock.y > -3.8)
        .sort((a, b) => Math.abs(a.x - (rival?.x ?? 0)) - Math.abs(b.x - (rival?.x ?? 0)))[0];
      const front = pair && rival && pair.y < rival.y ? pair : rival;
      const back = front === pair ? rival : pair;
      return { x: front?.x ?? 0.32, y: front?.y ?? -1.3, radius: 0.26, first: front?.id, second: back };
    }
    case 6: return { x: friend?.x ?? -0.55, y: friend?.y ?? -2.2, radius: 0.23, first: friend?.id };
    default: return { x: 0, y: 0, radius: 0.24 };
  }
}

export function nominalWeight(id, hall, target) {
  const base = CALLS[id - 1].weight;
  const stop = id < 4 ? target.y : id === 6 ? target.y + 5.0 : ICE.hack + 3.3 + base * 25;
  return clamp(((stop - ICE.hack) * hall.friction / 0.68 - 3.3) / 25, 0, 1);
}

export function aiSweep(policy, tick) {
  return policy && tick >= 300 && tick < (policy === SWEEP.burn ? 377 : 408) ? policy : 0;
}

function simulate(match, shot, sweep) {
  const world = createWorld(match.world.hall, match.world.stones, match.world.glaze);
  launchStone(world, shot);
  for (let tick = 0; tick < SHOT_LIMIT; tick++) {
    if (tickWorld(world, aiSweep(sweep, tick))) break;
  }
  return enforceFreeGuard(match.world.stones, world, shot.team, match.delivered + 1) ? null : world;
}

function valueShot(world, original, shot, target) {
  if (!world) return -100;
  const result = scoreHouse(world.stones);
  const own = world.stones.find(rock => rock.id === world.active);
  const nearest = result.order.find(rock => rock.team === shot.team);
  let value = (result.team === shot.team ? 1 : -1) * result.points * 1.4;
  value += nearest ? 1.05 * (2 - nearest.distance) : -0.25;
  const removedRivals = original.filter(rock => rock.team !== shot.team && !world.stones.some(after => after.id === rock.id)).length;
  const contact = world.impacts.some(hit => hit.a === target.first || hit.b === target.first);
  switch (shot.called) {
    case 1: return value + (own ? 1.9 - buttonDistance(own) * 1.45 : -2.5);
    case 2: return value + (own && inFreeGuard(own) ? 2.9 - Math.hypot(own.x - target.x, own.y - target.y) : -3);
    case 3: {
      const keeper = world.stones.find(rock => rock.id === target.first);
      return value + (own && keeper ? 2.75 - 3 * Math.abs(Math.hypot(own.x - keeper.x, own.y - keeper.y) - 0.29) : -2);
    }
    case 4: return value + removedRivals * 1.45 + (contact && own ? 1.3 + Math.min(0.8, Math.abs(own.x - target.x)) : 0);
    case 5: return value + removedRivals * 1.95 + (removedRivals > 1 ? 2.3 : 0);
    default: {
      const raised = world.stones.find(rock => rock.id === target.first);
      return value + (contact && raised ? 2.2 + Math.max(0, target.y * -1 - buttonDistance(raised)) : -1);
    }
  }
}

export function chooseShot(match, skip) {
  const team = nextTeam(match), number = Math.floor(match.delivered / 2) + 1;
  const stones = match.world.stones, hall = match.world.hall;
  let best = null;
  for (const [rank, called] of skip.order.entries()) {
    const target = callTarget(called, stones, team);
    if (called > 2 && !target.first) continue;
    if (called === 5 && !target.second) continue;
    const baseWeight = nominalWeight(called, hall, target);
    for (const weightDelta of [-0.034, 0, 0.043]) {
      const weight = clamp(baseWeight + weightDelta, 0.04, 1);
      for (const turn of [-1, 1]) {
        const bend = hall.curl * (called < 4 ? 4.4 : 2.9) * turn;
        for (const offset of [-0.25, 0, 0.25]) {
          const aim = Math.atan2(target.x + offset - ICE.release - bend, target.y - ICE.hack);
          const shot = { aim, weight, turn, team, number, called };
          const sweep = called < 4 ? skip.sweep : 0;
          const result = simulate(match, shot, sweep);
          const value = valueShot(result, stones, shot, target) - rank * skip.bias
            + (called === 1 && match.delivered === 15 ? 1.5 : 0);
          if (!best || value > best.value) best = { ...shot, policy: sweep, value };
        }
      }
    }
  }
  return best;
}

export function guidePath(world, shot) {
  const ghost = createWorld(world.hall, world.stones, world.glaze);
  launchStone(ghost, { ...shot, number: 99 });
  const points = [];
  for (let tick = 0; tick < SHOT_LIMIT; tick++) {
    const done = tickWorld(ghost);
    const rock = ghost.stones.find(stone => stone.id === ghost.active);
    if (rock && (tick % 18 === 0 || done)) points.push({ x: rock.x, y: rock.y, time: tick * DT });
    if (done || !rock) break;
  }
  return points;
}
