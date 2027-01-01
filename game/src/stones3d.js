import { TEAMS } from './config.js';
import { projectWorldPoint, projectEllipseOnIce, sortByDepth } from './camera3d.js';
import { TAU, oval, polygon, line, noise, radial, gradient, text, xy } from './canvas-art.js';

function shadow(ctx,c,x,y,r,strength=.31){
  const p=projectWorldPoint(c,x+.075,y-.072), size=p.scale*r;
  oval(ctx,p.sx,p.sy,size*1.51,size*.78,radial(ctx,p.sx,p.sy,size*1.43,`rgba(18,32,56,${strength})`),null,1,-.16);
}

function stone(ctx,c,rock,highlight){
  const team=TEAMS[rock.team], {x,y}=rock, p=(dx,dy,z)=>projectWorldPoint(c,x+dx,y+dy,z);
  const rim=(r,z)=>Array.from({length:32},(_,i)=>p(r*Math.cos(i*TAU/32),r*Math.sin(i*TAU/32),z));
  const base=rim(.159,.025),wall=rim(.178,.105),band=rim(.176,.155),top=rim(.148,.222);
  const q=p(0,0,.16), s=q.scale;
  const side=gradient(ctx,q.sx-13,q.sy-2,q.sx+15,q.sy+5,
    [[0,'#96a5b0'],[.30,'#606f7d'],[.63,'#2a354a'],[.83,'#1a2131'],[1,'#50627b']]);
  const strike=gradient(ctx,q.sx-13,q.sy-3,q.sx+15,q.sy+7,
    [[0,team.light],[.32,team.color],[.75,team.dark],[1,team.color]]);
  if(highlight){
    const g=p(0,0,0);oval(ctx,g.sx,g.sy,s*.39,s*.22,radial(ctx,g.sx,g.sy,s*.38,'#b0fbffca'));
  }
  for(let i=0;i<base.length;i++){
    const j=(i+1)%base.length;
    if((wall[j].sx-wall[i].sx)*(base[i].sy-wall[i].sy)-(wall[j].sy-wall[i].sy)*(base[i].sx-wall[i].sx)>0)continue;
    polygon(ctx,[base[i],base[j],wall[j],wall[i]],side);
    polygon(ctx,[wall[i],wall[j],band[j],band[i]],strike);
  }
  polygon(ctx,band,team.dark);
  polygon(ctx,top,gradient(ctx,q.sx-8,q.sy-13,q.sx+10,q.sy+6,
    [[0,'#d9e3e3'],[.30,'#9caeb6'],[.64,'#657584'],[1,'#3a4c60']]),team.light,1.15);
  for(let i=0;i<13;i++){
    const a=noise(i+rock.number*13)*TAU, r=.134*Math.sqrt(noise(i+87));
    const b=p(Math.cos(a)*r,Math.sin(a)*r,.225);
    oval(ctx,b.sx,b.sy,.65,.39,i%3?'#2836498a':'#e3eef2a3');
  }
  const seat=p(0,0,.225);
  oval(ctx,seat.sx,seat.sy,s*.109,s*.066,`${team.dark}f8`,team.light,1);

  // This bridge is rotated in the ice plane by the actual simulated spin.
  const a=rock.angle??0, h=(u,v,z)=>p(u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a),z);
  const grip=[h(-.113,0,.22),h(-.103,0,.288),h(-.068,0,.318),h(.067,0,.318),h(.102,0,.28),h(.112,0,.22)];
  ctx.lineCap='round';ctx.lineJoin='round';
  line(ctx,grip,'#233043',s*.066);
  line(ctx,grip.slice(1,-1),team.dark,s*.062);
  line(ctx,grip.slice(1,-1).map(b=>xy(b.sx,b.sy-1)),team.color,s*.035);
  line(ctx,grip.slice(2,4).map(b=>xy(b.sx,b.sy-1.6)),team.light,1);
  ctx.lineCap='butt';ctx.lineJoin='miter';
  const id=p(.080,-.025,.23);
  oval(ctx,id.sx,id.sy+1,4.95,4.15,'#142031','#e3e9e3ae',.6);
  text(ctx,String(rock.number),id.sx,id.sy+3.3,7.3,'#fffdeb','center',900);
}

function athlete(ctx,c,x,y,team,side,tick,skip=false){
  const kit=TEAMS[team],p=(a,b,z)=>projectWorldPoint(c,x+a,y+b,z);
  const stride=skip?.18:Math.sin(tick*.074+side*1.2)*.35;
  const drive=skip?0:Math.sin(tick*.12+side)*.15;
  const front=skip?-1:1, a=p(-side*.09,0,skip?.60:.75);
  const shoulders=p(side*.16,front*.25,skip?.89:1.13);
  const cap=p(side*.22,front*.36,skip?1.03:1.28);
  const width=cap.scale*.135;
  const b=(u,v)=>xy(shoulders.sx+u*width,shoulders.sy+v*width);
  const feet=[p(-side*.11,-.30-stride,.025),p(side*.15,.22+stride,.025)];
  ctx.lineJoin='round';ctx.lineCap='round';
  for(const [i,foot] of feet.entries()){
    const knee=p((i?.15:-.12)*side,i?.28+stride*.53:-.04-stride*.62,skip?.24:.4);
    line(ctx,[a,knee,foot],'#101725',width*.72);
    line(ctx,[a,xy(knee.sx-1.3,knee.sy-1),xy(foot.sx-1,foot.sy-1)],i?'#2c3a51':'#465670',width*.34);
    line(ctx,[xy(foot.sx-2.1,foot.sy+1),xy(foot.sx+6.9*front,foot.sy-.4)],'#111d2a',width*.57);
    line(ctx,[xy(foot.sx-2.5,foot.sy+2.8),xy(foot.sx+7.1*front,foot.sy+1.1)],'#f1f6f4',1.4);
  }
  const body=gradient(ctx,shoulders.sx-width,shoulders.sy,a.sx+width,a.sy,
    [[0,kit.light],[.35,kit.color],[1,kit.dark]]);
  polygon(ctx,[b(-1,-.35),b(-.43,-.64),b(.57,-.48),b(1,.16),
    xy(a.sx+width*.68,a.sy),xy(a.sx-width*.64,a.sy+width*.23)],body,'#182235',1.15);
  line(ctx,[b(-.86,-.1),b(-.45,.13),b(.38,.08)],'#f9f6e0',1.7);
  text(ctx,skip?'S':side===1?'2':'1',shoulders.sx,shoulders.sy+width*.87,Math.max(7,width*.95),'#fff4e4','center',900);

  const broomBase=skip?p(side*.38,-.40,.06):p(-side*.43,.57+drive,.027);
  const broomTop=skip?p(side*.38,-.39,1.08):p(side*.49,.13,.91);
  const grip1=skip?p(side*.38,-.4,.75):p(side*.13,.25+drive*.5,.69);
  const grip2=skip?p(side*.38,-.4,.55):p(-side*.10,.34+drive*.6,.52);
  const elbows=[p(side*.45,front*.35,.82),p(-side*.18,front*.39,.80)];
  for(const [i,grip] of [grip1,grip2].entries()){
    const e=elbows[i], u=i?-.57:.63;
    line(ctx,[b(u,0),e,grip],'#202235',width*.49);
    line(ctx,[b(u,0),e],i?kit.dark:kit.color,width*.41);
    line(ctx,[e,grip],'#d9e5e2',width*.32);
  }
  line(ctx,[broomTop,broomBase],'#233244',2.8);
  line(ctx,[xy(broomTop.sx-1,broomTop.sy),xy(broomBase.sx-1,broomBase.sy)],'#cbdce2',1);
  for(const grip of [grip1,grip2])oval(ctx,grip.sx,grip.sy,2.9,2.5,'#283040');
  const brush=p((skip?.38:-side*.43)-.1,skip?-.37:.66+drive,.032);
  const brush2=p((skip?.38:-side*.43)+.12,skip?-.43:.51+drive,.032);
  line(ctx,[brush,brush2],'#2a3850',6);
  line(ctx,[xy(brush.sx,brush.sy-1),xy(brush2.sx,brush2.sy-1)],skip?'#ffda66':'#5af1e9',2.3);
  oval(ctx,cap.sx,cap.sy+2,width*.57,width*.64,'#c68c6a','#31394c');
  oval(ctx,cap.sx-.8,cap.sy-width*.24,width*.68,width*.51,'#24314a');
  line(ctx,[xy(cap.sx-width*.5,cap.sy+1),xy(cap.sx+width*.56,cap.sy+1)],kit.light,1.3);
  ctx.lineJoin='miter';ctx.lineCap='butt';
  if(!skip){
    for(let i=0;i<11;i++){
      const r=noise(i+Math.floor(tick/3)+side*977), d=noise(i+413), k=side*r;
      const sx=broomBase.sx-8-d*24,sy=broomBase.sy+k*14+5;
      line(ctx,[xy(sx,sy),xy(sx+2+d*7,sy-1.5)],i%3?'#e8fcffd8':'#4bdfffc9',1+r*.55);
    }
  }
}

export function sweeperStations(c,world){
  const active=world.stones.find(rock=>rock.id===world.active);
  if(!active||Math.hypot(active.vx,active.vy)<.05)return [];
  const rest=world.stones.filter(r=>r!==active).map(r=>projectWorldPoint(c,r.x,r.y));
  return [-1,1].flatMap(side=>{
    const x=active.x+side*.72, y=active.y+(side===1?.27:-.46);
    const p=projectWorldPoint(c,x,y,.5);
    if(Math.abs(x)>2||rest.some(r=>Math.hypot(p.sx-r.sx,p.sy-r.sy)<74))return [];
    return [{x,y,side,team:active.team,depth:p.depth}];
  });
}

export function drawEntities(ctx,c,world,{sweepers=false,skip=false}={}){
  const actors=world.stones.map(rock=>({
    depth:projectWorldPoint(c,rock.x,rock.y).depth,draw:()=>stone(ctx,c,rock,rock.id===world.active),
  }));
  for(const rock of world.stones)shadow(ctx,c,rock.x,rock.y,.22,.51);
  if(sweepers)for(const {x,y,side,team,depth} of sweeperStations(c,world)){
    shadow(ctx,c,x,y,.32,.42);
    actors.push({depth,draw:()=>athlete(ctx,c,x,y,team,side,world.tick)});
  }
  if(skip){
    const x=-1.83,y=1.59, depth=projectWorldPoint(c,x,y).depth;
    shadow(ctx,c,x,y,.32,.34);
    actors.push({depth,draw:()=>athlete(ctx,c,x,y,'red',1,0,true)});
  }
  for(const {draw} of sortByDepth(actors))draw();
}
