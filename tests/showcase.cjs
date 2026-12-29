'use strict';

// Settlement fixtures only. No canvas, pointer input or automated play here.
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const context=vm.createContext({Motion:require('../motion.js')});
for(const name of ['duel','relay','raid','showcase']){
  vm.runInContext(readFileSync(join(__dirname,'..',name+'.js'),'utf8'),context);
}
const {Showcase,Relay}=vm.runInContext('({Showcase,Relay})',context);
const en=(_,text)=>text;
function settle(show,g,style=null){
  const r=g.raid;
  g.started=true;g.won=style!==null;g.phase=g.won?'win':'lose';
  r.style=style??0;r.grade=g.won?Relay.rank(style):0;
  r.progress=g.won?r.goal:1;
  show.sync(g);
  assert.equal(r.settled,true);
}

test('the demo opens unranked on turn five; no shots or clock pressure before contact',()=>{
  const demo=Showcase.demo();
  const g=demo.begin(5,true,0);
  for(let i=0;i<600;i++){
    Relay.update(g,.15,null,()=>{});
    demo.sync(g);
  }
  assert.equal(g.raid.turn,5);
  assert.equal(g.raid.wings.length,4);
  assert.equal(g.shots,0);
  assert.equal(g.started,false);
  assert.equal(g.raid.progress,0);
  assert.equal(g.danger,0);
  assert.throws(()=>demo.begin(9,true,0),/Missing relay/);
});

test('earned wing grades reach the next turn; no giveaway gold and no leaked runs',()=>{
  for(const style of [40,72,98]){
    const demo=Showcase.demo();
    const ace=demo.begin(5,true,0);
    settle(demo,ace,style);
    const dash=demo.begin(6,true,12);
    assert.equal(dash.raid.assistTier,Relay.rank(style));
    assert.equal(dash.raid.hp,ace.raid.hp);
    assert.equal(dash.raid.crew[5].style,style);
    assert.throws(()=>Showcase.demo().begin(6,true,0),/Missing relay/);
  }
});

test('failure cannot unlock the next act; retries keep only previous cleared legs',()=>{
  const demo=Showcase.demo();
  const ace=demo.begin(5,false,0);
  settle(demo,ace,80);
  const fail=demo.begin(6,false,14);
  settle(demo,fail);
  assert.throws(()=>demo.begin(9,false,25),/Missing relay/);
  const retry=demo.begin(6,false,25);
  assert.equal(retry.raid.turn,6);
  assert.equal(retry.raid.hp,ace.raid.hp);
  assert.equal(retry.raid.crew[5].grade,2);
  assert.equal(retry.raid.progress,0);
});

test('only four opening and two intervening pilots are seeded; ninth hit is never granted',()=>{
  for(const style of [0,100]){
    const demo=Showcase.demo();
    settle(demo,demo.begin(5,true,0),style);
    settle(demo,demo.begin(6,true,14),style);
    const shot=demo.begin(9,true,29);
    const r=shot.raid;
    assert.equal(r.wings.map(w=>w.name).join(','),'LUX,KAI,NOVA,JET,ACE,DASH,LEO,ECHO');
    assert.equal(r.crew[6].style,style);
    assert.equal(r.canStrike,true);
    assert.equal(r.final,false);
    assert.equal(r.hp+r.wings.reduce((n,w)=>n+w.damage,0),r.max);
    settle(demo,shot,style);
    assert.equal(r.final,true);
    assert.equal(r.team.length,9);
    assert.equal(r.hp,0);
  }
});

test('the audience readout follows the current code digit, including restarts',()=>{
  const demo=Showcase.demo();
  settle(demo,demo.begin(5,true,0),90);
  const g=demo.begin(6,true,13);
  g.phase='signal';
  Object.assign(g.raid,{code:true,sequence:[1,0,2],digit:1,badAt:-1});
  demo.sync(g);
  assert.equal(g.raid.heard,true);
  assert.equal(Showcase.cue(g,en)[1],'✓ › 1 › 3');
  g.raid.digit=0;
  assert.equal(Showcase.cue(g,en)[1],'2 › 1 › 3');
});
