'use strict';

// The grip, not a hidden level timer, drives the actual height of the stolen cup.
const Duel=(()=>{
  const {min,max,sin,cos,PI}=Math;
  const {ease,clamp}=Motion;
  const sorties=9;
  const en=(g,zh,english)=>g.en?english:zh;
  const grip=g=>3-g.broken.length;
  const hold=g=>g.wave===3 && g.phase==='fight';
  function route(){
    const now=new Date();
    let seed=now.getFullYear()*10000+(now.getMonth()+1)*100+now.getDate();
    const next=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const path=[];
    for(let i=0;i<sorties;i++){
      const lane=(i%3+Math.floor(next()*2)*3)%6;
      path.push({lane,claw:[2,3,1,3,1,2,1,2,3][i]});
    }
    return path;
  }
  function create(name,english=false){
    return {name,en:english,wave:1,phase:'fight',age:0,clock:0,started:false,won:false,finished:false,
      blocks:0,hp:[0,2,1,2],broken:[],danger:0,shield:1,rescue:-10,
      route:route(),launched:0,drones:[],stopped:0,repairs:0,repair:0,repairedAt:-5,repairThreat:0,
      seals:0,sealAt:-1,charge:0,holding:false,locked:false,jam:0,faults:0,
      locks:[],exposed:-1,coreReady:-1,shots:0,hits:0,combo:0,chain:0,crits:0,boosts:0,power:0,
      trace:[],splits:[],reactions:[],shot:null,score:0,openAt:0,notice:'',until:-1,
      launchLift:0,swivel:0,stolen:0,blastAt:-1,lockouts:{},prompt:'',cycle:0,glory:-10};
  }
  function announce(g,zh,english,duration=1.15){
    g.notice=en(g,zh,english);g.until=g.clock+duration;
  }
  function add(g,points){
    g.score+=points;
    g.trace.push([g.clock,g.score]);
    return points;
  }
  function pushBack(g,amount){
    if(!g.runback)g.danger=max(0,g.danger-amount);
  }
  function score(g,base,sound){
    g.chain=max(g.chain,++g.combo);
    const surge=g.combo%9===0;
    if(surge){
      g.power=2.4;g.boosts++;g.shot.surge=true;
      pushBack(g,.095);
      sound('surge');
    }
    return add(g,base+min(g.combo-1,12)*30+(surge?900:0));
  }
  function next(g,phase){
    g.phase=phase;g.age=0;g.holding=g.locked=false;g.jam=0;
  }
  function endWave(g,sound){
    if(g.runback && g.wave!==4){
      // Rescue the lost skill, then finish on the same manual cannon as a full run.
      g.wave=4;g.charge=1;g.exposed=g.clock;g.locks=[0,0,0,0];
      g.holding=g.locked=false;g.until=-1;
      sound('ready');
      return;
    }
    g.blocks++;
    const final=g.wave===4;
    const bonus=300+Math.round((1-g.danger)*600)+max(0,1000-Math.round(g.age*55));
    const points=add(g,bonus+(final?2300+1000*g.shield:0));
    if(g.shot && g.shot.hit && g.clock-g.shot.at<.15)g.shot.points+=points;
    g.splits.push({wave:g.wave,time:g.clock,score:g.score});
    if(final){
      g.time=g.clock;g.won=true;g.blastAt=g.clock;g.launchLift=g.danger;g.charge=0;
      next(g,'win');sound('nova');
    }else{
      next(g,'break');sound(g.wave===3?'ready':'guard');
    }
  }
  const overheat=[0,13,16,15,17];
  function pressure(g,ahead=0){
    const fingers=grip(g);
    // The magnet is an independent backup, not a free repair of broken fingers.
    const overload=g.age+ahead>=overheat[g.wave];
    const force=[0,.074*fingers,.058*fingers,.061+.018*fingers,.071+.023*fingers][g.wave];
    return (force+(overload?.17:0))*(g.power>ahead?.14:1);
  }
  // No further player action: expire the slow field and include the motor's final surge.
  function eta(g){
    let from=0,remaining=1-g.danger;
    const points=[g.power,overheat[g.wave]-g.age,60].sort((a,b)=>a-b);
    for(const to of points){
      if(to<=from)continue;
      const rate=pressure(g,from+.0001);
      if(rate>0 && rate*(to-from)>=remaining)return from+remaining/rate;
      remaining-=rate*(to-from);from=to;
    }
    return from;
  }
  function danger(g,dt,sound){
    g.danger=g.runback?clamp(g.clock/9):clamp(g.danger+dt*pressure(g));
    if(g.danger<1)return;
    if(g.shield){
      g.shield=0;g.danger=.47;g.combo=0;g.rescue=g.clock;
      announce(g,'护盾救场！','SHIELD SAVE!');sound('guard');
    }else{
      g.time=g.clock;g.stolen=g.wave;
      next(g,'lose');sound('defeat');
    }
  }
  function snap(g,id,sound){
    g.hp[id]=0;
    if(!g.broken.includes(id))g.broken.push(id);
    pushBack(g,.145);
    g.shot.kind='break';g.shot.broken=true;
    sound('snap');
  }
  function repair(g,d,sound){
    g.repairs++;g.combo=0;
    const index=g.broken.indexOf(d.claw);
    if(index>=0){
      g.broken.splice(index,1);g.hp[d.claw]=1;g.repair=d.claw;g.repairedAt=g.clock;
      announce(g,'机械指已修复！击退它','REPAIRED! HIT THE CLAW');
    }else{
      g.danger=min(1,g.danger+.16);
      announce(g,'敌方增压！','ENEMY POWER UP!');
    }
    sound('repair');
  }
  function intercept(g,dt,sound){
    const count=g.runback?3:sorties;
    if(g.launched<count && g.age>=g.launched*1.04 &&
       !g.drones.some(d=>d.lane%3===g.route[g.launched].lane%3)){
      const plan=g.route[g.launched];
      const claw=g.broken.includes(plan.claw)?plan.claw:g.broken[0]||plan.claw;
      g.drones.push({...plan,claw,life:0,at:g.clock,id:++g.launched});
      if(g.launched===1+g.seals*3)g.sealAt=max(g.sealAt,g.clock);
    }
    for(const d of g.drones){
      d.life+=dt*(g.power>0?.55:1)/2.65;
      if(d.life>=1)repair(g,d,sound);
    }
    g.drones=g.drones.filter(d=>d.life<1);
    g.repairThreat=0;
    for(const d of g.drones)g.repairThreat=max(g.repairThreat,d.life);
  }
  function sealsOpen(g){
    return g.seals<(g.runback?1:3) && g.launched>=1+g.seals*3 && g.clock>=g.sealAt;
  }
  function intermission(g,sound){
    if(g.age<1.14)return;
    g.wave++;
    next(g,'fight');g.openAt=g.clock;g.lockouts={};g.until=-1;
    if(g.wave===2)intercept(g,0,sound);
    if(g.wave===4){
      // Emergency motor engages the wrist, never regenerating an unrepaired talon.
      g.locks=[2,2,2,2];
      g.cycle=0;
    }
    sound('scan');
  }
  function fault(g,sound){
    g.combo=0;g.faults++;g.jam=.53;
    if(!g.runback)g.danger=min(1,g.danger+.063);
    if(g.wave===3)g.charge=max(0,g.charge-.07);
    else{g.charge=.7;g.cycle=0;}
    sound('fault');
    announce(g,g.wave===3?'碰到护区 · 连击中断':'打中护盾！重炮冷却',g.wave===3?'GUARD HIT · CHAIN LOST':'BLOCKED! RECHARGING');
  }
  function pulse(g,x,y,kind,id){
    g.shot={x,y,hit:kind!=='miss'&&kind!=='guard',at:g.clock,kind,joint:id,
      points:0,broken:false,critical:false,pulse:kind==='beam',surge:false};
    return g.shot;
  }
  function track(g,dt,touch,sound){
    const prior=g.locked;
    g.locked=g.holding && touch?.kind==='wire' && g.jam<=0;
    if(g.holding && touch?.kind==='guard' && g.jam<=0){
      pulse(g,touch.x,touch.y,'guard',-1);fault(g,sound);return;
    }
    if(!g.locked)return;
    if(!prior)sound('zap');
    const old=g.charge;
    g.charge=clamp(g.charge+dt*(g.power>0?1.25:1)/5.4);
    // Only new cable sections count. A deliberate fault cannot farm chain or points.
    if(Math.floor(g.charge*3)>g.cycle){
      g.cycle++;
      const shot=pulse(g,touch.x,touch.y,'beam',6);
      shot.points=score(g,870,sound);pushBack(g,.082);
      sound('clank');
    }else if(Math.floor(g.charge*12)>Math.floor(old*12))sound('zap');
    if(g.charge===1)endWave(g,sound);
  }
  function open(g){
    return g.exposed>=0 && g.charge>=1 && (g.clock-g.exposed)%2.45>=.83;
  }
  // Exclude the time that a shield, cooldown, or a broken joint prevented a shot.
  function tapStart(g,target){
    if(target.kind==='core'){
      const windowStart=g.clock-(g.clock-g.exposed)%2.45+.83;
      return max(g.coreReady,windowStart);
    }
    if(target.kind==='finger' && target.id===g.repair)return max(g.repairedAt,g.openAt);
    return max(g.openAt,target.at??0);
  }
  function shoot(g,touch,pos,sound){
    if(g.phase!=='fight'||g.holding||g.jam>0)return;
    if(hold(g) && touch?.kind!=='finger'){
      g.holding=true;
      if(touch?.kind==='wire')sound('charge');
      return;
    }
    if(!touch && g.shot && g.clock-g.shot.at<(g.shot.hit?.24:.14))return;
    if(!touch || touch.kind==='guard' || touch.kind==='core' && (g.wave!==4 || !open(g))){
      if(g.started){g.shots++;g.combo=0;}
      if(touch){pulse(g,...pos,'guard',-1);fault(g,sound);}
      else {pulse(g,...pos,'miss',-1);sound('miss');}
      return;
    }
    const first=!g.started;
    const reaction=Math.round(1000*max(0,g.clock-tapStart(g,touch)));
    if(first){g.started=true;g.clock=g.age=0;g.danger=.21;}
    else g.reactions.push(reaction);
    g.shots++;g.hits++;
    const {kind,id,x,y}=touch;
    const shot=pulse(g,x,y,kind==='drone'?'drone':'hit',kind==='finger'?id:kind==='seal'?0:4);
    shot.critical=!first && reaction<=455;
    if(shot.critical)g.crits++;
    shot.points=score(g,shot.critical?660:410,sound);
    g.openAt=g.clock;
    if(kind==='finger'){
      if(--g.hp[id]<=0)snap(g,id,sound);
      else{g.lockouts['f'+id]=g.clock+.2;pushBack(g,.04);}
      if(g.wave===1 && !grip(g))endWave(g,sound);
    }else if(kind==='drone'){
      g.stopped++;g.drones=g.drones.filter(d=>d.id!==id);
      shot.points+=add(g,190);sound('drone');return;
    }else if(kind==='seal'){
      g.seals++;g.sealAt=g.clock+.36;
      pushBack(g,.055);
      shot.kind='break';shot.broken=true;sound('break');
    }else if(kind==='lock'){
      g.locks[id]--;g.lockouts['l'+id]=g.clock+.22;
      pushBack(g,.026);
      if(!g.locks[id]){shot.broken=true;shot.kind='break';sound('break');}
      if(g.locks.every(v=>!v)){g.exposed=g.clock;sound('ready');}
    }else if(kind==='core'){
      shot.kind='final';shot.joint=4;shot.broken=true;
      endWave(g,sound);return;
    }
    if(!shot.broken)sound(shot.critical?'crit':'hit');
  }
  // A one-off, unranked rematch against the action the player just missed.
  function runback(loss){
    if(!loss?.finished || loss.phase!=='lose' || loss.runback)return null;
    const g=create(loss.name,loss.en);
    Object.assign(g,{runback:true,phase:'rewind',started:true,wave:loss.wave,
      shield:0,swivel:loss.swivel,route:loss.route,sourceWave:loss.wave});
    if(g.wave===1){
      g.hp=loss.hp.slice();g.broken=loss.broken.slice();
    }else{
      g.hp=[0,0,0,0];g.broken=[1,2,3];
      if(g.wave===3){
        g.charge=loss.charge;
        g.cycle=Math.floor(g.charge*3);
      }
      if(g.wave===4){
        g.locks=loss.locks.slice();g.charge=1;
        if(loss.exposed>=0)g.exposed=0;
      }
    }
    return g;
  }
  function update(g,dt,touch,sound){
    if(g.finished)return;
    if(g.phase==='rewind'){
      g.age+=dt;
      if(g.age>=.88){
        next(g,'fight');
        if(g.wave===2)intercept(g,0,sound);
        sound('scan');
      }
      return;
    }
    g.clock+=dt;
    if(g.runback && g.phase==='fight' && g.clock>=9-1e-8){
      g.clock=9;danger(g,0,sound);return;
    }
    if(!g.started)return;
    g.age+=dt;
    if(g.phase==='break'){intermission(g,sound);return;}
    if(g.phase==='win'||g.phase==='lose'){
      if(g.age>=(g.won?3.25:2.13))g.finished=true;
      return;
    }
    g.power=max(0,g.power-dt);g.jam=max(0,g.jam-dt);
    if(g.wave===2){
      intercept(g,dt,sound);
      const cleared=g.runback?g.seals===1 && g.launched===3 && !grip(g):
        g.seals===3 && g.launched===sorties;
      if(cleared && !g.drones.length){
        g.repairThreat=0;danger(g,dt,sound);
        if(g.phase==='fight')endWave(g,sound);
        return;
      }
    }
    if(g.wave===3)track(g,dt,touch,sound);
    if(g.phase!=='fight')return;
    if(g.wave===4 && g.charge<1){
      g.charge=clamp(g.charge+dt*.17);
      if(g.charge===1)g.coreReady=g.clock;
    }
    danger(g,dt,sound);
    if(g.phase==='fight'){
      const speed=[0,.74,1.09,1.7,1.37][g.wave];
      g.swivel+=dt*speed;
    }
  }
  function pose(g){
    const {wave,age,phase,shot,clock}=g;
    const win=phase==='win',lose=phase==='lose',impact=win?age-.18:0;
    const hurt=shot?.hit && !shot.pulse && shot.kind!=='drone'?clock-shot.at:-1;
    const lift=win?g.launchLift:g.danger;
    const p=Motion.pose(win?16.34+max(0,age-.42):7.65+1.76*lift,win?-1:hurt);
    p.game=true;p.clock=clock;p.broken=g.broken;p.trident=true;p.hideDrone=!win;
    p.wristHot=wave===2 && sealsOpen(g);p.punch=hurt>=0?sin(PI*clamp(hurt/.32)):0;
    p.stagger=shot?.joint??-1;p.repair=g.repair;p.repairAge=clock-g.repairedAt;
    p.shatter=win?clamp(impact/1.12):0;
    p.helmet=win?p.helmet:lose?0:g.power>0?1:wave>=3?2:p.helmet;
    const swing=sin(g.swivel*1.47)*[0,17,33,112,57][wave];
    const travel=wave===3?47*sin(2.8*g.swivel):0;
    p.cupX=1209-35*lift+swing*.12;p.cupY=752-170*lift;
    p.wx=p.cupX+swing;p.wy=max(192,p.cupY-381+travel);
    p.lift=lift;p.zoom=1;p.camX=800;p.camY=450;
    p.jitterX*=.34;p.jitterY*=.34;
    p.pressure=clamp(.26+lift*.73);
    if(!win){
      p.extend=p.grab=p.flip=1;p.rage=wave>=3?.52:0;
      p.dx+=6*sin(clock*3);p.dy+=5*cos(clock*3);p.headR+=.06*sin(clock*3.1);
    }
    if(win){
      const fall=ease((age-.23)/.63);
      p.cupY+=170*lift*fall-34*sin(PI*ease((age-.86)/.47));
      p.cupX+=(1270-p.cupX)*fall;
    }else if(phase==='rewind'){
      const f=ease(age/.88);
      p.wx=p.cupX=759+(p.cupX-759)*f;
      p.cupY=644+(p.cupY-644)*f;p.wy=p.cupY-381;
      p.headR=-.22*(1-f);
    }else if(lose){
      const up=ease(age/1.27);p.wx=p.cupX=1174-415*up;
      p.wy=201+62*up;p.cupY=p.wy+381;p.headR=-.22+.12*sin(age*12);
    }
    return p;
  }
  return {create,runback,shoot,update,pose,pressure,eta,grip,hold,sealsOpen,open,sorties};
})();
