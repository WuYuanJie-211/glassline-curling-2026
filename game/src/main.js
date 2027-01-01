import { SKIPS, CALLS } from './ai.js';
import { camera, CANVAS_SIZE, hallGrid, replayTrack, renderHallPreview, renderMatch, renderPuzzle } from './arena-render.js';
import { finalsCheckpoint, exhibitionSweep, HALLS, PUZZLES, puzzleMatch, checkPuzzle, solveDemo, FINALS_SHOT } from './content.js';
import { ping } from './audio.js';
import { canvasPoint, createInput } from './input.js';
import { drawBottomHud, drawBroadcast } from './hud.js';
import { newMatch, startDelivery, tickDelivery } from './rules.js';
import { replayFrames } from './replay.js';
import { restStone } from './physics.js';
import { clamp } from './config.js';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_SIZE.width; canvas.height = CANVAS_SIZE.height;
const query = new URLSearchParams(location.search);
const frame = query.get('frame');
const state = {
  view: query.get('view') || 'match',
  hall: query.get('hall') || 'oslo',
  skip: Number(query.get('skip') || 0),
  skipName: SKIPS[Number(query.get('skip') || 0) % SKIPS.length].name,
  puzzle: Number(query.get('puzzle') || 4),
  weight: .413, turn: 1, called: 3, aim: { x: 0, y: 0 }, mask: 0,
  solved: false, replay: null, replayPosition: .62,
};
const selectedHall=()=>HALLS.find(h=>h.id===state.hall)??HALLS[0];
let match = finalsCheckpoint();
match.world.hall = selectedHall();
let puzzle = PUZZLES[state.puzzle] ?? PUZZLES[4];
if(state.view==='measure'){
  const nearButton=[restStone('red',6,-.107,.091),restStone('gold',5,.194,.080),restStone('red',7,.018,-.204)];
  const outside=match.world.stones.filter(r=>Math.hypot(r.x,r.y)>.6&&r.id!=='red-7');
  match=newMatch({hall:state.hall,hammer:'gold',end:4,delivered:16,scores:match.scores,
    stones:[...nearButton,...outside],glaze:match.world.glaze});
}
if (state.view === 'puzzle' || state.view === 'replay') {
  match = solveDemo(puzzle);
  match.world.hall=selectedHall();
  state.replay = match.last ? replayFrames(match.last) : null;
  state.solved=checkPuzzle(puzzle,match);
  if(frame==='impact'&&state.replay){
    const hit=match.world.impacts[0];
    if(hit)state.replayPosition=(hit.tick+5)/state.replay.duration;
  }
}
if (state.view === 'match') {
  startDelivery(match, FINALS_SHOT);
  for (let index = 0; index < 455; index++) tickDelivery(match, exhibitionSweep(match.world.tick));
}

function startPlayerDelivery(control) {
  if (state.view !== 'match' || match.stage !== 'ready') return;
  const aim = control.aim;
  const target = aim.y > -12 ? aim : { x: 0, y: 0 };
  if (startDelivery(match, { ...control, aim: Math.atan2(target.x, target.y - (-14.5)) })) {
    ping('stone');
  }
}
const input = createInput(canvas, camera, next => Object.assign(state, {
  weight: next.weight, turn: next.turn, called: next.called, aim: next.aim, mask: next.mask,
}), startPlayerDelivery, ()=>state.view==='match'&&match.stage==='ready');

function loadPuzzle(index) {
  state.view='puzzle';state.puzzle=(index+PUZZLES.length)%PUZZLES.length;puzzle=PUZZLES[state.puzzle];
  match=solveDemo(puzzle);state.solved=checkPuzzle(puzzle,match);state.replay=match.last?replayFrames(match.last):null;state.replayPosition=.62;
  match.world.hall=selectedHall();
}
function interact(event) {
  if (event.type === 'keydown') {
    if (event.code === 'KeyH') { state.view = state.view === 'halls' ? 'match' : 'halls'; state.replay = null; }
    if (event.code === 'KeyM') { state.view = 'match'; match = finalsCheckpoint(); match.world.hall=selectedHall(); }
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
  const {x,y}=canvasPoint(canvas,event), g=hallGrid;
  if(x>=g.x&&y>=g.y) {
    const dx=x-g.x,dy=y-g.y,col=Math.floor(dx/g.stepX),row=Math.floor(dy/g.stepY);
    if(col<2&&row<6&&dx%g.stepX<g.w&&dy%g.stepY<g.h){
      state.hall=HALLS[row*2+col].id;match.world.hall=selectedHall();
    }
  }
});

let scrubbing=false;
function scrub(event){
  const {x}=canvasPoint(canvas,event),t=replayTrack;
  state.view='replay';state.replayPosition=clamp((x-t.x)/t.w,0,1);
}
canvas.addEventListener('pointerdown',event=>{
  if(event.button!==0||!state.replay||!['puzzle','replay'].includes(state.view))return;
  const {x,y}=canvasPoint(canvas,event),t=replayTrack;
  if(x<t.x-10||x>t.x+t.w+10||y<t.y-9||y>t.y+11)return;
  scrubbing=true;canvas.setPointerCapture(event.pointerId);scrub(event);
});
canvas.addEventListener('pointermove',event=>{if(scrubbing)scrub(event);});
canvas.addEventListener('lostpointercapture',()=>{scrubbing=false;});

function render() {
  if (state.view === 'halls') {
    renderHallPreview(ctx, match, state.hall, state.skip);
    return;
  }
  if (state.view === 'puzzle' || state.view === 'replay') {
    const replay = state.replay ? { position: state.replayPosition, duration: state.replay.duration } : null;
    const world=replay&&(state.view==='replay'||frame==='impact')
      ? {...state.replay.seek(replay.duration*replay.position),hall:match.world.hall} : match.world;
    renderPuzzle(ctx, puzzle, replay, match, world, state.puzzle+1);
    drawBottomHud(ctx, match, state, world);
    return;
  }
  renderMatch(ctx, match, { aim: state.aim, hero: state.view === 'match', measure: state.view === 'measure' });
  drawBroadcast(ctx, match, state);
  drawBottomHud(ctx, match, state);
}

let previousTime;
function update(time) {
  const elapsed=previousTime===undefined?0:Math.min(50,time-previousTime);
  previousTime=time;
  if (input.charging) state.weight = Math.min(1, .2 + (performance.now() - input.chargeStarted) / 1800);
  if (match.stage === 'slide' && (state.view==='match'||state.view==='puzzle')) {
    const sweep = state.view === 'match' ? state.mask : (puzzle.sweep ?? 0);
    if (tickDelivery(match, sweep)) {
      state.solved = checkPuzzle(puzzle, match);
      state.replay = match.last ? replayFrames(match.last) : null;
      ping(match.world.impacts.length ? 'impact' : 'stone');
    }
  }
  if (state.view === 'replay' && state.replay && !scrubbing) {
    state.replayPosition += elapsed*.06/state.replay.duration;
    if (state.replayPosition > 1) state.replayPosition = 0;
  }
  render();
  requestAnimationFrame(update);
}
window.GLASSLINE = {
  state, match: () => match, puzzle: () => puzzle, loadPuzzle, showHalls: () => { state.view = 'halls'; },
  showMatch: () => { state.view = 'match'; match = finalsCheckpoint(); match.world.hall=selectedHall(); },
  replay: () => { if (match.last) { state.replay = replayFrames(match.last); state.view = 'replay'; } },
  halls: () => HALLS.map(hall => hall.name), skips: () => SKIPS, calls: () => CALLS,
  setHall: id => { state.hall=id; match.world.hall=selectedHall(); },
};
if(frame){
  render();
  canvas.dataset.frameReady='true';
}else requestAnimationFrame(update);
