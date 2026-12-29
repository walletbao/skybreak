'use strict';

// A raid runs through nine jobs, not nine replays of the solo duel.
const Relay=(()=>{
  const {min,max,round}=Math;
  const names=[
    ['破爪先锋','BREACHER'],['电磁锚手','ANCHOR'],['爆破重炮','DEMOLITION'],
    ['防空猎手','SKY HUNTER'],['反导专家','DEFLECTOR'],['护盾破译','CODEBREAKER'],
    ['能源切割','CUTTER'],['核心侦察','SCOUT'],['破空主炮','SKY GUNNER']
  ];
  const jobs=[
    ['点金环，避红盾，打断机械爪','Tap gold. Avoid red. Break the claw.'],
    ['打入电磁锚，按住拉紧，红色松开','Pin the wrist. Hold to pull, release on red.'],
    ['瞄准蓝边弱点，按住蓄能再开炮','Shoot cyan-rim plates, then hold to charge'],
    ['击落无人机，蓝圈亮时引爆领航机','Shoot drones. Blast the leader on cyan'],
    ['早点拦截，等到蓝圈再打能反弹','Tap early to block or wait for cyan to reflect'],
    ['听观众报点，击穿护盾','Use crowd calls to break the shield'],
    ['跟枪熔断，红色松开给武器降温','Trace the lines. Release on red.'],
    ['盯住金环，等残影停稳再开枪','Track the gold core. Fire when it stops'],
    ['校准重炮，倒计时后开火','Prime the cannon, fire after the count']
  ];
  const feats=[
    ['三爪断裂','GRIP BROKEN'],['机械腕锁死','WRIST PINNED'],['巨臂爆破','ARM BLAST'],
    ['发射舱摧毁','BAY DOWN'],['肩炮被反杀','GUN SILENCED'],['能量盾击穿','SHIELD DOWN'],
    ['动力熔断','POWER CUT'],['真核锁定','CORE FOUND'],['破空齐射','SALVO FIRED']
  ];
  const aids=[
    ['稳压穿刺','STABILIZER'],['电磁定身','STASIS'],['聚能围猎','GROUP UP'],
    ['空域减速','SLOW FIELD'],['信号延展','ECHO LINK'],['护区开窗','SAFE GAP'],
    ['残影减速','SLOW SCAN'],['瞄准校正','TARGET LOCK'],['破空支援','SKY FIRE']
  ];
  const specials=[
    ['断爪连击','TALON RUSH'],['极限拔河','DEAD ANCHOR'],['贯穿重炮','ARM BREAKER'],
    ['连锁空爆','CHAIN NOVA'],['导弹风暴','STORM RETURN'],['全场破盾','CROWD CRACK'],
    ['紧急熔断','HOT CUT'],['真核追踪','TRUE SIGHT'],['九翼齐射','NINE AS ONE']
  ];
  const lookup=table=>(i,t)=>t(...table[i-1]);
  // One row per job. Each operation is a checkpoint, never a frame counter.
  const routes=[
    ['finger finger repair finger finger ward finger finger rush rush crush',
     'finger finger repair finger ward finger repair finger ward finger rush rush rush crush'],
    ['pin signal stake stake ward tether clamp',
     'pin signal stake ward stake tether stake signal ward tether clamp'],
    ['vent vent vent jam vent load joint',
     'vent vent jam vent load vent vent ward vent jam load joint'],
    ['scan swarm ward swarm swarm flock bay',
     'scan swarm swarm ward swarm jam swarm swarm ward flock flock bay'],
    ['scan salvo signal salvo ward salvo storm gun',
     'scan salvo salvo signal ward salvo salvo signal ward salvo storm storm gun'],
    ['plate code plate plate ward code dome',
     'plate code plate ward plate code plate plate jam code dome'],
    ['contact wire fuse ward wire drive',
     'contact wire fuse jam wire fuse ward wire drive'],
    ['scan shuffle lens signal ward hunt eye',
     'scan shuffle lens signal shuffle jam lens signal ward hunt eye'],
    ['lock lock salvo signal charge fire',
     'lock lock ward lock salvo signal salvo wire signal charge fire']
  ].map(pair=>pair.map(row=>row.split(' ')));
  const plan=r=>routes[r.role-1][+!!r.full];
  const goal=(role,full=false)=>routes[role-1][+!!full].length;
  const op=r=>plan(r)[r.progress];
  const ordinal=r=>plan(r).slice(0,r.progress+1).filter(k=>k===op(r)).length;
  const held=r=>['wire','tether','load','charge'].includes(op(r));
  const flying=r=>['swarm','flock','storm','salvo'].includes(op(r));
  const counter=k=>['repair','ward','jam'].includes(k);
  const isScan=k=>k==='shuffle'||k==='hunt';
  const clamp=x=>max(0,min(1,x));
  const rand=n=>Math.floor(Math.random()*n);
  const skill=r=>clamp((r.precision+min(2,r.links)) / (r.full?5:3));
  const rank=score=>score>=90?3:score>=65?2:1;
  function rate(g){
    const r=g.raid;
    const time=clamp(1-g.danger);
    const accuracy=g.shots?g.hits/g.shots:1;
    r.style=round(max(0,min(100,30+28*accuracy+22*time+24*skill(r)-r.faults*8-(r.base?8:0))));
    if(!r.special)r.style=min(89,r.style);
    r.grade=g.won?rank(r.style):0;
  }
  function init(g){
    const r=g.raid;
    Object.assign(r,{goal:goal(r.role,r.full),base:r.progress,links:0,supports:[],
      readyAt:0,since:0,freeze:0,saved:false,impact:null,hurt:-10,
      grade:0,style:0,precision:0,faults:0,heat:0,cooling:false,shields:r.shields||0,
      focusHits:0,vented:0,vents:r.vents||[0,0,0],special:false,streak:0,
      alert:0,burst:false,burstAt:-10,chainUntil:0,clocked:0,reflections:r.reflections||0,
      assistTier:r.crew[r.role-1]?.grade||0,
      span:(r.full?[0,31,36,35,35,35,31,36,35,41]:[0,21,24,22,22,23,21,24,23,28])[r.role]});
    g.wave=[0,1,1,2,2,2,2,3,4,4][r.role];
    g.hp=r.claws?.slice()||[0,2,2,2];
    if(r.role===1)g.broken=[1,2,3].filter(j=>!g.hp[j]);
    else g.broken=[1,2,3];
    if(held(r))g.charge=r.storedCharge||0;
    r.relayCall=['signal','code'].includes(op(r));
    r.rearm=op(r)==='fire';
    prepare(g,()=>{});
  }
  function phase(g,type){
    g.phase=type;g.age=0;g.holding=g.locked=false;
  }
  function hit(g,p,kind,precise=false){
    const r=g.raid,live=kind!=='guard'&&kind!=='miss';
    g.shot={x:p.x,y:p.y,at:g.clock,kind,hit:live,joint:p.id??4,pulse:kind==='beam',
      broken:kind==='break',critical:precise};
    if(live){
      g.combo++;g.chain=max(g.combo,g.chain);
      if(precise)r.precision++;
    }else g.combo=0;
  }
  function hurt(g,sound,amount=.065){
    const r=g.raid;
    r.faults++;r.hurt=g.clock;g.combo=0;
    g.danger=clamp(g.danger+amount);
    sound('fault');
  }
  function aid(g,i,kind,sound){
    const r=g.raid,source=r.crew[i];
    if(!source)return;
    const event={name:source.name,role:i,grade:source.grade,kind,at:g.clock,x:g.shot?.x,y:g.shot?.y};
    r.supports.push(event);r.impact=event;
    sound(kind==='save'?'wingSave':'wingLink');
  }
  function ask(g,sound){
    const r=g.raid;
    r.code=op(r)==='code';
    const length=r.code?ordinal(r)+1:1;
    r.sequence=[];
    for(let i=0;i<length;i++){
      let digit=rand(3);
      if(digit===r.sequence.at(-1))digit=(digit+1+rand(2))%3;
      r.sequence.push(digit);
    }
    r.signal=r.sequence[0];r.digit=0;
    r.guess=null;r.answered=null;r.correct=false;r.linked=false;r.heard=undefined;
    r.callStart=0;r.badAt=-1;r.fast=true;r.cleanCode=true;
    r.reveal=r.code?1.8+.24*r.assistTier:1.8;
    phase(g,'signal');sound('raidCall');
  }
  function prepare(g,sound){
    const r=g.raid,k=op(r);
    r.alert=0;r.clocked=0;g.repairThreat=0;
    r.pulseAt=-1;r.offset=rand(3);
    if(k==='vent'){
      const active=[0,1,2].filter(i=>r.vents[i]<2);
      if(active.length)r.pulseAt=active[rand(active.length)];
    }
    if((k==='finger'||k==='vent')&&ordinal(r)===2 && (r.role===1||r.full)){
      r.saboteur=3.6;
    }
    if(counter(k)){
      r.alert=r.alertSpan=k==='ward'?2.65:k==='jam'?2.3:2.45;
      sound('counterCue');
    }
    if(isScan(k)){
      r.real=rand(3);r.turns=1+rand(3);r.spin=rand(2)?1:-1;
      r.trackTime=(k==='hunt'?3.6:2.8)+r.assistTier*.16;
    }
    if(flying(r)){
      r.count=(k==='salvo'&&!r.full)?2:3;
      r.fleet=Array.from({length:r.count},(_,i)=>({
        id:i,type:k==='swarm'?(i+r.offset)%3:k==='flock'?(i===r.offset?3:(i+r.offset)%3):4,
        life:0,speed:(1+(i*2+(k==='swarm'?r.offset:0))%3*.127)/(k==='storm'?3.65:k==='salvo'?4.1:4.75)
      }));
    }else r.fleet=[];
    if(!r.burst&&(k==='rush'||k==='storm'||k==='flock'||r.progress>=r.goal-2)){
      r.burst=true;r.burstAt=g.clock;
      if(g.started)sound('surge');
    }
  }
  function advance(g,sound){
    const r=g.raid;
    r.progress++;
    r.alert=0;r.cooling=false;r.heat=0;g.holding=g.locked=false;g.charge=0;
    if(r.saboteur&&op(r)!=='finger'&&op(r)!=='vent'&&op(r)!=='repair'){
      r.saboteur=0;
      r.shields++;
      sound('repair');
    }
    if(r.progress===r.goal){
      g.won=true;g.time=g.blastAt=g.clock;g.launchLift=g.danger;
      g.shot.kind='final';g.shot.broken=true;
      rate(g);phase(g,'win');return;
    }
    r.readyAt=g.clock+(r.role===1&&r.burst?.14:.32);
    r.since=r.readyAt;
    prepare(g,sound);
    const next=op(r);
    if(next==='gun')r.shields+=max(0,(r.full?3:2)-r.reflections);
    if(next==='signal'||next==='code')ask(g,sound);
    else if(next==='fire'){
      phase(g,'countdown');r.tick=3;sound('tick3');
    }
  }
  function answer(g,touch,sound){
    const r=g.raid;
    if(touch?.kind!=='signal'||r.guess!=null||g.age-r.callStart<.14)return;
    if(touch.id!==r.signal){
      r.badAt=g.age;r.fast=false;r.cleanCode=false;hurt(g,sound,.047);
      r.digit=0;r.signal=r.sequence[0];r.callStart=g.age;
      return;
    }
    r.fast=r.fast&&r.heard&&g.age-r.callStart<r.reveal;
    if(++r.digit<r.sequence.length){
      r.signal=r.sequence[r.digit];r.callStart=g.age;
      sound('zap');return;
    }
    r.correct=true;r.guess=touch.id;r.answered=g.age;
    r.linked=r.fast;
    if(r.linked){r.links++;r.early=true;}
    if(r.code&&(r.fast||!r.heard&&r.cleanCode))r.special=true;
    g.danger=max(0,g.danger-(r.linked?.08:.025));
    sound(r.linked?'raidLink':'ready');
  }
  function release(g,sound){
    const r=g.raid;
    if(g.phase!=='fight'||!g.holding)return;
    if((op(r)==='tether'||op(r)==='wire')&&r.heat>=.61&&r.heat<1&&g.locked){
      r.vented++;r.precision++;r.special=true;
      r.breath=g.clock;sound('clank');
    }
    if(op(r)==='load'&&g.charge>=.52){
      const clean=g.charge>=.84;
      hit(g,g.shot,'beam',clean);
      if(!clean)r.shields++;
      else if(r.focusHits>=2)r.special=true;
      sound(clean?'crit':'clank');advance(g,sound);
    }
    g.holding=g.locked=false;
  }
  function shoot(g,touch,pos,sound){
    const r=g.raid;
    if(g.phase==='signal'){answer(g,touch,sound);return;}
    if(g.phase!=='fight'||g.holding||g.clock<r.readyAt||g.jam>0)return;
    if(!touch||touch.kind==='guard'){
      if(!g.started)return;
      g.shots++;hit(g,{x:pos[0],y:pos[1]},touch?'guard':'miss');
      if(touch){g.jam=.28;hurt(g,sound,.04);}else sound('miss');
      return;
    }
    if(!g.started){
      g.started=true;g.clock=g.age=r.since=0;
      r.burstAt=r.burst?0:-10;
    }
    if(r.rearm){
      r.rearm=false;phase(g,'countdown');r.tick=3;sound('tick3');return;
    }
    if(r.relayCall){r.relayCall=false;ask(g,sound);return;}
    const k=op(r);
    if(held(r)){
      if(touch.kind==='wire'&&!r.cooling){
        g.holding=g.locked=true;sound('charge');
        if(k==='load')g.shot={...touch,kind:'beam',at:g.clock,hit:true};
      }
      return;
    }
    if(touch.kind==='wake'||touch.inert)return;
    if(isScan(k)&&touch.id!==r.real){
      g.shots++;hit(g,touch,'guard');hurt(g,sound,.074);
      g.jam=.42;r.clocked=.15;return;
    }
    g.shots++;g.hits++;
    let precise=g.clock-r.since<.82,kind='hit';
    if(touch.side){
      r.saboteur=0;g.stopped++;hit(g,touch,'drone',true);
      g.danger=max(0,g.danger-.032);sound('drone');return;
    }
    if(k==='finger'){
      const j=touch.id;
      if(!g.hp[j])return;
      if(r.repaired===j){r.repaired=0;g.hp[j]--;hit(g,touch,'hit');sound('snap');r.readyAt=g.clock+.22;return;}
      if(--g.hp[j]===0){kind='break';g.broken.push(j);r.breaks++;}
    }
    if(counter(k)){
      precise=r.alert>r.alertSpan*.32;
      g.danger=max(0,g.danger-.026);kind='break';
    }
    if(flying(r)){
      const enemy=r.fleet.find(e=>e.id===touch.id);
      if(!enemy)return;
      const volley=enemy.type===4;
      const linked=enemy.type===3 && gathered(r);
      precise=volley?enemy.life>=.58:linked||enemy.life<.45;
      if(volley&&precise){
        r.reflections++;r.reflectAt=g.clock;
        r.returnFrom=[touch.x,touch.y];
        if(r.role===5)r.special=true;
        g.danger=max(0,g.danger-.036);
      }
      if(linked&&r.fleet.length>1)r.special=true;
      if(linked){g.stopped+=r.fleet.length;r.fleet=[];r.linkFlash=g.clock;}
      else{r.fleet.splice(r.fleet.indexOf(enemy),1);g.stopped++;}
      g.repairThreat=0;
      hit(g,touch,'drone',precise);
      sound(linked?'airburst':volley&&precise?'parry':'drone');
      if(r.fleet.length)return;
      advance(g,sound);return;
    }
    if(isScan(k)){
      precise=r.clocked<r.trackTime+1.45;
      if(precise)r.special=true;
    }
    if(k==='vent'||k==='lock'||k==='plate'){
      r.breaks++;kind='break';
      if(k==='vent'){
        precise=touch.id===r.pulseAt;
        r.vents[touch.id]++;
        if(precise){r.freeze+=.65;r.focusHits++;}
      }
    }
    if(k==='rush'){
      precise=r.chainUntil>g.clock||!r.chainUntil;
      r.chainUntil=g.clock+1.05;
      if(precise){r.streak++;r.freeze+=.61;}else r.streak=1;
    }
    if(k==='crush'&&r.streak>=2&&!r.faults)r.special=true;
    if(k==='fire'){precise=r.clocked<.88;r.special=precise;}
    if(k==='gun'&&r.reflections)precise=true;
    hit(g,touch,kind,precise);
    sound(kind==='break'?'snap':precise?'crit':'hit');
    if(r.progress===r.goal-1&&r.shields>0){
      r.shields--;r.readyAt=g.clock+.33;sound('guard');return;
    }
    advance(g,sound);
  }
  function gathered(r){
    return r.clocked>1.12 && r.clocked<1.94+r.assistTier*.34;
  }
  const holdingTime=r=>({load:2.7,charge:r.full?3.6:3.1,wire:r.full?3.5:3.25,
    tether:r.full?4.35:5.55})[op(r)];
  function channel(g,dt,touch,sound){
    const r=g.raid,k=op(r),heat=k==='tether'||k==='wire'&&r.role===7;
    g.locked=g.holding&&touch?.kind==='wire'&&!r.cooling&&g.jam<=0;
    if(!g.locked){
      if(g.holding&&touch?.kind==='guard'&&!g.jam&&!r.cooling){
        g.charge=max(0,g.charge-.05);g.jam=.32;
        hit(g,touch,'guard');hurt(g,sound,.035);
      }
      if(!g.holding){
        r.heat=max(0,r.heat-dt*1.18);
        if(r.heat<.3)r.cooling=false;
        if(k==='tether'&&r.heat<.08)g.charge=max(0,g.charge-dt*.064);
      }else if(r.cooling&&!r.burned&&(r.coolTime+=dt)>.6){
        r.burned=true;hurt(g,sound,.06);g.charge=max(0,g.charge-.085);
      }
      return;
    }
    const prev=g.charge;
    const gain=k!=='tether'?1:r.heat<.25?.62:r.heat<.84?1.16:.53;
    g.charge=clamp(g.charge+gain*dt/holdingTime(r));
    if(Math.floor(g.charge*8)>Math.floor(prev*8))sound('zap');
    if(heat){
      r.heat=clamp(r.heat+dt*(k==='tether'?.52-r.assistTier*.039:.48));
      if(r.heat===1&&g.charge<1){
        r.cooling=true;r.coolTime=0;r.burned=false;g.locked=false;
        sound('cooling');return;
      }
    }
    if(g.charge===1){
      hit(g,touch,'beam',r.clocked<holdingTime(r)+2.3);
      if(k==='load'){r.freeze=2.1;g.power=2.1;if(r.focusHits>=2)r.special=true;}
      advance(g,sound);if(g.phase!=='countdown')sound('clank');
    }
  }
  function threat(g,sound){
    const r=g.raid,k=op(r);
    if(k==='repair'){
      const i=[1,2,3].find(j=>g.hp[j]===1);
      if(i&&!r.repaired){g.hp[i]++;r.repaired=i;}else r.shields++;
      sound('repair');
    }else if(k==='jam'){r.shields++;g.jam=.74;}
    else {g.jam=.45;r.freeze=0;}
    hurt(g,sound,k==='ward'?.16:.11);
    advance(g,sound);
  }
  function update(g,dt,touch,sound){
    if(g.finished)return;
    const r=g.raid,k=op(r);
    g.clock+=dt;
    if(!g.started)return;
    g.age+=dt;
    if(g.phase==='win'||g.phase==='lose'){
      if(g.won&&r.grade===3&&!r.goldChime&&g.age>=.7){
        r.goldChime=true;sound('goldWing');
      }
      const time=r.final?8.5:r.strike?4.7:r.segmentEnd?3.3:2.25;
      if(g.age>=(g.won?time:1.92))g.finished=true;
      return;
    }
    if(g.phase==='countdown'){
      for(let i=1;i<=8;i++){
        if(r.crew[i]&&!r.supports.some(s=>s.role===i)&&g.age>=i*.29){
          aid(g,i,'assist',sound);
          g.danger=max(0,g.danger-.009*r.crew[i].grade);
        }
      }
      const n=3-Math.floor(g.age);
      if(n!==r.tick){sound(n?'tick'+n:'ready');r.tick=n;}
      if(g.age>=3){phase(g,'fight');g.charge=1;r.since=g.clock;r.clocked=0;}
      return;
    }
    g.jam=max(0,g.jam-dt);g.power=max(0,g.power-dt);
    r.freeze=max(0,r.freeze-dt);
    g.danger=clamp(g.danger+dt*(g.phase==='signal'?.32:1)/r.span);
    if(g.danger>=1){
      if(!r.saved&&r.crew[5]){
        r.saved=true;
        g.danger=1-(2.4+.64*r.crew[5].grade)/r.span;
        r.faults++;aid(g,5,'save',sound);
      }else{
        g.stolen=g.wave;g.time=g.clock;r.alert=0;phase(g,'lose');sound('defeat');return;
      }
    }
    if(g.phase==='signal'){
      if(r.guess!==null&&g.age>=r.answered+.55){
        phase(g,'fight');advance(g,sound);
      }else if(r.guess===null&&g.age-r.callStart>4.8){
        r.fast=false;r.cleanCode=false;hurt(g,sound,.08);r.callStart=g.age;
      }
      return;
    }
    if(r.saboteur>0){
      r.saboteur=max(0,r.saboteur-dt);
      if(!r.saboteur){
        r.shields++;r.hurt=g.clock;
        sound('repair');
      }
    }
    if(!r.freeze)g.swivel+=dt*(1+.07*r.stage);
    if(g.clock<r.readyAt)return;
    r.clocked+=dt;
    if(!r.helped&&r.assistTier&&g.clock>.66&&r.role!==9){
      r.helped=true;
      aid(g,r.role-1,'assist',sound);
      if(r.role===3)g.power=r.freeze=2.2+r.assistTier*1.35;
    }
    if(r.role===9){
      // Earlier specialists also join the last pilot during their own move.
      // Timed flight: extend an opening, never award a hit.
      const next=[1,2,3,4,5,6,7,8].find(i=>r.crew[i]&&!r.supports.some(s=>s.role===i));
      if(next&&g.clock>.4&&(!r.impact||g.clock-r.impact.at>1.29)){
        aid(g,next,'assist',sound);g.power=r.freeze=.19*r.crew[next].grade;
      }
    }
    if(counter(k)){
      r.alert=max(0,r.alert-dt);
      if(!r.alert){threat(g,sound);return;}
    }
    if(flying(r)){
      const tier=r.role===9?r.crew[4]?.grade||0:r.assistTier;
      for(const e of r.fleet){
        const slow=e.type===4?1-.105*tier:1-.053*tier;
        e.life+=dt*e.speed*slow;
        if(e.life>=1){
          if(e.type===1)r.shields++;
          if(e.type===2)g.jam=.54;
          hurt(g,sound,e.type===0||e.type===4?.135:.08);
          e.life=0;
        }
      }
      g.repairThreat=max(0,...r.fleet.map(e=>e.life));
    }
    if(k==='fire'&&r.clocked>1.65+.36*r.assistTier){
      hurt(g,sound,.12);r.clocked=0;
      r.readyAt=g.clock+.76;sound('guard');
    }
    if(held(r))channel(g,dt,touch,sound);
    if(!g.won)rate(g);
  }
  function score(g){
    const r=g.raid,done=r.progress-r.base;
    const quality=g.won?round(r.style*19):0;
    return round((7000+quality)*done/r.goal)+900*r.links;
  }
  const mvp=team=>team.reduce((a,b)=>{
    const lead=b.damage-a.damage || b.style-a.style || b.combo-a.combo;
    return lead>0?b:a;
  });
  return {mvp,role:lookup(names),task:lookup(jobs),feat:lookup(feats),aid:lookup(aids),ultimate:lookup(specials),
    goal,op,ordinal,held,flying,gathered,isScan,counter,rank,init,shoot,release,update,score};
})();
