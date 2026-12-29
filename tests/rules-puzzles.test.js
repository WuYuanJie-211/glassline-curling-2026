import test from 'node:test';
import assert from 'node:assert/strict';
import { HALLS } from '../game/src/config.js';
import { createWorld, restStone } from '../game/src/physics.js';
import { PUZZLES, checkPuzzle, puzzleMatch, solveDemo } from '../game/src/content.js';
import { buttonDistance, finishEnd, inFreeGuard, newMatch, scoreHouse } from '../game/src/rules.js';

test('four ends, hammer transfer and blank retention', () => {
  const match = newMatch({ scores: { red: 0, gold: 0 }, hammer: 'red', end: 1 });
  match.world.stones = [restStone('gold', 1, 0, 0.1), restStone('red', 1, 1.1, .5)];
  finishEnd(match);
  assert.equal(match.scores.gold, 1);
  assert.equal(match.hammer, 'red');
  const blank = newMatch({ scores: { red: 1, gold: 1 }, hammer: 'gold', end: 2 });
  blank.world.stones = [];
  finishEnd(blank);
  assert.equal(blank.hammer, 'gold');
  assert.equal(blank.scores.red, 1);
});

test('button distance scoring is exact and extra end remains playable', () => {
  const stones = [restStone('red', 1, .1, .1), restStone('red', 2, .3, .15), restStone('gold', 1, .8, .1)];
  const result = scoreHouse(stones);
  assert.equal(result.team, 'red');
  assert.equal(result.points, 2);
  assert.equal(buttonDistance(result.order[0]), Math.hypot(.1, .1));
  const extra = newMatch({ end: 4, scores: { red: 3, gold: 3 } });
  extra.world.stones = [restStone('red', 1, .1, .1)];
  finishEnd(extra);
  assert.equal(extra.stage, 'match');
  assert.equal(extra.winner, 'red');
});

test('all ten authored tactical puzzles have deterministic goals', () => {
  assert.equal(PUZZLES.length, 10);
  const outcomes = PUZZLES.map(puzzle => {
    const a = solveDemo(puzzle), b = solveDemo(puzzle);
    assert.deepEqual(a.world.stones, b.world.stones);
    assert.equal(checkPuzzle(puzzle, a), true);
    return puzzle.id;
  });
  assert.deepEqual(outcomes, ['pin', 'screen', 'freeze', 'roll', 'double', 'raise', 'burn', 'steer', 'law', 'two']);
});

test('free guard state is represented outside the house', () => {
  assert.equal(inFreeGuard(restStone('gold', 1, 0, -2.9)), true);
  assert.equal(inFreeGuard(restStone('gold', 2, 0, .2)), false);
});
