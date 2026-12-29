'use strict';

function arenaRenderer(canvas, art, spectator, reduced, tr) {
  const c=canvas.getContext('2d',{alpha:false});
  const scene=createStage(canvas,art);
  const {PI,cos,sin,min}=Math;
  const navy='#060e35',yellow='#ffe123',cyan='#48fbff',white='#fff';
  const theater=createTheater(c,art,reduced,spectator,tr);
  const field=createRelayField(c,reduced,tr);
  const raidShow=createRaidShow(c,art,reduced,spectator,tr);
  const raidHUD=createRaidHUD(c,art,reduced,spectator,tr);
  const encore=createEncore(c,art,reduced,spectator,tr);
  const local=fn=>{c.save();fn();c.restore();};
  function line(x,y,u,v,color,width) {
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function plate(x,y,w,h,color,slant=17) {
    c.fillStyle=color;c.beginPath();
    c.moveTo(x+slant,y); c.lineTo(x+w,y);c.lineTo(x+w-slant,y+h);c.lineTo(x,y+h);c.fill();
  }
  function arc(x,y,r,color,stroke,amount=1,a=-PI/2){
    c.strokeStyle=color;c.lineWidth=stroke;
    c.beginPath(); c.arc(x,y,r,a,a+amount*PI*2); c.stroke();
  }
  function text(value,x,y,size,color=white,align='center',outline=0,width=1600,italic=true) {
    local(()=>{
      c.translate(x,y);if(italic)c.transform(1,0,-.16,1,0,0);
      c.font='900 '+size+'px "Segoe UI","Microsoft YaHei UI",sans-serif';
      c.textBaseline='middle'; c.textAlign=align; c.lineJoin='round';
      if(outline) { c.strokeStyle=navy; c.lineWidth=outline;c.strokeText(value,0,0,width); }
      c.fillStyle=color;c.fillText(value,0,0,width);
    });
  }
  function light(x,y,r,color) {
    const grad=c.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,color);grad.addColorStop(1,color+'00');
    c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r);
  }

  const scarlet='#ff3356';
  function cable(points,col,w){
    c.lineJoin='round';c.lineCap='round';
    c.beginPath();c.moveTo(...points[0]);points.slice(1).forEach(p=>c.lineTo(...p));
    c.strokeStyle=col;c.lineWidth=w;c.stroke();
  }
  function blocked(g,m){
    const {x,y,r}=m;
    local(()=>{
      c.translate(x,y);
      c.fillStyle='#7f0c32e8';c.beginPath();c.arc(0,0,r,0,2*PI);c.fill();
      c.save();c.clip();
      for(let i=-r*2;i<=r*2;i+=22)line(i,-r,i-r,r,'#ff275969',11);
      c.restore();
      arc(0,0,r,navy,16);arc(0,0,r,scarlet,10);
      if(m.core){
        const f=g.charge<1?g.charge:((g.clock-g.exposed)%2.45)/.83;
        arc(0,0,r+12,white,6,min(1,f));
        text(g.charge<1?Math.round(100*g.charge)+'%':tr('停火','WAIT'),0,0,36,white,'center',0,134);
      }else{
        for(const k of [-1,1])line(-18,k*18,18,-k*18,white,10);
      }
    });
  }
  function armor(x,y){
    local(()=>{
      c.translate(x,y);
      const pts=Array.from({length:7},(_,i)=>[65*cos(i*PI/3),65*sin(i*PI/3)]);
      cable(pts,navy,16);c.fillStyle='#394978';c.fill();
      cable(pts,'#96acde',7);
      arc(0,0,25,navy,44);arc(0,0,17,'#df1722',32);
      light(0,0,46,'#ff442c');
    });
  }
  function gear(g,marks,bolts,p){
    if(!g.raid&&g.wave===4 && g.phase==='fight' && g.exposed<0){
      // Visible magnetic pull even if every original talon is still disabled.
      local(()=>{
        c.globalAlpha=.5;
        for(let i=0;i<5;i++){
          const f=(i*.2+.8*g.clock)%1;
          const x=p.cupX+(i-2)*38,y=p.cupY-45-249*f;
          line(x-18,y+18,x,y,'#ff4b4b',7);line(x,y,x+18,y+18,'#ff4b4b',7);
        }
      });
    }
    for(const m of marks){
      const {kind,id,x,y}=m;
      if(kind==='drone' ||kind==='rocket'&&!g.raid){
        const [u,v]=bolts[m.claw];
        local(()=>{
          const urgent=m.life>.7;
          c.setLineDash([10,11]);
          c.lineDashOffset=-g.clock*66;
          line(x,y,u,v,navy,6);line(x,y,u,v,urgent?'#ff543d':'#a8fffb',3);
          c.translate(x,y);c.rotate(.14*sin(4*g.age+id));c.scale(.413,.413);
          c.drawImage(art.props,1012,70,485,415,-399,-228,485,415);
        });
      }
      if(kind==='wire'&&!m.fixed){
        local(()=>{
          cable(m.points,navy,48);cable(m.points,'#2253a6',35);
          cable(m.points,cyan,9);
          c.setLineDash([9,15]);c.lineDashOffset=50*g.clock;
          cable(m.points,'#010c49b5',36);c.setLineDash([]);
          cable(m.span,navy,68);cable(m.span,cyan,54);cable(m.span,white,29);
        });
      }
      if(kind==='lock'&&id>0&&id!==3){
        local(()=>{
          const root=bolts[0],core=bolts[4];
          const link=[core,[x,y],root];
          cable(link,navy,24);cable(link,'#e74339',13);
          c.setLineDash([12,16]);cable(link,'#fff9b8',6);
        });
      }
    }
    for(const m of marks){
      if(m.kind==='lock')armor(m.x,m.y);
      if(m.kind==='guard')blocked(g,m);
    }
  }
  function marker(g,m){
    if(m.kind==='guard')return;
    const {x,y,r,kind}=m;
    const warm=!g.started, beam=kind==='wire', final=kind==='core';
    const pulse=reduced?0:sin(2*PI*g.clock)*4;
    if(warm||final){
      const t=g.clock%1;
      local(()=>{c.globalAlpha=.85*(1-t);arc(x,y,r+19+44*t,white,6);});
    }
    arc(x,y,r,navy,21);arc(x,y,r,yellow,12);
    if(beam){
      arc(x,y,27,navy,52);
      arc(x,y,r-16,cyan,9);arc(x,y,r+12,navy,12);arc(x,y,r+12,white,6,g.charge);
      text(g.locked?Math.floor(100*g.charge)+'%':tr('按住','HOLD'),x,y,31,white,'center',0,96);
    }else{
      for(const k of [-1,1]){
        for(const [color,w] of [[navy,11],[white,5]]){
          line(x+9*k,y,x+22*k,y,color,w);line(x,y+9*k,x,y+22*k,color,w);
        }
      }
    }
    if(kind==='drone'){
      arc(x,y,r+12,navy,12);arc(x,y,r+12,m.life>.64?scarlet:white,6,1-m.life);
      if(m.life>.64){
        plate(x-110,y-34,45,62,scarlet,9);
        text('!',x-89,y-3,43,white);
      }
    }
    if(kind==='seal'){
      plate(x-75,y-108,150,42,navy);
      text(tr('腕锁','WRIST'),x,y-88,27,cyan);
    }
    if(m.hp && (g.wave===1&&g.started || kind==='lock')){
      plate(x-39,y+r+9,78,36,navy,9);
      text('×'+m.hp,x,y+r+27,28,white);
    }
    if(warm||final||beam){
      for(let i=0;i<4;i++)local(()=>{
        c.translate(x,y);c.rotate(PI*i/2);c.translate(r+pulse,0);
        c.beginPath();c.moveTo(14,0);c.lineTo(38,-15);c.lineTo(33,0);c.lineTo(38,15);c.closePath();
        c.lineWidth=7;c.strokeStyle=navy;c.stroke();c.fillStyle=yellow;c.fill();
      });
    }
    if(warm||final){
      const right=g.raid?(x<790?1:-1):final?1:-1;
      local(()=>{
        c.translate(x+right*(r+217+pulse),y);
        c.save();c.scale(-right,1);
        c.beginPath();c.moveTo(-134,-42);c.lineTo(146,-42);c.lineTo(180,0);
        c.lineTo(124,42);c.lineTo(-160,42);c.closePath();
        c.lineWidth=10;c.strokeStyle=navy;c.stroke();c.fillStyle=yellow;c.fill();c.restore();
        const fire=g.raid?.canStrike?tr('九翼齐射！','FIRE NINE!'):g.raid?tr('击破！','BREAK!'):tr('重炮发射！','FIRE NOW!');
        text(beam?tr('按住跟随','HOLD HERE'):final?fire:tr('点击金环','SHOOT RING'),0,0,45,navy,'center',0,252);
      });
    }
  }
  // Only one recommendation at a time; other gold targets stay hittable.
  function priority(marks){
    const bot=marks.find(m=>m.kind==='drone');
    return bot?.life>.62?bot:marks.find(m=>m.kind==='seal')||bot||marks.find(m=>m.kind==='finger');
  }
  function pointer(g,m){
    if(!m)return;
    if(m.kind==='finger'){
      arc(m.x,m.y,m.r+14,cyan,7);
      return;
    }
    const urgent=m.kind==='drone'&&m.life>.64;
    const edge=m.x-(urgent?110:m.r+13)-(reduced?2:5+4*sin(12*g.clock));
    local(()=>{
      c.translate(edge,m.y);
      c.beginPath();c.moveTo(0,0);c.lineTo(-35,-31);c.lineTo(-141,-31);
      c.lineTo(-154,31);c.lineTo(-35,31);c.closePath();
      c.lineWidth=8;c.strokeStyle=navy;c.stroke();c.fillStyle=yellow;c.fill();
      text(tr('先打','FIRST'),-86,0,32,navy,'center',0,101);
    });
  }
  function prompt(g,first){
    if(g.phase==='win')return tr('超频博士 · 击破！','OVERCLOCK DOWN!');
    if(g.phase==='lose')return tr('奖杯被夺走了','CUP STOLEN');
    if(g.phase==='break')return [tr('三爪解除 · 维修机来袭','CLAWS DOWN · STOP REPAIRS'),tr('拦截结束 · 准备跟枪','GET READY TO TRACK'),tr('重炮满能 · 瞄准磁锁','CANNON READY · HIT THE LOCKS')][g.wave-1];
    if(!g.started)return tr('首枪命中开始 · 击破三爪','FIRST HIT STARTS THE CLOCK');
    if(g.wave===2&&first){
      if(first.kind==='seal')return tr('先破腕锁，再拦维修机','WRIST FIRST · THEN DRONES');
      if(first.kind==='finger')return tr('补打修好的机械指','BREAK THE REPAIRED CLAW');
      return first.life>.62?tr('先打快靠近的维修机！','STOP THE CLOSEST DRONE!'):
        tr('打掉维修机，别让它修好机械指','INTERCEPT THE REPAIR DRONE');
    }
    if(g.until>g.clock)return g.notice;
    if(g.wave===1)return tr('连点剩余金环，直到爪断','KEEP TAPPING UNTIL THEY BREAK');
    if(g.wave===2)return tr('注意下一架维修机','WATCH FOR THE NEXT DRONE');
    if(g.wave===3)return tr('按住追踪亮线 · 避开红叉','HOLD ON THE CABLE · AVOID X');
    if(g.exposed<0)return tr('击碎磁锁 · 解放重炮','BREAK THE MAGNETIC LOCKS');
    return Duel.open(g)?tr('点击胸口 · 破空一击！','TAP CORE · FIRE THE NOVA!'):
      g.charge<1?tr('正在回充 · 等待金环','RECHARGING · WAIT FOR GOLD'):tr('红盾停火 · 金环开炮','WAIT FOR GOLD TO FIRE');
  }
  function stageHeader(g,replay){
    const {wave,phase}=g;
    const labels=[tr('破甲','BREAK'),tr('截击','INTERCEPT'),tr('失控','OVERDRIVE'),tr('决胜','CLUTCH')];
    const left=g.locks.reduce((n,a)=>n+(a>0),0);
    const progress=[g.broken.length+' / 3',tr('拦截 ','KOs ')+g.stopped+' / '+(g.runback?3:Duel.sorties),
      Math.floor(g.charge*100)+'%',g.exposed<0?tr('磁锁 ','LOCKS ')+left:tr('重炮 ','NOVA ')+Math.round(g.charge*100)+'%'];
    c.drawImage(art.brand,12,2,237,83);
    plate(250,17,515,65,'#1f65d9');plate(240,10,520,65,navy);
    text(g.runback?tr('9 秒返场','RUNBACK'):'0'+wave+'  '+labels[wave-1],417,43,37,white,'center',0,286);
    text(progress[wave-1],650,43,33,yellow,'center',0,153);
    const low=g.danger>.68;
    if(g.runback){
      const fraction=Motion.clamp(1-(g.time??g.clock)/9);
      const urgent=fraction<1/3;
      plate(763,12,558,65,urgent?'#c91439':yellow);
      plate(795,29,302,32,navy,8);
      if(fraction>0)plate(800,33,8+284*fraction,24,urgent?yellow:cyan,7);
      for(let k=1;k<9;k++)line(804+k*32,30,796+k*32,58,navy,4);
      text((9*fraction).toFixed(2)+' s',1195,43,46,urgent?white:navy,'center',0,187);
    }else{
      plate(763,12,558,65,navy);
      const color=low?scarlet:g.power>0?cyan:'#ff8b29';
      text(tr('夺杯','LIFT'),843,44,27,white,'center',0,95);
      plate(917,32,226,24,'#3f4978',7);
      if(g.danger>0)plate(917,32,7+219*g.danger,24,color,7);
      text(Math.round(g.danger*100)+'%',1210,43,33,low?yellow:white);
      text(g.shield?'◆':'◇',1274,43,28,g.shield?cyan:'#67759d');
    }
    if(spectator){
      plate(1334,10,265,64,replay?yellow:'#ed1e43');
      text(replay?tr('精彩回放','REPLAY'):'● LIVE',1465,42,34,replay?navy:white);
      if(g.shot?.points && g.clock-g.shot.at<1.01){
        const kind=g.shot.kind==='final'?'NOVA':g.shot.broken?'BREAK':g.shot.pulse?'DRAIN':g.shot.critical?'PERFECT':'HIT';
        plate(-28,106,325,94,navy);plate(-26,95,333,52,cyan);
        text(g.name,142,121,31,navy,'center',0,257,false);
        text(g.runback?kind:kind+'  +'+g.shot.points,138,173,30,white,'center',0,255);
      }
    }
    if(phase==='fight'){
      if(low){
        c.strokeStyle='#e6304bbe';c.lineWidth=16;c.strokeRect(0,0,1600,900);
      }
      const critical=!g.runback&&(g.wave===4||g.age>[0,13,16,15,17][g.wave]);
      if(g.wave===2||g.wave===3&&!g.runback||critical){
        plate(872,86,395,39,'#050d35ed',10);
        const extra=critical?tr('夺杯倒数 ','LIFT ETA ')+Duel.eta(g).toFixed(1)+' s':
          g.wave===2?tr('腕锁 ','WRIST ')+g.seals+(g.runback?'/1    ':'/3    ')+tr('修复 ','REPAIRS ')+g.repairs:tr('切断 ','CUTS ')+g.cycle+'/3';
        text(extra,1070,106,26,critical?yellow:cyan,'center',0,331);
      }
      if(g.power>0&&!g.runback){
        plate(1198,666,424,61,navy);plate(1215,675,410,45,cyan);
        text('SKY 9  /  '+tr('减速 ','SLOW ')+g.power.toFixed(1)+' s',1407,699,30,navy);
      }
      if(!g.started && g.rival){
        plate(358,613,879,93,'#1c72fa',30);plate(351,606,884,93,navy,30);
        text(g.name,572,652,40,white,'center',0,310,false);
        text('VS',800,646,54,yellow);
        text(g.rival.name,1026,635,35,cyan,'center',0,284,false);
        text(g.rival.score.toLocaleString('en-US'),1026,674,30,white);
      }else if(g.rival && g.diff>0 && g.clock-g.glory<1.08){
        plate(368,108,524,58,yellow);
        text(g.name,510,137,30,navy,'center',0,219,false);
        text(tr('反超！','TAKES THE LEAD'),744,137,30,navy,'center',0,232);
      }
    }else if(phase==='lose'&&g.age>.48){
      const title=tr('奖杯失守','CUP LOST');
      local(()=>{
        const k=easeIntro(g.age-.48);
        c.translate(998,289);c.rotate(-.07);c.scale(k,k);
        plate(-330,-102,677,91,navy,27);
        text(g.name,0,-59,53,cyan,'center',0,548,false);
        text(title,0,38,94,white,'center',15,740);
      });
    }
  }
  function easeIntro(t){return reduced?1:Motion.ease(t/.17);}
  function stinger(g){
    if(g.phase!=='break')return;
    const card=g.splits[g.wave-1], benchmark=g.rival?.splits?.[g.wave-1];
    const gap=card.score-(benchmark?.score||0);
    local(()=>{
      const k=min(1,g.age*8,(1.14-g.age)*7);
      c.translate(800,416);c.rotate(-.06);c.scale(k,k);
      plate(-418,-93,836,206,'#1565ea',47);plate(-430,-105,843,208,navy,49);
      const title=[tr('机械爪断裂','GRIP BROKEN'),tr('拦截 ','DENIED ')+g.stopped+' / '+Duel.sorties,tr('重炮蓄能完成','NOVA CHARGED')][g.wave-1];
      text(title,0,-36,69,yellow,'center',0,700);
      text(benchmark?tr('本段结束分差  ','CHECKPOINT  ')+(gap>=0?'+':'')+gap.toLocaleString('en-US'):
        '0'+g.wave+'  /  '+card.time.toFixed(1)+' s   ·   '+card.score.toLocaleString('en-US'),0,52,37,cyan,'center',0,655);
    });
  }
  return (g,cursor,replay=false)=>{
    if(g.finished&&g.raid?.final){
      raidShow.podium(g);return [];
    }
    const p=Duel.pose(g);
    const finale=g.phase==='win'&&!g.finished&&!g.raid;
    // The winged cup fills the frame after the wipe, hiding the entire stage.
    if(finale&&g.age>=1.52){
      encore.finish(g,p,replay);
      return [];
    }
    if(finale)encore.camera(g,p);
    if(reduced){p.jitterX=p.jitterY=0;p.zoom=1;}
    if(g.raid){
      theater.prepare(g,p);
      p.baton=g.finished;
    }
    const bolts=scene(p), marks=g.raid?field.build(g,bolts):Field.build(g,bolts);
    if(g.raid){
      raidShow.scars(g,p,bolts);theater.front(g,p,bolts);
      if(g.finished){
        c.setTransform(1,0,0,1,0,0);raidHUD.handoff(g);return [];
      }
    }
    if(!g.started || g.phase==='fight' && (g.wave===2||g.wave===3||g.exposed>=0)){
      c.fillStyle=!g.started?'#030c3658':'#070d353c';c.fillRect(0,0,1600,900);
    }
    gear(g,marks,bolts,p);
    if(g.raid){
      if(g.phase==='fight')Burst.draw(c,g,tr,reduced);
      field.hardware(g,marks,bolts);
    }
    const impact=g.shot && g.clock-g.shot.at<(g.won?1.25:.2) && !g.holding;
    const contact=g.locked && cursor?Field.select(marks,cursor):null;
    const tip=contact?[contact.x,contact.y]:cursor;
    const aim=impact?[g.shot.x,g.shot.y]:tip||(marks.length?[marks[0].x,marks[0].y]:bolts[0]);
    if(finale){
      c.save();
      c.translate(p.camX*(1-p.zoom)+p.jitterX,p.camY*(1-p.zoom)+p.jitterY);
      c.scale(p.zoom,p.zoom);
    }
    const muzzle=drawCannon(c,art,g,aim,reduced);
    drawImpact(c,g,muzzle,tip,cursor,reduced);
    if(finale){
      c.restore();
      encore.finish(g,p,replay);
      return marks;
    }
    if(g.raid&&g.phase==='win'&&!g.finished){
      if(g.raid.strike||g.raid.final)raidShow.finish(g,p);
      else {theater.finish(g,p,bolts);raidShow.finish(g,p);}
      if(replay){
        const x=g.age<4.14?175:800,y=g.age<4.14?60:604;
        plate(x-150,y-32,300,64,scarlet,17);
        text(tr('上轮回放','LAST RAID'),x,y,36,white,'center',0,240);
      }
      return [];
    }
    if(g.raid)field.support(g,bolts);
    if(g.phase==='signal')raidHUD.signal(g,marks);
    else for(const m of marks){
      if(!g.raid||!field.custom(g,m))marker(g,m);
    }
    if(g.raid&&g.phase==='fight')field.overlay(g,marks,bolts);
    if(!g.finished){
      const first=!g.raid&&g.wave===2?priority(marks):null;
      pointer(g,first);
      g.prompt=g.raid?raidHUD.hint(g):prompt(g,first);
      if(g.raid)raidHUD.draw(g,g.prompt);
      else if(g.phase!=='rewind')stageHeader(g,replay);
      stinger(g);
      if(!g.raid)Rival.draw(c,g,spectator);
    }
    if(cursor && (g.phase==='fight'||g.phase==='signal')){
      const [x,y]=cursor;
      arc(x,y,14,navy,7);arc(x,y,14,white,3);
      for(const n of [-1,1]){line(x+n*8,y,x+n*24,y,white,3);line(x,y+n*8,x,y+n*24,white,3);}
    }
    return marks;
  };
}
