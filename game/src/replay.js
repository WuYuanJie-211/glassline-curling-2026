import { hallById } from './config.js';
import { createWorld, launchStone, tickWorld } from './physics.js';
import { enforceFreeGuard } from './rules.js';

export function stateSnapshot(world) {
  return {
    tick: world.tick, active: world.active, stamina: world.stamina, stones: world.stones,
    glaze: [...world.glaze], trace: world.trace, impacts: world.impacts, removed: world.removed,
  };
}

export function replayFrames(record) {
  // Rebuild physics from committed inputs. A scrub to an earlier tick restarts
  // this small simulation; it does not seek through a store of rendered frames.
  let world, index, mask;
  function reset() {
    world = createWorld(hallById(record.hall), record.before, new Map(record.glaze));
    launchStone(world, record.shot);
    index = mask = 0;
  }
  reset();
  return {
    duration: record.ticks,
    seek(tick) {
      const target = Math.max(0, Math.min(record.ticks, Math.round(tick)));
      if (target < world.tick) reset();
      while (world.tick < target) {
        if (record.sweepInputs[index]?.tick === world.tick) mask = record.sweepInputs[index++].mask;
        tickWorld(world, mask);
      }
      if (target === record.ticks && record.foul) enforceFreeGuard(record.before, world, record.shot.team, record.ordinal);
      return world;
    },
  };
}
