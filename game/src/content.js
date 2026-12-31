import * as core from './content-core.js';
import { HALLS, hallById, SWEEP } from './config.js';
import { SKIPS, CUP } from './content-skips.js';
import { CALLS } from './content-calls.js';

const sources = core.PUZZLES;
const basePuzzles = sources.map((base,index)=>({
  ...base, category:['draw','guard','freeze','hit-roll','double','raise','runback','glaze-steal','fgz-defense','extra-end'][index],
  target:{x:0,y:0,radius:.32}, par:index===4?1:2, hall:'oslo',
}));
const variants = [...basePuzzles, ...Array.from({length:22},(_,offset) => {
    const index = offset + 10, round = Math.floor(offset / 8) + 1, slot = offset % 8;
    const base = [sources[0], sources[1], sources[2], sources[4], sources[5], sources[3], sources[7], sources[8]][slot];
    const dx = (round - 1.5) * .035;
    const dy = (slot % 2 ? 1 : -1) * round * .025;
    return {
      ...base,
      id: `puzzle-${String(index + 1).padStart(2, '0')}`,
      name: `${base.name} · Championship ${index + 1}`,
      clue: `${base.clue} Scenario ${index + 1} · par ${slot === 3 ? 1 : 2} stone(s).`,
      rocks: base.rocks.map(rock => ({ ...rock, x: rock.x + dx, y: rock.y + dy })),
      control: { ...base.control, aim: base.control.aim + dx * .035, called: slot + 1 },
      category: ['draw','guard','freeze','double','raise','runback','glaze-steal','extra-end'][slot],
      target: { x: dx, y: dy, radius: slot === 0 ? .22 : .32 },
      par: slot === 3 ? 1 : 2,
      hall: HALLS[index % HALLS.length].id,
      sweep: slot === 3 ? SWEEP.left : (base.sweep ?? 0),
      window: slot === 3 ? [280, 400] : (base.window ?? []),
      sweepSchedule:index===13?[[260,315,SWEEP.left],[315,365,SWEEP.right],[365,410,SWEEP.burn]]:null,
    };
  })];
export const PUZZLES = variants;
export const puzzleMatch = core.puzzleMatch;
export const checkPuzzle = core.checkPuzzle;
export const solveDemo = core.solveDemo;
export const FINALS_SHOT = core.FINALS_SHOT;
export const finalsCheckpoint = core.finalsCheckpoint;
export const exhibitionSweep = core.exhibitionSweep;
export { HALLS, hallById, SKIPS, CUP, CALLS };
