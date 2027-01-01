import { TEAMS, ICE, HALLS, SWEEP, hallById } from './config.js';
import { inHouse, measureHouse, scoreHouse } from './rules.js';
import { CUP, SKIPS } from './content-skips.js';
import { createWorld, launchStone, tickWorld } from './physics.js';
import { CELL } from './glaze.js';
import { createBroadcastCamera, projectWorldPoint, projectEllipseOnIce } from './camera3d.js';
import { drawStadium, sheetOutline } from './stadium3d.js';
import { drawEntities } from './stones3d.js';
import { xy, path, polygon, poly, line, oval, round, text, gradient, radial, mixPoint, noise, TAU } from './canvas-art.js';

export const CANVAS_SIZE = { width: 1280, height: 800 };
export const camera = createBroadcastCamera(CANVAS_SIZE.width, CANVAS_SIZE.height);
export const hallGrid = { x: 49, y: 308, w: 240, stepX: 250, h: 37, stepY: 43 };
const p = (x,y,z=0)=>projectWorldPoint(camera,x,y,z);
const ringColors=['#f5f3ee','#2354a0','#e44157','#fff6dd'];
const radii=[1.83,1.22,.61,.18];
const panel='#0b121cd1', cyan='#7ef5ff', muted='#afc6d7', gold='#ffd386';

function iceMarkings(ctx){
  for(const [i,r] of radii.entries()){
    const edge=['#5073a0','#1c4077','#a92746','#993943'][i];
    polygon(ctx,projectEllipseOnIce(camera,0,0,r,r,80),ringColors[i],edge,i?1.4:2);
  }
  const outer=projectEllipseOnIce(camera,0,0,1.69,1.69,64);
  polygon(ctx,outer,null,'#a6bacd',.7);
  line(ctx,[p(0,ICE.near),p(0,1.98)],'#3559859e',1.35);
  for(const y of [ICE.tee,ICE.hog,ICE.back])
    line(ctx,[p(-ICE.half,y),p(ICE.half,y)],y===ICE.hog?'#a94360b5':'#395780b0',y===ICE.hog?3.3:1.55);
  for(const x of [-.2,.2])line(ctx,[p(x-.076,ICE.hack,.006),p(x+.076,ICE.hack,.006)],'#364d63',5);

  const crest=(x,y)=>p(x,y-11.65,.001);
  polygon(ctx,[[0,1.14],[-.85,.37],[-.60,-.53],[0,-.95],[.60,-.53],[.85,.37]].map(a=>crest(...a)),
    '#427b9a0e','#44829f3a',1.1);
  for(const n of [-1,1])line(ctx,[crest(n*.62,.38),crest(n*.34,.1),crest(n*.43,-.49),crest(0,-.72)],'#4f89a532',1.2);
  polygon(ctx,[[0,.68],[-.31,.17],[0,-.38],[.31,.17]].map(a=>crest(...a)),null,'#4f89a55b',1.45);
}

// Turn the actual engraved grid into beveled ribbons. One uninterrupted run
// per team and connected set of rows avoids lantern-like dots along the track.
function railRuns(glaze){
  const bins=new Map();
  for(const c of glaze.values()){
    const key=`${c.team}:${c.iy}`;
    if(!bins.has(key))bins.set(key,[]);
    bins.get(key).push(c);
  }
  const runs=[];
  for(const team of ['gold','red']){
    const rows=[...bins.values()].filter(a=>a[0].team===team).sort((a,b)=>a[0].iy-b[0].iy);
    let run=[];
    for(const row of rows){
      const y=row[0].iy;
      if(run.length&&y-run.at(-1).y>2){runs.push({team,run});run=[];}
      run.push({ y, level:Math.max(...row.map(c=>c.level)),
        left:Math.min(...row.map(c=>c.ix))*CELL,right:(Math.max(...row.map(c=>c.ix))+1)*CELL });
    }
    if(run.length)runs.push({team,run});
  }
  return runs;
}

function drawRails(ctx,glaze,hall){
  ctx.save();path(ctx,sheetOutline(camera),true);ctx.clip();ctx.lineJoin='round';ctx.lineCap='round';
  for(const {team,run} of railRuns(glaze)){
    if(run.length<2)continue;
    const rail=team==='gold'&&hall.id==='sapporo'?'#ffc06f':team==='gold'?'#00e4ff':'#9674ff';
    const border=k=>run.map((r,i)=>{
      const a=run[Math.max(0,i-1)], b=run[Math.min(i+1,run.length-1)];
      const l=(a.left+b.left+2*r.left)/4, u=(a.right+b.right+2*r.right)/4;
      return p(l+(u-l)*k,(r.y+.5)*CELL);
    });
    const center=border(.51),left=border(.03),right=border(.97);
    line(ctx,center,`${rail}40`,26);
    line(ctx,center,`${rail}80`,12);
    polygon(ctx,[...left,...right.toReversed()],`${rail}68`,`${rail}a0`,1);
    line(ctx,border(.68),'#286aaf57',3);
    line(ctx,border(.35),'#e6ffffd9',1.8);
    for(let i=3;i<run.length;i+=7){
      const q=center[i],r=run[i];
      line(ctx,[xy(q.sx-3,q.sy+2),xy(q.sx+4+r.level,q.sy-.1)],r.level>1?'#ecffffe8':'#a2efffbe',r.level>1?1.8:.85);
    }
  }
  ctx.restore();
}

const forecasts=new WeakMap();
function shotGuides(match){
  const record=match.current;
  if(!record)return null;
  if(!forecasts.has(record)){
    const trace=swept=>{
      // An open-ice guide compares the same release with and without sweeping.
      // Existing stones are not part of the guide; contacts belong to live play.
      const world=createWorld(match.world.hall,[],swept?new Map(record.glaze):new Map());
      launchStone(world,record.shot);
      while(!tickWorld(world,swept&&world.tick>=245&&world.tick<560?SWEEP.burn:0)) { /* fixed steps */ }
      return world.trace.map(q=>({...q,point:p(q.x,q.y)}));
    };
    forecasts.set(record,[trace(false),trace(true)]);
  }
  return forecasts.get(record);
}

function capsule(ctx,label,x,y,color,anchor){
  ctx.font='900 11px Arial,sans-serif';
  const w=Math.ceil(ctx.measureText(label).width)+34;
  if(anchor){
    const start=xy(x+w*.55,y+(anchor.sy<y?0:28));
    line(ctx,[start,xy(start.sx+10,(start.sy+anchor.sy)*.5),anchor],'#09172380',3.1);
    line(ctx,[start,xy(start.sx+10,(start.sy+anchor.sy)*.5),anchor],color,1.1);
    oval(ctx,anchor.sx,anchor.sy,3,3,color,'#142036',1);
  }
  round(ctx,x,y,w,28,8,'#101b2e',`${color}a3`);
  oval(ctx,x+12,y+14,2.5,2.5,color);
  text(ctx,label,x+22,y+18,11,'#eff8ff','left',900);
}

function guideLayer(ctx,match,showLabels){
  const paths=shotGuides(match);
  if(!paths)return null;
  const active=match.world.stones.find(r=>r.id===match.world.active);
  if(!active)return null;
  const [dry,wet]=paths.map(trace=>trace.filter(q=>q.y>active.y+.28&&q.y<ICE.back).map(q=>q.point));
  ctx.lineJoin='round';ctx.lineCap='round';
  line(ctx,dry,'#573e3c88',3.4,[6,7]);
  line(ctx,dry,'#ffd795e8',1.8,[6,7]);
  line(ctx,wet,'#09daff49',11);
  line(ctx,wet,'#583fbf90',4.2);
  line(ctx,wet,'#b4ffff',2.3);
  ctx.lineJoin='miter';ctx.lineCap='butt';
  if(!showLabels||dry.length<3||wet.length<3)return null;
  return {natural:dry[Math.floor(dry.length*.58)],swept:wet[Math.floor(wet.length*.48)]};
}

function aimLayer(ctx,aim){
  const goal=p(aim.x,aim.y);
  line(ctx,[p(ICE.release,ICE.hack),goal],'#1b637d99',2,[7,7]);
  polygon(ctx,projectEllipseOnIce(camera,aim.x,aim.y,.20,.20,24),'#3af2f535','#134f69',1.5);
}

export function drawHouseRadar(ctx,match,world=match.world){
  const x=1104,y=16,w=155,h=149, cx=x+77.5,cy=y+73,k=23.5;
  round(ctx,x,y,w,h,13,'#0b1522f4','#6995ae');
  text(ctx,'HOUSE RADAR',cx,y+21,11,'#eaf5ff','center',900);
  for(const [i,r] of radii.entries())oval(ctx,cx,cy,r*k,r*k,ringColors[i],'#162a4a',1);
  line(ctx,[xy(cx-43,cy),xy(cx+43,cy)],'#14294799');
  line(ctx,[xy(cx,cy-43),xy(cx,cy+43)],'#14294799');
  for(const rock of world.stones.filter(inHouse)){
    const q=TEAMS[rock.team], a=cx+rock.x*k,b=cy+rock.y*k;
    oval(ctx,a,b,4.55,4.55,q.color,'#172838',1.35);
    oval(ctx,a-.7,b-1,1.35,1.35,q.light);
  }
  const fgz=match.delivered<5?'5-ROCK FGZ · LIVE':'5-ROCK FGZ';
  round(ctx,x+22,y+124,111,17,5,'#183447','#34596b');
  text(ctx,fgz,cx,y+136,8,cyan,'center',900);
}

function measureLayer(ctx,world){
  const ranking=measureHouse(world.stones), result=scoreHouse(world.stones);
  const reds=ranking.find(r=>r.team==='red'), golds=ranking.find(r=>r.team==='gold');
  const counted=[reds,golds].filter(Boolean);
  const x=350,y=515,r=100,house=p(0,0);
  line(ctx,[xy(x+r-5,y-12),xy(548,487),xy(house.sx-17,house.sy+38),house],'#13284695',3,[5,5]);
  line(ctx,[xy(x+r-5,y-12),xy(548,487),xy(house.sx-17,house.sy+38),house],'#eee1af',1,[5,5]);
  oval(ctx,x+5,y+8,113,107,'#0915226f');
  const metal=gradient(ctx,x-r,y-r,x+r,y+r,[[0,'#593d27'],[.19,'#dab371'],[.29,'#fff0be'],[.45,'#92703f'],
    [.65,'#563a25'],[.8,'#e1b169'],[1,'#806341']]);
  oval(ctx,x,y,r+10,r+10,metal,'#332a2e',2);
  oval(ctx,x,y,r+7,r+7,null,'#f5d796',1);
  ctx.save();oval(ctx,x,y,r-4,r-4,'#1d304c');ctx.clip();
  oval(ctx,x,y,r-8,r-8,'#455981','#172938',1);
  oval(ctx,x,y,80,80,'#aa3f56','#dc7a87',1);
  oval(ctx,x,y,52,52,'#e4ddce','#635d69',1.4);
  oval(ctx,x,y,50,50,radial(ctx,x-20,y-38,115,'#ffffff83','#7897b878'));
  for(let i=0;i<72;i++){
    const a=i*TAU/72,d=i%6===0?10:4;
    line(ctx,[xy(x+Math.cos(a)*93,y+Math.sin(a)*93),xy(x+Math.cos(a)*(93-d),y+Math.sin(a)*(93-d))],
      i%6===0?'#fff0b3':'#e2d09b9f',i%6===0?1.45:.75);
  }
  for(const rock of ranking){
    const a=x+rock.x*125,b=y+rock.y*125;
    if(Math.hypot(a-x,b-y)>95)continue;
    const team=TEAMS[rock.team];
    oval(ctx,a+1.6,b+3.3,18,16,'#1b2949b3');
    oval(ctx,a,b,17,16,gradient(ctx,a-9,b-8,a+12,b+12,[[0,team.light],[.44,team.color],[1,team.dark]]),'#242331',2.3);
    line(ctx,[xy(a-8,b-2),xy(a+8,b-2)],team.light,2);
    text(ctx,String(rock.number),a,b+7,10,team.ink,'center',900);
  }
  for(const [i,rock] of counted.entries()){
    const angle=Math.atan2(rock.y,rock.x), a=x+Math.cos(angle)*87,b=y+Math.sin(angle)*87;
    line(ctx,[xy(x,y),xy(a,b)],'#584027',4.2);
    line(ctx,[xy(x,y-1),xy(a,b-1)],'#f4d18b',1.45);
    oval(ctx,a,b,3.4,3.4,'#f0ce95','#523e31',1.4);
    const dx=x+(i?27:-82),dy=y+(i?34:-54);
    round(ctx,dx,dy,55,19,5,'#142033',i?gold:'#ff9393');
    text(ctx,`${rock.distance.toFixed(2)} m`,dx+27.5,dy+13,10,'#fdf2cf','center',900);
  }
  oval(ctx,x,y,6,6,'#3d302d','#ebc583',2.2);
  oval(ctx,x-1.3,y-1.3,1.5,1.5,'#fff1d0');
  ctx.restore();
  oval(ctx,x,y,r-4,r-4,null,'#6e5032',2);
  const verdict=result.team?`${TEAMS[result.team].name} SCORES +${result.points}`:'BLANK END';
  round(ctx,x-158,y+118,316,28,9,'#101a2b','#b59868');
  text(ctx,`${verdict} · MEASURE VERIFIED`,x,y+136,11,'#ffe2ab','center',900);
  round(ctx,23,72,245,104,11,panel,'#9c8563');
  text(ctx,'OPTICAL MEASURE',38,97,15,'#fff2d2','left',900);
  text(ctx,'BUTTON TO STONE CENTRE',38,115,9,muted,'left',800);
  for(const [i,rock] of counted.entries()){
    const ty=139+i*20;
    text(ctx,`${rock.team.toUpperCase()} #${rock.number}`,38,ty,11,TEAMS[rock.team].light,'left',900);
    text(ctx,`${rock.distance.toFixed(2)} m`,250,ty,13,'#f9f1de','right',900);
  }
}

function impactLayer(ctx,world,before=false){
  for(const hit of world.impacts.slice(-3)){
    const age=world.tick-hit.tick;
    if(age>38)continue;
    const q=p(hit.x,hit.y,.11);
    for(const [i,v] of hit.vectors.entries()){
      if(Math.hypot(v[2],v[3])<.07)continue;
      const end=p(v[0]+v[2]*.39,v[1]+v[3]*.39,.012), mid=mixPoint(q,end,.52);
      mid.sy+=i?10:-8;
      const c=i?'#67eaff':'#ffd071';
      line(ctx,[q,mid,end],`${c}48`,8);
      line(ctx,[q,mid,end],c,2,[7,4]);
      oval(ctx,end.sx,end.sy,3,3,c,'#17293a');
    }
    if(before)continue;
    ctx.save();ctx.globalAlpha=Math.max(.1,1-age/44);
    oval(ctx,q.sx,q.sy,22,16,radial(ctx,q.sx,q.sy,21,'#e7fdffbd','#a8ebff00'));
    for(let i=0;i<23;i++){
      const a=noise(i+112)*TAU, r=7+noise(i+39)*25+age*.21;
      const x=q.sx+Math.cos(a)*r,y=q.sy+Math.sin(a)*r*.67;
      line(ctx,[xy(x,y),xy(x-Math.cos(a)*4.5,y-Math.sin(a)*4.5)],i%5?'#ecfcff':'#f9da9b',i%3?1:1.6);
    }
    ctx.restore();
  }
}

export function renderMatch(ctx,match,{aim,hero=false,measure=false,radar=true,world=match.world,sweepers=true,skip=true}={}){
  drawStadium(ctx,camera,world.hall);
  iceMarkings(ctx);
  drawRails(ctx,world.glaze,world.hall);
  const guide=measure?null:guideLayer(ctx,match,hero);
  if(aim&&match.stage==='ready'&&!measure)aimLayer(ctx,aim);
  impactLayer(ctx,world);
  drawEntities(ctx,camera,world,{sweepers:!measure&&sweepers&&match.stage==='slide',skip:!measure&&skip});
  impactLayer(ctx,world,true);
  if(guide){
    const {natural,swept}=guide;
    const active=world.stones.find(rock=>rock.id===world.active);
    const railAhead=active?p(active.x,active.y+.42,.012):p(.02,-7.56);
    capsule(ctx,'GLAZE LV.3 · -38% CURL · RAIL PULL',362,510,cyan,railAhead);
    capsule(ctx,'SWEPT GLASSLINE',swept.sx-109,swept.sy-58,cyan,swept);
    capsule(ctx,'NATURAL CURL',natural.sx-53,natural.sy+57,gold,natural);
  }
  if(measure)measureLayer(ctx,world);
  if(radar)drawHouseRadar(ctx,match,world);
}

export function renderHallPreview(ctx,match,current,featured=0){
  const hall=hallById(current), world={...match.world,hall};
  renderMatch(ctx,match,{world,radar:false,sweepers:false,skip:false});
  round(ctx,25,21,528,88,13,panel,'#7299ae');
  text(ctx,'GLASSLINE 3D   /   WORLD CURLING CUP',43,46,11,cyan,'left',900);
  text(ctx,'Championship Hub',42,82,32,'#f1f7ff','left',900);
  round(ctx,880,23,365,53,10,panel,'#7299ae');
  text(ctx,`${hall.code}   /   ${hall.name.toUpperCase()}`,898,45,13,'#f0f7fd','left',900);
  text(ctx,`${hall.place}   ·   ${hall.roofStyle.toUpperCase()}   ·   ${hall.tempC}°C`,898,63,10,muted,'left',800);
  round(ctx,34,254,520,321,13,panel,'#70a8bc');
  text(ctx,'01  /  12 HALLS',49,281,14,cyan,'left',900);
  text(ctx,'SURFACE PHYSICS MATRIX',539,281,10,muted,'right',800);
  const g=hallGrid;
  for(const [i,h] of HALLS.entries()){
    const x=g.x+i%2*g.stepX,y=g.y+Math.floor(i/2)*g.stepY,selected=h.id===current;
    round(ctx,x,y,g.w,g.h,6,selected?'#204e64':'#162534e8',selected?cyan:'#3e5c70');
    round(ctx,x+5,y+5,34,27,4,h.palette[2],'#acbcc7a8');
    round(ctx,x+6,y+6,32,25,3,'#121b2a8f');
    text(ctx,h.code,x+22,y+22,8,'#fff7db','center',900);
    text(ctx,h.name,x+48,y+14,11,'#eff6fc','left',800);
    for(const [j,stat] of [`F ${h.friction.toFixed(2)}`,`C ${h.curl.toFixed(3)}`,`G ${h.glazeMemory.toFixed(2)}`].entries())
      text(ctx,stat,x+48+j*58,y+28,9,j===2?'#8eeded':muted,'left',800);
  }

  round(ctx,581,449,383,210,13,panel,'#7da6b8');
  text(ctx,'02  /  KNOCKOUT CUP',599,476,14,cyan,'left',900);
  text(ctx,'16 TEAMS · 4 DIVISIONS',946,476,9,muted,'right',800);
  const labels=['ROUND OF 16','QUARTERS','SEMIS','FINAL','CUP'];
  const cols=[618,693,769,844,920],palette=['#64d9e7','#f6b779','#b5a0f2','#eb8495'];
  for(const [i,ex] of cols.entries()){
    text(ctx,labels[i],ex,499,8,muted,'center',900);
    const count=CUP.teams.length/2**i;
    for(let j=0;j<count;j++){
      const ey=516+(j+.5)*126/count;
      if(i){
        const a=516+(2*j+.5)*126/(count*2),b=516+(2*j+1.5)*126/(count*2),mid=(ex+cols[i-1])/2;
        line(ctx,[xy(cols[i-1]+4,a),xy(mid,a),xy(mid,b),xy(cols[i-1]+4,b)],'#8bb5c27b');
        line(ctx,[xy(mid,ey),xy(ex-4,ey)],'#8bb5c27b');
      }
      if(i===4)poly(ctx,[[ex,ey-8],[ex+7,ey],[ex,ey+8],[ex-7,ey]],gold,'#a58655');
      else round(ctx,ex-5,ey-2.5,10,5,2,palette[Math.min(3,Math.floor(j*4/count))]);
    }
  }
  const rival=SKIPS[featured%SKIPS.length];
  round(ctx,979,449,266,210,13,panel,'#bf986d');
  text(ctx,'03  /  RIVAL SCOUT',994,476,14,gold,'left',900);
  round(ctx,994,488,37,34,6,rival.color);
  text(ctx,rival.code,1012.5,510,11,'#172334','center',900);
  text(ctx,rival.name,1040,501,14,'#f2f8ff','left',900);
  text(ctx,`${rival.division.toUpperCase()} · ${rival.style.toUpperCase()}`,1040,517,8,muted,'left',800);
  for(const [i,[label,value]] of [['GUARD',rival.guard],['HIT',rival.hit],['GLAZE',rival.glazeSteal],['CLUTCH',rival.clutch]].entries()){
    const y=545+i*24;
    text(ctx,label,994,y,9,muted,'left',900);
    round(ctx,1052,y-7,146,7,3,'#33465b');round(ctx,1052,y-7,146*value,7,3,rival.color);
    text(ctx,`${Math.round(value*100)}`,1227,y,9,'#f7ebd2','right',800);
  }
  round(ctx,24,752,1232,38,9,'#0c1522f4','#49677b');
  text(ctx,'H   RETURN TO MATCH     ·     SELECT A HALL TO CHANGE LIVE ICE     ·     S   CYCLE RIVAL',42,776,11,'#deedf4','left',800);
  text(ctx,'12 HALLS  /  24 SKIPS  /  16-TEAM CUP',1238,776,10,cyan,'right',900);
}

export const replayTrack = { x: 449, y: 651, w: 563, h: 7 };
export function renderPuzzle(ctx,puzzle,replay,match,world,index){
  renderMatch(ctx,match,{world,sweepers:false,skip:false});
  const label=index===14?'GLAZE DOUBLE TAKEOUT':puzzle.name.toUpperCase().split(' · ')[0];
  const title=`PUZZLE ${index}/32   ·   ${label}`;
  ctx.font=`900 ${index===14?15:14}px Arial,sans-serif`;
  const cardWidth=Math.max(440,Math.ceil(ctx.measureText(title).width)+44);
  round(ctx,23,21,cardWidth,93,12,panel,'#9c87c9');
  text(ctx,title,39,49,index===14?15:14,'#f3ecff','left',900);
  text(ctx,index===14?'Split-double: drive both Gold counters wide.':puzzle.clue.slice(0,50),39,73,11,muted);
  text(ctx,`${world.hall.name.toUpperCase()}   ·   PAR ${puzzle.par??1}`,39,95,9,cyan,'left',900);
  if(!replay)return;
  const {x,y,w,h}=replayTrack;
  round(ctx,172,633,1037,53,12,'#0c1524f6','#566c92');
  text(ctx,'0.5x SLOW-MO INPUT REPLAY',191,656,14,'#f1ebff','left',900);
  text(ctx,'DRAG TO SCRUB  ·  R TO PLAY',192,673,8,muted,'left',800);
  round(ctx,x,y,w,h,3,'#334561');
  if(replay.position>.002)round(ctx,x,y,w*replay.position,h,3,'#6fd6f4');
  oval(ctx,x+w*replay.position,y+3.5,5,5,'#d8fbff','#44658d');
  const inputs=[{tick:0,mask:0},...(match.last?.sweepInputs??[]).filter(i=>i.tick>0)];
  for(const [i,input] of inputs.slice(0,9).entries()){
    const label=input.mask===1?'A':input.mask===2?'D':input.mask===4?'SPACE':'IDLE';
    const at=x+i*55,active=input.tick<=world.tick&&(inputs[i+1]?.tick??Infinity)>world.tick;
    round(ctx,at,y+12,49,14,4,active?'#236789':'#24354f');
    text(ctx,label,at+24.5,y+22,8,active?'#ebffff':muted,'center',900);
  }
  text(ctx,`t = ${(replay.position*replay.duration/120).toFixed(2)}s / ${(replay.duration/120).toFixed(2)}s`,
    1191,662,12,'#eff7ff','right',900);
}
