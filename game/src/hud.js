import { CALLS } from './content-calls.js';
import { TEAMS, ZONES } from './config.js';
import { commentary } from './commentary.js';
function rounded(ctx,x,y,w,h,r=10){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
function text(ctx,value,x,y,size,color='#f8f4df',align='left',weight=600){ctx.font=`${weight} ${size}px Arial,sans-serif`;ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(value,x,y);}
export function zoneFor(weight){return ZONES.find(zone=>weight>=zone.min&&weight<=zone.max)??ZONES.at(-1);}
export function drawBroadcast(ctx,match,state){
  ctx.fillStyle='rgba(10,15,27,.96)';rounded(ctx,235,64,810,58,14);
  text(ctx,`${TEAMS.red.name}  ${match.scores.red}   -   ${match.scores.gold}  ${TEAMS.gold.name}`,640,96,22,'#fff2d6','center',900);
  text(ctx,`END ${match.end}/${match.ends}${match.extra?' · EXTRA':''}   ·   HAMMER ${match.hammer.toUpperCase()}   ·   STONE ${Math.min(16,match.delivered+1)}/16`,640,113,10,'#f7dfad','center',800);
  text(ctx,`SKIP ${state?.skipName??'MARA KERR'} · PRESS S TO CYCLE`,1024,145,9,'#9adfe9','right',700);
  if(state?.notice){ctx.fillStyle='rgba(21,33,51,.92)';rounded(ctx,420,124,440,28,10);text(ctx,state.notice,640,143,11,'#fff0b4','center',900);}
}
export function drawBottomHud(ctx,match,state){
  ctx.fillStyle='rgba(12,18,30,.97)';rounded(ctx,28,630,1224,162,15);
  ctx.fillStyle='rgba(83,113,137,.24)';rounded(ctx,40,630,1200,26,7);
  const line=state.view==='measure'?'The caliper settles the closest stone against the button.':
    state.view==='puzzle'||state.view==='replay'?'Recorded sweep inputs trace the split-double takeout.':
    match.world.impacts.length?'Granite contact redraws the scoring line.':'Swept glass holds its line into the house.';
  text(ctx,`LIVE END ${match.end} · ${line}`,58,648,11,'#d3e8ec','left',700);
  ctx.strokeStyle='rgba(154,194,207,.24)';ctx.lineWidth=1;
  for(const x of [372,650]){ctx.beginPath();ctx.moveTo(x,666);ctx.lineTo(x,748);ctx.stroke();}
  text(ctx,'DELIVERY',52,682,11,'#f2d8a4','left',900);
  text(ctx,'MOUSE / LEFT-RIGHT AIM',52,700,10,'#bfdae7');text(ctx,'HOLD LMB / UP-DOWN + ENTER',52,716,10,'#bfdae7');
  text(ctx,'Q / E CURL',52,732,10,'#bfdae7');
  const zone=zoneFor(state.weight);
  text(ctx,`WEIGHT ${Math.round(state.weight*100)}% · ${CALLS[state.called-1]?.name??'DRAW'}`,52,746,10,'#a3edec','left',900);
  ctx.fillStyle='#26374b';rounded(ctx,200,739,150,8,4);ctx.fillStyle='#65e6df';rounded(ctx,200,739,150*state.weight,8,4);
  text(ctx,zone.name,356,746,8,'#a3edec','right',800);
  text(ctx,'SWEEP',394,682,11,'#f2d8a4','left',900);
  text(ctx,'A LEFT · D RIGHT',394,702,10,'#c5eced','left',700);text(ctx,'SPACE · HARD BURN',394,720,10,'#c5eced','left',700);
  text(ctx,`STAMINA ${Math.round(match.world.stamina)}%`,394,738,10,'#f5e9bf','left',900);
  ctx.fillStyle='#26374b';rounded(ctx,394,741,238,8,4);ctx.fillStyle='#e9bf58';rounded(ctx,394,741,238*match.world.stamina/100,8,4);
  text(ctx,'8 CALLED SHOTS',674,682,11,'#f2d8a4','left',900);
  for(let i=0;i<8;i++){const x=674+(i%4)*139,y=686+Math.floor(i/4)*29,active=state.called===i+1;ctx.fillStyle=active?'#4fe6df':'#26374b';rounded(ctx,x,y,128,24,7);text(ctx,`${i+1} ${CALLS[i].name}`,x+64,y+16,9,active?'#132232':'#e7f1ef','center',900);}
  ctx.fillStyle='#d6b76e';rounded(ctx,40,760,1200,25,7);
  text(ctx,'12 ICE HALLS · 24 RIVAL SKIPS · 8 CALLED SHOTS · 32 PUZZLES · 4-DIV CUP · 5-ROCK FGZ · INPUT REPLAY · WEB AUDIO',640,778,13,'#172433','center',900);
}
export function drawSkipStrip(){}
export function drawMiniHud(ctx,puzzle,state){
  ctx.fillStyle='rgba(9,15,26,.94)';rounded(ctx,66,158,438,137,16);
  const number=Number(String(puzzle.id).match(/\d+/)?.[0]??1);
  text(ctx,`PUZZLE ${number}/32 | ${puzzle.category?.toUpperCase()??'CALLED SHOT'}`,88,190,15,'#f4d09a','left',900);
  text(ctx,puzzle.name,88,220,18,'#f0f4e8','left',800);text(ctx,puzzle.clue,88,244,11,'#b9d3dd');
  text(ctx,state.solved?'SOLVED | TRACE SAVED':'PLAYABLE | INPUTS LIVE',88,273,11,state.solved?'#70efcc':'#ffe59a','left',900);
}
