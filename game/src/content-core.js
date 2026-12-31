import { HALLS, ICE, SWEEP } from './config.js';
import { buttonDistance, newMatch, scoreHouse, startDelivery, tickDelivery } from './rules.js';
import { createWorld, launchStone, restStone, tickWorld } from './physics.js';

const red = (n, x, y) => restStone('red', n, x, y);
const gold = (n, x, y) => restStone('gold', n, x, y);
const shot = (called, aim, weight, turn = 1) => ({ called, aim, weight, turn });
const named = (id, name, clue, rocks, control, goal, sweep = 0, window = []) =>
  ({ id, name, clue, rocks, control, goal, sweep, window });

export const PUZZLES = [
  named('pin', 'Pin the Button', 'Finish within 0.22 m of the pin.', [gold(1, -0.89, 0.21), gold(2, 0.74, -0.45)],
    shot(1, -0.056, 0.449), ({ rock }) => rock && buttonDistance(rock) <= 0.22),
  named('screen', 'Gatekeeper', 'Park a center guard in the free guard zone, between −3.60 m and −2.80 m.', [red(1, 0, 0.14), gold(1, 0.94, 0.48)],
    shot(2, -0.061, 0.322), ({ rock }) => rock && Math.abs(rock.x) < 0.32 && rock.y > -3.60 && rock.y < -2.80),
  named('freeze', 'Cold Shoulder', 'Finish within 0.34 m of Gold 1 and leave it in the house.', [gold(1, 0.12, 0.34), gold(2, -1.04, -0.26)],
    shot(3, -0.061, 0.461), ({ rock, get }) => rock && get('gold-1') && buttonDistance(get('gold-1')) < 0.7 &&
      Math.hypot(rock.x - get('gold-1').x, rock.y - get('gold-1').y) < 0.37),
  named('roll', 'Hit & Roll', 'Remove Gold 1; leave the shooter counting inside the house.', [gold(1, 0.23, -0.27), red(1, -1.40, 0.54)],
    shot(4, -0.001, 0.690), ({ rock, get }) => !get('gold-1') && rock && buttonDistance(rock) < 1.83),
  named('double', 'Double Takeout', 'Send both gold stones out on a single delivery.', [gold(1, 0.05, -1), gold(2, 0.05, 0.25), red(1, -1.06, -0.57), red(2, 1.06, 0.61)],
    shot(5, -0.013, 0.820), ({ get }) => !get('gold-1') && !get('gold-2')),
  named('raise', 'Promote the Guard', 'Raise Red 1 into the house to steal shot stone.', [red(1, 0.22, -3.1), gold(1, -1.24, 0.38)],
    shot(6, -0.019, 0.437), ({ get, result }) => get('red-1') && buttonDistance(get('red-1')) < 1.02 && result.order[0]?.id === 'red-1'),
  named('burn', 'Long Burn', 'Burn a light draw into the eight-foot ring and finish behind the tee.', [gold(1, -1.18, -0.36), red(1, 1.22, -2.1)],
    shot(1, -0.043, 0.400), ({ rock }) => rock && rock.y > 0.15 && buttonDistance(rock) < 1.22, SWEEP.burn, [285, 540]),
  named('steer', 'Left of the Gate', 'Steer left of the center guard and keep the shooter in the left half of the house.', [gold(1, 0.31, -2.4), gold(2, 0.61, 0.35)],
    shot(1, -0.041, 0.423), ({ rock, get }) => rock && rock.x < -0.43 && buttonDistance(rock) < 1.65 &&
      get('gold-1') && Math.abs(get('gold-1').y + 2.4) < 0.02, SWEEP.left, [310, 507]),
  named('law', 'Play the Guard Law', 'On shot five, claim shot stone without removing Gold’s guard.', [gold(1, 0.04, -2.6), gold(2, -0.76, 0.36), red(1, 1.35, -0.45), red(2, -0.8, -3.4)],
    shot(1, -0.083, 0.426), ({ rock, get, result, log }) => !log.foul && get('gold-1') && rock && result.order[0]?.id === rock.id),
  named('two', 'Two for the Win', 'Use the hammer to put two Red stones closer than Gold.', [red(1, -0.32, 0.45), gold(1, 0.74, 0.25), red(2, -1.25, -3.26)],
    shot(1, -0.048, 0.449), ({ result }) => result.team === 'red' && result.points >= 2),
];

export function puzzleMatch(puzzle) {
  return newMatch({ hall: puzzle.hall ?? 'oslo', hammer: puzzle.id === 'law' ? 'gold' : 'red', delivered: puzzle.id === 'law' ? 4 : 15, stones: puzzle.rocks });
}

export function checkPuzzle(puzzle, match) {
  const log = match.last;
  if (!log) return false;
  const get = id => match.world.stones.find(rock => rock.id === id);
  return Boolean(puzzle.goal({ get, log, rock: get(match.world.active), result: scoreHouse(match.world.stones) }));
}

// The open exhibition is a disclosed, solvable checkpoint. Its three
// preceding recorded sweep lanes are computed by the real delivery engine.
export const FINALS_SHOT = shot(3, 0.000, 0.413);
export function finalsCheckpoint() {
  const rocks = [
    red(6, -0.36, -0.05), gold(5, 0.28, 0.10), red(3, 0.77, -0.83),
    gold(1, -1.24, -0.37), red(7, -0.72, 1.19), gold(3, 1.22, 0.82),
    gold(7, 0.29, -2.71), red(5, -0.97, -2.75),
  ];
  const world = createWorld(HALLS[0]);
  const paths = [];
  const prelude = [
    [0.013, 0.405, -1, 'gold', 1, 285, 542],
    [0.026, 0.414, -1, 'red', 2, 309, 562],
    [0.037, 0.403, -1, 'gold', 3, 312, 566],
  ];
  for (const [aim, weight, turn, team, number, start, end] of prelude) {
    world.stones = [];
    launchStone(world, { aim, weight, turn, team, number: Math.ceil(number / 2) });
    while (!tickWorld(world, world.tick >= start && world.tick < end ? SWEEP.burn : 0)) { /* fixed steps */ }
    paths.push({ team, number, path: world.trace.filter(point => point.y >= ICE.hog - 1) });
  }
  return newMatch({
    hammer: 'gold', end: 4, scores: { red: 4, gold: 3 }, delivered: 14, stones: rocks, glaze: world.glaze, paths,
    history: [{ end: 1, team: 'gold', points: 1, hammer: 'red' },
      { end: 2, team: 'gold', points: 2, hammer: 'red' },
      { end: 3, team: 'red', points: 4, hammer: 'red' }],
  });
}

export const exhibitionSweep = tick => tick >= 410 && tick < 625 ? SWEEP.burn : 0;

export function solveDemo(puzzle) {
  const match = puzzleMatch(puzzle);
  startDelivery(match, puzzle.control);
  while (match.stage === 'slide') {
    const tick = match.world.tick;
    const scheduled=puzzle.sweepSchedule?.find(([from,to])=>tick>=from&&tick<to);
    tickDelivery(match,scheduled?scheduled[2]:(tick>=puzzle.window[0]&&tick<puzzle.window[1]?puzzle.sweep:0));
  }
  return match;
}
