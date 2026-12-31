import { hallById, ICE, other } from './config.js';
import { createWorld, launchStone, tickWorld } from './physics.js';

export const buttonDistance = rock => Math.hypot(rock.x, rock.y);
export const inHouse = rock => buttonDistance(rock) <= ICE.house + ICE.stone;
export const inFreeGuard = rock => rock.y - ICE.stone >= ICE.hog && rock.y < ICE.tee && !inHouse(rock);

export function measureHouse(stones) {
  return stones.filter(inHouse).map(rock => ({ ...rock, distance: buttonDistance(rock) }))
    .sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id, 'en'));
}

export function scoreHouse(stones) {
  const order = measureHouse(stones);
  const lead = order[0];
  if (!lead) return { team: null, points: 0, order };
  const opponent = order.find(rock => rock.team !== lead.team);
  const points = order.filter(rock => rock.team === lead.team && (!opponent || rock.distance < opponent.distance - 1e-9)).length;
  return { team: points ? lead.team : null, points, order };
}

export function enforceFreeGuard(before, world, team, number) {
  if (number > 5) return false;
  const alive = new Set(world.stones.map(rock => rock.id));
  if (!before.some(rock => rock.team !== team && inFreeGuard(rock) && !alive.has(rock.id))) return false;
  world.stones = before.map(rock => ({ ...rock }));
  return true;
}

export function newMatch({
  hall = 'oslo', hammer = 'red', end = 1, scores = { red: 0, gold: 0 },
  delivered = 0, stones, glaze, history = [], paths = [], ends = 4,
} = {}) {
  return {
    world: createWorld(hallById(hall), stones, glaze), hammer, end, scores: { ...scores },
    delivered, ends: ends === 8 ? 8 : 4, extra: false, history: [...history], paths: [...paths], stage: 'ready', notice: '',
    current: null, last: null, winner: null,
  };
}

export const nextTeam = match => match.delivered % 2 ? match.hammer : other(match.hammer);

export function startDelivery(match, control) {
  if (match.stage !== 'ready') return false;
  const team = nextTeam(match);
  const number = Math.floor(match.delivered / 2) + 1;
  const shot = { aim: control.aim, weight: control.weight, turn: control.turn, called: control.called, team, number };
  match.current = {
    shot, before: match.world.stones.map(rock => ({ ...rock })),
    glaze: [...match.world.glaze].map(([key, cell]) => [key, { ...cell }]),
    hall: match.world.hall.id, ordinal: match.delivered + 1, end: match.end, sweepInputs: [],
  };
  match.notice = '';
  match.stage = 'slide';
  launchStone(match.world, shot);
  return true;
}

export function finishEnd(match) {
  const result = scoreHouse(match.world.stones);
  match.history.push({ end: match.end, team: result.team, points: result.points, hammer: match.hammer });
  if (result.team) {
    match.scores[result.team] += result.points;
    match.hammer = other(result.team);
  }
  match.stage = 'end';
  if (match.end >= match.ends && match.scores.red !== match.scores.gold) {
    match.winner = match.scores.red > match.scores.gold ? 'red' : 'gold';
    match.stage = 'match';
  } else if (match.end >= match.ends && match.scores.red === match.scores.gold) {
    match.extra = true;
    match.notice = 'END +1 · EXTRA · HAMMER RETAINED';
  }
  match.notice = result.team ? `${result.team.toUpperCase()} SCORES ${result.points}` : 'BLANK END — HAMMER RETAINED';
}

export function tickDelivery(match, mask = 0) {
  if (match.stage !== 'slide') return false;
  const log = match.current;
  const last = log.sweepInputs.at(-1);
  if ((last?.mask ?? 0) !== mask) log.sweepInputs.push({ tick: match.world.tick, mask });
  if (!tickWorld(match.world, mask)) return false;
  log.ticks = match.world.tick;
  log.foul = enforceFreeGuard(log.before, match.world, log.shot.team, log.ordinal);
  match.delivered++;
  match.notice = log.foul ? 'FGZ VIOLATION — GUARD RESTORED' :
    match.world.removed.some(rock => rock.id === match.world.active && rock.reason === 'hog') ? 'SHORT OF THE HOG LINE' : '';
  match.last = log;
  match.current = null;
  const path = match.world.trace.filter(point => point.y >= ICE.hog - 1);
  if (path.length > 1) match.paths = [...match.paths.slice(-2), { team: log.shot.team, number: log.ordinal, path }];
  match.stage = 'ready';
  if (match.delivered === 16) finishEnd(match);
  return true;
}

export function nextEnd(match) {
  if (match.stage !== 'end') return false;
  match.end++;
  match.delivered = 0;
  match.world = createWorld(match.world.hall);
  match.paths = [];
  match.stage = 'ready';
  match.notice = '';
  return true;
}
