import { SWEEP, clamp } from './config.js';
import { screenToIcePoint } from './camera3d.js';
import { BOTTOM } from './hud.js';

export function canvasPoint(canvas, event) {
  const rect=canvas.getBoundingClientRect();
  return { x:(event.clientX-rect.left)*canvas.width/rect.width, y:(event.clientY-rect.top)*canvas.height/rect.height };
}

export function createInput(canvas, camera, onChange, onDeliver, canDeliver) {
  const state = { aim: { x: 0, y: 0 }, weight: 0.44, turn: 1, called: 1, mask: 0, charging: false, keys: new Set() };
  const aimFromEvent = event => {
    const {x,y}=canvasPoint(canvas,event);
    if(y>=633)return;
    const target=screenToIcePoint(camera,x,y);
    if(!target)return;
    state.aim = { x: clamp(target.wx, -2.2, 2.2), y: clamp(target.wy, -15.65, 3), radius: .26 };
    onChange(state);
  };
  canvas.addEventListener('mousemove', aimFromEvent);
  canvas.addEventListener('mousedown', event => {
    if (event.button === 0 && canDeliver() && canvasPoint(canvas,event).y<633) {
      aimFromEvent(event); state.charging = true; state.weight = .2; state.chargeStarted = performance.now(); onChange(state);
    }
  });
  window.addEventListener('mouseup', event => {
    if (event.button === 0 && state.charging) {
      state.charging = false;
      state.weight = Math.min(1,.2+(performance.now()-state.chargeStarted)/1800);
      onChange(state);onDeliver({ ...state });
    }
  });
  canvas.addEventListener('click', event => {
    const {x,y}=canvasPoint(canvas,event),b=BOTTOM;
    if(y<b.y||y>=b.y+b.h)return;
    const col=Math.floor((x-b.callsX)/b.callStep);
    if(col>=0&&col<8&&(x-b.callsX)%b.callStep<b.callW){state.called=col+1;onChange(state);}
    if(x>=b.aimX&&x<b.aimX+b.aimW){state.turn*=-1;onChange(state);}
  });
  window.addEventListener('keydown', event => {
    state.keys.add(event.code);
    if (event.code === 'KeyQ') state.turn = 1;
    if (event.code === 'KeyE') state.turn = -1;
    if (/Digit[1-8]/.test(event.code)) state.called = Number(event.code.at(-1));
    if (event.code === 'ArrowLeft') state.aim.x = clamp(state.aim.x - .04, -1.9, 1.9);
    if (event.code === 'ArrowRight') state.aim.x = clamp(state.aim.x + .04, -1.9, 1.9);
    if (event.code === 'ArrowUp') state.weight = clamp(state.weight + .025, 0, 1);
    if (event.code === 'ArrowDown') state.weight = clamp(state.weight - .025, 0, 1);
    if (event.code === 'Enter' && !state.charging) onDeliver({ ...state });
    state.mask = (state.keys.has('KeyA') ? SWEEP.left : 0) | (state.keys.has('KeyD') ? SWEEP.right : 0) | (state.keys.has('Space') ? SWEEP.burn : 0);
    onChange(state);
  });
  window.addEventListener('keyup', event => { state.keys.delete(event.code); state.mask = (state.keys.has('KeyA') ? SWEEP.left : 0) | (state.keys.has('KeyD') ? SWEEP.right : 0) | (state.keys.has('Space') ? SWEEP.burn : 0); onChange(state); });
  return state;
}
