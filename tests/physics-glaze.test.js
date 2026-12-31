import test from 'node:test';
import assert from 'node:assert/strict';
import { HALLS, SWEEP } from '../game/src/config.js';
import { createWorld, launchStone, restStone, tickWorld } from '../game/src/physics.js';
import { glazeUnder, polishGlaze, railPull } from '../game/src/glaze.js';

function run(delivery, mask = 0, sweepStart = 0, sweepEnd = 0, rocks = []) {
  const world = createWorld(HALLS[0], rocks);
  launchStone(world, delivery);
  while (!tickWorld(world, world.tick >= sweepStart && world.tick < sweepEnd ? mask : 0)) {}
  return world;
}
function signature(world) {
  return JSON.stringify({
    stones: world.stones.map(s => [s.id, s.x, s.y, s.vx, s.vy]),
    removed: world.removed.map(s => [s.id, s.reason]),
    glaze: [...world.glaze].map(([k, c]) => [k, c.level, c.team]),
    impacts: world.impacts.map(i => [i.tick, i.a, i.b]),
  });
}

test('sweep steering and burn change real paths, deterministically', () => {
  const base = { team: 'red', number: 1, aim: -.04, weight: .42, turn: 1 };
  const off = run(base);
  const left = run(base, SWEEP.left, 280, 520);
  const right = run(base, SWEEP.right, 280, 520);
  const burn = run(base, SWEEP.burn, 280, 520);
  assert.notEqual(off.stones[0].x, left.stones[0].x);
  assert.notEqual(left.stones[0].x, right.stones[0].x);
  assert.notEqual(off.stones[0].y, burn.stones[0].y);
  assert.equal(signature(run(base)), signature(run(base)));
});

test('glaze levels cap at three and ownership repaints', () => {
  const glaze = new Map();
  const seen = new Set();
  polishGlaze(glaze, 0, 0, 'red', seen, .25);
  polishGlaze(glaze, 0, 0, 'red', new Set(), .25);
  polishGlaze(glaze, 0, 0, 'red', new Set(), .25);
  polishGlaze(glaze, 0, 0, 'red', new Set(), .25);
  assert.equal(Math.max(...[...glaze.values()].map(cell => cell.level)), 3);
  polishGlaze(glaze, 0, 0, 'gold', new Set(), .25);
  assert.equal([...glaze.values()][0].team, 'gold');
  assert.equal(glazeUnder(glaze, 0, 0), 3);
});

test('rail capture pulls a shallow later stone toward the deterministic groove',()=>{
  const glaze=new Map();polishGlaze(glaze,.16,0,'red',new Set(),.18);
  const captured=railPull(glaze,.02,0,0,1,.9),repeat=railPull(glaze,.02,0,0,1,.9);
  const outside=railPull(glaze,-.9,0,0,1,.9),steep=railPull(glaze,.02,0,1,0,.9);
  assert.equal(captured.captured,true);assert.ok(captured.x>0&&captured.x<=.78);
  assert.deepEqual(captured,repeat);assert.equal(outside.captured,false);assert.equal(steep.captured,false);
});

test('collision separates stones and records impact without overlap', () => {
  const stationary = restStone('gold', 1, .05, -1);
  const world = run({ team: 'red', number: 2, aim: -.013, weight: .82, turn: 1 },
    0, 0, 0, [stationary, restStone('gold', 2, .05, .25)]);
  for (let i = 0; i < world.stones.length; i++) for (let j = i + 1; j < world.stones.length; j++) {
    const a = world.stones[i], b = world.stones[j];
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= .29 - 1e-6);
  }
  assert.ok(world.impacts.length >= 1);
});
