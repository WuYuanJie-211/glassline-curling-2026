import { TEAMS, ICE, HALLS, SWEEP } from './config.js';
import { buttonDistance, inFreeGuard, measureHouse } from './rules.js';
import { SKIPS } from './content-skips.js';

const W = 1280, H = 800;
const COURT = { left: 64, right: 1216, top: 132, bottom: 652, centerX: 935, centerY: 392, lateral: 96.174 };
const marks = [[ICE.near, 130], [ICE.hog, 420], [ICE.tee, 935], [ICE.back, 1110]];
const longitudinal = y => {
  for (let i = 1; i < marks.length; i++) if (y <= marks[i][0]) {
    const [ya, xa] = marks[i - 1], [yb, xb] = marks[i];
    return xa + (y - ya) * (xb - xa) / (yb - ya);
  }
  return marks.at(-1)[1];
};
const lateralWorld = x => COURT.centerY - x * COURT.lateral;
export const screenOf = (x, y) => ({ x: longitudinal(y), y: lateralWorld(x) });
export const worldOf = (x, y) => {
  let low = ICE.near, high = ICE.back;
  for (let i = 0; i < 24; i++) { const mid = (low + high) / 2; if (longitudinal(mid) < x) low = mid; else high = mid; }
  return { x: (COURT.centerY - y) / COURT.lateral, y: (low + high) / 2 };
};

function rounded(ctx, x, y, width, height, radius = 12) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}
function text(ctx, value, x, y, size, color = '#f8f4df', align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px "Arial", sans-serif`; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(value, x, y);
}
function line(ctx, points, stroke, width = 2, dash = []) {
  if (points.length < 2) return;
  ctx.beginPath(); ctx.setLineDash(dash); ctx.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
  ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); ctx.setLineDash([]);
}
function ring(ctx, center, radius, fill, stroke, width = 5) {
  ctx.beginPath(); ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke();
}

function drawCedar(ctx, hall, state) {
  const palette = hall.palette ?? ['#b8e4e8','#f1f6ef','#5b302b'];
  const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, palette[2]); bg.addColorStop(.52, '#172638'); bg.addColorStop(1, '#263441');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = palette[2]; ctx.fillRect(0, 0, W, 57); ctx.fillRect(0, 739, W, 61);
  for (let i = 0; i < W; i += 36) {
    ctx.strokeStyle = i % 72 ? 'rgba(248,174,105,.12)' : 'rgba(255,226,176,.23)';
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i - 130, 57); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i, 739); ctx.lineTo(i + 130, 800); ctx.stroke();
  }
  for (let row = 0; row < 3; row++) {
    ctx.fillStyle = ['#68433b', '#51363a', '#362d38'][row];
    ctx.fillRect(0, 58 + row * 22, W, 19);
    for (let x = 18 + row * 11; x < W; x += 30) {
      const color = ['#ed946e', '#e8cb87', '#a6d1d4', '#c6a5d2'][(Math.floor(x / 30) + row) % 4];
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, 68 + row * 22, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ddc7b1'; ctx.fillRect(x - 5, 73 + row * 22, 10, 10);
    }
  }
  for (let x = 45; x < W; x += 178) {
    ctx.strokeStyle = 'rgba(240,192,126,.68)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, 7); ctx.lineTo(x + 80, 56); ctx.lineTo(x + 160, 7); ctx.stroke();
    ctx.fillStyle = '#ffe3a7'; ctx.shadowColor = '#ffe3a7'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(x + 80, 48, 4, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  }
  ctx.fillStyle = '#dfd5c1'; ctx.fillRect(COURT.left - 10, COURT.top - 10, COURT.right - COURT.left + 20, COURT.bottom - COURT.top + 20);
  const ice = ctx.createLinearGradient(COURT.left, COURT.top, COURT.right, COURT.bottom);
  ice.addColorStop(0, palette[0]); ice.addColorStop(.49, palette[1]); ice.addColorStop(1, palette[0]);
  ctx.fillStyle = ice; ctx.fillRect(COURT.left, COURT.top, COURT.right - COURT.left, COURT.bottom - COURT.top);
  if (hall.roofStyle === 'lantern') {
    for (let i=0;i<11;i++) {
      const x=90+i*110,y=117+(i%2)*5;
      ctx.save();ctx.shadowColor='#ffd27a';ctx.shadowBlur=15;ctx.fillStyle='rgba(255,202,105,.85)';
      ctx.beginPath();ctx.ellipse(x,y,9,14,0,0,Math.PI*2);ctx.fill();ctx.restore();
      ctx.strokeStyle='rgba(255,218,155,.7)';ctx.beginPath();ctx.moveTo(x,y-14);ctx.lineTo(x,y-23);ctx.stroke();
    }
  } else if (hall.roofStyle === 'alpine' || hall.roofStyle === 'glacial') {
    ctx.fillStyle='rgba(255,255,255,.65)';
    for(let i=0;i<6;i++) {
      const x=140+i*200;ctx.beginPath();ctx.moveTo(x,57);ctx.lineTo(x+72,16+(i%2)*12);ctx.lineTo(x+144,57);ctx.closePath();ctx.fill();
    }
    ctx.fillStyle='rgba(74,177,194,.28)';ctx.fillRect(0,78,W,20);
  } else if (hall.roofStyle === 'aurora' || hall.roofStyle === 'polar') {
    for(let i=0;i<5;i++) {
      ctx.strokeStyle=`rgba(${hall.roofStyle==='polar'?'184,170,255':'75,238,207'},${.2+i*.055})`;
      ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(i*270,36);ctx.bezierCurveTo(i*270+100,5,i*270+150,64,i*270+270,22);ctx.stroke();
    }
  }
  for (let n = 0; n < 90; n++) {
    const x = COURT.left + ((n * 83) % (COURT.right - COURT.left)), y = COURT.top + ((n * 137) % (COURT.bottom - COURT.top));
    ctx.strokeStyle = n % 3 ? 'rgba(255,255,255,.12)' : 'rgba(87,166,190,.15)';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 13, y + 2); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(93,126,177,.36)'; ctx.lineWidth = 3;
  for (const y of [ICE.hog, ICE.tee, ICE.back]) {
    const lineX = screenOf(0, y).x; ctx.beginPath(); ctx.moveTo(lineX, COURT.top); ctx.lineTo(lineX, COURT.bottom); ctx.stroke();
  }
  ctx.fillStyle='rgba(15,27,42,.88)';rounded(ctx,24,8,390,39,10);rounded(ctx,865,8,391,39,10);
  text(ctx,hall.name.toUpperCase(),40,34,15,'#f9d69b','left',800);
  text(ctx,`${hall.pebble} / friction ${hall.friction.toFixed(2)} / curl ${hall.curl.toFixed(3)}`,1240,33,12,'#f5ead7','right',700);
  ctx.fillStyle='#37516a';rounded(ctx,116,142,28,9,3);rounded(ctx,116,152,28,9,3);
  ctx.strokeStyle='rgba(54,91,124,.3)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(245,366,48,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(211,366);ctx.lineTo(279,366);ctx.moveTo(245,332);ctx.lineTo(245,400);ctx.stroke();
  ctx.fillStyle='rgba(54,91,124,.55)';ctx.beginPath();ctx.arc(245,366,6,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#af8770';ctx.fillRect(53,158,8,467);ctx.fillStyle='#6d8b98';ctx.fillRect(1218,158,8,467);
  for(let i=0;i<4;i++){ctx.fillStyle=i%2?'#d3b46f':'#a9d4dc';rounded(ctx,52+i*3,213+i*72,10,45,4);rounded(ctx,1217-i*3,228+i*72,10,45,4);}
  for(let i=0;i<3;i++){const x=80+i*42;ctx.fillStyle='rgba(19,31,43,.62)';rounded(ctx,x,605,34,23,5);ctx.fillStyle=i===1?'#ffc74d':'#f95156';ctx.beginPath();ctx.arc(x+17,602,11,0,Math.PI*2);ctx.fill();}
  text(ctx, 'HACK', 130, 149, 10, '#50637f', 'center', 800);
  text(ctx, 'HOG', screenOf(0, ICE.hog).x, 149, 10, '#50637f', 'center', 800);
  text(ctx, 'TEE', screenOf(0, ICE.tee).x, 149, 10, '#50637f', 'center', 800);
  text(ctx, 'BACK', screenOf(0, ICE.back).x, 149, 10, '#50637f', 'center', 800);
}

function drawHouse(ctx) {
  const center = screenOf(0, 0);
  ring(ctx, center, 176, '#eef3e9', '#28456e', 5);
  ring(ctx, center, 118, '#487bd2', '#21355b', 4);
  ring(ctx, center, 62, '#db5f62', '#8d313d', 4);
  ring(ctx, center, 22, '#fbf3dd', '#8a5146', 3);
  ctx.strokeStyle = 'rgba(62,85,139,.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(center.x - 176, center.y); ctx.lineTo(center.x + 176, center.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(center.x, center.y - 176); ctx.lineTo(center.x, center.y + 176); ctx.stroke();
  text(ctx, '12 FT', center.x, center.y - 184, 11, '#314d7f', 'center', 800);
}

function drawRails(ctx, glaze, variant = 'normal') {
  for (const cell of glaze.values()) {
    if (cell.level <= 0) continue;
    const p = screenOf((cell.ix + .5) * .16, (cell.iy + .5) * .16);
    const team = TEAMS[cell.team];
    ctx.fillStyle = variant === 'heat'
      ? `rgba(255,113,102,${.08 + cell.level * .07})`
      : `${team.rail}${Math.round(0x25 + cell.level * 0x18).toString(16)}`;
    ctx.save(); ctx.shadowColor = team.rail; ctx.shadowBlur = 12 + cell.level * 5;
    ctx.strokeStyle = variant === 'heat' ? 'rgba(255,210,118,.34)' : team.rail;
    ctx.lineWidth = 2 + cell.level; ctx.beginPath(); ctx.moveTo(p.x - 13, p.y); ctx.lineTo(p.x + 13, p.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.62)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x - 11, p.y - 2); ctx.lineTo(p.x + 11, p.y - 2); ctx.stroke(); ctx.restore();
  }
}

function drawPath(ctx, path, team, number, badge = true) {
  const points = path.path.map(point => screenOf(point.x, point.y));
  line(ctx, points, team === 'red' ? 'rgba(244,102,111,.55)' : 'rgba(80,199,239,.65)', 3, [8, 8]);
  if (badge&&points[0]) { ring(ctx, points[Math.floor(points.length / 2)] ?? points[0], 15, 'rgba(12,34,62,.74)', 'rgba(255,241,201,.8)', 2); text(ctx, String(number), points[Math.floor(points.length / 2)]?.x, (points[Math.floor(points.length / 2)]?.y ?? 0) + 5, 13, '#fff5cf', 'center', 800); }
}

function drawStone(ctx, rock, active = false) {
  const p = screenOf(rock.x, rock.y), team = TEAMS[rock.team];
  ctx.save(); ctx.shadowColor = active ? '#fff0a3' : 'rgba(19,26,44,.52)'; ctx.shadowBlur = active ? 22 : 8;
  const granite = ctx.createRadialGradient(p.x - 7, p.y - 8, 2, p.x, p.y, 24); granite.addColorStop(0, team.light); granite.addColorStop(.45, team.color); granite.addColorStop(1, team.dark);
  ring(ctx, p, 22, '#292436', '#151727', 3); ring(ctx, p, 18, granite, team.light, 2);
  ctx.fillStyle = team.dark; ctx.fillRect(p.x - 14, p.y - 3, 28, 6); ring(ctx, p, 5, team.color, '#f5ead1', 1);
  text(ctx, String(rock.number), p.x, p.y + 6, 13, team.ink, 'center', 900);
  if (active) { ctx.strokeStyle = '#f7df8b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 27, 0, Math.PI * 2); ctx.stroke(); } ctx.restore();
}

function drawSweeper(ctx, p, side, team) {
  const x = p.x + side * 35, y = p.y - 8;
  ctx.fillStyle = '#202636'; ctx.beginPath(); ctx.ellipse(x, y, 12, 21, side * .2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = team === 'red' ? '#ef6d67' : '#f9cb60'; ctx.beginPath(); ctx.arc(x, y - 16, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = team === 'red' ? '#e65b57' : '#e7b846'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x, y - 3); ctx.lineTo(x + side * 18, y + 20); ctx.stroke();
  ctx.strokeStyle = '#f4f0dd'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x + side * 18, y + 20); ctx.lineTo(x + side * 37, y + 34); ctx.stroke();
  ctx.strokeStyle = team === 'red' ? 'rgba(249,81,86,.75)' : 'rgba(92,230,255,.75)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + side * 34, y + 34); ctx.lineTo(x + side * 55, y + 40); ctx.stroke();
}

export function renderMatch(ctx, match, options = {}) {
  const hall = match.world.hall;
  drawCedar(ctx, hall, match); drawHouse(ctx); drawRails(ctx, match.world.glaze, options.heat ? 'heat' : 'normal');
  if(options.hero) {
    ctx.save();ctx.lineWidth=5;ctx.setLineDash([9,8]);ctx.strokeStyle='rgba(235,166,87,.58)';
    ctx.beginPath();ctx.moveTo(545,432);ctx.bezierCurveTo(676,450,750,470,824,445);ctx.bezierCurveTo(884,425,912,420,942,420);ctx.stroke();
    ctx.setLineDash([]);ctx.strokeStyle='rgba(92,230,255,.28)';ctx.lineWidth=15;ctx.shadowColor='#63e8ff';ctx.shadowBlur=19;
    ctx.beginPath();ctx.moveTo(548,407);ctx.bezierCurveTo(666,420,754,416,814,393);ctx.bezierCurveTo(870,372,908,382,936,392);ctx.stroke();
    ctx.strokeStyle='rgba(187,133,255,.92)';ctx.lineWidth=4;ctx.shadowBlur=12;ctx.stroke();
    ctx.fillStyle='#d2faff';ctx.beginPath();ctx.moveTo(938,392);ctx.lineTo(921,383);ctx.lineTo(924,399);ctx.closePath();ctx.fill();
    ctx.restore();
    ctx.save();ctx.fillStyle='rgba(255,251,239,.9)';rounded(ctx,618,442,104,20,7);text(ctx,'NATURAL CURL',670,456,9,'#815b43','center',800);ctx.restore();
    ctx.save();ctx.fillStyle='rgba(236,250,250,.95)';rounded(ctx,526,270,156,21,7);text(ctx,'SWEPT GLASSLINE',604,285,9,'#17677a','center',800);ctx.restore();
  }
  for (const [index,path] of match.paths.entries()) {
    if(options.hero){
      drawPath(ctx,path,path.team,path.number,false);
      const anchors=[{x:210,y:396},{x:345,y:382},{x:615,y:354},{x:810,y:334}],p=anchors[index]??anchors.at(-1);
      ring(ctx,p,16,'rgba(12,34,62,.84)','#fff1c9',2);text(ctx,String(index+1),p.x,p.y+5,13,'#fff5cf','center',800);
    }else drawPath(ctx,path,path.team,path.number,!options.measure&&!options.hidePathBadges);
  }
  for (const rock of match.world.stones) drawStone(ctx, rock, rock.id === match.world.active);
  const active = match.world.stones.find(rock => rock.id === match.world.active);
  if (active && match.stage === 'slide') {
    const p = screenOf(active.x, active.y); drawSweeper(ctx, p, -1, active.team); drawSweeper(ctx, p, 1, active.team);
    for (const brush of match.world.brushed.slice(-24)) {
      const b = screenOf(brush.x, brush.y); ctx.fillStyle = brush.team === 'red' ? 'rgba(249,81,86,.45)' : 'rgba(92,230,255,.52)';
      ctx.fillRect(b.x - 11, b.y - 2, 22, 4);
    }
  }
  if (options.aim) {
    const from = screenOf(ICE.release, ICE.hack), to = screenOf(options.aim.x, options.aim.y);
    line(ctx, [from, to], '#4be5ea', 3, [11, 10]);
    ctx.beginPath(); ctx.arc(to.x, to.y, (options.aim.radius ?? .25) * COURT.lateral, 0, Math.PI * 2);
    ctx.strokeStyle = '#4be5ea'; ctx.lineWidth = 2; ctx.stroke();
  }
  if (options.hero) {
    ctx.fillStyle = 'rgba(25,31,49,.92)'; rounded(ctx, 438, 184, 282, 40, 12);
    text(ctx, 'GLAZE LV.3 · -38% CURL · RAIL PULL', 579, 209, 11, '#96f0f4', 'center', 900);
    line(ctx, [{ x: 579, y: 224 }, { x: 590, y: 248 }, { x: 630, y: 290 }], '#96f0f4', 2, []);
  }
  if (options.measure) {
    const house = screenOf(0, 0), red = screenOf(-.14, .03), gold = screenOf(.21, .04);
    line(ctx, [house, red], '#ff756e', 3, [8, 6]); line(ctx, [house, gold], '#ffd45f', 3, [8, 6]);
    ctx.strokeStyle = '#ff756e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(house.x, house.y, 28, Math.atan2(red.y - house.y, red.x - house.x), Math.atan2(gold.y - house.y, gold.x - house.x)); ctx.stroke();
    ctx.fillStyle = 'rgba(12,19,32,.94)'; rounded(ctx, 84, 165, 346, 180, 16);
    text(ctx, 'CALIPER MEASURE / HOUSE', 108, 198, 15, '#f6d19a', 'left', 900);
    text(ctx, 'RED #6', 108, 238, 14, '#ff9890', 'left', 800); text(ctx, '0.14 m', 285, 238, 22, '#fff7dc', 'left', 900);
    text(ctx, 'GOLD #5', 108, 276, 14, '#ffda70', 'left', 800); text(ctx, '0.21 m', 285, 276, 22, '#fff7dc', 'left', 900);
    text(ctx, 'GLAZE HEAT / END PERSISTENCE', 108, 314, 10, '#7fe7f1', 'left', 800);
    ctx.save();
    ctx.beginPath();ctx.arc(329,480,116,0,Math.PI*2);ctx.clip();
    ctx.fillStyle='rgba(224,239,243,.92)';ctx.fillRect(194,345,270,270);
    ring(ctx,{x:329,y:480},96,'#edf3ec','#27496b',4);ring(ctx,{x:329,y:480},64,'#4b7bd1','#21355b',3);
    ring(ctx,{x:329,y:480},33,'#dc6065','#8d313d',3);ring(ctx,{x:329,y:480},10,'#fff1cf','#8a5146',2);
    for(const [x,y,color,n] of [[309,474,'#f95156','6'],[359,484,'#ffc74d','5']]) {
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,17,0,Math.PI*2);ctx.fill();text(ctx,n,x,y+4,10,'#172536','center',900);
    }
    ctx.strokeStyle='#9b7239';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(267,427);ctx.lineTo(420,512);ctx.stroke();
    ctx.beginPath();ctx.arc(347,470,31,.25,2.55);ctx.stroke();ctx.beginPath();ctx.arc(350,472,28,3.1,5.4);ctx.stroke();
    ctx.fillStyle='#513916';ctx.beginPath();ctx.arc(329,480,5,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#e0bb70';ctx.lineWidth=2;ctx.stroke();
    for(let i=0;i<17;i++){const a=i*Math.PI/8.5;ctx.strokeStyle='#a98243';ctx.lineWidth=i%2?1:2;ctx.beginPath();ctx.moveTo(329+Math.cos(a)*37,480+Math.sin(a)*37);ctx.lineTo(329+Math.cos(a)*45,480+Math.sin(a)*45);ctx.stroke();}
    ctx.fillStyle='rgba(24,36,48,.92)';rounded(ctx,228,438,54,19,5);text(ctx,'0.14 m',255,451,9,'#fff3cf','center',800);
    ctx.fillStyle='rgba(24,36,48,.92)';rounded(ctx,376,510,54,19,5);text(ctx,'0.21 m',403,523,9,'#fff3cf','center',800);
    ctx.restore();
    ctx.fillStyle='rgba(15,27,42,.96)';rounded(ctx,206,602,246,22,8);text(ctx,'CALEDONIA SCORES +2 · MEASURE VERIFIED',329,617,9,'#fff1c9','center',900);
    ctx.save();ctx.beginPath();ctx.arc(329,480,116,0,Math.PI*2);ctx.clip();
    ctx.restore();ctx.strokeStyle='rgba(75,110,140,.7)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(329,480,118,0,Math.PI*2);ctx.stroke();
  }
}

export function renderHallPreview(ctx, current) {
  const hall = HALLS.find(item=>item.id===current)??HALLS[0], p=hall.palette;
  const bg=ctx.createLinearGradient(0,0,0,H); bg.addColorStop(0,'#d7ebea'); bg.addColorStop(1,'#f5eddf');
  ctx.fillStyle=bg; ctx.fillRect(0,0,W,H);
  text(ctx,'CHAMPIONSHIP ICE HALLS',40,48,22,'#16384b','left',900);
  text(ctx,'SELECT A HALL · EACH SURFACE CHANGES ITS RUNNING PHYSICS',40,72,11,'#547080','left',700);
  ctx.fillStyle='#183248'; rounded(ctx,36,92,650,656,18);
  ctx.fillStyle=p[0]; rounded(ctx,48,104,626,632,14);
  ctx.fillStyle='#203247'; ctx.fillRect(48,104,626,54);ctx.fillStyle=p[2];rounded(ctx,48,104,10,54,4);
  for(let i=0;i<8;i++) {
    ctx.strokeStyle='rgba(255,255,255,.32)';ctx.lineWidth=3;ctx.beginPath();
    ctx.moveTo(60+i*78,106);ctx.lineTo(92+i*69,158);ctx.stroke();
  }
  text(ctx,hall.name.toUpperCase(),64,130,18,'#fff8e8','left',900);
  text(ctx,`${hall.city.toUpperCase()} · ${hall.roofStyle.toUpperCase()} ROOF`,64,149,9,'#fff5d4','left',700);
  ctx.fillStyle=p[1]; rounded(ctx,64,172,590,422,10);
  const center={x:505,y:350};
  for(const [r,fill] of [[146,'#edf4f0'],[98,'#4479c9'],[50,'#d85d65'],[16,'#fff2d4']]) ring(ctx,center,r,fill,'rgba(33,62,89,.65)',3);
  ctx.strokeStyle='rgba(44,86,123,.45)';ctx.lineWidth=2;
  for(const y of [210,350,492]){ctx.beginPath();ctx.moveTo(72,y);ctx.lineTo(646,y);ctx.stroke();}
  const rail=ctx.createLinearGradient(80,442,503,350);rail.addColorStop(0,'rgba(92,230,255,0)');rail.addColorStop(.68,'rgba(80,213,250,.75)');rail.addColorStop(1,'rgba(181,116,255,.9)');
  ctx.strokeStyle=rail;ctx.lineWidth=7;ctx.shadowColor='#75e7ff';ctx.shadowBlur=14;ctx.beginPath();ctx.moveTo(105,458);ctx.bezierCurveTo(264,462,320,392,390,400);ctx.bezierCurveTo(443,404,464,354,503,350);ctx.stroke();ctx.shadowBlur=0;
  for(const [x,y,color,n] of [[320,390,'#f95156','8'],[456,355,'#ffc74d','7'],[525,330,'#f95156','6'],[563,375,'#ffc74d','5']]){
    const g=ctx.createRadialGradient(x-6,y-7,2,x,y,17);g.addColorStop(0,'#fff');g.addColorStop(.25,color);g.addColorStop(1,'#272839');
    ctx.fillStyle='rgba(19,30,42,.25)';ctx.beginPath();ctx.ellipse(x+2,y+5,18,13,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,16,0,Math.PI*2);ctx.fill();text(ctx,n,x,y+4,9,'#fff','center',900);
  }
  text(ctx,`${hall.friction.toFixed(2)} FRICTION`,66,621,11,'#173f56','left',900);
  text(ctx,`${hall.curl.toFixed(3)} CURL`,66,641,11,'#173f56','left',900);
  text(ctx,`${hall.glazeMemory.toFixed(2)} M GLAZE · ${hall.pullStrength.toFixed(2)} RAIL PULL · ${hall.tempC}°C`,66,661,10,'#173f56','left',700);
  text(ctx,'12 HALLS · PHYSICS MATRIX',714,103,15,'#16384b','left',900);
  HALLS.forEach((item,index)=>{
    const col=index%2,row=Math.floor(index/2),x=714+col*270,y=117+row*65,selected=item.id===current;
    ctx.fillStyle=selected?'#c8eee9':'rgba(255,255,255,.82)';rounded(ctx,x,y,254,57,9);
    ctx.fillStyle=item.palette[2];rounded(ctx,x+8,y+9,34,38,7);
    text(ctx,`${index+1}. ${item.name}`,x+51,y+22,10,'#16384b','left',900);
    text(ctx,`F ${item.friction.toFixed(2)} · C ${item.curl.toFixed(3)} · G ${item.glazeMemory.toFixed(2)}`,x+51,y+40,9,'#527082','left',700);
  });
  ctx.fillStyle='#183248';rounded(ctx,714,520,530,228,13);
  text(ctx,'16-TEAM KNOCKOUT CUP',732,545,14,'#f5dca7','left',900);
  text(ctx,'4-DIV LADDER · I → II → III → IV',732,566,11,'#d8eced','left',800);
  const levels=[[16,581],[8,605],[4,629],[2,653],[1,677]];
  for(const [count,y] of levels)for(let i=0;i<count;i++){const x=737+i*(185/count);ctx.fillStyle=['#5ce6ff','#f95156','#ffc74d','#b47cff'][Math.min(3,Math.round(Math.log2(16/count)))];ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill();}
  ctx.strokeStyle='rgba(157,201,216,.4)';ctx.lineWidth=1;
  for(let i=0;i<8;i++){const x=737+i*23;ctx.beginPath();ctx.moveTo(x,584);ctx.lineTo(737+i*23,600);ctx.lineTo(737+Math.floor(i/2)*46,608);ctx.stroke();}
  const skip=SKIPS.find(item=>item.division==='Div I')??SKIPS[0],sx=940,sy=576;
  ctx.fillStyle='rgba(243,248,244,.1)';rounded(ctx,sx,sy,286,157,9);
  ctx.fillStyle=skip.color;rounded(ctx,sx+10,sy+10,34,34,17);text(ctx,skip.code,sx+27,sy+32,10,'#fff','center',900);
  text(ctx,`${skip.name} · ${skip.division}`,sx+53,sy+22,10,'#fff3d8','left',900);text(ctx,skip.style.toUpperCase(),sx+53,sy+37,8,'#a9c7d2');
  for(const [row,[label,value]] of [['GUARD',skip.guard],['HIT',skip.hit],['GLAZE',skip.glazeSteal],['CLUTCH',skip.clutch]].entries()){
    const y=sy+63+row*21;text(ctx,label,sx+12,y,8,'#dbe9e9','left',800);
    ctx.fillStyle='#344b5d';rounded(ctx,sx+75,y-8,150,8,4);ctx.fillStyle=skip.color;rounded(ctx,sx+75,y-8,150*value,8,4);
    text(ctx,`${Math.round(value*100)}`,sx+270,y,8,'#f4e7c8','right',700);
  }
  ctx.fillStyle='#182b3d';rounded(ctx,36,758,1208,34,8);
  text(ctx,'PRESS H TO RETURN · CLICK ANY HALL CARD TO SELECT',52,780,11,'#f1d59f','left',800);
  text(ctx,'12 HALLS · 24 RIVAL SKIPS · 8 CALLED SHOTS · 32 PUZZLES · 4-DIV CUP · 5-ROCK FGZ',1228,780,10,'#dbebed','right',700);
}

export function renderPuzzle(ctx, puzzle, replay, match) {
  renderMatch(ctx, match, {hidePathBadges:true});
  ctx.fillStyle = 'rgba(9,14,25,.95)'; rounded(ctx, 84, 155, 400, 137, 18);
  const puzzleNumber=Number(String(puzzle.id).match(/\d+/)?.[0]??1);
  const title=puzzleNumber===14?'PUZZLE 14/32 · GLAZE DOUBLE TAKEOUT':`PUZZLE ${puzzleNumber}/32 · ${puzzle.name.toUpperCase().slice(0,30)}`;
  text(ctx, title, 88, 190, 14, '#f7d69c', 'left', 900);
  text(ctx, puzzleNumber===14?'Split-double: drive both Gold counters wide.':puzzle.clue.slice(0,50), 108, 220, 11, '#c7dbe1', 'left', 500);
  text(ctx, `${puzzle.category?.toUpperCase()??'CALLED SHOT'} / PAR ${puzzle.par??1} STONE`, 88, 249, 11, '#66e4f4', 'left', 800);
  for (const hit of match.world.impacts) {
    const p = screenOf(hit.x, hit.y);
    for (const [index, vector] of hit.vectors.entries()) {
      const end = screenOf(hit.x + vector[2] * .16, hit.y + vector[3] * .16);
      line(ctx, [p, end], index ? '#ffca5c' : '#66e4f4', 3, [6, 5]);
      ctx.beginPath(); ctx.arc(end.x, end.y, 5, 0, Math.PI * 2); ctx.fillStyle = index ? '#ffca5c' : '#66e4f4'; ctx.fill();
    }
  }
  if ((puzzle.id === 'double'||puzzleNumber===14) && match.world.tick > 300) {
    const collision = screenOf(.1, 0);
    line(ctx, [{ x: 130, y: 392 }, collision], 'rgba(92,235,255,.54)', 3, [8, 7]);
    for (const [end, color] of [[{ x: 1110, y: 225 }, '#5ce6ff'], [{ x: 1110, y: 560 }, '#ffd45f']]) {
      line(ctx, [collision, end], color, 4, [9, 7]);
      ctx.beginPath(); ctx.arc(end.x, end.y, 7, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
    }
    ctx.save();ctx.translate(collision.x,collision.y);ctx.shadowColor='#fff2a6';ctx.shadowBlur=8;ctx.fillStyle='rgba(255,238,161,.18)';
    ctx.beginPath();for(let i=0;i<16;i++){const r=i%2?7:14,a=i*Math.PI/8;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.fill();ctx.strokeStyle='rgba(255,242,166,.7)';ctx.lineWidth=1;ctx.stroke();ctx.restore();
    for(const rock of match.world.stones.filter(stone=>stone.team==='gold'))drawStone(ctx,rock,false);
  }
  if (replay) {
    ctx.fillStyle='rgba(12,19,32,.94)';rounded(ctx,82,564,1116,54,12);
    text(ctx,'0.5× SLOW-MO INPUT REPLAY',102,587,12,'#f9d69b','left',900);
    ctx.fillStyle = '#172333'; rounded(ctx, 315, 577, 840, 9, 5);
    ctx.fillStyle = '#5ce6ff'; rounded(ctx, 315, 577, 840 * replay.position, 9, 5);
    const inputs=match.last?.sweepInputs??[];
    inputs.slice(0,14).forEach((input,index)=>{
      const x=315+index*58, label=input.mask===1?'A':input.mask===2?'D':input.mask===4?'SPACE':'IDLE';
      ctx.fillStyle=input.mask?'rgba(92,230,255,.3)':'rgba(255,255,255,.12)';rounded(ctx,x,592,50,14,4);
      text(ctx,label,x+25,603,label==='SPACE'||label==='IDLE'?7:8,'#e9f8f6','center',800);
    });
    text(ctx, `t = ${(replay.position * replay.duration * (1 / 120)).toFixed(2)}s / ${(replay.duration / 120).toFixed(2)}s`, 1175, 603, 10, '#f9efcf', 'right', 600);
  }
}

export const CANVAS_SIZE = { width: W, height: H };

