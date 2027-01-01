import assert from 'node:assert/strict';
import test from 'node:test';
import { createBroadcastCamera, projectWorldPoint, projectWorldQuad, projectEllipseOnIce,
  screenToIcePoint, sortByDepth } from '../game/src/camera3d.js';

const camera = createBroadcastCamera(1280, 800);
const project = (...point) => projectWorldPoint(camera, ...point);

test('broadcast camera frames the house and scales with the canvas', () => {
  const house = project(0, 0);
  assert.ok(house.sx > 850 && house.sx < 1130 && house.sy > 280 && house.sy < 410);
  const half = projectWorldPoint(createBroadcastCamera(640, 400), 0, 0);
  assert.equal(half.sx * 2, house.sx);
  assert.equal(half.sy * 2, house.sy);
  const quad = [[-2, -12, 0], [2, -12, 0], [2, 1, 0], [-2, 1, 0]];
  assert.deepEqual(projectWorldQuad(camera, quad), quad.map(point => project(...point)));
});

test('depth, height and down-sheet distances project monotonically', () => {
  const hack = project(0, -14.5), hog = project(0, -6.4), house = project(0, 0);
  assert.ok(hack.sx < hog.sx && hog.sx < house.sx);
  assert.ok(hack.sy > hog.sy && hog.sy > house.sy);
  assert.ok(hack.depth < hog.depth && hog.depth < house.depth);
  assert.ok(hack.scale > hog.scale && hog.scale > house.scale);
  assert.ok((hog.sx - hack.sx) / 8.1 > (house.sx - hog.sx) / 6.4);
  assert.ok(project(0, 0, 1).sy < house.sy);
});

test('screen rays round-trip sub-millimetre ice positions', () => {
  for (const c of [camera, createBroadcastCamera(750, 500, { yaw: 15, elevation: 44, centerY: -3 })]) {
    for (let x = -2.375; x <= 2.375; x += .125) for (let y = -15.65; y <= 2; y += .37) {
      const p = projectWorldPoint(c, x, y);
      const { wx, wy } = screenToIcePoint(c, p.sx, p.sy);
      assert.ok(Math.hypot(wx - x, wy - y) < 1e-9);
    }
  }
});

test('painter ordering is back to front, stable and nonmutating', () => {
  const a = { depth: 4 }, b = { depth: 8 }, c = { depth: 4 }, d = { depth: 1 };
  const items = [c, d, a, b];
  const ordered = sortByDepth(items);
  [b, c, a, d].forEach((item, index) => assert.equal(ordered[index], item));
  assert.deepEqual(items, [c, d, a, b]);
});

test('the projected 12-foot ellipse is bounded and still reads as a house', () => {
  const points = projectEllipseOnIce(camera, 0, 0, 1.83, 1.83, 64);
  assert.equal(points.length, 64);
  const extent = key => Math.max(...points.map(p => p[key])) - Math.min(...points.map(p => p[key]));
  assert.ok(extent('sx') > 200 && extent('sx') < 250);
  assert.ok(extent('sy') / extent('sx') > .52 && extent('sy') / extent('sx') < .65);
  for (const p of points) {
    const { wx, wy } = screenToIcePoint(camera, p.sx, p.sy);
    assert.ok(Math.abs(Math.hypot(wx, wy) - 1.83) < 1e-9);
  }
});
