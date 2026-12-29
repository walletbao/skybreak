'use strict';

// Durable only on the player station. The wall receives the same combat snapshots.
function createRaidStore(storage,now=Date.now){
  const key='skybreak.crowd.v7';
  const health=[0,99000,198000,396000];
  const cycles=pace=>pace===3?4:pace;
  const day=()=>new Date(now()).toDateString();
  let memory=!storage, cache, lease='', written=-1, lastBeat=0;
  let persisted,retry=false;
  function fresh(number=1,pace=1,history=[],full=false){
    const max=health[pace];
    return {day:day(),number,pace,nextPace:pace,full,nextFull:full,checkpoint:null,max,hp:max,startedAt:0,team:[],wings:[],
      role:1,stage:1,cycle:1,done:0,progress:0,storedCharge:0,parts:Array(10).fill(0),crew:{},
      strikes:0,history,owner:'',beat:0,partial:null};
  }
  function save(s){
    cache=s;
    // Retry a dropped player write only against the exact original snapshot.
    if(retry){
      try{
        memory=storage.getItem(key)!==persisted;
        retry=false;
      }catch{return s;}
    }
    if(!memory){
      try{
        const raw=JSON.stringify(s);
        storage.setItem(key,raw);persisted=raw;
      }catch{memory=true;retry=!!lease&&persisted!==undefined;}
    }
    return s;
  }
  function load(){
    if(!memory){
      try{persisted=storage.getItem(key);cache=JSON.parse(persisted);}
      catch{memory=true;}
    }
    const today=day();
    if(!cache||!health[cache.pace]||
       !Array.isArray(cache.team)||!Array.isArray(cache.history)||!Array.isArray(cache.wings)){
      cache=fresh();
    }else if(cache.day!==today){
      // Midnight clears yesterday's board. Only a live shift may carry unfinished raids.
      if(cache.owner&&now()-cache.beat<=48000){
        cache.day=today;
        if(cache.parked)cache.parked.day=today;
        cache.history=[];
      }else cache=fresh();
    }
    if(cache.owner && now()-cache.beat>48000 && cache.owner!==lease){
      // Interrupted station: keep already earned damage, never grant a free cannon.
      abandon(cache);
    }
    return cache;
  }
  function abandon(s){
    if(s.partial){
      s.team.push(s.partial);
      s.hp-=s.partial.damage;
      s.progress=s.partial.progress;s.storedCharge=s.partial.charge;
      s.checkpoint=s.partial.checkpoint;
      delete s.partial.checkpoint;
    }
    s.partial=null;s.owner='';s.beat=0;
    save(s);
  }
  const elapsed=s=>s.startedAt?Math.max(0,Math.round((now()-s.startedAt)/1000)):0;
  function state(){
    const s=load();
    return {...s,elapsed:elapsed(s),memory,busy:!!s.owner};
  }
  function serial(s){
    return 1+s.history.reduce((n,row)=>Math.max(n,row.number),Math.max(s.number,s.parked?.number||0));
  }
  // One atomic localStorage write swaps both slots. History never lives in a slot.
  function swap(s,full){
    if(full===s.full)return s;
    const {history,parked,revision,...current}=s;
    const next=parked?{...parked,history}:fresh(s.team.length?serial(s):s.number,s.nextPace,history,full);
    if(next.startedAt)next.startedAt+=Math.max(0,now()-next.parkedAt);
    delete next.parkedAt;
    if(s.team.length)next.parked={...current,nextFull:s.full,parkedAt:now()};
    next.revision=revision;
    return next;
  }
  function restart(s){
    const next=fresh(serial(s),s.nextPace,s.history,s.full);
    next.parked=s.parked;
    next.revision=s.revision;
    return swap(next,s.nextFull);
  }
  function manage(action,pace){
    const s=load();
    if(action==='select'&&(s.team.length||s.owner))return false;
    if(action==='pace'&&[1,2,3].includes(pace)){
      s.nextPace=pace;
      if(!s.team.length&&!s.owner){s.pace=pace;s.max=s.hp=health[pace];}
      save(s);
    }else if(action==='format'&&(s.team.length||s.owner)){
      s.nextFull=!!pace;save(s);
    }else{
      if(s.owner)return false;
      let next;
      if(['format','select','switch'].includes(action))next=swap(s,!!pace);
      else if(action==='reset')next=restart(s);
      else if(action==='clear')next=fresh(1,s.nextPace,[],s.full);
      else return false;
      if(next===s)return true;
      // Only explicit desk actions may dismiss a handoff, never a live hit or victory.
      next.revision=(s.revision||0)+1;
      save(next);
    }
    return true;
  }
  function begin(g,token){
    const s=load();
    if(s.owner)return false;
    lease=token;s.owner=lease;s.beat=lastBeat=now();written=-1;
    save(s);
    const level=s.hp/s.max;
    const next=s.team.length+1;
    const previous=s.team.at(-1);
    const wing=s.wings.length;
    const lastJob=s.done+1===cycles(s.pace)*9;
    g.raid={number:s.number,max:s.max,startHp:s.hp,hp:s.hp,damage:0,personal:0,bonus:0,
      turn:next,elapsed:elapsed(s),previous:previous?.name||'',wings:s.wings,team:[],
      strike:false,final:false,canStrike:wing>=8&&(s.done+1)%9===0,assault:lastJob,assist:false,early:false,
      role:s.role,stage:s.stage,progress:s.progress,storedCharge:s.storedCharge,
      full:s.full,...s.checkpoint,
      cycle:s.cycle,pace:s.pace,parts:s.parts.slice(),crew:{...s.crew},
      signal:Math.floor(Math.random()*3),shot:null,breaks:0,
      tier:level<=.1?4:level<=.25?3:level<=.5?2:level<=.75?1:0};
    Relay.init(g);
    g.raid.baseReturns=g.raid.reflections;
    return true;
  }
  function contribution(g){
    const r=g.raid;
    return {name:g.name,damage:r.personal,combo:g.chain,breaks:r.breaks,bots:g.stopped,
      role:r.role,grade:r.grade,style:r.style,
      saved:!!r.saved,returns:Math.max(0,r.reflections-(r.baseReturns||0)),
      durationMs:Math.max(0,Math.round(g.clock*1000)),
      helpers:r.supports.map(h=>h.name),
      progress:r.progress,charge:g.charge,links:r.links,shot:r.shot,won:g.won};
  }
  function update(g){
    const r=g.raid;
    if(!r||r.settled)return;
    if(g.shot?.hit&&g.shot.at!==r.lastHit){
      const {at,x,y,kind}=g.shot;
      r.lastHit=at;r.shot={x,y,kind};
    }
    const ending=g.won||g.phase==='lose';
    const score=Relay.score(g);
    if(score===written&&!ending&&now()-lastBeat<1800)return;
    const s=load();
    if(s.owner!==lease||!lease){r.detached=true;return;}
    if(g.started&&!s.startedAt)s.startedAt=now();
    const before=r.damage;
    // The last plate belongs to the final operator, not a previous wing.
    const remaining=cycles(s.pace)*9-s.done-1;
    const available=Math.max(0,r.startHp-(remaining?remaining*6200+3200:g.won?0:1));
    r.personal=Math.min(available,10200,score);
    r.strike=g.won && r.canStrike;
    r.bonus=r.strike?Math.min(36000,available-r.personal):0;
    r.damage=r.personal+r.bonus;
    r.hp=r.startHp-r.damage;
    if(g.shot&&r.damage!==before&&g.clock-g.shot.at<.15)g.shot.damage=r.damage-before;
    r.elapsed=elapsed(s);
    written=score;
    if(g.started){
      s.partial=contribution(g);
      if(!g.won)s.partial.checkpoint={claws:r.role===1?g.hp.slice():null,repaired:r.repaired,
        shields:r.shields,reflections:r.reflections,vents:r.vents.slice()};
    }
    s.beat=lastBeat=now();
    if(!ending){save(s);return;}
    r.settled=true;
    s.team.push(s.partial);
    if(g.won)s.wings.push(s.partial);
    r.goldStrike=r.strike&&s.wings.every(p=>p.grade===3);
    r.wings=s.wings;r.team=s.team;r.final=g.won&&r.hp===0;
    s.hp=r.hp;
    s.progress=r.progress;s.storedCharge=g.charge;
    s.checkpoint=s.partial.checkpoint;
    delete s.partial.checkpoint;
    if(g.won){
      s.crew[r.role]=s.partial;
      s.parts[r.role]++;
      s.done++;s.progress=0;s.storedCharge=0;s.checkpoint=null;
      r.segmentEnd=s.role%3===0&&s.cycle===cycles(s.pace);
      if(s.role%3!==0)s.role++;
      else if(s.cycle<cycles(s.pace)){s.cycle++;s.role-=2;}
      else if(s.stage<3){s.stage++;s.cycle=1;s.role++;}
      else if(!r.final)s.done--;
    }
    r.nextStrike=(s.done+1)%9===0;
    r.nextRole=s.role;r.nextStage=s.stage;r.nextCycle=s.cycle;r.nextProgress=s.progress;
    if(r.strike){s.wings=[];s.strikes++;}
    s.owner='';s.beat=0;s.partial=null;
    if(r.final){
      const mvp=Relay.mvp(s.team);
      const row={number:s.number,max:s.max,full:s.full,count:s.team.length,elapsed:r.elapsed,
        mvp:mvp.name,last:g.name,team:s.team,strikes:s.strikes};
      s.history.unshift(row);
      save(restart(s));
    }else save(s);
    lease='';
  }
  function release(g){
    if(!lease){
      if(retry)save(cache);
      return;
    }
    if(g?.raid&&g.started&&!g.raid.settled){
      written=-1;
      update(g);
    }
    const s=load();
    if(s.owner===lease)abandon(s);
    lease='';
  }
  return {key,state,begin,update,release,manage};
}
