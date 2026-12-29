'use strict';

// Spectator protocol only. No game page, game state API or physical device is used.
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=readFileSync(path.join(__dirname,'../booth.js'),'utf8');

/**
 * @param {() => ({id:number,score:number,name:string}|null)} [leader]
 * @param {() => (number|null)} [cleared]
 */
function viewer(leader=()=>null,cleared=()=>null){
  const captures=[],events=[],elements=new Map(),bus={postMessage(){}};
  const el=id=>{
    if(!elements.has(id))elements.set(id,{hidden:true,classList:{remove(){}},removeAttribute(k){delete this[k];}});
    return elements.get(id);
  };
  let now=0;
  function BroadcastChannel(){return bus;}
  const create=vm.runInNewContext(source+'\ncreateBooth',{
    performance:{now:()=>now},window:{BroadcastChannel,addEventListener(){}},BroadcastChannel,
    document:{getElementById:el,createElement:()=>({})},location:{protocol:'http:'}
  });
  const booth=create({spectator:true,t:a=>a,leader,cleared,paint:g=>captures.push(g),receive:m=>events.push(m.mode)});
  const send=data=>bus.onmessage({data:{type:'display',id:'one',...data}});
  function play({won=true,highlight=false}={}){
    for(let i=0;i<180;i++){
      const clock=i/30;
      now=clock*1000;
      const shot=highlight && i===15?{at:clock,hit:true,broken:true}:null;
      send({mode:'playing',g:{phase:'fight',clock,shot,rescue:-10,glory:-10}});
    }
    now=6000;
    send({mode:'result',g:{won,clock:6.4}});
  }
  function at(ms){now=6000+ms;booth.tick(now);}
  return {el,play,send,at,captures,events};
}

test('a cleared raid replays only on the idle wall until a new player or staff takes over',()=>{
  let valid=1;
  const v=viewer(()=>null,()=>valid);
  const g={phase:'win',raid:{number:1,final:true},name:'Teal',age:8.5,blastAt:14,finished:true};
  v.send({mode:'result',g});
  v.at(0);
  v.send({mode:'home',id:'',previousId:'one'});
  v.el('lobby').hidden=false;
  v.at(7201);
  assert.equal(v.el('lobby').hidden,true);
  assert.equal(v.captures.at(-1).name,'Teal');
  assert.equal(v.captures.at(-1).finished,false);
  assert.equal(g.finished,true);
  valid=null;
  v.at(7700);
  assert.equal(v.el('lobby').hidden,false);
});

test('an earlier frame timestamp cannot underflow the reel; the finish is delivered',()=>{
  const v=viewer();
  v.play();
  for(const ms of [-1,0,1])v.at(ms);
  assert.equal(v.captures.length,3);
  assert.equal(v.captures[0],v.captures[2]);
  v.at(3601);
  assert.equal(v.events.at(-1),'result');
});

test('a clutch play is replayed even when the player loses; routine losses go straight to results',()=>{
  const v=viewer();
  v.play({won:false,highlight:true});
  v.at(210);
  assert.ok(v.captures[0].clock<1);
  v.at(1801);
  assert.equal(v.events.at(-1),'result');
  const other=viewer();
  other.play({won:false});
  assert.equal(other.events.at(-1),'result');
});

test('the next challenger preempts replay and a late approval cannot display an old photo',()=>{
  const v=viewer();
  v.play({highlight:true});
  v.at(10);
  v.send({id:'two',mode:'playing',g:{phase:'fight',clock:0}});
  v.send({id:'one',type:'photo',picture:'data:image/jpeg;base64,QQ=='});
  v.at(3650);
  assert.equal(v.events.at(-1),'playing');
  assert.equal(v.captures.length,1);
  assert.equal(v.el('spotlight').hidden,true);
});

test('a duplicate idle window cannot interrupt a match or its replay',()=>{
  const v=viewer();
  v.play({highlight:true});
  v.send({mode:'home',id:'',previousId:''});
  v.at(10);
  assert.equal(v.captures.length,1);
  v.send({mode:'home',id:'',previousId:'one'});
  v.at(320);
  assert.equal(v.captures.length,1);
  assert.equal(v.events.at(-1),'home');
});

test('a photo requires an explicit message, and can be revoked or expire',()=>{
  const v=viewer();
  v.play({won:false});
  const photo=v.el('spotlight');
  const approved={type:'photo',picture:'data:image/jpeg;base64,QQ=='};
  assert.equal(photo.hidden,true);
  v.send(approved);
  assert.equal(photo.hidden,false);
  v.send({type:'withdraw'});
  assert.equal(photo.hidden,true);
  v.send(approved);
  for(const ms of [1500,3000,4500,5999,6001]){
    v.send({mode:'result',g:{won:false}});
    v.at(ms);
    assert.equal(photo.hidden,ms>6000);
  }
  assert.ok(!photo.src);
});

function leaveChampion(v,runback=false){
  const win={phase:'win',name:'Blue',score:35500,won:true,runback};
  for(let i=0;i<84;i++){
    v.send({mode:'playing',g:{...win,clock:30+i/30,age:i/30}});
  }
  v.send({mode:'result',g:{...win,record:true,entryId:2}});
  v.at(0);
  v.send({mode:'home',id:'',previousId:'one'});
  v.el('lobby').hidden=false;
}
test('the idle wall features only a real benchmark and yields to a new challenger',()=>{
  const v=viewer(()=>({id:2,name:'Blue',score:35500}));
  leaveChampion(v);
  v.at(7199);
  assert.equal(v.el('lobby').hidden,false);
  v.send({mode:'home',id:'',previousId:''});
  v.at(7600);
  assert.equal(v.el('lobby').hidden,true);
  assert.equal(v.captures.at(-1).name,'Blue');
  v.at(12601);
  assert.equal(v.el('lobby').hidden,false);
  v.at(24100);
  assert.equal(v.el('lobby').hidden,true);
  const count=v.captures.length;
  v.send({id:'two',mode:'playing',g:{phase:'fight',clock:0}});
  v.at(24500);
  assert.equal(v.events.at(-1),'playing');
  assert.equal(v.captures.length,count);
});
test('withdrawn targets and unranked wins never loop as booth champions',()=>{
  for(const runback of [true,false]){
    let target={id:2,name:'Blue',score:35500};
    const v=viewer(()=>target);
    leaveChampion(v,runback);
    v.at(7300);
    assert.equal(v.el('lobby').hidden,!runback);
    target=null;
    v.at(7350);
    assert.equal(v.el('lobby').hidden,false);
  }
});
