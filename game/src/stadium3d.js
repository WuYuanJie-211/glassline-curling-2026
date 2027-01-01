import { ICE } from './config.js';
import { projectWorldPoint, projectWorldQuad } from './camera3d.js';
import { poly, polygon, path, line, xy, oval, noise, radial, gradient, text, mixPoint } from './canvas-art.js';

// Each building shares the same sheet, but not the same roof, cladding or light.
const themes = {
  oslo:        ['cedar',  '#142a4a','#545b7c','#a87251','#573932','#253650','#79a7bb','#f8d49b'],
  sapporo:     ['dome',   '#101939','#435396','#5975aa','#242747','#242d59','#667cb8','#ffad67'],
  'st-moritz': ['glass',  '#388cca','#afe6f9','#c9e5ef','#426784','#406477','#91bbcd','#fff0be'],
  reykjavik:   ['pine',   '#142537','#476b76','#9ab7b4','#46545e','#213942','#76a9ab','#a9f4e4'],
  banff:       ['pine',   '#0b262f','#32565f','#547b65','#173b36','#23483e','#6ca7a3','#bbfce7'],
  edinburgh:   ['cedar',  '#272d43','#787180','#a79479','#4b3e3e','#483645','#a29c9a','#ffd6a3'],
  innsbruck:   ['cedar',  '#232a45','#8e655e','#cb8157','#553836','#3f3950','#a49fbc','#ffcb81'],
  kyoto:       ['dome',   '#3a233d','#845a69','#b26d61','#502b35','#412c48','#a89ab4','#ffb978'],
  zurich:      ['glass',  '#31516e','#a0bfc6','#b2c4c5','#424852','#46545f','#a3bbc5','#f9d587'],
  tromso:      ['dome',   '#101d43','#5c5894','#837ab1','#362851','#302f55','#8a82ac','#b8e9ff'],
  cortina:     ['glass',  '#598fba','#fae2c5','#dca683','#784c46','#6a5049','#b9b5ae','#ffe7af'],
  winnipeg:    ['cedar',  '#243443','#ab9e87','#bd956a','#604e48','#394451','#a3b6bc','#ffe0a9'],
};
const jackets = ['#bd6252','#a46c48','#d69a68','#61878b','#7795ac','#533952','#385267','#c7b79c',
  '#b68084','#426d7a','#d4a65e','#53685e','#798294','#9a5247','#151f32','#313849'];
const skin = ['#a56d50','#bb876b','#e7ae8a','#d5a482','#765148','#dbc3a5'];
const sheet = [[-ICE.half, ICE.near], [-ICE.half, ICE.back], [ICE.half, ICE.back], [ICE.half, ICE.near]];
export const sheetOutline = camera => projectWorldQuad(camera, sheet);

function landscape(ctx, w, h, hall, t) {
  const [roof, sky, horizon, rib, shade, , , lamp] = t;
  const daylight = roof === 'glass';
  ctx.fillStyle = gradient(ctx, 0, 0, 0, h, [[0,sky],[.3,horizon],[.53,shade],[1,'#101827']]);
  ctx.fillRect(0,0,w,h);
  if (!daylight) {
    for (let i=0;i<42;i++) {
      const x=noise(i+129)*w, y=26+noise(i+510)*200;
      oval(ctx,x,y,i%11===0?1.4:.65,i%11===0?1.4:.65,i%4?'#b6bdd27a':'#efe2bfaa');
    }
    if (roof!=='dome' || hall.id==='tromso') {
      for (let i=0;i<9;i++) {
        ctx.beginPath();ctx.moveTo(-40,179+i*2);
        ctx.bezierCurveTo(241,41+i*2,342,177+i,670,85+i*2);
        ctx.bezierCurveTo(872,22+i,1070,98+i,1330,38+i*2);
        ctx.strokeStyle=i<3?'#a0ffd331':'#62ecd821';ctx.lineWidth=2;ctx.stroke();
      }
    }
  }
  // Distinct ridges and facets visible between the clerestory mullions.
  for (let i=0;i<11;i++) {
    const ridge=[[0,278]],snow=[];
    const dx=i*150-175, summit=(daylight?126:151)-noise(i+421)*59;
    for (let j=0;j<=10;j++) {
      const x=dx+j*27, y=summit+Math.abs(j-5)*19+noise(i*23+j+17)*22;
      ridge.push([x,y]);snow.push([x,y]);
    }
    ridge.push([dx+320,310]);
    poly(ctx,ridge,daylight?(i%2?'#5794b5':'#6baccc'):(i%2?'#344c61':'#3f556e'));
    const [x,y]=snow[5];
    poly(ctx,[snow[2],snow[3],snow[4],snow[5],snow[6],snow[7],snow[8],
      [x+52,y+63],[x+25,y+47],[x+8,y+59],[x-9,y+31],[x-33,y+46],[x-50,y+50]],daylight?'#e4f4f7':'#8193ab');
    poly(ctx,[snow[5],snow[6],snow[7],snow[8],[x+56,y+73],[x+31,y+51],[x+10,y+47]],daylight?'#a6cfe1':'#526b81');
  }
  for (let i=0;i<100;i++) {
    const x=(i*107)%w,y=184+noise(i+89)*83,b=6+noise(i+190)*16;
    poly(ctx,[[x,y-b],[x-b*.38,y],[x+b*.38,y]],daylight?'#407787bb':'#172d43');
  }

  if (roof==='dome') {
    // Struts in alternate bays make a continuous geodesic shell.
    const mesh = (a,b,c,d,color,width) => line(ctx,[xy(a,b),xy(c,d)],color,width);
    for (let j=0;j<5;j++) {
      const row=(i,k)=>[i*155-44+(k%2)*77, -42+k*55+62*((i-4)/4)**2];
      for (let i=-1;i<10;i++) {
        const a=row(i,j), b=row(i+1,j), c=row(i+(j%2),j+1), d=row(i+(j%2)-1,j+1);
        for(const e of [b,c,d]) {
          mesh(...a,...e,'#13203c',5);
          mesh(a[0],a[1]-1,e[0],e[1]-1,`${rib}98`,1);
        }
      }
    }
  } else {
    for (let i=-1;i<=10;i++) {
      const x=i*147, y=175+Math.abs(i-4)*10, a=x+(i-4)*29;
      ctx.beginPath();ctx.moveTo(a,-24);ctx.quadraticCurveTo(x+7,55,x,y+65);
      ctx.strokeStyle=shade;ctx.lineWidth=roof==='glass'?8:15;ctx.stroke();
      ctx.beginPath();ctx.moveTo(a-3,-24);ctx.quadraticCurveTo(x+3,55,x-3,y+65);
      ctx.strokeStyle=rib;ctx.lineWidth=roof==='glass'?3:6;ctx.stroke();
      if(roof!=='glass'){
        const peak=x+75;
        poly(ctx,[[x-5,y-58],[peak,y-93],[x+143,y-55],[x+143,y-47],[peak,y-80],[x-5,y-50]],shade);
        line(ctx,[xy(x-5,y-58),xy(peak,y-93),xy(x+143,y-55)],rib,3);
        line(ctx,[xy(x-5,y-53),xy(x+143,y-50)],rib,2);
        line(ctx,[xy(peak,y-90),xy(peak,y-51)],rib,2);
      }
    }
    for (const y of [38,95,165,216]) {
      ctx.beginPath();ctx.moveTo(-20,y+29);ctx.quadraticCurveTo(w*.52,y-45,w+20,y+25);
      ctx.strokeStyle=shade;ctx.lineWidth=roof==='glass'?5:8;ctx.stroke();
      ctx.strokeStyle=rib;ctx.lineWidth=2;ctx.stroke();
    }
  }
  for (let i=0;i<9;i++) {
    const x=28+151*i, y=111+Math.abs(i-4)*8+(i%2)*9;
    line(ctx,[xy(x,y-35),xy(x,y-9)],'#152135',2);
    if(roof==='dome'){
      oval(ctx,x,y,41,35,radial(ctx,x,y,36,`${lamp}76`));
      oval(ctx,x,y,10,13,gradient(ctx,x-10,y,x+10,y,[[0,'#b76033'],[.46,'#ffeab4'],[1,lamp]]),'#864742');
      for(const radius of [4,7])oval(ctx,x,y,radius,12,null,'#a95d3b80');
      ctx.fillStyle='#503327';ctx.fillRect(x-5,y-14,10,3);ctx.fillRect(x-5,y+12,10,3);
    }else if(!daylight){
      oval(ctx,x,y+5,39,27,radial(ctx,x,y+5,28,`${lamp}52`));
      poly(ctx,[[x-12,y],[x-6,y-7],[x+6,y-7],[x+12,y]],shade);
      line(ctx,[xy(x-11,y+1),xy(x+11,y+1)],lamp,2.5);
    }
  }
}

function stand(ctx, camera, at, length, rows, t, offset, pitch, rise) {
  const [roof,,,rib,shade,seat]=t;
  const p=(u,d,z)=>projectWorldPoint(camera,...at(u,d,z));
  const face=(a,b,c,d,fill,edge)=>polygon(ctx,[p(...a),p(...b),p(...c),p(...d)],fill,edge);
  const deck=rows*pitch;
  face([0,0,.08],[length,0,.08],[length,deck,rows*rise+.55],[0,deck,rows*rise+.55],shade,'#172030');
  for(let row=rows-1;row>=0;row--){
    const z=.29+row*rise,d=row*pitch;
    const a=p(0,d,z), b=p(length,d,z), c=p(length,d+pitch,z), e=p(0,d+pitch,z);
    polygon(ctx,[a,b,c,e],row%2?seat:shade);
    polygon(ctx,[a,b,p(length,d,z-rise*.67),p(0,d,z-rise*.67)],shade);
    line(ctx,[a,b],`${rib}b5`,1.1);
    for(let j=0;j<length/.25;j++){
      const u=.12+j*.25, block=Math.floor(u/2.45);
      if(u>length-.06||u%2.45<.44)continue;
      const seed=offset+row*379+j*11, r=noise(seed);
      if(r<.06)continue;
      const z1=z+.38+noise(seed+9)*.13;
      const p1=p(u+(noise(seed+4)-.5)*.11,d+.25,z1);
      const size=p1.scale/65, color=jackets[Math.floor(noise(seed+71)*jackets.length)];
      ctx.save();ctx.translate(p1.sx,p1.sy);ctx.scale(size,size);
      oval(ctx,1,7,6.1,3.2,'#15222d80');
      poly(ctx,[[-5,7],[-4,1],[-1,-1],[2,-1],[5,1],[6,7]],color);
      line(ctx,[xy(-3,1),xy(-4,5)],'#ffffff28',.8);
      oval(ctx,.5,-2.4,2.8,2.9,skin[Math.floor(noise(seed+3)*skin.length)]);
      if(r>.42)oval(ctx,.35,-3.9,2.7,1.5,r>.78?color:'#253143');
      if(r>.86)line(ctx,[xy(0,2),xy(3,4)],'#efe1b2',1);
      if(block%3===1&&r>.94)poly(ctx,[[3,2],[6,-6],[11,-6],[10,-2],[5,-2]],rib);
      ctx.restore();
    }
    for(let u=0;u<length-.45;u+=2.45) {
      face([u,d,z],[u+.43,d,z],[u+.43,d+pitch,z],[u,d+pitch,z],roof==='glass'?'#a1b5ba':'#626770');
      line(ctx,[p(u+.05,d+.05,z+.02),p(u+.4,d+.05,z+.02)],`${rib}e6`,1.5);
      if(row%2===0)line(ctx,[p(u+.06,d+.16,z),p(u+.06,d+.16,z+.56)],'#a5b4b4',1.1);
    }
  }
  for(let u=.05;u<length-.5;u+=2.45)line(ctx,[p(u,.12,.78),p(u,deck-.15,rows*rise+.71)],'#9bafa5aa',1.2);
}

function boards(ctx, camera, hall, theme) {
  const p=(x,y,z=0)=>projectWorldPoint(camera,x,y,z);
  const a=ICE.half,n=ICE.near,b=ICE.back, edge=.085;
  const titles=['GLASSLINE CUP','5-ROCK FGZ',hall.name.toUpperCase(),'FREE GUARD','GLASSLINE CUP'];
  for (let i=0;i<10;i++){
    const y=n+(b-n)*i/10,q=n+(b-n)*(i+1)/10;
    const tl=p(-a,y,.32),tr=p(-a,q,.32),bl=p(-a,y),br=p(-a,q);
    polygon(ctx,[tl,tr,br,bl],i%2?'#1a344c':'#142940','#587b94');
    polygon(ctx,[tl,tr,p(-a-edge,q,.32),p(-a-edge,y,.32)],'#aebec3');
    line(ctx,[tl,tr],theme[6],1.4);
    const angle=Math.atan2(tr.sy-tl.sy,tr.sx-tl.sx), pos=mixPoint(bl,br,.5);
    ctx.save();ctx.translate(pos.sx,pos.sy);ctx.rotate(angle);
    const boardTitle=titles[i%5];
    const available=Math.hypot(tr.sx-tl.sx,tr.sy-tl.sy)*.88;
    const font=i%5===2?9:10;
    ctx.font=`900 ${font}px Arial,sans-serif`;
    const fit=Math.min(1,available/ctx.measureText(boardTitle).width);
    ctx.scale(fit,1);
    text(ctx,boardTitle,0,-5,font,i%2?'#b0dbed':'#e5edf3','center',900);ctx.restore();
    const top=p(-a,y,.92);
    if(i%2===0)line(ctx,[tl,top],'#cfe6ed98',1.2);
    line(ctx,[top,p(-a,q,.92)],'#bbdbea61',1.15);
  }
  polygon(ctx,[p(-a,b),p(a,b),p(a,b,.32),p(-a,b,.32)],'#1e334e','#8caaaf');
  polygon(ctx,[p(-a,b,.32),p(a,b,.32),p(a,b+edge,.32),p(-a,b+edge,.32)],'#bed7de');
  // Cutaway near board: exterior face below the ice so no play is occluded.
  polygon(ctx,[p(a,n),p(a,b),p(a,b,-.41),p(a,n,-.41)],'#14283c','#497388');
  polygon(ctx,[p(a,n),p(a,b),p(a+.09,b),p(a+.09,n)],'#d5eced');
  const u=p(a,n+.25,-.16),v=p(a,b-.1,-.16);
  line(ctx,[u,v],'#53cbdc',1.4);
  for(let i=1;i<10;i++){const y=n+(b-n)*i/10;line(ctx,[p(a,y,-.06),p(a,y,-.34)],'#527185',1);}
}

function lightCones(ctx, theme, hall, camera) {
  const [roof,,,,,,lamp]=theme;
  const beams=hall.id==='banff'?[[116,129,0,-.15,202],[1183,160,0,-.67,200]]:
    roof==='dome'?[[255,133,0,-9,240],[1100,144,0,-.5,196]]:
    roof==='glass'?[[424,26,1,-10,160],[936,30,0,-2,130]]:
    [[232,130,0,-12,150],[660,115,0,-5,148],[1142,134,0,.1,132]];
  for(const [x,y,wx,wy,w] of beams){
    const p=projectWorldPoint(camera,wx,wy), cool=x<660&&roof!=='cedar';
    const tint=cool?'#94ebff':lamp;
    for(let i=0;i<4;i++){
      const r=w*(1-i*.2);
      poly(ctx,[[x-(7-i),y],[x+7-i,y],[p.sx+r,p.sy+16],[p.sx-r,p.sy+16]],
        gradient(ctx,x,y,p.sx,p.sy,[[0,`${tint}${roof==='cedar'?'09':'19'}`],[.32,`${tint}0b`],[1,`${tint}00`]]));
    }
  }
}

function paint(ctx,camera,hall) {
  const { width:w,height:h }=camera, theme=themes[hall.id]??themes.oslo;
  const [roof,,,rib,shade,seat,floor,lamp]=theme;
  const p=(...args)=>projectWorldPoint(camera,...args);
  landscape(ctx,w,h,hall,theme);
  stand(ctx,camera,(u,d,z)=>[-2.72-d,ICE.near-1+u,z],19.8,6,theme,131,.50,.26);
  stand(ctx,camera,(u,d,z)=>[-5.72+u,2.38+d,z],10,6,theme,522,.51,.39);
  stand(ctx,camera,(u,d,z)=>[2.88-u,ICE.near-.32-d,z],5.6,3,theme,767,.56,.34);

  // The visible cutaway apron catches light beneath the sheet.
  const deck=[[2.32,-17,0],[2.32,2.55,0],[8.15,2.55,-.58],[8.15,-17,-.58]].map(a=>p(...a));
  polygon(ctx,deck,gradient(ctx,0,470,0,730,[[0,seat],[.44,shade],[1,'#101c2c']]),'#476576');
  for(let i=0;i<13;i++){
    const y=-16.65+i*1.55;
    line(ctx,[p(2.45,y,-.42),p(8.16,y,-.59)],'#a4cbd31a');
  }
  for(let x=3.2;x<8.1;x+=.8)line(ctx,[p(x,-17,-.47),p(x,2.54,-.56)],'#83b4c628',1.1);
  const sign=p(5.1,-1.2,-.5);
  ctx.save();ctx.translate(sign.sx,sign.sy);ctx.rotate(-.24);
  text(ctx,'GLASSLINE',0,2,31,'#bedbe2a6','center',900);
  text(ctx,'W O R L D   C U R L I N G   C U P',0,20,9,'#9bcbd5', 'center',800);
  ctx.restore();

  const ice=sheetOutline(camera);
  ctx.save();path(ctx,ice,true);ctx.clip();
  const middle=p(0,-6), near=p(2,ICE.near), far=p(-2,ICE.back);
  ctx.fillStyle=gradient(ctx,far.sx,far.sy,near.sx,near.sy,[[0,hall.palette[1]],[.52,hall.palette[0]],[1,floor]]);
  ctx.fillRect(0,0,w,h);
  for(const [x,y,r] of [[-1,-12,210],[.2,-5.45,230],[-.18,.11,225]]) {
    const q=p(x,y);
    oval(ctx,q.sx,q.sy,r,r*.48,radial(ctx,q.sx,q.sy,r,`${lamp}60`),null,1,-.21);
  }
  for(let i=0;i<22;i++){
    const x=-2.30+i*.217;
    line(ctx,[p(x,ICE.near),p(x,ICE.back)],i%4===0?'#ffffff28':'#557d9f18',i%4===0?1.1:.7);
  }
  for(let i=0;i<145;i++){
    const x=(noise(i+410)-.5)*4.68,y=ICE.near+noise(i+670)*17.48;
    line(ctx,[p(x,y),p(x,y+.10+noise(i+80)*.22)],i%3?'#f9ffff75':'#4d86a832',.8);
  }
  polygon(ctx,[p(-ICE.half,ICE.near),p(-ICE.half,ICE.back),p(-1.91,ICE.back),p(-1.91,ICE.near)],
    gradient(ctx,middle.sx,middle.sy-95,middle.sx,middle.sy-60,[[0,'#294b7755'],[1,'#385d830b']]));
  ctx.restore();
  boards(ctx,camera,hall,theme);
  lightCones(ctx,theme,hall,camera);
  ctx.fillStyle=gradient(ctx,0,0,0,108,[[0,'#07111fc4'],[1,'#07111f00']]);ctx.fillRect(0,0,w,110);
  ctx.fillStyle=gradient(ctx,0,650,0,h,[[0,'#0c162300'],[1,'#080e19']]);ctx.fillRect(0,650,w,150);
}

const cached = new WeakMap();
export function drawStadium(ctx,camera,hall) {
  let image=cached.get(hall);
  if(!image||image.camera!==camera){
    const canvas=document.createElement('canvas');
    canvas.width=camera.width;canvas.height=camera.height;
    paint(canvas.getContext('2d'),camera,hall);
    image={canvas,camera};cached.set(hall,image);
  }
  ctx.drawImage(image.canvas,0,0);
}
