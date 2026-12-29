'use strict';

function createRelayField(c,reduced,tr){
  const {max,min,cos,sin,PI}=Math;
  const navy='#041236',ice='#6affff',sky='#207afe',pink='#ff3268',gold='#ffe12b',white='#ffffff';
  const paint=fn=>{c.save();fn();c.restore();};
  const mix=(a,b,f)=>a+(b-a)*f;
  const lerp=(a,b,f)=>[mix(a[0],b[0],f),mix(a[1],b[1],f)];
  function shape(col,...p){
    c.fillStyle=col;c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.closePath();c.fill();
  }
  function beam(a,b,w,col){
    c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();
  }
  function circle(radius,col,w){
    c.beginPath();c.arc(0,0,radius,0,PI*2);
    if(w){c.lineWidth=w;c.strokeStyle=col;c.stroke();}
    else{c.fillStyle=col;c.fill();}
  }
  function label(s,x,y,size,col,width){
    c.fillStyle=col;c.font='italic 900 '+size+'px "Segoe UI","Microsoft YaHei UI",sans-serif';
    c.textBaseline='middle';c.textAlign='center';c.fillText(s,x,y,width);
  }
  const loc=([x,y])=>({x:max(265,min(1450,x)),y:max(224,min(647,y))});
  function cable(g,b){
    const r=g.raid,w=g.swivel,n=Relay.ordinal(r),s=n===2?-1:1;
    const at=(f,branch=1)=>{
      const [x,y]=lerp(b[4],b[0],f);
      return [x,y+sin(PI*f)*(s*88+36*sin(w*1.54+f*4)+(n===3?branch*117:0))];
    };
    const u=.5+.301*sin(w*1.62+(n===2?1.67*sin(w*2.25):0));
    const path=(from,to,count,alt)=>Array.from({length:count+1},(_,i)=>at(mix(from,to,i/count),alt));
    const [x,y]=at(u);
    const grade=r.role===9?r.crew[6]?.grade:r.assistTier;
    const open=grade && (r.clocked%3.1)<.62+.54*grade;
    const guards=open?[]:[u+.39,u-.39].filter(f=>f>.01&&f<.99).map(f=>{
      const [x,y]=at(f);return {x,y,r:43,kind:'guard'};
    });
    if(n===3){
      const [a,d]=at(1-u,-1);
      guards.push({x:a,y:d,r:49,kind:'guard',branch:path(0,1,24,-1)});
    }
    return [...guards,{x,y,kind:'wire',r:71,span:path(u-.109,u+.109,14),points:path(0,1,34)}];
  }
  function squad(g){
    const r=g.raid;
    return r.fleet.map(e=>{
      const d=e.id-(r.count-1)/2,f=e.life,arc=sin(PI*f);
      const lane=873+d*386,base=339+118*d;
      let x=lane+arc*91*sin(4*f+e.id*1.4)+f*f*135;
      if(Relay.op(r)==='flock'&&r.assistTier){
        const pulse=min(1,max(0,(r.clocked-.55)*1.92));
        x=mix(x,900+d*218,pulse*(.56+.14*r.assistTier));
      }
      const y=base+f*195+arc*104*cos(7*f+e.id*2);
      const missile=e.type===4;
      return {...loc([x,y]),id:e.id,kind:missile?'rocket':'drone',claw:4,r:57,
        life:f,type:e.type,linked:e.type===3&&Relay.gathered(r),parry:missile&&f>=.58};
    });
  }
  function decoys(g){
    const r=g.raid,time=r.clocked,t=r.trackTime;
    const u=max(0,min(1,(time-.9)/(t-.9)));
    const turn=r.spin*r.turns*(u*u*(3-2*u));
    const shown=time<.9||time>=t+1.45;
    return [0,1,2].map(id=>{
      const a=(id+turn)*PI*2/3-PI/2;
      const [x,y]=[885+397*cos(a),462+202*sin(a)];
      return {x,y,id,r:70,kind:'echo',known:shown&&id===r.real,inert:time<t};
    });
  }
  function build(g,b){
    const marks=targets(g,b),r=g.raid;
    if(r.saboteur>0&&g.phase==='fight'&&g.started&&g.clock>=r.readyAt){
      const life=1-r.saboteur/3.6;
      marks.push({x:465+life*183,y:324+72*sin(life*6),id:5,kind:'drone',side:true,r:54,claw:0,life});
    }
    return marks;
  }
  function targets(g,b){
    const r=g.raid,k=Relay.op(r),i=r.progress,w=g.swivel;
    if(g.phase==='signal')return [0,1,2].map(id=>({kind:'signal',x:432+368*id,y:458,r:115,id}));
    if(g.phase!=='fight'||g.clock<r.readyAt)return [];
    if(!g.started&&(r.relayCall||r.rearm||Relay.isScan(k)||Relay.counter(k)||Relay.flying(r))){
      return [{x:840,y:404,kind:'wake',r:79}];
    }
    if(k==='wire')return cable(g,b);
    if(k==='finger'){
      let ids=[2,1,3].filter(id=>g.hp[id]);
      if(!g.started)ids=ids.slice(0,1);
      return ids.map(id=>{
        const guard=ids.length>1&&g.started&&Math.floor((w+.2)*1.36)%4===id;
        return {...loc(b[id]),id,kind:guard?'guard':'finger',r:g.started?52:79,hp:g.hp[id]};
      });
    }
    if(Relay.isScan(k))return decoys(g);
    if(Relay.flying(r))return squad(g);
    if(k==='vent'){
      return (g.started?[0,1,2].filter(id=>r.vents[id]<2):[1]).map(id=>{
        const [x,y]=lerp(b[4],b[0],[.17,.55,.87][id]);
        return {...loc([x+(id-1)*62,y+(id===1?89:-42)+50*sin(w*1.7+id)]),
          id,kind:'vent',r:g.started?56:79,exposed:id===r.pulseAt,plate:r.vents[id]};
      });
    }
    if(Relay.counter(k)){
      const warm=k==='ward'&&r.clocked<.91;
      return [{x:835+247*sin(w*1.3),y:407+94*cos(w*1.63),r:67,id:4,
        kind:warm?'guard':k==='repair'?'drone':'counter',life:r.clocked/r.alertSpan,claw:4,warning:true}];
    }
    const j=Relay.ordinal(r);
    let xy;
    switch(k){
      case 'pin':case 'clamp':case 'tether':case 'bay':xy=b[0];break;
      case 'joint':case 'load':xy=lerp(b[0],b[4],.61);break;
      case 'stake':xy=[[632,530],[1235,284],[1010,547]][j-1];break;
      case 'rush':xy=[[668,269],[1112,465],[894,323]][j-1];break;
      case 'crush':xy=b[0];break;
      case 'gun':xy=b[1];break;
      case 'plate':xy=[b[2][0]+265*cos(w*.89+i*2.13),b[2][1]+190*sin(w*.86+i*2.13)];break;
      case 'dome':xy=b[2];break;
      case 'contact':xy=b[0];break;
      case 'fuse':xy=lerp(b[0],b[4],.63);break;
      case 'lens':xy=[815+249*cos(w*.8),387+143*sin(w*1.13)];break;
      case 'scan':xy=[i?1049:761,400+152*sin(w*1.38+i*1.7)];break;
      case 'lock':xy=[b[4][0]+330+258*cos(i*2.1+w*.59),421+187*sin(i*2.1+w*.59)];break;
      case 'charge':xy=lerp(b[4],b[0],.53);break;
      default:xy=b[4];
    }
    if(Relay.held(r))return [{...loc(xy),kind:'wire',r:76,span:[],points:[],fixed:true}];
    const end=r.progress===r.goal-1;
    return [{...loc(xy),kind:end&&!r.shields?'core':'device',id:i,r:end?80:65,hp:end&&r.shields?r.shields+1:null}];
  }
  function missile(g,m){
    const a=[m.x,m.y],end=[1242,579];
    paint(()=>{
      c.setLineDash([15,10]);c.lineDashOffset=-g.clock*74;
      beam(a,end,6,navy);beam(a,end,3,pink);
    });
    paint(()=>{
      c.translate(...a);c.rotate(Math.atan2(end[1]-a[1],end[0]-a[0]));
      const exhaust=reduced?114:143+21*cos(g.clock*30);
      shape('#ff4525',-36,-25,-exhaust,0,-36,25);
      shape(gold,-41,-15,-exhaust+29,0,-41,15);
      shape(navy,-72,-53,-9,-28,28,-28,72,0,28,28,-9,28,-72,53,-57,0);
      shape(pink,-62,-41,20,-19,52,0,20,19,-62,41,-50,0);
      shape(white,-50,-21,18,-21,18,21,-50,21);
      shape(sky,-44,3,17,3,17,19,-44,19);
      shape(navy,-27,-21,-12,-21,-12,20,-27,20);
    });
  }
  function hardware(g,marks,b){
    const r=g.raid;
    for(const m of marks)paint(()=>{
      if(m.kind==='rocket'){missile(g,m);return;}
      if(m.kind!=='device'&&!m.fixed)return;
      const spot=[m.x,m.y];
      if(g.started&&r.role>=6){
        beam(b[4],spot,10,navy);beam(b[4],spot,4,ice);
      }
      c.translate(...spot);
      if(!reduced)c.rotate(.8*g.swivel);
      for(let i=0;i<6;i++){
        c.rotate(PI/3);
        shape(navy,40,-27,78,-38,93,-13,81,25,40,23);
        shape(r.role===2?ice:pink,49,-17,75,-28,85,-9,76,17,49,15);
        shape(white,58,-15,72,-23,74,-11,65,-6);
      }
      circle(50,navy);circle(36,sky);circle(24,ice);
    });
  }
  function custom(g,m){
    const r=g.raid;
    if(m.kind==='echo'){
      paint(()=>{
        c.translate(m.x,m.y);
        const shown=m.known;
        circle(80,navy);circle(69,shown?gold:ice,10);
        circle(49,shown?'#ce5412':'#2457ce');
        circle(32,navy);circle(23,white,6);
        if(!m.inert)label('?',0,0,36,white,61);
      });
      return true;
    }
    if(r.cooling&&m.kind==='wire'){
      paint(()=>{
        c.translate(m.x,m.y);circle(m.r,navy);circle(m.r,pink,13);
        circle(m.r-15,'#7c1c45');
        label(tr('松开','LIFT'),0,0,34,white,104);
      });
      return true;
    }
    return false;
  }
  function overlay(g,marks,b){
    const r=g.raid,k=Relay.op(r);
    if(!g.started)return;
    for(const m of marks)paint(()=>{
      if(m.branch){
        for(let i=1;i<m.branch.length;i++)beam(m.branch[i-1],m.branch[i],10,'#ff2776ab');
      }
      c.translate(m.x,m.y);
      let tag='',color=ice;
      if(m.type!=null){
        color=['#ff6184','#72ffb6','#ffb733','#d5a0ff',m.parry?ice:'#ff96a6'][m.type];
        tag=[tr('突袭','RAIDER'),tr('抢修','REPAIR'),tr('干扰','JAMMER'),
          m.linked?tr('引爆！','CHAIN!'):tr('领航','ACE'),m.parry?tr('反弹！','RETURN!'):tr('拦截','BLOCK')][m.type];
        if(m.linked||m.parry){circle(m.r+18,ice,6);color=ice;}
        if(m.type===4){
          c.beginPath();c.arc(0,0,m.r+9,-.5*PI,(1.5-m.life*2)*PI);
          c.strokeStyle=color;c.lineWidth=7;c.stroke();
        }
      }
      if(m.side){tag=tr('拦截加甲','ARMOR BOT');color='#66ffae';}
      if(m.warning){
        tag=m.kind==='guard'?tr('停火','WAIT'):k==='repair'?tr('抢修机','REPAIR'):tr('打断！','CANCEL!');
        color=m.kind==='guard'?pink:gold;
        c.beginPath();c.arc(0,0,m.r+13,-.5*PI,(1.5-m.life*2)*PI);
        c.strokeStyle=pink;c.lineWidth=9;c.stroke();
      }
      if(m.plate===1&&!m.exposed)tag=tr('裂甲','CRACKED');
      if(m.exposed){tag=tr('弱点','WEAK');circle(m.r+15,ice,7);}
      if(m.kind==='device'&&m.hp)tag=tr('护甲 ×','SHIELD ×')+r.shields;
      if(tag){
        const y=m.y>305?-m.r-41:m.r+39;
        c.transform(1,0,-.14,1,0,0);
        c.fillStyle=navy;c.fillRect(-89,y-21,178,42);
        c.fillStyle=color;c.fillRect(-89,y-21,8,42);
        label(tag,2,y,28,color,149);
      }
    });
    if(r.reflectAt!=null&&g.clock-r.reflectAt<.48)paint(()=>{
      const f=(g.clock-r.reflectAt)/.48;
      const p=lerp(r.returnFrom,b[1],min(1,f*1.4));
      p[1]-=115*sin(PI*min(1,f*1.4));
      c.globalAlpha=min(1,(1-f)*5);
      beam(r.returnFrom,p,16,navy);beam(r.returnFrom,p,9,ice);
      c.translate(...p);circle(22+f*24,ice);circle(15+16*f,white);
      circle(32+f*57,white,7);
    });
    if(r.linkFlash&&g.clock-r.linkFlash<.56)paint(()=>{
      const f=(g.clock-r.linkFlash)/.56;
      c.globalAlpha=1-f;c.translate(g.shot.x,g.shot.y);
      circle(97+f*361,ice,22);circle(65+f*353,white,10);
      for(let i=0;i<14;i++){c.rotate(PI/7);shape(gold,88,0,102,14,420*f,0);}
    });
  }

  function support(g,b){
    const r=g.raid,ev=r.impact;
    if(!ev||g.phase!=='fight'||g.clock-ev.at>2.34)return;
    const t=g.clock-ev.at,fade=min(1,t*8,(2.34-t)*4);
    const source=[258,208],color=Burst.color(ev.grade);
    const dest=ev.kind==='save'?[1190,520]:ev.role===2?b[0]:[ev.x||b[4][0],ev.y||b[4][1]];
    paint(()=>{
      c.globalAlpha=fade;
      if(t<.73){
        const a=lerp(source,dest,min(1,t*6));
        const width=sin(PI*min(1,t/.73));
        beam(source,a,32*width,navy);beam(source,a,21*width,color);beam(source,a,8*width,white);
        paint(()=>{
          c.translate(...a);
          if(!reduced)c.rotate(t*3);
          circle(19+111*t,color,13*(1-t));
          for(let j=0;j<6;j++){c.rotate(PI/3);shape(white,-11,-6,13,5,166*width,0);}
        });
      }
      c.translate(...source);
      if(!reduced)c.translate(-128*(1-min(1,t*7)),sin(t*4)*4);
      shape(navy,-253,-68,88,-68,155,0,70,62,-254,56,-197,0);
      shape(color,-251,-59,-61,-59,54,-23,126,-5,91,6,19,21,-212,-4,-173,-20);
      shape(white,-113,-51,-19,-35,79,-9,2,-10);
      shape(color,-171,8,99,12,59,47,-189,47);
      shape(navy,-233,-37,-20,-37,22,0,-231,0);
      label(ev.name,-116,-18,30,white,194);
      label(ev.kind==='save'?tr('护翼救杯','CUP SAVE'):Relay.aid(ev.role,tr),-48,29,27,navy,217);
    });
  }
  return {build,hardware,support,custom,overlay};
}
