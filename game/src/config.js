export const TITLE = 'GLASSLINE — every sweep carves a curved glass channel that pulls every later stone onto your line: 12 ice halls · 24 rival skips · 8 called shots · 32 puzzles · 4-div cup · 5-rock FGZ · input replay';

export const DT = 1 / 120;
export const ICE = Object.freeze({
  half: 2.375, near: -15.65, hack: -14.5, hog: -6.40, tee: 0, back: 1.83,
  house: 1.83, stone: 0.145, release: 0.13,
});
const definitions = [
  ['oslo','Oslo Cedar Hall','Oslo, Norway','I','OSL',.68,.128,.21,.72,-5,['#b9e4e8','#f4efdf','#a87053'],'cedar','Balanced crisp pebble','Warm cedar arches'],
  ['sapporo','Sapporo Lantern Dome','Sapporo, Japan','I','SPK',.58,.171,.31,.83,-8,['#8dbbe7','#d8e9f4','#282e72'],'lantern','Sapphire frost','Indigo lantern dome'],
  ['st-moritz','St. Moritz Alpine Glass','St. Moritz, Switzerland','I','SMG',.56,.116,.19,.66,-4,['#a8dff1','#f7fbf7','#bad8df'],'alpine','Crisp fast ice','Bright glass arches'],
  ['reykjavik','Reykjavik Basalt Rink','Reykjavik, Iceland','I','RVK',.75,.193,.26,.76,-7,['#6eb5bf','#dde9e5','#344454'],'aurora','Heavy swing','Volcanic basalt'],
  ['banff','Banff Glacial Pavilion','Banff, Canada','II','BNF',.55,.133,.24,.70,-6,['#a7ece7','#effaf6','#739987'],'glacial','Fast crystalline','Pine and slate'],
  ['edinburgh','Edinburgh Granite Club','Edinburgh, Scotland','II','EDI',.71,.101,.28,.61,-3,['#c8d4d4','#eee8dc','#806957'],'granite','Tight curl','Sandstone and tartan'],
  ['innsbruck','Innsbruck Torch Arena','Innsbruck, Austria','II','INN',.64,.157,.22,.74,-5,['#a9cee8','#f2e7d9','#c77948'],'torch','Lively rebound','Copper sconces'],
  ['kyoto','Kyoto Paper Pavilion','Kyoto, Japan','III','KYO',.61,.142,.36,.90,-4,['#d7e7e5','#fff2df','#a33f3d'],'shoji','Deep glaze memory','Shoji lattice'],
  ['zurich','Zurich Clockwork Ice','Zurich, Switzerland','III','ZRH',.67,.092,.17,.52,-5,['#becbd2','#eff2ed','#777e85'],'clockwork','Ultra-low variance','Slate and brass'],
  ['tromso','Tromsø Polar Observatory','Tromsø, Norway','III','TRO',.62,.162,.32,.98,-11,['#b8c6ed','#f0edf8','#756d9f'],'polar','Strong rail pull','Arctic glass dome'],
  ['cortina','Cortina Sunlit Roof','Cortina, Italy','IV','COR',.59,.121,.20,.64,-2,['#d7e9ed','#fff2d9','#bb785b'],'sunlit','Brisk speed','Terracotta timber'],
  ['winnipeg','Winnipeg Heritage Barn','Winnipeg, Canada','IV','WPG',.69,.137,.25,.69,-9,['#d4e1e6','#f2e9d6','#ad9576'],'barn','Classic prairie pebble','Cream brick gallery'],
];
export const HALLS = definitions.map(([id,name,city,division,code,friction,curl,glazeMemory,pullStrength,tempC,palette,roofStyle,pebble,material]) =>
  ({ id,name,city,division,code,place:city.toUpperCase(),friction,curl,glazeMemory,memory:glazeMemory,pullStrength,tempC,palette,roofStyle,pebble,material }));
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
