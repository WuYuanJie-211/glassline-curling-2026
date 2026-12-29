export const TITLE = 'GLASSLINE — every sweep polishes a fast glass groove that stays all end: 2 ice halls · 8 rival skips · 6 called shots · 10 tactical puzzles · 5-rock FGZ · 2-sweeper steer & input replay';

export const DT = 1 / 120;
export const ICE = Object.freeze({
  half: 2.375, near: -15.65, hack: -14.5, hog: -6.40, tee: 0, back: 1.83,
  house: 1.83, stone: 0.145, release: 0.13,
});
export const HALLS = [
  { id: 'oslo', name: 'Oslo Timber Hall', code: 'OSL', place: 'OSLO / NORWAY', friction: 0.68, curl: 0.128, pebble: 'Crisp pebble', memory: 0.21, material: 'Cedar gallery' },
  { id: 'sapporo', name: 'Sapporo Lantern Dome', code: 'SPK', place: 'SAPPORO / JAPAN', friction: 0.58, curl: 0.171, pebble: 'Frost-slick', memory: 0.31, material: 'Lantern gallery' },
];
export const TEAMS = {
  red: { name: 'CALEDONIA', color: '#f95156', light: '#ff9690', dark: '#83202c', rail: '#B47CFF', ink: '#fff8e8' },
  gold: { name: 'FJORDVIK', color: '#ffc74d', light: '#fff0a2', dark: '#956021', rail: '#5CE6FF', ink: '#39221c' },
};
export const SWEEP = { left: 1, right: 2, burn: 4 };
export const LEVELS = [0, 0.14, 0.26, 0.38];
export const ZONES = [
  { name: 'GUARD', min: 0, max: 0.34 },
  { name: 'DRAW', min: 0.34, max: 0.55 },
  { name: 'HIT', min: 0.55, max: 0.77 },
  { name: 'PEEL', min: 0.77, max: 1 },
];
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const other = team => team === 'red' ? 'gold' : 'red';
export const hallById = id => HALLS.find(hall => hall.id === id) ?? HALLS[0];
