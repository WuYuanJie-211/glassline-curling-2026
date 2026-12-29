import { SWEEP, clamp } from './config.js';
import { worldOf } from './arena-render.js';

export function createInput(canvas, onChange, onDeliver) {
  const state = { aim: { x: 0, y: 0 }, weight: 0.44, turn: 1, called: 1, mask: 0, charging: false, keys: new Set() };
  const aimFromEvent = event => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * 1280, y = (event.clientY - rect.top) / rect.height * 800;
    const target = worldOf(x, y);
    state.aim = { x: clamp(target.x, -2.2, 2.2), y: clamp(target.y, -15.65, 3), radius: .26 };
    onChange(state);
  };
  canvas.addEventListener('mousemove', aimFromEvent);
  canvas.addEventListener('mousedown', event => { if (event.button === 0) { state.charging = true; state.weight = .2; state.chargeStarted = performance.now(); onChange(state); } });
  window.addEventListener('mouseup', event => { if (event.button === 0 && state.charging) { state.charging = false; onDeliver({ ...state }); } });
  canvas.addEventListener('click', event => {
    const rect = canvas.getBoundingClientRect(), x = (event.clientX - rect.left) / rect.width * 1280, y = (event.clientY - rect.top) / rect.height * 800;
    if (y > 700 && x > 840) { const index = Math.floor((x - 840) / 65); if (index >= 0 && index < 6) { state.called = index + 1; onChange(state); } }
    if (y > 690 && x > 40 && x < 260) { state.turn *= -1; onChange(state); }
  });
  window.addEventListener('keydown', event => {
    state.keys.add(event.code);
    if (event.code === 'KeyQ') state.turn = 1;
    if (event.code === 'KeyE') state.turn = -1;
    if (/Digit[1-6]/.test(event.code)) state.called = Number(event.code.at(-1));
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
