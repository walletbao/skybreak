'use strict';

// Visible shapes and pointer hit regions share the same joint transforms.
// A frame can contain several legal targets and several unsafe surfaces.
const Field=(()=>{
  const {sin,cos,PI,hypot,max}=Math;
  const {clamp,ease}=Motion;
  const launch=[[314,204],[557,615],[378,404],[599,207],[380,606],[562,402]];
  const drone=d=>{
    const [sx,sy]=launch[d.lane];
    // Separate repair lanes keep the drone and its destination individually targetable.
    const p=.56*d.life+.44*ease((d.life-.32)/.68);
    const x=sx+(839-sx)*p;
    const y=sy+21*sin(d.life*PI*2+d.id);
    return {x,y,r:56,kind:'drone',id:d.id,claw:d.claw,life:d.life,at:d.at};
  };
  function line(g,bolts){
    const [sx,sy]=bolts[4], [ex,ey]=bolts[0];
    const w=g.swivel;
    const pivot=.5+.253*sin(w*.77-.91);
    const point=f=>[sx+(ex-sx)*f,sy+(ey-sy)*f+sin(PI*f)*(89+69*sin(w*1.08)+39*sin(f*PI*2+w))];
    const path=(a,b,n)=>Array.from({length:n+1},(_,i)=>point(a+(b-a)*i/n));
    const [x,y]=point(pivot);
    const guards=[pivot-.315,pivot+.315].filter(f=>f>.012 && f<.988).map(f=>{
      const [x,y]=point(f);
      return {x,y,kind:'guard',r:55};
    });
    return {x,y,kind:'wire',r:68,span:path(pivot-.152,pivot+.152,18),points:path(0,1,36),guards};
  }
  function build(g,bolts){
    const marks=[];
    if(g.phase!=='fight')return marks;
    const put=(point,kind,id,r,extra={})=>marks.push({x:point[0],y:point[1],id,r,kind,...extra});
    if(g.wave===1||g.wave===2||g.wave===3||g.wave===4&&g.exposed<0){
      for(const id of [2,1,3]){
        if(!g.hp[id] || !g.started && id!==2 || g.lockouts['f'+id]>g.clock)continue;
        put(bolts[id],'finger',id,!g.started?82:g.wave===1?55:44,{hp:g.hp[id],at:max(g.openAt,g.lockouts['f'+id]||0)});
      }
    }
    if(g.wave===2){
      for(const d of g.drones)marks.push(drone(d));
      if(Duel.sealsOpen(g))put(bolts[0],'seal',0,55,{at:max(g.sealAt,g.openAt)});
    }
    if(g.wave===3){
      const wire=line(g,bolts);
      marks.push(...wire.guards,wire);
    }
    if(g.wave===4){
      if(g.exposed<0){
        // Four destructible magnetic clamps on the drive. Repaired claws remain optional.
        const a=g.swivel;
        const [cx,cy]=bolts[4];
        const coils=[[cx,cy],[cx+266+55*sin(a),cy-87+42*cos(a)],[cx+310+40*cos(a),cy+150+40*sin(a)],bolts[0]];
        g.locks.forEach((hp,i)=>{
          if(hp && !(g.lockouts['l'+i]>g.clock))
            put(coils[i],'lock',i,53,{hp,at:max(g.openAt,g.lockouts['l'+i]||0)});
        });
      }else put(bolts[4],Duel.open(g)?'core':'guard',4,86,{core:true});
    }
    return marks;
  }
  function nearest(path,x,y){
    let distance=Infinity, best;
    for(let i=1;i<path.length;i++){
      const [u,v]=path[i-1], dx=path[i][0]-u,dy=path[i][1]-v;
      const t=clamp(((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy||1));
      const px=u+dx*t,py=v+dy*t,d=hypot(x-px,y-py);
      if(d<distance){distance=d;best=[px,py];}
    }
    return {distance,best};
  }
  function select(marks,cursor,pad=0){
    if(!cursor||!marks)return null;
    const [x,y]=cursor;
    let pick=null,dist=Infinity;
    for(const m of marks){
      let d=hypot(x-m.x,y-m.y),value=m;
      if(m.kind==='wire'){
        const {distance,best}=nearest(m.span,x,y);
        if(distance<42 && distance<d){
          d=distance;value={...m,x:best[0],y:best[1]};
        }
      }
      const r=m.kind==='guard'?m.r:max(m.r+4,pad);
      if(d<=r && d<dist){pick=value;dist=d;}
    }
    return pick;
  }
  return {build,select};
})();
