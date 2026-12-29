'use strict';

// Storage and handoff contracts only. Synthetic results are not playtest footage.
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const read=file=>readFileSync(join(__dirname,'..',file+'.js'),'utf8');
const context=vm.createContext({Motion:require('../motion.js')});
for(const file of ['duel','relay','raid','ops'])vm.runInContext(read(file),context);
const {Duel,createRaidStore,boothStats}=vm.runInContext('({Duel,createRaidStore,boothStats})',context);
function desk(){
  let time=new Date(2026,11,20,11).getTime();
  const map=new Map([['skybreak.crowd.v6','legacy'],['skybreak.daily.v3','ranked']]);
  const open=()=>createRaidStore({getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)},()=>time);
  return {open,map,live:open(),staff:open(),wait:ms=>{time+=ms;}};
}
function enter(store,name){
  const g=Duel.create(name);
  assert.ok(store.begin(g,'turn-'+name));
  return g;
}
function finish(store,name,seconds=12,won=true,links=0){
  const g=enter(store,name);
  Object.assign(g,{clock:seconds,started:true,won,phase:won?'win':'lose'});
  Object.assign(g.raid,{progress:won?g.raid.goal:2,style:78,grade:won?2:0,links});
  store.update(g);return g;
}

test('a single switch parks both routes without copying history or touching older versions',()=>{
  const {staff,live,open,map}=desk();
  const flash=finish(live,'Anchor',11);
  assert.ok(staff.manage('switch',true));
  assert.equal(live.state().max,99000);
  assert.equal(live.state().role,1);
  assert.equal(live.state().team.length,0);
  assert.equal(live.state().parked.hp,flash.raid.hp);
  assert.ok(staff.manage('pace',2));
  const full=finish(live,'Kite',19,false);
  for(let i=0;i<18;i++){
    assert.ok(staff.manage('switch',!!(i%2)));
    const s=open().state();
    assert.equal(s.hp,s.full?full.raid.hp:flash.raid.hp);
    assert.equal(s.role,s.full?1:2);
    assert.equal(s.crew[1]?.name,s.full?undefined:'Anchor');
    assert.equal(s.max,s.full?198000:99000);
    assert.equal(s.progress,s.full?2:0);
    assert.equal(s.parked.history,undefined);
    assert.equal(s.parked.parked,undefined);
    assert.equal(s.parked.full,!s.full);
    assert.equal(s.team.length,1);
    assert.equal(boothStats(s).runs,2);
  }
  const g=enter(live,'Spark');
  assert.equal(g.raid.progress,2);
  assert.equal(g.raid.turn,2);
  assert.equal(g.raid.previous,'Kite');
  assert.equal(map.get('skybreak.crowd.v6'),'legacy');
  assert.equal(map.get('skybreak.daily.v3'),'ranked');
});

test('a busy slot cannot be swapped; an interrupted station is banked once',()=>{
  const {staff,live,wait}=desk();
  const g=enter(live,'Storm');
  g.started=true;g.raid.progress=3;live.update(g);
  for(const command of ['switch','reset','clear','select'])assert.equal(staff.manage(command,true),false);
  assert.ok(staff.manage('format',true));
  assert.equal(live.state().full,false);
  assert.equal(live.state().nextFull,true);
  wait(49000);
  assert.ok(staff.manage('switch',true));
  assert.equal(staff.state().parked.progress,3);
  live.release(g);
  assert.ok(staff.manage('switch',false));
  assert.equal(staff.state().team.length,1);
  assert.equal(staff.state().progress,3);
});

test('elapsed time excludes intervals in the other slot, even after reloads',()=>{
  const {staff,live,wait,open}=desk();
  finish(live,'Sky');
  wait(7000);
  staff.manage('switch',true);
  wait(230000);finish(live,'Fox');
  wait(19000);staff.manage('switch',false);
  wait(2000);
  assert.equal(open().state().elapsed,9);
  staff.manage('switch',true);
  assert.equal(live.state().elapsed,19);
  const revision=live.state().revision;
  staff.manage('switch',true);
  assert.equal(live.state().revision,revision);
});

test('completed and parked records keep independent timing, totals and next format',()=>{
  const {staff,live}=desk();
  const none=boothStats(staff.state());
  assert.equal(none.failed,null);
  assert.equal(none.mean,null);
  finish(live,'Kai',30,false);
  staff.manage('switch',true);
  finish(live,'Ace',6);
  staff.manage('format',false);
  for(let i=1;i<=8;i++)finish(live,'Pilot'+i,6,true,i===5?2:0);
  const s=live.state();
  assert.equal(s.full,false);
  assert.equal(s.progress,2);
  assert.equal(s.parked,undefined);
  assert.equal(s.history.length,1);
  assert.equal(s.history[0].full,true);
  const stats=boothStats(s);
  assert.equal(stats.runs,10);
  assert.equal(stats.failed,10);
  assert.equal(stats.mean,8.4);
  assert.equal(stats.early,2);
  assert.equal(stats.damage,s.max-s.hp+99000);
  staff.manage('switch',true);
  assert.equal(live.state().number,3);
  assert.equal(live.state().parked.number,1);
  staff.manage('reset');
  assert.equal(staff.state().parked.progress,2);
  assert.equal(staff.state().history.length,1);
  staff.manage('clear');
  assert.equal(staff.state().parked,undefined);
  assert.equal(staff.state().history.length,0);
});

test('switching or clearing while on a handoff returns the player to a real lobby only once',()=>{
  const callbacks={};
  const sandbox=vm.createContext({
    window:{addEventListener:(event,handler)=>{callbacks[event]=handler;}},
    setInterval:fn=>{callbacks.tick=fn;},location:{protocol:'file:'}
  });
  const ops=vm.runInContext(read('ops')+'\nBoothOps',sandbox);
  const {live,staff,map}=desk();
  let mode='result',resets=0;
  ops.init({staff:false,spectator:false,mode:()=>mode,campaign:()=>true,raids:live,activate(){resets++;mode='home';}});
  function change(fn){
    const oldValue=map.get(live.key);
    fn();callbacks.storage({key:live.key,oldValue,newValue:map.get(live.key)});
  }
  change(()=>finish(live,'Sky'));
  change(()=>staff.manage('pace',2));
  assert.equal(resets,0);
  change(()=>staff.manage('switch',true));
  assert.equal(resets,1);
  mode='playing';
  change(()=>staff.manage('switch',false));
  assert.equal(resets,1);
  mode='result';callbacks.tick();callbacks.tick();
  assert.equal(resets,2);
  change(()=>staff.manage('clear'));
  assert.equal(resets,3);
});
