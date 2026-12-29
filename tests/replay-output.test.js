import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { finalsCheckpoint, FINALS_SHOT, exhibitionSweep } from '../game/src/content.js';
import { replayFrames } from '../game/src/replay.js';
import { startDelivery, tickDelivery } from '../game/src/rules.js';

test('input trace round trips to exact committed state', () => {
  const match = finalsCheckpoint();
  assert.equal(startDelivery(match, FINALS_SHOT), true);
  while (match.stage === 'slide') tickDelivery(match, exhibitionSweep(match.world.tick));
  const record = match.last, replay = replayFrames(record);
  const end = replay.seek(record.ticks);
  assert.deepEqual(end.stones, match.world.stones);
  assert.deepEqual(end.trace, match.world.trace);
});

test('two clean main outputs match byte for byte', () => {
  const root = process.cwd(), a = mkdtempSync(join(tmpdir(), 'glassline-a-')), b = mkdtempSync(join(tmpdir(), 'glassline-b-'));
  for (const out of [a, b]) {
    execFileSync(process.execPath, ['--experimental-strip-types', join(root, 'main.ts')], { cwd: root, env: { ...process.env, MAKEFUN_OUTPUT_DIR: out }, stdio: 'pipe' });
  }
  const files = dir => readdirSync(dir, { recursive: true }).filter(name => typeof name === 'string' && statSync(join(dir, name)).isFile()).sort();
  const fa = files(a), fb = files(b);
  assert.deepEqual(fa, fb);
  for (const file of fa) assert.deepEqual(readFileSync(join(a, file)), readFileSync(join(b, file)), file);
  rmSync(a, { recursive: true, force: true }); rmSync(b, { recursive: true, force: true });
});
