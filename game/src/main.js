import { SKIPS, CALLS } from './ai.js';
import { CANVAS_SIZE, renderHallPreview, renderMatch, renderPuzzle } from './arena-render.js';
import { finalsCheckpoint, exhibitionSweep, PUZZLES, puzzleMatch, checkPuzzle, solveDemo, FINALS_SHOT } from './content.js';
import { ping } from './audio.js';
import { createInput } from './input.js';
import { drawBottomHud, drawBroadcast, drawMiniHud, drawSkipStrip } from './hud.js';
import { nextEnd, startDelivery, tickDelivery } from './rules.js';
import { replayFrames } from './replay.js';
import { tickWorld } from './physics.js';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_SIZE.width; canvas.height = CANVAS_SIZE.height;
const query = new URLSearchParams(location.search);
const state = {
  view: query.get('view') || 'match',
  hall: query.get('hall') || 'oslo',
  skip: Number(query.get('skip') || 0),
  puzzle: Number(query.get('puzzle') || 4),
  weight: .413, turn: 1, called: 3, aim: { x: 0, y: 0 }, mask: 0,
  solved: false, replay: null, replayPosition: .62,
};
let match = finalsCheckpoint();
match.world.hall = match.world.hall;
let puzzle = PUZZLES[state.puzzle] ?? PUZZLES[4];
if (state.view === 'puzzle' || state.view === 'replay') {
  if (state.puzzle === 4) {
    match = puzzleMatch(puzzle);
    startDelivery(match, puzzle.control);
    while (match.world.tick < 342) tickWorld(match.world, 0);
    state.replay = { position: .62, duration: 550 };
  } else {
    match = solveDemo(puzzle);
    state.replay = match.last ? replayFrames(match.last) : null;
  }
}
if (state.view === 'match') {
  startDelivery(match, FINALS_SHOT);
  for (let index = 0; index < 455; index++) tickDelivery(match, exhibitionSweep(match.world.tick));
}

function startPlayerDelivery(control) {
  if (state.view !== 'match' || match.stage !== 'ready') return;
  const called = CALLS[control.called - 1];
  const aim = control.aim;
  const target = aim.y > -12 ? aim : { x: 0, y: 0 };
  if (startDelivery(match, { ...control, aim: Math.atan2(target.x, target.y - (-14.5)) })) {
    ping('stone');
  }
}
const input = createInput(canvas, next => Object.assign(state, {
  weight: next.weight, turn: next.turn, called: next.called, aim: next.aim, mask: next.mask,
}), startPlayerDelivery);

function loadPuzzle(index) {
  state.view = 'puzzle'; state.puzzle = index; puzzle = PUZZLES[index]; match = puzzleMatch(puzzle); state.solved = false; state.replay = null;
}
function interact(event) {
  if (event.type === 'keydown') {
    if (event.code === 'KeyH') { state.view = 'halls'; state.replay = null; }
    if (event.code === 'KeyM') { state.view = 'match'; match = finalsCheckpoint(); }
    if (event.code === 'KeyP') loadPuzzle(state.puzzle);
    if (event.code === 'KeyR' && match.last) { state.replay = replayFrames(match.last); state.view = 'replay'; }
    if (/Digit[1-6]/.test(event.code) && state.view === 'puzzle') { puzzle = PUZZLES[Number(event.code.at(-1)) - 1]; loadPuzzle(Number(event.code.at(-1)) - 1); }
  }
}
window.addEventListener('keydown', interact);
canvas.addEventListener('dblclick', event => { if (event.clientX > 690 && event.clientY > 620) loadPuzzle((state.puzzle + 1) % PUZZLES.length); });
canvas.addEventListener('click', event => {
  if (state.view !== 'halls') return;
  const x = event.clientX / canvas.getBoundingClientRect().width * 1280;
  if (x < 42 + 570) state.hall = 'oslo';
  else if (x < 42 + 606 + 570) state.hall = 'sapporo';
});

function render() {
  if (state.view === 'halls') {
    renderHallPreview(ctx, state.hall);
    drawSkipStrip(ctx, state.skip);
    return;
  }
  if (state.view === 'puzzle' || state.view === 'replay') {
    const replay = state.replay ? { position: state.replayPosition, duration: state.replay.duration } : null;
    renderPuzzle(ctx, puzzle, replay, match);
    drawBottomHud(ctx, match, state);
    return;
  }
  renderMatch(ctx, match, { aim: state.aim, hero: state.view !== 'measure', measure: state.view === 'measure', heat: state.view === 'measure' });
  drawBroadcast(ctx, match, state);
  drawBottomHud(ctx, match, state);
}

function update() {
  if (input.charging) state.weight = Math.min(1, .2 + (performance.now() - input.chargeStarted) / 1800);
  if (match.stage === 'slide') {
    const sweep = state.view === 'match' ? state.mask : (puzzle.sweep ?? 0);
    if (tickDelivery(match, sweep)) {
      state.solved = checkPuzzle(puzzle, match);
      state.replay = match.last ? replayFrames(match.last) : null;
      ping(match.world.impacts.length ? 'impact' : 'stone');
    }
  }
  if (state.view === 'replay' && state.replay) {
    state.replayPosition += 0.002;
    if (state.replayPosition > 1) state.replayPosition = 0;
    state.replay.seek(state.replay.duration * state.replayPosition);
  }
  render();
  requestAnimationFrame(update);
}
requestAnimationFrame(update);
window.GLASSLINE = {
  state, match: () => match, puzzle: () => puzzle, loadPuzzle, showHalls: () => { state.view = 'halls'; },
  showMatch: () => { state.view = 'match'; match = finalsCheckpoint(); },
  replay: () => { if (match.last) { state.replay = replayFrames(match.last); state.view = 'replay'; } },
  halls: () => SKIPS.map(skip => skip.name),
};
