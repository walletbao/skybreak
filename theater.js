'use strict';

// Everything is sampled from the round clock. No mutable particles or hidden timers:
// a newly connected screen can jump directly to a mid-flight pose.
function createTheater(c,art,reduced,spectator,tr){
  const {mix,clamp,ease}=Motion,{sin,cos,PI,max,atan2,hypot}=Math;
  const dark='#0b0a23',ink='#050d36',slate='#443d5a',alloy='#9b9fbf',ivory='#ffeed2',orange='#ff8512';
  const gold='#ffdd23',red='#ff3444',ice='#42f8ff',white='#fff',blue='#1457ee',tau=2*PI;
  const spin=t=>reduced?0:sin(t);
  const rnd=i=>Math.abs(sin(17.27*i+8.84)*679.78)%1;
  function save(fn){c.save();fn();c.restore();}
  function path(xy){
    c.beginPath();c.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
  }
  function poly(col,...xy){path(xy);c.closePath();c.fillStyle=col;c.fill();}
  function edge(col,w,...xy){path(xy);c.strokeStyle=col;c.lineWidth=w;c.stroke();}
  function plate(col,w,...xy){
    path(xy);c.closePath();c.strokeStyle=dark;c.lineWidth=w;c.stroke();c.fillStyle=col;c.fill();
  }
  function disk(x,y,r,col){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill();
  }
  function glow(x,y,r,col){
    if(r<1)return;
    const l=c.createRadialGradient(x,y,0,x,y,r);
    l.addColorStop(0,col);l.addColorStop(1,col.slice(0,7)+'00');
    c.fillStyle=l;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function glint(x,y,r,col=white){
    if(r>0)poly(col,x-r,y,x-.13*r,y-.12*r,x,y-r,x+.09*r,y-.1*r,x+r,y,x+.12*r,y+.1*r,x,y+r,x-.1*r,y+.12*r);
  }
  function pin(x,y,r,col){
    disk(x,y,r,dark);disk(x,y,r*.83,alloy);disk(x,y,r*.71,slate);disk(x,y,r*.5,dark);
    disk(x,y,r*.36,col);
    edge(white,r*.085,x-r*.55,y-r*.32,x-r*.17,y-r*.57);
  }
  function type(text,x,y,size,width,col){
    c.font='900 '+size+'px "Segoe UI","Microsoft YaHei UI",sans-serif';
    c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y,width);
  }
  function prepare(g,p){
    const r=g.raid,next=g.finished;
    const stage=next?r.nextStage||r.stage:r.stage,role=next?r.nextRole||r.role:r.role;
    const cycle=next?r.nextCycle||r.cycle:r.cycle;
    const win=!next&&g.phase==='win',t=g.clock;
    const done=i=>r.parts[i]>=cycle||next&&g.won&&r.role===i&&r.cycle===cycle;
    const shock=!next&&g.shot?.hit?t-g.shot.at:9;
    const kick=reduced?0:sin(PI*clamp(shock/.38));
    // Don't inherit the solo collapse, even when an ordinary turn is a win.
    const base=Motion.pose(7.93);
    Object.assign(p,base,{clock:t,game:true,zoom:1,camX:800,camY:450,jitterX:0,jitterY:0,
      extend:1,grab:1,flip:1,pressure:clamp(.33+.19*(stage-1)+.18*kick),
      hideDrone:true,helmet:kick>.47?1:stage===3?2:0,headR:-.03+.05*spin(3*t)-.21*kick,
      tilt:.03*spin(2*t)-.065*kick,shatter:0,slump:0,spring:0,impact:shock,repair:0,
      broken:[],lift:0,cupX:1270,cupY:752,cupR:0,stagger:g.shot?.joint??-1,punch:kick});
    p.rig={role,stage,cycle,done,win,t,shock};
    if(stage===1){
      p.dx=7*spin(t*2.4)-17*kick;p.dy=6*spin(t*2)-16*kick;
      p.lift=.2+.22*(1-spin(.87*g.swivel))*(role===1?1:.25);
      if(role===3&&win)p.lift*=1-ease(g.age/.53);
      p.cupY-=139*p.lift;p.cupX-=65*p.lift;
      const swivel=g.swivel;
      p.wx=1211+33*spin(1.78*swivel);p.wy=372-81*p.lift+15*spin(swivel*1.21);
      p.trident=true;p.wristHot=role>1;
      p.broken=done(1)||role>1?[1,2,3]:next&&g.won?[]:g.broken;
      p.severed={id:role===1&&g.shot?.broken&&!reduced?p.stagger:-1,age:shock};
      if(win&&role===3)p.shatter=clamp((g.age-.18)/1.08);
      return;
    }
    const over=stage===3;
    p.dx=(over?151:88)+21*spin(1.46*t)-16*kick;
    p.dy=(over?18:8)+18*spin(2.23*t)-9*kick;
    p.helmet=over?2:kick>.47?1:0;
    const mounts=[
      over?[1112+29*spin(1.6*t),356+49*spin(t*1.75)]:[940+34*spin(1.87*t),241+22*spin(t*2)],
      [1046+51*spin(t*1.4),483+39*spin(t*1.96)],
      [732+21*spin(1.54*t),449+20*spin(1.64*t)],
      [1180,612]
    ];
    p.flight={mounts,draw:()=>flight(p)};
  }

  function jet(x,y,s,a,t,hot){
    save(()=>{
      c.translate(x,y);c.rotate(a);c.scale(s,s);
      const color=hot?'#ff4518':'#06caff',core=hot?'#ffdf2e':'#97ffff';
      const length=155+24*spin(14*t);
      glow(0,113,124,color+'a4');
      poly(color,-46,33,46,33,24,118,22,80,0,length+75,-15,108,-17,144);
      poly(core,-34,34,34,34,16,82,5,74,-3,length+18,-12,76,-21,99);
      poly(white,-21,31,22,31,0,length*.69);
      plate(slate,13,-52,-44,52,-44,68,22,49,46,-49,46,-68,22);
      poly(alloy,-46,-31,-22,-36,-30,22,-56,17);
      poly(dark,-57,24,56,24,44,41,-41,41);
      edge(core,6,-41,39,42,39);
      plate(orange,11,-64,-72,-41,-103,34,-103,64,-71,57,-26,34,-7,-43,-7,-62,-20);
      poly(ivory,-61,-71,-38,-99,31,-99,45,-81,-25,-81,-58,-44);
      for(let i=-1;i<=1;i++)edge(dark,7,i*22,-52,i*22-5,-25);
    });
  }

  function vanes(hot,t){
    for(const side of [-1,1])save(()=>{
      c.scale(side,1);
      c.translate(108,-82);
      const lit=hot?red:ice;
      for(let i=2;i>=0;i--)save(()=>{
        c.rotate((hot?-1.08:-.78)+i*.39+.028*spin(2*t+i));
        c.translate(14,9*i);
        const w=(hot?368:331)-38*i;
        plate('#231c43',13,0,-37,77,-58,w-56,-51,w+45,-80,w-1,-11,w-43,8,88,43,9,39);
        poly(hot?'#bd182a':'#176cbb',51,-31,w-49,-41,w+15,-65,w-25,-26,134,20);
        poly(hot?orange:'#65c8ff',41,-31,86,-52,w-49,-46,154,-29,131,-5,67,14);
        poly(lit,128,21,w-51,-26,w-8,-25,w-62,-2);
        if(hot)poly('#ffe360',w-116,-26,w+13,-62,w-64,-32);
        edge(ivory,4,80,-55,w-56,-49,w-6,-64);
        pin(116,-22,13,lit);
        edge(dark,5,169,-46,145,-17);
      });
    });
  }

  function flight(p){
    const {stage,t}=p.rig,hot=stage===3;
    // The legs stay on the floor in chapter I; here the torso hangs from two engines.
    const wash=c.createLinearGradient(0,0,0,820);
    wash.addColorStop(0,hot?'#2a0024d9':'#180b81be');
    wash.addColorStop(.8,hot?'#cf1d4a69':'#394bb843');
    wash.addColorStop(1,'#11347900');
    c.fillStyle=wash;c.fillRect(-20,-20,1640,920);
    if(hot)rift(p.flight.mounts[0],t);
    c.translate(440+p.dx,460+p.dy);c.rotate(p.tilt);
    vanes(hot,t);
    for(const side of [-1,1])jet(side*97,157,.84,-.24*side,t+side,hot);
    plate(slate,10,-160,98,-94,37,100,37,153,97,92,147,-93,147);
    if(hot)glow(-3,-112,268,'#ff462465');
  }

  function rift([x,y],t){
    save(()=>{
      c.translate(x,y);c.rotate(.23+.04*spin(t));
      glow(0,0,310,'#cf1cd3ad');
      for(const side of [-1,1])save(()=>{
        c.scale(side,1);
        poly('#ff47ca',-8,-273,97,-77,71,-90,132,96,61,46,-2,317,-12,41);
        poly('#ffceec',-5,-269,64,-81,37,-112,120,76,54,38,-3,290,-7,74);
        poly('#100220',-6,-256,45,-61,26,-82,91,44,38,25,-6,281,-9,76);
        for(let i=0;i<9;i++){
          const u=143+43*spin(t*3.5+i),v=(i-4)*44;
          poly(i%2?'#ff498c':ivory,u,v,u+36,v-54,u+17,v+8);
        }
      });
      starburst(0,0,43+8*spin(4*t),'#ff31a8');
    });
  }
  function starburst(x,y,size,col){
    if(size<=0)return;
    glow(x,y,size*1.4,col+'96');
    glint(x,y,size,col);glint(x,y,size*.67);
  }

  function shackle(x,y,u,v,length,t){
    const span=hypot(u-x,v-y),n=max(1,Math.round(span/33));
    save(()=>{
      c.translate(x,y);c.rotate(atan2(v-y,u-x));
      for(let j=0;j<n*length;j++)save(()=>{
        const k=j/n, wobble=sin(k*PI);
        c.translate((j+.5)*span/n,8*wobble*spin(t*5));
        const h=j%2?8:15;
        const pts=[-20,-h*.4,-15,-h,12,-h,21,-h*.4,21,h*.4,13,h,-15,h,-20,h*.3,-20,-h*.4];
        edge(dark,14,...pts);edge('#1d67aa',8,...pts);edge(ice,4,...pts);
        edge(white,3,-15,-h-2,5,-h-2);
      });
      if(length>=1)pin(span,0,27,ice);
    });
  }
  function lockdown(g,p,b){
    const {t,done,role}=p.rig;
    const fracture=p.shatter,held=done(2)||role>2;
    const f=held?1:role===2?clamp((g.finished?g.raid.nextProgress:g.raid.progress+g.charge)/max(1,g.raid.goal)):0;
    if(f<=0||fracture>.57)return;
    save(()=>{
      c.globalAlpha=1-ease(fracture/.56);
      const [x,y]=b[0];
      for(const side of [-1,1]){
        shackle(x-168,y-31*side,x-112+183*side+side*fracture*432,y+227+45*side+fracture*96,f,t);
      }
      plate(slate,7,x-247,y-56,x-206,y-81,x-128,y-64,x-98,y+21,x-124,y+73,x-207,y+62);
      plate(blue,7,x-207,y-46,x-139,y-25,x-126,y+27,x-179,y+40,x-215,y+17);
      pin(x-169,y,29,ice);
    });
  }

  function battery(x,y,mode,q,t){
    if(q>=1)return;
    const bay=mode===4;
    save(()=>{
      c.translate(x+(reduced?0:(bay?294:-253)*q),y+(reduced?0:945*q*q-234*q));
      c.rotate((bay?-.13:.15)+.04*spin(2.5*t)+(reduced?0:(bay?4:-3.6)*q));
      c.globalAlpha*=1-ease((q-.55)/.43);
      if(bay){
        plate(slate,13,-126,-52,-98,-99,76,-99,122,-45,124,55,88,92,-92,92,-127,52);
        plate(orange,9,-141,-51,-89,-117,80,-117,131,-58,100,-41,-85,-52);
        poly(ivory,-128,-63,-87,-112,74,-112,95,-83,-75,-86);
        for(let i=0;i<3;i++)edge(dark,6,29+i*19,-75,41+i*19,-57);
        for(let i=-1;i<=1;i++)for(const j of [-1,1]){
          const u=66*i,v=j*35+8;
          pin(u,v,34,'#ee2337');
          poly(red,u-10,v+8,u-12,v-5,u,v-27,u+12,v-6,u+10,v+8);
          edge(white,3,u-6,v-5,u-3,v-12);
        }
      }else{
        for(const side of [-1,1])save(()=>{
          c.translate(-24,side*42);
          const kick=11*spin(11*t+side);
          plate('#756784',10,-124+kick,-25,-11,-32,75,-18,79,23,-132+kick,20);
          poly(alloy,-119+kick,-18,-2,-25,-8,-11,-124+kick,-2);
          plate(slate,9,-162+kick,-27,-126+kick,-35,-104+kick,-23,-110+kick,24,-138+kick,27,-169+kick,12);
          edge(red,6,-161+kick,-9,-156+kick,18);
          edge(gold,4,-116+kick,-21,-126+kick,21);
          glow(-168+kick,0,45,'#ff2d3299');
        });
        plate(orange,12,-57,-65,-25,-90,58,-86,104,-43,111,38,73,84,-37,69);
        poly(ivory,-42,-55,-21,-83,52,-80,69,-62,10,-67);
        pin(3,0,62,red);pin(70,39,15,ivory);
        for(let i=0;i<3;i++)edge(dark,7,62+i*12,-42,55+i*12,-14);
      }
    });
  }

  function shield(x,y,t,q,damaged){
    if(q>=1)return;
    const start=PI/6;
    save(()=>{
      c.translate(x,y);c.scale(.93,1);
      c.globalAlpha*=1-ease((q-.5)*2);
      for(let i=0;i<6;i++)save(()=>{
        const a=start+i*PI/3;
        c.rotate(a);
        if(!reduced){
          c.translate(424*q*q,51*q*sin(3*i));
          c.rotate(q*(i%2?1:-1)*1.9);
        }
        const r=179+6*spin(4*t);
        const tint=i%2?'#23ccfb56':'#3969d492';
        poly(tint,0,0,r,-r*.575,r,r*.575);
        if(damaged&&i%2===0){
          edge('#fff8f9',3,30,0,69,3,114,-27,111,-5,155,-35);
          edge('#87fdf9',3,69,3,67,14,94,38);
        }
        edge('#87f7ff',5,r,-r*.574,r,r*.574);
        edge('#87f7ff55',3,0,0,r,r*.574);
        for(let j=0;j<3;j++){
          const s=48+j*40;
          edge('#4fe3fc77',2,s,-s*.577,s,s*.577);
        }
        plate(slate,8,r-13,-74,r+15,-57,r+37,-23,r+37,27,r+16,54,r-13,76,r-4,31,r-18,-34);
        poly('#aacbfb',r-5,-62,r+13,-49,r+29,-22,r+13,-19);
        edge(ice,7,r+15,-16,r+15,19);
      });
      if(!q){
        pin(0,0,53,ice);glow(0,0,56,'#06f5f979');
        glint(0,0,27,white);
      }
    });
  }

  function defenses(g,p,b){
    const {t,role,done,win}=p.rig;
    const [x,y]=b[4];
    // The launcher, twin turret and six field panels are independent mounts.
    for(let i=4;i<=6;i++){
      const q=win&&role===i?clamp((g.age-(i===6?.29:.08))/.78):done(i)?1:0;
      if(q>=1)continue;
      const [u,v]=b[i-4];
      if(i<6){
        const ex=x+147,ey=y-65;
        save(()=>{
          c.globalAlpha*=1-ease(q*1.7);
          const points=[ex,ey,ex+113,ey-(i===4?115:-62),u,v];
          edge(dark,28,...points);edge(alloy,18,...points);edge('#39325b',8,...points);
          pin(points[2],points[3],25,i===4?gold:red);
        });
        battery(u,v,i,q,t);
      }else shield(u,v,t,q,done(5));
    }
  }

  function reactor(p,b){
    const {t,role,done}=p.rig;
    const [x,y]=b[4],active=role>=8;
    save(()=>{
      c.translate(x,y);
      const color=done(8)?gold:active?'#ff2440':'#ff7735';
      for(const side of [-1,1])save(()=>{
        c.scale(side,1);
        const lift=active?18:0;
        c.translate(lift,0);
        plate('#713538',10,19,-106,98,-133,159,-61,140,27,87,85,62,84,88,-5,60,-60);
        poly(orange,40,-104,94,-125,151,-57,106,-41,90,-78);
        poly('#fff8bb',54,-103,94,-119,127,-80,85,-99);
        for(let j=0;j<3;j++)edge(color,6,109-j*6,-12+j*17,141-j*7,-28+j*17);
      });
      pin(0,0,89,color);
      glow(0,0,115,color+'92');
      for(let j=0;j<9;j++)save(()=>{
        c.rotate(j*tau/9+(reduced?0:t));
        poly(ivory,51,-9,72,-16,76,-7,53,4);
      });
      starburst(0,0,33+7*spin(4*t),color);
    });
  }

  function front(g,p,b){
    save(()=>{
      c.lineJoin='round';
      if(p.rig.stage===1)lockdown(g,p,b);
      else if(p.rig.stage===2)defenses(g,p,b);
      else reactor(p,b);
    });
  }

  function rupture(x,y,u,tint){
    if(u<0||u>1)return;
    save(()=>{
      const travel=1-(1-u)**3;
      c.translate(x,y);
      c.globalAlpha=1-ease((u-.43)/.57);
      if(!reduced)for(let i=0;i<26;i++)save(()=>{
        const a=i*2.4,r=travel*(120+249*rnd(i));
        c.translate(r*cos(a),r*sin(a)+120*u*u);c.rotate(a+u*6);
        const w=17+24*rnd(i+23);
        plate(i%3?slate:tint,7,-w,-6,w*.63,-10,w,9,-w*.5,10);
        poly(ivory,-w,-6,w*.63,-10,w*.42,-3,-w*.38,3);
      });
      const r=245*(1-ease((u-.17)/.44));
      starburst(0,0,r,tint);
      if(!reduced)for(let j=0;j<3;j++){
        c.beginPath();c.arc(0,0,36+j*19+travel*224,j*2+u,1.53+j*2+u);
        c.lineWidth=11;c.strokeStyle=j===1?white:tint;c.stroke();
      }
    });
  }
  function lineBreak(x,y,u,tint){
    if(u<0||u>=1)return;
    save(()=>{
      c.translate(x,y);c.rotate(-.14);
      c.globalAlpha=1-ease((u-.38)/.62);
      for(const side of [-1,1])save(()=>{
        c.scale(side,side);c.translate(-u*90,0);
        const w=reduced?31:65*sin(u*PI);
        poly(dark,-w,0,36,-215,-22,-183,221,-580,79,-273,143,-310,w,2);
        poly(tint,-w*.72,0,55,-241,4,-206,195,-541,65,-249,116,-286,.74*w,2);
        poly(white,-w*.31,0,74,-196,41,-190,179,-487,58,-235,97,-253,.39*w,2);
      });
    });
  }
  function finishingBlow(g,p,b){
    const r=g.raid,t=g.age;
    if(r.role===3){
      const [x,y]=b[0],target=mix(x,b[4][0],.43);
      lineBreak(target,y,(t-.1)/.75,gold);
      rupture(target,y,(t-.22)/.97,orange);
      rupture(x,y,(t-.39)/.75,gold);
      rupture(target+90,785,(t-1.1)/.54,orange);
    }else if(r.role===6){
      const [x,y]=b[2];
      for(const s of [-1,1]){
        const q=ease(t/.33);
        if(t<.45)save(()=>{
          c.translate(x,y);c.scale(s,s);c.rotate(.26);
          poly(ink,695,-33,698,36,700*(1-q),0);
          poly(ice,700,-27,700,29,694*(1-q),0);
          poly(white,700,-12,700,14,697*(1-q),0);
        });
      }
      lineBreak(x,y,(t-.24)/.82,ice);
      rupture(x,y,(t-.28)/.89,ice);
      for(let j=-1;j<=1;j+=2)rupture(x+j*214,y-112,(t-.54)/.69,ice);
    }else if(g.shot){
      const {x,y}=g.shot;
      rupture(x,y,(t-.12)/.65,r.role===4||r.role===5?orange:ice);
    }
  }

  function finish(g,p,b){
    const r=g.raid,t=g.age;
    if(g.finished)return;
    save(()=>{
      c.lineJoin='round';
      finishingBlow(g,p,b);
      const group=r.segmentEnd;
      const intro=group?1.24:.57;
      if(t<intro)return;
      const enter=reduced?1:ease((t-intro)/.2);
      const feat=Relay.feat(r.role,tr);
      if(!group){
        c.translate(1090+1133*(1-enter),256);c.rotate(-.07);
        poly(blue,-383,-112,435,-112,370,117,-458,117);
        poly(ink,-391,-122,427,-122,362,107,-466,107);
        poly(gold,-419,-121,461,-121,430,-10,-455,-10);
        type(feat,5,-65,83,764,ink);
        type(g.name,-194,47,54,352,white);
        type('+'+g.raid.damage.toLocaleString('en-US'),164,47,62,267,ice);
        return;
      }
      c.translate(800,657+382*(1-enter));
      poly(ink,-874,-31,876,-89,877,288,-887,275);
      poly(ice,-852,-35,813,-92,826,-78,-852,-21);
      save(()=>{
        c.rotate(-.035);
        poly(gold,-433,-142,504,-142,439,-11,-503,-11);
        c.transform(1,0,-.16,1,0,0);
        type(feat,-4,-72,100,823,ink);
      });
      const base=r.role-2;
      for(let i=0;i<3;i++){
        const id=base+i;
        const name=id===r.role?g.name:r.crew[id]?.name||r.team.slice(-3)[i]?.name;
        const x=(i-1)*482;
        if(i)edge('#588bea',5,x-223,13,x-262,157);
        type(Relay.role(id,tr),x,37,35,420,ice);
        type(name||'—',x,112,73,417,white);
      }
      if(t>2.09)type(r.role===3?tr('下一战 · 浮空防御','NEXT  /  SKY DEFENSE'):
        tr('下一战 · 暴走核心','NEXT  /  OVERDRIVE'),0,195,40,1035,gold);
    });
  }
  return {prepare,front,finish};
}
