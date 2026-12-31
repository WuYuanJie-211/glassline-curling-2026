import test from 'node:test';
import assert from 'node:assert/strict';
import { HALLS } from '../game/src/config.js';
import { createWorld, restStone } from '../game/src/physics.js';
import { PUZZLES, checkPuzzle, puzzleMatch, solveDemo } from '../game/src/content.js';
import { SKIPS, CUP } from '../game/src/content-skips.js';
import { CALLS } from '../game/src/content-calls.js';
import { commentaryLines } from '../game/src/commentary.js';
import { buttonDistance, enforceFreeGuard, finishEnd, inFreeGuard, newMatch, scoreHouse } from '../game/src/rules.js';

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

test('all 32 tactical puzzles are distinct, legal and resettable', () => {
  assert.equal(PUZZLES.length, 32);
  assert.equal(new Set(PUZZLES.map(puzzle=>puzzle.id)).size,32);
  for(const puzzle of PUZZLES) {
    assert.ok(puzzle.rocks.length>=2);
    assert.ok(Number.isFinite(puzzle.target.x)&&Number.isFinite(puzzle.target.y)&&puzzle.target.radius>0);
    assert.ok(Number.isInteger(puzzle.par)&&puzzle.par>0);
    for(const rock of puzzle.rocks) {
      assert.ok(Number.isFinite(rock.x)&&Number.isFinite(rock.y));
      assert.ok(Math.abs(rock.x)<2.2&&rock.y>-6.4&&rock.y<1.83);
    }
    for(let i=0;i<puzzle.rocks.length;i++)for(let j=i+1;j<puzzle.rocks.length;j++)
      assert.ok(Math.hypot(puzzle.rocks[i].x-puzzle.rocks[j].x,puzzle.rocks[i].y-puzzle.rocks[j].y)>=.29,`${puzzle.id} overlaps`);
    const a=puzzleMatch(puzzle),b=puzzleMatch(puzzle);
    assert.deepEqual(a.world.stones,b.world.stones);
  }
  const authored=PUZZLES.slice(0,10);
  const outcomes = PUZZLES.map(puzzle => {
    const a = puzzleMatch(puzzle), b = puzzleMatch(puzzle);
    assert.deepEqual(a.world.stones,b.world.stones);
    return puzzle.id;
  });
  assert.equal(outcomes.length,32);
  for(const puzzle of authored) assert.equal(checkPuzzle(puzzle,solveDemo(puzzle)),true,puzzle.id);
});

test('free guard state is represented outside the house', () => {
  assert.equal(inFreeGuard(restStone('gold', 1, 0, -2.9)), true);
  assert.equal(inFreeGuard(restStone('gold', 2, 0, .2)), false);
});

test('five-rock FGZ restores a removed opposing guard and removes the delivered rock',()=>{
  const guard=restStone('gold',1,0,-2.9),before=[guard],delivered=restStone('red',1,0,-2.5);
  const world=createWorld(HALLS[0],[delivered]);
  assert.equal(enforceFreeGuard(before,world,'red',5),true);
  assert.deepEqual(world.stones,before);
  assert.equal(enforceFreeGuard(before,createWorld(HALLS[0],[]),'red',6),false);
});

test('eight-end format holds a tied match open for its extra end',()=>{
  const match=newMatch({ends:8,end:8,scores:{red:2,gold:2}});
  finishEnd(match);assert.equal(match.extra,true);assert.equal(match.stage,'end');
});

test('championship content has twelve physics halls, twenty-four skips and eight calls',()=>{
  assert.equal(HALLS.length,12);
  assert.equal(new Set(HALLS.map(h=>`${h.friction}/${h.curl}/${h.glazeMemory}/${h.pullStrength}/${h.palette.join()}`)).size,12);
  assert.deepEqual(Object.groupBy(SKIPS,skip=>skip.division) && Object.keys(Object.groupBy(SKIPS,skip=>skip.division)).map(k=>Object.groupBy(SKIPS,skip=>skip.division)[k].length),[6,6,6,6]);
  assert.equal(SKIPS.length,24);assert.equal(new Set(SKIPS.map(skip=>skip.code)).size,24);
  assert.equal(new Set(SKIPS.map(skip=>skip.color)).size,24);
  assert.equal(CUP.teams.length,16);assert.equal(CALLS.length,8);
  assert.ok(commentaryLines().length>=120);
});
