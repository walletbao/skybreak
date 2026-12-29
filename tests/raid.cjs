'use strict';

// Rules only: synthetic completed actions and storage failures, not a gameplay driver.
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const load=(file,key,globals={})=>vm.runInNewContext(readFileSync(join(__dirname,'..',file),'utf8')+'\n'+key,
  {Motion:require('../motion.js'),...globals});
const Relay=load('relay.js','Relay');
const create=load('raid.js','createRaidStore',{Relay});
const Duel=load('duel.js','Duel');
const silent=()=>{};
function desk(){
  let now=Date.parse('2026-10-10T12:00:00'),raw=null;
  const storage={getItem:()=>raw,setItem:(_,value)=>{raw=value;}};
  const open=()=>create(storage,()=>now);
  return {open,pass:ms=>{now+=ms;},live:open()};
}
function enter(store,name='Blue'){
  const game=Duel.create(name);
  assert.ok(store.begin(game,name));
  return game;
}
function run(store,name,won=true,partial=1,style=80){
  const g=enter(store,name);
  g.started=true;g.won=won;g.phase=won?'win':'lose';
  g.raid.progress=won?g.raid.goal:partial;
  g.raid.style=style;g.raid.grade=won?Relay.rank(style):0;
  store.update(g);
  return g;
}
// Unit fixtures submit semantic input events only. No arena, renderer or hit testing.
function tap(g,kind,id=0){
  Relay.shoot(g,{kind,id},[],silent);
}
function tick(g,steps,contact=null){
  for(let i=0;i<steps;i++)Relay.update(g,.1,contact,silent);
}
function checkpoint(role,op,full=false,style=80){
  const {live}=desk();
  live.manage('format',full);
  for(let i=1;i<role;i++)run(live,'P'+i,true,0,style);
  const g=enter(live),r=g.raid;
  while(r.progress<r.goal&&Relay.op(r)!==op)r.progress++;
  assert.equal(Relay.op(r),op);
  Relay.init(g);
  return g;
}
test('first play: wait freely, break all claws, parry the ward and earn a wing with the rush',()=>{
  const {live}=desk();
  const g=enter(live,'Kite'),r=g.raid;
  tick(g,54);
  assert.equal(g.started,false);
  assert.equal(g.danger,0);
  tap(g,'finger',2);tick(g,4);
  assert.ok(r.saboteur>0);
  Relay.shoot(g,{kind:'drone',side:true},[],silent);
  assert.equal(r.saboteur,0);
  assert.equal(r.progress,1);
  tap(g,'finger',2);tick(g,4);
  tap(g,'repair');tick(g,4);
  for(const id of [1,1]){tap(g,'finger',id);tick(g,4);}
  assert.equal(Relay.op(r),'ward');
  tick(g,10);tap(g,'counter');tick(g,4);
  for(const id of [3,3]){tap(g,'finger',id);tick(g,4);}
  assert.equal(Relay.op(r),'rush');
  assert.equal(r.burst,true);
  assert.equal(g.broken.length,3);
  assert.equal(r.faults,0);
  tap(g,'rush');tick(g,4);tap(g,'rush');tick(g,4);
  assert.equal(g.won,false);
  tap(g,'crush');live.update(g);
  assert.equal(g.won,true);
  assert.equal(r.special,true);
  assert.equal(r.grade,3);
  const s=live.state();
  assert.equal(s.wings[0].grade,3);
  assert.equal(s.crew[1].name,'Kite');
  assert.equal(s.role,2);
  const audio=[];
  const frame=()=>Relay.update(g,.1,null,key=>audio.push(key));
  for(let i=0;i<6;i++)frame();
  assert.equal(audio.length,0);
  for(let i=0;i<15;i++)frame();
  assert.deepEqual(audio,['goldWing']);
});
test('abandoned warmup is free, failed claws stay broken on the next shift',()=>{
  const {live,open}=desk();
  live.release(enter(live));
  assert.equal(live.state().team.length,0);
  const loss=enter(live,'May');
  for(const finger of [3,3,0,1,1]){
    tap(loss,finger?'finger':'repair',finger);tick(loss,4);
  }
  loss.phase='lose';live.update(loss);
  const g=enter(open(),'June');
  assert.equal(g.raid.previous,'May');
  assert.equal(g.raid.startHp,99000-loss.raid.damage);
  assert.equal(g.raid.progress,5);
  assert.deepEqual(Array.from(g.hp),[0,0,2,0]);
  assert.deepEqual(Array.from(g.broken),[1,3]);
  assert.equal(g.raid.role,1);
  assert.equal(g.raid.wings.length,0);
  assert.equal(g.raid.crew[1],undefined);
});
test('a cutter can credit two different wings in one turn, including the cup save',()=>{
  const {live,open}=desk();
  for(let i=1;i<=6;i++)run(live,'P'+i);
  const g=enter(live,'Cutter');
  tap(g,'contact');tick(g,9);
  assert.equal(g.raid.assistTier,2);
  assert.equal(g.raid.supports[0].kind,'assist');
  assert.equal(Relay.op(g.raid),'wire');
  g.danger=.999;
  Relay.update(g,.1,null,silent);
  assert.equal(g.raid.supports[1].kind,'save');
  g.won=true;g.raid.progress=g.raid.goal;
  live.update(g);
  const p=open().state().team.at(-1);
  assert.deepEqual(Array.from(p.helpers),['P6','P5']);
});
test('a second tab cannot double-spend a turn; interrupted station recovers once',()=>{
  const {live,open,pass}=desk(),other=open(),g=enter(live);
  g.started=true;g.raid.progress=1;live.update(g);
  assert.equal(other.begin(Duel.create('Teal'),'new'),false);
  assert.equal(other.manage('reset'),false);
  assert.equal(other.manage('clear'),false);
  pass(49000);
  const h=enter(other,'Teal');
  assert.equal(h.raid.startHp,99000-Math.round(7000/g.raid.goal));
  g.raid.progress++;live.update(g);
  assert.equal(g.raid.detached,true);
  assert.equal(other.state().team.length,1);
});
test('a failed ninth banks damage but only the successful tenth earns wing nine',()=>{
  const {live,open}=desk();
  for(let i=1;i<=8;i++)run(live,'Wing'+i);
  const nine=run(live,'Ninth',false,2);
  assert.equal(nine.raid.wings.length,8);
  assert.equal(nine.raid.grade,0);
  assert.equal(nine.raid.strike,false);
  const next=open();
  const ten=run(next,'Tenth');
  assert.equal(ten.raid.final,true);
  assert.equal(ten.raid.wings.length,9);
  assert.equal(ten.raid.wings.at(-1).name,'Tenth');
  assert.equal(ten.raid.goldStrike,false);
  assert.equal(ten.raid.team.length,10);
  next.update(ten);
  const s=open().state();
  assert.equal(s.number,2);
  assert.equal(s.hp,99000);
  assert.equal(s.wings.length,0);
  assert.equal(s.history.length,1);
  const row=s.history[0];
  assert.equal(row.team.reduce((sum,p)=>sum+p.damage,0)+ten.raid.bonus,row.max);
  assert.equal(row.mvp,'Wing1');
  assert.equal(row.last,'Tenth');
  assert.equal(row.strikes,1);
});
for(const full of [false,true])for(const [pace,rounds] of [[1,9],[2,18],[3,36]]){
  test((full?'Full ':'Flash ')+rounds+' jobs clear on schedule with no resets between chapters',()=>{
    const {live}=desk();
    live.manage('select',full);
    live.manage('pace',pace);
    let total=0;
    for(let i=0;i<rounds;i++){
      const current=live.state();
      assert.equal(current.stage,1+Math.floor(i*3/rounds));
      assert.equal(current.role,3*(current.stage-1)+1+i%3);
      const g=run(live,'P'+i),r=g.raid;
      assert.equal(r.full,full);
      assert.equal(r.goal,Relay.goal(r.role,full));
      assert.equal(r.progress,r.goal);
      assert.equal(r.strike,(i+1)%9===0);
      assert.equal(r.final,i===rounds-1);
      assert.equal(r.assault,r.final);
      assert.equal(r.nextStrike,(i+2)%9===0);
      total+=r.damage;
      assert.equal(r.hp,current.max-total);
      if(r.strike&&!r.final)assert.equal(live.state().wings.length,0);
    }
    assert.equal(total,rounds*11000);
    assert.equal(live.state().history[0].strikes,rounds/9);
    assert.equal(live.state().history[0].full,full);
    assert.equal(live.state().full,full);
  });
}
test('only staff can queue a mode change; completed raids keep their own format',()=>{
  const {live}=desk();
  assert.equal(live.state().full,false);
  assert.ok(live.manage('select',true));
  run(live,'First');
  assert.equal(live.manage('select',false),false);
  assert.ok(live.manage('format',false));
  live.manage('pace',3);
  assert.equal(live.state().pace,1);
  assert.equal(live.state().full,true);
  assert.equal(live.state().nextFull,false);
  for(let i=1;i<=8;i++)run(live,'Others');
  assert.equal(live.state().max,396000);
  assert.equal(live.state().full,false);
  assert.equal(live.state().history[0].full,true);
  live.manage('reset');
  assert.equal(live.state().history.length,1);
  live.manage('clear');
  assert.equal(live.state().history.length,0);
});
test('leaving between storage beats preserves partial cable charge without a free win',()=>{
  const {open,live}=desk();
  run(live,'First');
  const g=enter(live);
  g.started=true;g.raid.progress=g.raid.goal-2;live.update(g);
  g.charge=.76;live.release(g);live.release(g);
  const resume=enter(open());
  assert.equal(resume.charge,.76);
  assert.equal(Relay.op(resume.raid),'tether');
  assert.equal(resume.raid.turn,3);
});
test('handoffs keep earned reflections and remaining armor without duplicating the launcher shield',()=>{
  const {live,open}=desk();
  for(let i=1;i<=4;i++)run(live,'P'+i);
  const g=enter(live);
  g.started=true;
  Object.assign(g.raid,{progress:g.raid.goal-1,reflections:1,shields:2});
  live.release(g);
  const replacement=open(),h=enter(replacement);
  assert.equal(Relay.op(h.raid),'gun');
  assert.equal(h.raid.reflections,1);
  assert.equal(h.raid.shields,2);
  tap(h,'gun');tick(h,4);
  assert.equal(h.won,false);
  h.phase='lose';replacement.update(h);
  const next=enter(open());
  assert.equal(next.raid.shields,1);
  assert.equal(next.raid.reflections,1);
  assert.equal(next.raid.wings.length,4);
});
test('reloading on the last beat requires another manual countdown and shot',()=>{
  const {live}=desk();
  for(let i=0;i<8;i++)run(live,'One');
  const g=enter(live);
  g.started=true;g.raid.progress=g.raid.goal-1;g.phase='countdown';live.release(g);
  const h=enter(live);
  Relay.shoot(h,{kind:'core'},[],silent);
  assert.equal(h.phase,'countdown');
  assert.equal(h.won,false);
  for(let i=0;i<31;i++)Relay.update(h,.1,null,silent);
  assert.equal(h.won,false);
  Relay.shoot(h,{kind:'core'},[],silent);live.update(h);
  assert.equal(h.raid.final,true);
});
test('crowd cue awards 900 on a timely call only; the player still drives the next stake',()=>{
  for(const [heard,age,id,early] of [[true,.5,1,true],[true,2,1,false],[false,.5,1,false],[true,.6,2,false]]){
    const {live}=desk();
    run(live,'Pin');
    const g=enter(live);
    tap(g,'pin');
    assert.equal(g.phase,'signal');
    g.age=age;
    Object.assign(g.raid,{heard,signal:1,sequence:[1]});
    live.update(g);
    const before=g.raid.damage;
    tap(g,'signal',id);
    live.update(g);
    assert.equal(g.raid.early,early);
    assert.equal(g.raid.damage-before,early?900:0);
    tick(g,7);
    if(id!==1){
      assert.equal(g.phase,'signal');
      assert.equal(g.raid.faults,1);
      tap(g,'signal',1);tick(g,7);
      assert.equal(g.raid.links,0);
    }
    assert.equal(Relay.op(g.raid),'stake');
  }
});
test('ignored crowd calls cost time and danger, not a free pass',()=>{
  const g=checkpoint(2,'pin');
  tap(g,'pin');tick(g,52);
  assert.equal(g.phase,'signal');
  assert.ok(g.danger>.08);
  assert.equal(g.raid.faults,1);
  assert.equal(g.raid.early,false);
  assert.equal(Relay.op(g.raid),'signal');
  tick(g,640);
  assert.equal(g.phase,'lose');
});
test('a wrong digit resets the shield sequence and forfeits the speed bonus',()=>{
  const g=checkpoint(6,'plate',true), r=g.raid;
  tap(g,'plate');
  assert.equal(g.phase,'signal');
  assert.equal(r.sequence.length,2);
  Object.assign(r,{heard:true,signal:0,sequence:[0,2]});
  tick(g,3);tap(g,'signal',0);
  assert.equal(r.digit,1);
  tick(g,3);tap(g,'signal',1);
  assert.equal(r.digit,0);
  assert.equal(r.faults,1);
  tick(g,3);tap(g,'signal',0);
  tick(g,3);tap(g,'signal',2);
  tick(g,7);
  assert.equal(g.phase,'fight');
  assert.equal(r.links,0);
  assert.equal(r.special,false);
  assert.equal(Relay.op(r),'plate');
});
test('a clean code unlocks the specialty locally; the crowd bonus needs a wall and every digit early',()=>{
  for(const [heard,late,clean,special,links] of [
    [true,false,true,true,1],[true,true,true,false,0],
    [false,false,true,true,0],[false,false,false,false,0]
  ]){
    const g=checkpoint(6,'plate'),r=g.raid;
    tap(g,'plate');
    Object.assign(r,{heard,signal:1,sequence:[1,0]});
    if(!clean){tick(g,3);tap(g,'signal',2);}
    tick(g,3);tap(g,'signal',1);
    tick(g,late?30:3);tap(g,'signal',0);
    assert.equal(r.special,special);
    assert.equal(r.links,links);
  }
});
test('a prior hunter slows the missiles without taking a shot; late catches reflect',()=>{
  const speeds=[];
  for(const style of [40,78,100]){
    const g=checkpoint(5,'scan',false,style), r=g.raid;
    tap(g,'scan');tick(g,10);
    assert.equal(Relay.op(r),'salvo');
    assert.equal(r.supports.length,1);
    assert.equal(r.supports[0].name,'P4');
    assert.equal(r.assistTier,Relay.rank(style));
    assert.equal(g.stopped,0);
    speeds.push(r.fleet[0].life);
    tap(g,'rocket',0);
    assert.equal(r.reflections,0);
    assert.equal(r.special,false);
    assert.equal(r.fleet.length,1);
    r.fleet[0].life=.72;
    tap(g,'rocket',1);
    assert.equal(r.reflections,1);
    assert.equal(r.special,true);
    assert.equal(g.stopped,2);
    assert.equal(g.phase,'signal');
  }
  assert.ok(speeds[0]>speeds[1]&&speeds[1]>speeds[2]);
});
test('the deflector offers a short second chance once, never a free win',()=>{
  const h=checkpoint(6,'plate');
  h.started=true;h.danger=.999;
  tick(h,1);
  assert.equal(h.raid.saved,true);
  assert.equal(h.phase,'fight');
  assert.ok((1-h.danger)*h.raid.span<5);
  assert.equal(h.raid.progress,0);
  h.danger=.999;
  tick(h,1);
  assert.equal(h.phase,'lose');
});
test('gold strike requires all nine earned gold wings, not merely nine finishers',()=>{
  assert.deepEqual([0,64,65,89,90,100].map(Relay.rank),[1,1,2,2,3,3]);
  for(const teamGrade of [89,90]){
    const {live}=desk();
    run(live,'No finish',false,1,100);
    for(let i=1;i<=8;i++)run(live,'Gold'+i,true,0,100);
    const g=run(live,'Gunner',true,0,teamGrade);
    assert.equal(g.raid.strike,true);
    assert.equal(g.raid.goldStrike,teamGrade===90);
    assert.equal(g.raid.wings[0].name,'Gold1');
    assert.equal(g.raid.wings.length,9);
    assert.equal(g.raid.team.length,10);
    assert.equal(g.raid.team[0].grade,0);
  }
});
test('a counter can be stopped, or it adds pressure and throws off the shot',()=>{
  for(const stop of [true,false]){
    const g=checkpoint(3,'jam',true), r=g.raid;
    g.started=true;g.danger=.2;
    assert.ok(r.alert>0);
    if(stop)tap(g,'jam');else tick(g,Math.ceil((r.alertSpan+.01)*10));
    assert.equal(r.alert,0);
    assert.equal(r.faults,stop?0:1);
    assert.equal(r.shields,stop?0:1);
    assert.equal(g.danger<.2,stop);
    assert.equal(Relay.op(r),'vent');
  }
});
test('the full opener cannot strand a claw by missing two repair counters',()=>{
  const g=checkpoint(1,'finger',true);
  function strike(id){
    tap(g,id?'finger':Relay.op(g.raid),id);tick(g,4);
  }
  strike(1);strike(2);
  assert.equal(Relay.op(g.raid),'repair');
  tick(g,30);
  assert.equal(g.hp[1],2);
  strike(2);strike(0);strike(3);
  assert.equal(Relay.op(g.raid),'repair');
  tick(g,30);
  strike(1);strike(1);strike(0);strike(3);
  assert.equal(Relay.op(g.raid),'rush');
  assert.equal(g.broken.length,3);
  strike(0);
  assert.equal(g.raid.burst,true);
  assert.equal(g.won,false);
  strike(0);strike(0);
  assert.equal(Relay.op(g.raid),'crush');
  assert.equal(g.raid.shields,2); // the optional armor drone and a repair both got through
  tap(g,'crush');tick(g,4);
  assert.equal(g.won,false);
  tap(g,'crush');tick(g,4);
  assert.equal(g.won,false);
  tap(g,'crush');
  assert.equal(g.won,true);
  assert.equal(g.raid.special,false);
  assert.equal(g.raid.grade,Relay.rank(g.raid.style));
});
test('overheating blocks progress until release and cooling for both anchor and cutter',()=>{
  for(const [role,op] of [[2,'tether'],[7,'wire']]){
    const g=checkpoint(role,op);
    const contact={kind:'wire'};
    tap(g,'wire');tick(g,25,contact);
    assert.equal(g.raid.cooling,true);
    const old=g.charge;
    tick(g,10,contact);
    assert.ok(g.charge<old);
    assert.equal(g.raid.faults,1);
    assert.equal(g.raid.special,false);
    Relay.release(g,silent);tick(g,7);
    assert.equal(g.raid.cooling,false);
    const level=g.charge;
    tap(g,'wire');tick(g,4,contact);
    assert.ok(g.charge>level);
  }
});
test('a deliberate release near the redline earns control credit, unlike tapping or going past the limit',()=>{
  for(const [role,op] of [[2,'tether'],[7,'wire']]){
    const g=checkpoint(role,op),r=g.raid;
    tap(g,'wire');tick(g,2,{kind:'wire'});Relay.release(g,silent);
    assert.equal(r.special,false);
    tick(g,5);
    tap(g,'wire');tick(g,16,{kind:'wire'});
    assert.ok(r.heat>=.61&&r.heat<1);
    Relay.release(g,silent);
    assert.equal(r.special,true);
    assert.equal(r.faults,0);
  }
});
test('demolition chooses a quick shot against armor or a fully charged blast',()=>{
  for(const [steps,armor] of [[16,1],[28,0]]){
    const g=checkpoint(3,'load');
    g.raid.focusHits=2;
    tap(g,'wire');tick(g,steps,{kind:'wire'});
    Relay.release(g,silent);
    assert.equal(Relay.op(g.raid),'joint');
    assert.equal(g.raid.shields,armor);
    assert.equal(g.raid.special,armor===0);
    tick(g,4);tap(g,'joint');
    assert.equal(g.won,armor===0);
    if(armor){tick(g,4);tap(g,'joint');}
    assert.equal(g.won,true);
  }
  const g=checkpoint(3,'load');
  g.raid.focusHits=1;
  tap(g,'wire');tick(g,28,{kind:'wire'});
  assert.equal(g.raid.special,false);
});
test('a hunter must personally hit the leader within the grouping window to chain an airburst',()=>{
  for(const clocked of [.7,1.5]){
    const g=checkpoint(4,'flock'),r=g.raid;
    r.fleet=[{id:0,type:3},{id:1,type:0},{id:2,type:1}];
    r.clocked=clocked;
    tap(g,'drone',0);
    assert.equal(g.stopped,clocked<1?1:3);
    assert.equal(r.special,clocked>=1);
    assert.equal(Relay.op(r),clocked<1?'flock':'bay');
  }
});
test('a false core gives no progress, and scouting the real one still requires the final shot',()=>{
  const g=checkpoint(8,'hunt'),r=g.raid;
  r.real=2;
  tap(g,'wake');
  Relay.shoot(g,{kind:'echo',id:2,inert:true},[],silent);
  assert.equal(Relay.op(r),'hunt');
  assert.equal(r.faults,0);
  r.clocked=r.trackTime+.1;
  tap(g,'lens',0);
  assert.equal(r.faults,1);
  assert.equal(Relay.op(r),'hunt');
  tick(g,Math.ceil(r.trackTime*10)+2);
  tap(g,'lens',2);
  assert.equal(Relay.op(r),'eye');
  assert.equal(r.special,true);
  assert.equal(g.won,false);
  tick(g,4);tap(g,'eye');
  assert.equal(g.won,true);
});
test('waiting for the core hint or delaying the last shot forfeits the respective specialty',()=>{
  for(const late of [false,true]){
    const scout=checkpoint(8,'hunt'),sr=scout.raid;
    tap(scout,'wake');sr.real=0;sr.clocked=sr.trackTime+(late?2:.3);
    tap(scout,'echo',0);
    assert.equal(sr.special,!late);
    const gunner=checkpoint(9,'fire');
    tap(gunner,'wake');
    tick(gunner,late?41:35);
    assert.equal(gunner.won,false);
    tap(gunner,'core');
    assert.equal(gunner.won,true);
    assert.equal(gunner.raid.special,!late);
  }
});
test('without a specialty even a flawless performance cannot qualify for gold',()=>{
  const g=checkpoint(1,'crush'),r=g.raid;
  g.shots=g.hits=6;r.precision=6;
  tap(g,'crush');
  assert.equal(r.special,false);
  assert.equal(r.style,89);
  assert.equal(r.grade,2);
});
test('a win awards quality based on performance; the same successful shot can earn any tier',()=>{
  const damage=[];
  for(const [faults,grade] of [[0,3],[2,2],[7,1]]){
    const g=checkpoint(1,'crush'),r=g.raid;
    g.danger=.1;g.shots=g.hits=5;
    r.precision=4;r.faults=faults;r.special=true;
    assert.equal(r.grade,0);
    tap(g,'crush');
    assert.equal(g.won,true);
    assert.equal(r.grade,grade);
    damage.push(Relay.score(g));
  }
  assert.ok(damage[0]>damage[1]&&damage[1]>damage[2]);
});
test('every role has a distinct ultimate and a longer full route, without starting a timer at handoff',()=>{
  const names=new Set();
  for(let role=1;role<=9;role++){
    names.add(Relay.ultimate(role,(zh,en)=>en));
    assert.ok(Relay.goal(role,true)>Relay.goal(role,false));
    for(const full of [true,false]){
      const g=Duel.create('Crew');
      g.raid={role,full,progress:Relay.goal(role,full)-1,crew:{}};
      Relay.init(g);
      tick(g,60);
      assert.equal(g.danger,0);
      assert.equal(g.won,false);
      assert.equal(g.raid.burst,true);
    }
  }
  assert.equal(names.size,9);
});
test('MVP ties use style, combo and then first in the queue',()=>{
  const team=[{damage:10200,style:71,combo:15},{damage:10200,style:96,combo:6},
    {damage:10200,style:96,combo:9},{damage:10200,style:96,combo:9}];
  assert.equal(Relay.mvp(team),team[2]);
});
test('blocked storage degrades to memory, and a new local date clears daily records',()=>{
  const m=create({getItem:()=>{throw new Error('blocked');}});
  run(m,'Kite');
  assert.equal(m.state().memory,true);
  assert.equal(m.state().team.length,1);
  const {live,pass}=desk();
  run(live,'Ray');
  pass(86400000);
  assert.equal(live.state().team.length,0);
});
