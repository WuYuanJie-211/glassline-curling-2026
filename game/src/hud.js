import { CALLS } from './content-calls.js';
import { TEAMS, ZONES } from './config.js';
import { round, text, oval, line, xy } from './canvas-art.js';

export const BOTTOM = { y: 722, h: 44, aimX: 25, aimW: 195, callsX: 850, callStep: 49, callW: 43 };
const panel='#0a1423f5', edge='#45677d', muted='#b0c9dc', cyan='#82f3fc', gold='#ffd482';
export const zoneFor = weight => ZONES.find(z=>weight>=z.min&&weight<=z.max)??ZONES.at(-1);

export function drawBroadcast(ctx,match,state){
  const measure=state.view==='measure', {hall}=match.world;
  round(ctx,23,16,248,49,10,panel,edge);
  round(ctx,32,26,31,29,5,'#1d394d',edge);
  text(ctx,hall.code,47.5,45,9,cyan,'center',900);
  text(ctx,hall.name.toUpperCase(),73,37,11,'#eff7ff','left',900);
  text(ctx,`F ${hall.friction.toFixed(2)}  ·  C ${hall.curl.toFixed(3)}`,73,53,9,muted,'left',800);

  const x=413,y=16,w=454;
  round(ctx,x,y,w,69,13,panel,'#7a94a7');
  round(ctx,x+8,y+9,4,29,2,TEAMS.red.color);
  round(ctx,x+w-12,y+9,4,29,2,TEAMS.gold.color);
  text(ctx,TEAMS.red.name,x+22,y+32,22,'#f7f8fb','left',900);
  text(ctx,TEAMS.gold.name,x+w-22,y+32,22,'#f7f8fb','right',900);
  round(ctx,601,y+7,78,35,6,'#17263a','#405971');
  text(ctx,`${match.scores.red} – ${match.scores.gold}`,640,y+33,25,'#fff7e5','center',900);
  line(ctx,[xy(x+15,y+46),xy(x+w-15,y+46)],'#42637a');
  const phase=measure?'OFFICIAL MEASURE':`END ${match.end}/${match.ends}${match.extra?' · EXTRA':''}   ·   STONE ${Math.min(16,match.delivered+1)}/16   ·   HAMMER ${match.hammer.toUpperCase()}`;
  text(ctx,phase,640,y+61,11,muted,'center',900);
}

function key(ctx,label,x,y,w,on=false){
  round(ctx,x,y,w,19,4,on?'#a2f1f2':'#203448',on?'#d0ffff':'#4f7389');
  text(ctx,label,x+w/2,y+13,9,on?'#132331':'#f4f8ff','center',900);
}

function meter(ctx,label,x,y,w,value,color){
  text(ctx,label,x,y,10,'#e3eff9','left',900);
  round(ctx,x,y+7,w,6,3,'#294054');
  if(value>0)round(ctx,x,y+7,w*Math.min(1,value),6,3,color);
}

export function drawBottomHud(ctx,match,state,world=match.world){
  const puzzle=state.view==='puzzle'||state.view==='replay', measure=state.view==='measure';
  round(ctx,23,692,1234,26,7,'#101d2df1',edge);
  oval(ctx,37,705,3.3,3.3,measure?gold:'#72f3cf');
  text(ctx,measure?'MEASURE':puzzle?'REPLAY LAB':`LIVE END ${match.end}`,48,709,10,measure?gold:'#a3f7e6','left',900);
  const note=measure?'The caliper compares the closest stones to the button.':
    puzzle?'Recorded A, D and SPACE inputs reproduce the entire delivery.':
    match.notice|| (match.stage==='slide'?'Sweeping leaves a persistent rail that bends the next delivery.':'Aim across the ice and hold to set the weight.');
  text(ctx,note,137,709,11,'#e2edf5','left',700);
  text(ctx,`H HALLS   /   V MEASURE   /   P PUZZLES   /   R REPLAY   /   S ${state.skipName.toUpperCase()}`,1241,709,9,muted,'right',800);

  const {y,h,callsX,callStep,callW}=BOTTOM;
  round(ctx,23,y,1234,h,8,panel,edge);
  for(const x of [222,503,830])line(ctx,[xy(x,y+7),xy(x,y+h-7)],'#385266');
  text(ctx,'AIM',37,y+18,11,cyan,'left',900);
  key(ctx,'MOUSE',70,y+7,50);key(ctx,'← →',126,y+7,33);
  key(ctx,state.turn===1?'Q  ↻':'E  ↺',165,y+7,43,true);
  text(ctx,'HOLD / RELEASE · ENTER',37,y+36,8,muted,'left',800);
  const call=CALLS[state.called-1]?.name??'Draw';
  meter(ctx,`WEIGHT ${Math.round(state.weight*100)}%  ·  ${call.toUpperCase()}`,237,y+17,249,state.weight,cyan);
  text(ctx,zoneFor(state.weight).name,487,y+37,8,muted,'right',800);
  key(ctx,'A',518,y+11,23,Boolean(world.mask&1));key(ctx,'D',547,y+11,23,Boolean(world.mask&2));
  key(ctx,'SPACE',576,y+11,50,Boolean(world.mask&4));
  meter(ctx,`SWEEP  ·  STAMINA ${Math.round(world.stamina)}%`,638,y+17,173,world.stamina/100,gold);
  for(let i=0;i<8;i++)key(ctx,String(i+1),callsX+i*callStep,y+7,callW,state.called===i+1);
  text(ctx,'CALLED SHOTS',850,y+37,8,muted,'left',900);
  text(ctx,call.toUpperCase(),1235,y+37,8,cyan,'right',900);
  round(ctx,23,770,1234,24,6,'#101a27',edge);
  text(ctx,'12 HALLS  ·  24 SKIPS  ·  8 CALLS  ·  32 PUZZLES  ·  4-DIV CUP  ·  5-ROCK FGZ  ·  REPLAY  ·  WEB AUDIO',
    640,786,10,'#cbd9e8','center',900);
}
