'use strict';

// node --test tests/rules.cjs
// Deterministic rules, not player evidence. Commands represent decisions after
// collision detection. Never build a live field, inspect a canvas or steer a pointer.
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

function load(name,context={}){
  const file=path.join(__dirname,'..',name+'.js');
  const symbol=name[0].toUpperCase()+name.slice(1);
  return vm.runInNewContext(readFileSync(file,'utf8')+'\n'+symbol,context,{filename:file});
}
const Motion=require('../motion.js');
const Duel=load('duel',{Motion});
const Field=load('field',{Motion,Duel});
const silent=()=>{};
const contact=(kind,id)=>({kind,id,x:0,y:0});
const fire=(g,kind,id)=>Duel.shoot(g,kind?contact(kind,id):null,[0,0],silent);
const tick=(g,dt,action=null)=>Duel.update(g,dt,action,silent);

function until(g,condition,maxSeconds,action=null,dt=1/60){
  for(let n=0;n<Math.ceil(maxSeconds/dt);n++){
    if(condition())return;
    tick(g,dt,action);
  }
  assert.ok(condition(),'Exceeded '+maxSeconds+'s in wave '+g.wave+' ('+g.phase+')');
}
function pass(g,seconds,action){
  const end=g.clock+seconds;
  until(g,()=>g.clock>=end,seconds+.05,action);
}
function nextWave(g,wave){
  assert.equal(g.phase,'break');
  until(g,()=>g.phase==='fight',2);
  assert.equal(g.wave,wave);
}
function disarm(){
  const g=Duel.create('Fixture');
  for(const id of [2,1,3,1,3]){
    pass(g,.34);
    fire(g,'finger',id);
  }
  nextWave(g,2);
  return g;
}
function intercept(g,skip=0,dt=1/60){
  for(let f=0;f<15/dt && g.phase==='fight';f++){
    tick(g,dt);
    if(g.phase!=='fight')break;
    const drone=g.drones.find(d=>d.id!==skip);
    if(drone)fire(g,'drone',drone.id);
    else if(Duel.sealsOpen(g))fire(g,'seal',0);
  }
  nextWave(g,3);
}
function siphon(g,dt=1/60){
  fire(g,'wire');
  until(g,()=>g.phase!=='fight',7,contact('wire'),dt);
  assert.equal(g.charge,1);
  nextWave(g,4);
  assert.equal(g.charge,1);
  assert.equal(g.holding,false,'A held beam must not fire the cannon');
}
function expose(g){
  for(const id of [0,1,2,3,0,1,2,3]){
    assert.equal(Duel.open(g),false);
    pass(g,.29);
    fire(g,'lock',id);
  }
  assert.ok(g.exposed>=0);
  assert.equal(Duel.open(g),false);
}
function finish(g){
  until(g,()=>Duel.open(g),4);
  assert.equal(g.won,false,'The core must require an explicit shot');
  fire(g,'core',4);
  assert.equal(g.phase,'win');
  assert.equal(g.charge,0);
  assert.equal(g.shot.kind,'final');
  until(g,()=>g.finished,4);
  return g;
}

test('an idle start and warm-up miss cost no time, score or accuracy',()=>{
  const g=Duel.create('Idle');
  fire(g,null);
  pass(g,60);
  assert.equal(g.started,false);
  assert.equal(g.age,0);
  assert.equal(g.shots,0);
  assert.equal(g.danger,0);
  assert.equal(g.score,0);
  fire(g,'finger',2);
  assert.equal(g.clock,0);
  assert.equal(g.reactions.length,0);
  assert.equal(g.hits,1);
});

test('breaking a finger reduces pull; the same elapsed time can win or lose a save',()=>{
  const slow=Duel.create('Slow');
  fire(slow,'finger',2);
  const fast=structuredClone(slow);
  fire(fast,'finger',1);
  pass(fast,.31);
  const before=Duel.pressure(fast);
  fire(fast,'finger',1);
  assert.ok(Duel.pressure(fast)<before);
  assert.equal(Duel.grip(fast),1);
  until(slow,()=>!slow.shield,10);
  assert.equal(slow.phase,'fight');
  assert.ok(slow.danger<1);
  assert.equal(slow.combo,0);
  until(slow,()=>slow.phase==='lose',10);
  until(fast,()=>fast.clock>=slow.clock,10);
  assert.equal(fast.phase,'fight');
  assert.equal(fast.shield,1);
  assert.equal(slow.stolen,1);
  assert.equal(slow.danger,1);
  assert.equal(slow.won,false);
});

test('intercepting versus missing one repair changes real grip in Overdrive',()=>{
  const clear=disarm(), leak=structuredClone(clear);
  assert.equal(Duel.grip(clear),0);
  intercept(clear);
  intercept(leak,1);
  assert.equal(clear.stopped,Duel.sorties);
  assert.equal(clear.repairs,0);
  assert.equal(Duel.grip(clear),0);
  assert.equal(leak.repairs,1);
  assert.equal(leak.stopped,Duel.sorties-1);
  assert.equal(Duel.grip(leak),1);
  assert.ok(Duel.pressure(leak)>Duel.pressure(clear));
  fire(leak,'finger',leak.repair);
  assert.equal(Duel.grip(leak),0);
  assert.ok(leak.power>0,'Re-breaking this finger also triggers SKY 9');
  assert.ok(Duel.pressure(leak)<Duel.pressure(clear));
  pass(leak,2.5);
  assert.equal(Duel.pressure(leak),Duel.pressure(clear));
});

test('a last repair reaching the theft threshold cannot skip defeat on transition',()=>{
  // Counterfactual boundary fixture: every claw restored, one carrier remaining.
  const g=disarm();
  Object.assign(g,{hp:[0,1,1,1],broken:[],danger:.95,shield:0,seals:3,launched:Duel.sorties,
    drones:[{claw:2,id:Duel.sorties,life:.999}]});
  tick(g,.02);
  assert.equal(g.phase,'lose');
  assert.equal(g.blocks,1);
});

test('SKY 9 has a timed mechanical effect, not just a banner',()=>{
  const g=disarm();
  intercept(g);
  assert.equal(g.combo,17);
  const previous=g.boosts;
  fire(g,'wire');
  until(g,()=>g.boosts>previous,3,contact('wire'));
  assert.equal(g.combo,18);
  const suppressed=Duel.pressure(g);
  assert.ok(g.power>0);
  pass(g,2.5);
  assert.equal(g.power,0);
  assert.ok(Duel.pressure(g)>suppressed);
});

test('unlit air pauses charging; red guard penalizes without repeat farming',()=>{
  const g=disarm();
  intercept(g);
  fire(g,'wire');
  until(g,()=>g.cycle===1,3,contact('wire'));
  const {charge,score,combo}=g;
  pass(g,.2);
  assert.equal(g.charge,charge);
  assert.equal(g.combo,combo);
  tick(g,.02,contact('guard'));
  assert.equal(g.faults,1);
  assert.equal(g.combo,0);
  assert.ok(g.jam>0 && g.charge<charge);
  const drained=g.charge;
  pass(g,.25,contact('wire'));
  assert.equal(g.charge,drained);
  until(g,()=>g.charge>=charge,2,contact('wire'));
  assert.equal(g.score,score);
});

test('synthetic bent segment is hittable beyond its center; guards are separate',()=>{
  const cable={kind:'wire',x:0,y:0,r:15,span:[[0,0],[500,500],[500,1000]]};
  const guard={kind:'guard',x:200,y:500,r:50};
  const select=cursor=>Field.select([cable,guard],cursor)?.kind;
  assert.equal(select([250,245]),'wire');
  assert.equal(select([496,800]),'wire');
  assert.equal(select([200,510]),'guard');
  assert.equal(select([100,350]),undefined);
});

test('energy crosses waves, a shielded shot costs power, a timed shot consumes it',()=>{
  const g=disarm();
  intercept(g);siphon(g);expose(g);
  const stale=structuredClone(g);
  fire(stale,'core',4);
  assert.equal(stale.won,false,'A stale hit while the shield is closed cannot bypass the firing window');
  assert.equal(stale.blocks,3);
  fire(g,'guard',4);
  assert.equal(g.won,false);
  assert.equal(g.faults,1);
  assert.ok(g.charge<1 && g.jam>0);
  assert.equal(g.combo,0);
  pass(g,1);
  assert.equal(Duel.open(g),false);
  finish(g);
  assert.equal(g.splits.length,4);
  assert.equal(g.splits[3].score,g.score);
  assert.equal(g.splits[3].time,g.time);
  assert.equal(g.trace.at(-1)[1],g.score);
  assert.ok(g.clock>g.time,'Post-match animation must not count as playing time');
});

test('leaving the last core unshot eventually forfeits the cup',()=>{
  const g=disarm();
  intercept(g);siphon(g);expose(g);
  until(g,()=>Duel.open(g),2);
  until(g,()=>!Duel.open(g),3);
  until(g,()=>g.finished,30);
  assert.equal(g.won,false);
  assert.equal(g.stolen,4);
  assert.equal(g.danger,1);
});

test('leader requires a win; ties, trace, pin, reload and reset remain local',()=>{
  const cache=new Map();
  const localStorage={getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)};
  const board=load('scores',{localStorage});
  const loss=disarm();
  until(loss,()=>loss.finished,30);
  const lost=board.save({...loss,score:100000});
  assert.equal(lost.record,false);
  assert.equal(board.leader(),null);
  assert.equal(board.pin(0),null);
  const g=disarm();
  intercept(g);siphon(g);expose(g);finish(g);
  const {entry,rank}=board.save(g);
  assert.equal(rank,1);
  assert.equal(board.save(g).rank,2);
  assert.equal(board.compare(entry,{clock:entry.splits[0].time,score:entry.splits[0].score}),0);
  assert.equal(board.leader().id,entry.id);
  assert.equal(board.pin(0).id,entry.id);
  for(let i=1;i<=12;i++)board.save({...g,score:g.score+i});
  const reload=load('scores',{localStorage});
  assert.equal(reload.list().length,10);
  assert.equal(reload.leader().id,entry.id);
  reload.pin(null);
  assert.equal(reload.leader().score,g.score+12);
  reload.clear();
  assert.equal(reload.list().length,0);
  assert.equal(cache.size,0);
});

test('final shot reaction starts when the core can actually be hit',()=>{
  for(const [coreReady,elapsed] of [[0,160],[4.95,40]]){
    const g=Duel.create('pace');
    Object.assign(g,{started:true,wave:4,exposed:4,charge:1,clock:4.99,openAt:4,coreReady});
    fire(g,'core',4);
    assert.equal(g.reactions.at(-1),elapsed);
    assert.ok(g.shot.critical && g.won);
  }
});

function loseAndReturn(g){
  until(g,()=>g.finished,55);
  assert.equal(g.won,false);
  const rescue=Duel.runback(g);
  assert.equal(rescue.name,g.name);
  assert.equal(rescue.wave,g.wave);
  assert.equal(rescue.phase,'rewind');
  fire(rescue,'core',4);
  assert.equal(rescue.shots,0);
  until(rescue,()=>rescue.phase==='fight',1);
  assert.equal(rescue.clock,0);
  return rescue;
}

test('Break runback retains actual damage, rewinds before the clock and requires a shot',()=>{
  const g=Duel.create('Echo',true);
  fire(g,'finger',2);fire(g,'finger',1);
  const r=loseAndReturn(g);
  assert.deepEqual(r.hp,g.hp);
  assert.notEqual(r.hp,g.hp);
  for(const id of [1,3,3]){
    pass(r,.28);fire(r,'finger',id);
    assert.equal(r.danger,r.clock/9);
  }
  assert.equal(r.wave,4);
  assert.equal(r.won,false);
  finish(r);
  assert.ok(r.time<9);
  assert.equal(Duel.runback(r),null);
});

test('Intercept runback has one wrist and three drones; a leak must be broken again',()=>{
  const r=loseAndReturn(disarm());
  assert.ok(Duel.sealsOpen(r));
  fire(r,'seal',0);
  pass(r,1.2);fire(r,'drone',2);
  pass(r,1.2);fire(r,'drone',3);
  pass(r,.4);
  assert.equal(r.launched,3);
  assert.equal(r.repairs,1);
  assert.equal(r.wave,2);
  assert.equal(Duel.sealsOpen(r),false);
  fire(r,'finger',r.repair);
  tick(r,.016);
  assert.equal(r.wave,4);
  finish(r);
});

test('Overdrive runback keeps partial charge, needs contact and never auto-fires',()=>{
  const g=disarm();
  intercept(g);
  fire(g,'wire');pass(g,1.7,contact('wire'));
  const r=loseAndReturn(g);
  assert.ok(r.charge>.25&&r.charge<.5);
  assert.equal(r.charge,g.charge);
  pass(r,.7);
  assert.equal(r.charge,g.charge);
  fire(r,'wire');until(r,()=>r.wave===4,6,contact('wire'));
  assert.equal(r.holding,false);
  assert.equal(r.won,false);
  finish(r);
});

test('Clutch runback keeps remaining lock layers, or starts with a shielded core',()=>{
  for(const opened of [false,true]){
    const g=disarm();intercept(g);siphon(g);
    if(opened)expose(g);else fire(g,'lock',2);
    const r=loseAndReturn(g);
    assert.deepEqual(r.locks,g.locks);
    if(!opened){
      for(const id of [0,1,2,3,0,1,3]){pass(r,.32);fire(r,'lock',id);}
    }
    assert.equal(Duel.open(r),false);
    finish(r);
  }
});

test('Nine seconds is a hard limit, no second chance after a runback loss',()=>{
  const g=Duel.create('X');
  fire(g,'finger',2);
  const r=loseAndReturn(g);
  pass(r,8.9);tick(r,.21);
  assert.equal(r.time,9);
  assert.equal(r.phase,'lose');
  until(r,()=>r.finished,3);
  assert.equal(Duel.runback(r),null);
});

test('A comeback is never ranked and daily retry counts contain no names',()=>{
  const cache=new Map();
  const localStorage={getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)};
  const board=load('scores',{localStorage});
  const g=disarm();intercept(g);siphon(g);expose(g);
  const r=loseAndReturn(g);
  board.save(g);
  board.choose('taken');
  finish(r);
  const result=board.save(r);
  assert.equal(result.rank,null);
  assert.equal(board.leader(),null);
  assert.equal(board.list().length,1);
  board.save(g);board.choose('restart');
  const next=load('scores',{localStorage});
  assert.deepEqual({...next.counts()},{offers:2,taken:1,saved:1,restart:1});
  next.clear();
  assert.equal(next.counts().offers,0);
});

test('120 independent rule runs at varied frame intervals with and without repairs',()=>{
  for(let i=0;i<120;i++){
    const dt=1/[20,30,60,90,120][i%5];
    const g=disarm();
    assert.equal(g.splits.length,1);
    assert.equal(g.repairs,0);
    assert.equal(g.charge,0);
    assert.equal(g.shield,1);
    intercept(g,i%10,dt);
    assert.equal(g.repairs,i%10?1:0);
    siphon(g,dt);expose(g);finish(g);
    assert.equal(g.blocks,4);
    assert.equal(g.shots,g.hits);
    assert.ok(g.trace.every(([t,p],n)=>Number.isFinite(t+p)&&t<=g.time&&
      (!n || t>=g.trace[n-1][0] && p>g.trace[n-1][1])));
    const previous=JSON.stringify(g.splits);
    const other=Duel.create('New player');
    fire(other,'finger',2);
    assert.equal(JSON.stringify(g.splits),previous);
    assert.notEqual(other.trace,g.trace);
    assert.notEqual(other.broken,g.broken);
  }
});
