import { CALLS } from './content-calls.js';
import { TEAMS, ZONES } from './config.js';
function rounded(ctx,x,y,w,h,r=10){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
function text(ctx,value,x,y,size,color='#f8f4df',align='left',weight=600){ctx.font=`${weight} ${size}px Arial,sans-serif`;ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(value,x,y);}
export function zoneFor(weight){return ZONES.find(zone=>weight>=zone.min&&weight<=zone.max)??ZONES.at(-1);}
export function drawBroadcast(ctx,match,state){
  ctx.fillStyle='rgba(10,15,27,.95)';rounded(ctx,235,64,810,58,14);
  text(ctx,`${TEAMS.red.name} ${match.scores.red}`,260,101,21,TEAMS.red.light,'left',900);
  text(ctx,'-',480,101,16,'#f7dfbc','center',800);
  text(ctx,`${match.scores.gold} ${TEAMS.gold.name}`,510,101,21,TEAMS.gold.light,'left',900);
  text(ctx,`END ${match.end}/${match.ends}${match.extra?' EXTRA':''} | HAMMER ${match.hammer.toUpperCase()} | STONE ${Math.min(16,match.delivered+1)}/16`,1030,87,10,'#f7e9bd','right',800);
  text(ctx,`RIVAL SKIP | ${state?.skipName??'MARA KERR'} | PRESS S`,1030,106,9,'#9adfe9','right',700);
  if(state?.notice){ctx.fillStyle='rgba(21,33,51,.92)';rounded(ctx,420,124,440,32,12);text(ctx,state.notice,640,145,12,'#fff0b4','center',900);}
}
export function drawBottomHud(ctx,match,state){
  ctx.fillStyle='rgba(12,18,30,.97)';rounded(ctx,28,660,1224,126,16);
  text(ctx,'DELIVERY',44,684,11,'#f2d8a4','left',900);
  text(ctx,'MOUSE / LEFT-RIGHT AIM',44,704,10,'#bfdae7');text(ctx,'HOLD LMB / UP-DOWN + ENTER',44,724,10,'#bfdae7');
  text(ctx,'Q / E CURL',44,744,10,'#bfdae7');text(ctx,'WEIGHT',44,765,10,'#a3edec','left',900);
  const zone=zoneFor(state.weight);ctx.fillStyle='#26374b';rounded(ctx,110,756,142,8,4);ctx.fillStyle='#65e6df';rounded(ctx,110,756,142*state.weight,8,4);text(ctx,zone.name,260,765,10,'#f5e9bf','left',900);
  text(ctx,'SWEEP',280,684,11,'#f2d8a4','left',900);text(ctx,'A LEFT | D RIGHT',280,707,11,'#c5eced','left',700);
  text(ctx,'SPACE | HARD BURN',280,729,11,'#c5eced','left',700);text(ctx,`STAMINA ${Math.round(match.world.stamina)}%`,280,753,10,'#f5e9bf','left',800);
  ctx.fillStyle='#26374b';rounded(ctx,280,761,190,7,4);ctx.fillStyle='#e9bf58';rounded(ctx,280,761,190*match.world.stamina/100,7,4);
  text(ctx,'8 CALLED SHOTS',490,684,11,'#f2d8a4','left',900);
  for(let i=0;i<8;i++){const x=490+(i%4)*94,y=690+Math.floor(i/4)*28,active=state.called===i+1;ctx.fillStyle=active?'#4fe6df':'#26374b';rounded(ctx,x,y,88,23,7);text(ctx,`${i+1} ${CALLS[i].name}`,x+44,y+16,8,active?'#132232':'#e7f1ef','center',900);}
  text(ctx,'12 ICE HALLS | 24 RIVALS | 32 PUZZLES | 4-DIV CUP | 5-ROCK FGZ | INPUT REPLAY | WEB AUDIO',490,759,8,'#78dfed','left',700);
}
export function drawSkipStrip(){ }
export function drawMiniHud(ctx,puzzle,state){
  ctx.fillStyle='rgba(9,15,26,.94)';rounded(ctx,66,158,438,137,16);
  const number=Number(String(puzzle.id).match(/\d+/)?.[0]??1);
  text(ctx,`PUZZLE ${number}/32 | ${puzzle.category?.toUpperCase()??'CALLED SHOT'}`,88,190,15,'#f4d09a','left',900);
  text(ctx,puzzle.name,88,220,18,'#f0f4e8','left',800);text(ctx,puzzle.clue,88,244,11,'#b9d3dd');
  text(ctx,state.solved?'SOLVED | TRACE SAVED':'PLAYABLE | INPUTS LIVE',88,273,11,state.solved?'#70efcc':'#ffe59a','left',900);
}
