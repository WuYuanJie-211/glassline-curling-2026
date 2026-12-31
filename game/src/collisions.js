const CONTACT=.29,BOUNCE=.87;
export function resolveContacts(world){
  const {stones}=world;
  for(let pass=0;pass<14;pass++){
    let corrected=false;
    for(let i=0;i<stones.length;i++)for(let j=i+1;j<stones.length;j++){
      const a=stones[i],b=stones[j],dx=b.x-a.x,dy=b.y-a.y,distance=Math.hypot(dx,dy);
      if(distance>=CONTACT-1e-10)continue;
      corrected=true;const nx=distance>1e-10?dx/distance:1,ny=distance>1e-10?dy/distance:0;
      const correction=(CONTACT-distance+1e-9)*.5;
      a.x-=nx*correction;a.y-=ny*correction;b.x+=nx*correction;b.y+=ny*correction;
      const closing=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
      if(closing<=0)continue;
      const impulse=(1+BOUNCE)*closing*.5;
      a.vx-=nx*impulse;a.vy-=ny*impulse;b.vx+=nx*impulse;b.vy+=ny*impulse;
      if(closing>.13)world.impacts.push({tick:world.tick,x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,
        a:a.id,b:b.id,vectors:[[a.x,a.y,a.vx,a.vy],[b.x,b.y,b.vx,b.vy]]});
    }
    if(!corrected)break;
  }
}
