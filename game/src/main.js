import { SKIPS, CALLS } from './ai.js';
import { CANVAS_SIZE, renderHallPreview, renderMatch, renderPuzzle } from './arena-render.js';
import { finalsCheckpoint, exhibitionSweep, HALLS, PUZZLES, puzzleMatch, checkPuzzle, solveDemo, FINALS_SHOT } from './content.js';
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
  skipName: SKIPS[Number(query.get('skip') || 0) % SKIPS.length].name,
  puzzle: Number(query.get('puzzle') || 4),
  weight: .413, turn: 1, called: 3, aim: { x: 0, y: 0 }, mask: 0,
  solved: false, replay: null, replayPosition: .62,
};
let match = finalsCheckpoint();
match.world.hall = HALLS.find(hall=>hall.id===state.hall)??HALLS[0];
let puzzle = PUZZLES[state.puzzle] ?? PUZZLES[4];
if (state.view === 'puzzle' || state.view === 'replay') {
  match = solveDemo(puzzle);
  match.world.hall=HALLS.find(hall=>hall.id===state.hall)??HALLS[0];
  state.replay = match.last ? replayFrames(match.last) : null;
  state.replayPosition=.62;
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
  state.view='puzzle';state.puzzle=(index+PUZZLES.length)%PUZZLES.length;puzzle=PUZZLES[state.puzzle];
  match=solveDemo(puzzle);state.solved=checkPuzzle(puzzle,match);state.replay=match.last?replayFrames(match.last):null;state.replayPosition=.62;
  match.world.hall=HALLS.find(hall=>hall.id===state.hall)??HALLS[0];
}
function interact(event) {
  if (event.type === 'keydown') {
    if (event.code === 'KeyH') { state.view = state.view === 'halls' ? 'match' : 'halls'; state.replay = null; }
    if (event.code === 'KeyM') { state.view = 'match'; match = finalsCheckpoint(); match.world.hall=HALLS.find(h=>h.id===state.hall)??HALLS[0]; }
    if (event.code === 'KeyV') state.view = state.view === 'measure' ? 'match' : 'measure';
    if (event.code === 'KeyS') { state.skip=(state.skip+1)%SKIPS.length; state.skipName=SKIPS[state.skip].name; }
    if (event.code === 'KeyL') { match.ends=match.ends===4?8:4; state.ends=match.ends; }
    if (event.code === 'BracketRight') loadPuzzle(state.puzzle+1);
    if (event.code === 'BracketLeft') loadPuzzle(state.puzzle-1);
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
  const y = event.clientY / canvas.getBoundingClientRect().height * 800;
  if(x>=714&&x<1244&&y>=117&&y<507) {
    const col=Math.floor((x-714)/270),row=Math.floor((y-117)/65),index=row*2+col;
    if(HALLS[index]) { state.hall=HALLS[index].id; match.world.hall=HALLS[index]; }
  }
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
  showMatch: () => { state.view = 'match'; match = finalsCheckpoint(); match.world.hall=HALLS.find(h=>h.id===state.hall)??HALLS[0]; },
  replay: () => { if (match.last) { state.replay = replayFrames(match.last); state.view = 'replay'; } },
  halls: () => HALLS.map(hall => hall.name), skips: () => SKIPS, calls: () => CALLS,
  setHall: id => { state.hall=id; match.world.hall=HALLS.find(h=>h.id===id)??HALLS[0]; },
};
