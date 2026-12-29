'use strict';

// Accelerated clock + storage tests only. Not gameplay, live audience counts or render FPS.
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const ctx=vm.createContext({Motion:require('../motion.js')});
for(const file of ['relay','duel','raid','ops']){
  vm.runInContext(readFileSync(join(__dirname,'..',file+'.js'),'utf8'),ctx);
}
const {createRaidStore,Duel,boothStats}=vm.runInContext('({createRaidStore,Duel,boothStats})',ctx);
function venue(hour=8){
  let now=new Date(2026,11,28,hour).getTime(),writes=0,peak=0;
  const data=new Map([['skybreak.daily.v3','solo'],['skybreak.crowd.v6','legacy']]);
  const storage={
    getItem:key=>data.get(key)||null,
    setItem(key,value){
      writes++;
      assert.equal(key,'skybreak.crowd.v7');
      data.set(key,value);
      peak=Math.max(peak,value.length*2);
    }
  };
  const open=()=>createRaidStore(storage,()=>now);
  return {advance:ms=>{now+=ms;},open,data,storage,record:()=>({writes,peak})};
}
function enter(station,name){
  const g=Duel.create(name);
  assert.ok(station.begin(g,'seat-'+name));
  g.started=true;
  return g;
}
function finish(station,g){
  Object.assign(g,{clock:12,won:true,phase:'win'});
  Object.assign(g.raid,{progress:g.raid.goal,style:80,grade:2});
  station.update(g);
  assert.ok(g.raid.settled);
}
function complete(station,name){finish(station,enter(station,name));}

test('accelerated shift keeps both formats, turn counts, wall recovery and staff totals intact',t=>{
  const room=venue(),desk=room.open();
  let seat=room.open();
  const runs=process.env.SKYBREAK_SOAK==='1'?1440:108;
  let interruptions=0;
  const byFormat=[0,0];
  for(let i=0;i<runs;i++){
    const lane=Math.floor(i/4)%2;
    if(i%4===0)assert.ok(desk.manage('switch',!!lane));
    const g=enter(seat,'Pilot '+String(i).padStart(4,'0'));
    assert.equal(g.raid.full,!!lane);
    assert.equal(g.raid.role,1+byFormat[lane]%9);
    room.advance(2000);
    g.clock=2;g.raid.progress=1;
    seat.update(g);
    room.advance(10000);
    if(i%59===8){
      // Simulate an unplugged station. Staff must wait for the lease before resuming.
      assert.equal(desk.manage('switch',!lane),false);
      room.advance(49000);
      seat=room.open();
      const recovered=seat.state();
      assert.equal(recovered.busy,false);
      assert.equal(recovered.progress,1);
      assert.equal(recovered.team.at(-1).name,g.name);
      interruptions++;
      complete(seat,'Relief '+i);
    }else finish(seat,g);
    byFormat[lane]++;
    room.advance(8000);
    if(i%31===30)seat=room.open();
  }
  const state=room.open().state(),stats=boothStats(state);
  assert.equal(state.memory,false);
  assert.equal(stats.runs,runs+interruptions);
  assert.equal(state.history.length,byFormat.reduce((n,m)=>n+Math.floor(m/9),0));
  const serials=new Set(state.history.map(r=>r.number));
  assert.equal(serials.size,state.history.length);
  for(const entry of state.history){
    assert.equal(entry.team.filter(p=>p.won).length,9);
    assert.equal(entry.strikes,1);
  }
  assert.equal(room.data.get('skybreak.crowd.v6'),'legacy');
  assert.equal(room.data.get('skybreak.daily.v3'),'solo');
  t.diagnostic(JSON.stringify({runs,interruptions,cleared:state.history.length,...room.record()}));
});

test('a live midnight handoff keeps earned progress and both lanes without relisting yesterday’s results',()=>{
  const room=venue(23),seat=room.open(),desk=room.open();
  for(let i=0;i<9;i++)complete(seat,'Yesterday '+i);
  complete(seat,'Flash');
  desk.manage('switch',true);
  complete(seat,'Full');
  room.advance(3598000);
  const g=enter(seat,'Midnight');
  g.raid.progress=1;seat.update(g);
  room.advance(4100);
  // An independent read from the staff page must not evict a live station.
  assert.equal(desk.state().busy,true);
  finish(seat,g);
  const s=room.open().state();
  assert.equal(s.history.length,0);
  assert.equal(s.full,true);
  assert.equal(s.team.at(-1).name,'Midnight');
  assert.equal(s.role,3);
  assert.equal(s.parked.team[0].name,'Flash');
  desk.manage('switch',false);
  assert.equal(room.open().state().role,2);
  room.advance(86400000);
  assert.equal(desk.state().team.length,0);
  assert.equal(desk.state().parked,undefined);
});

test('yesterday’s dead lease does not bring a previous guest back to the wall',()=>{
  const room=venue(23),seat=room.open();
  const g=enter(seat,'Yesterday');
  g.raid.progress=2;seat.update(g);
  room.advance(7200000);
  const fresh=room.open().state();
  assert.equal(fresh.busy,false);
  assert.equal(fresh.team.length,0);
  assert.equal(fresh.hp,fresh.max);
});

function failNextWrite(room){
  const persist=room.storage.setItem;
  room.storage.setItem=()=>{
    room.storage.setItem=persist;
    throw new Error('Simulated temporary storage refusal');
  };
}

test('a refused last write is recoverable on release when no other window has written',()=>{
  const room=venue(),seat=room.open();
  complete(seat,'First');
  const g=enter(seat,'Second');
  failNextWrite(room);
  finish(seat,g);
  assert.equal(seat.state().memory,true);
  assert.equal(seat.state().team.length,2);
  seat.release(g);
  const restored=room.open().state();
  assert.equal(restored.busy,false);
  assert.equal(restored.team.at(-1).name,'Second');
  assert.equal(restored.role,3);
});

test('no late retry can erase a different station’s newer checkpoint',()=>{
  const room=venue(),seat=room.open();
  complete(seat,'First');
  const g=enter(seat,'Interrupted');
  failNextWrite(room);
  finish(seat,g);
  room.advance(49000);
  const next=room.open();
  complete(next,'Recovery');
  const record=room.data.get(next.key);
  seat.release(g);
  assert.equal(room.data.get(next.key),record);
  assert.equal(room.open().state().team.at(-1).name,'Recovery');
});
