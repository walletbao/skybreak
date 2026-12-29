'use strict';

// Score projections and export privacy only. These fixtures are not playthroughs.
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const load=(file,key,globals={})=>vm.runInNewContext(readFileSync(join(__dirname,'..',file),'utf8')+'\n'+key,
  {Motion:require('../motion.js'),...globals});
const Relay=load('relay.js','Relay');
const Burst=load('burst.js','Burst',{Relay});
const Honors=load('honors.js','Honors',{Relay,Burst});
const en=(_,s)=>s;
const zh=s=>s;
function raid(){
  return {number:2,max:99000,elapsed:201,full:true,
    team:Array.from({length:9},(_,i)=>({role:i+1,won:true,name:'pilot-'+i,
      style:95,grade:i<6?3:2,damage:8805,helpers:i?['pilot-'+(i-1)]:[],links:0}))};
}

test('honors identify the correct rescue wing after a retry, even with repeated names',()=>{
  const {team}=raid();
  team[4].returns=1;
  team[5].saved=true;
  team.splice(4,0,{...team[4],won:false,grade:0,returns:2});
  const credits=Honors.stories(team,en);
  assert.equal(credits[0].index,0);
  assert.equal(credits[1].label,'ARM BREAK');
  assert.equal(credits[2].label,'CUP SAVE');
  assert.equal(credits[2].index,5);
  assert.equal(credits[3].index,9);
  team[6].saved=false;
  assert.equal(Honors.stories(team,en)[2].index,4);
  assert.equal(Honors.feat(team[4],zh),'反弹导弹 ×2');
});
test('no invented rescue or reflect on older runs',()=>{
  const {team}=raid();
  assert.equal(Honors.stories(team,en)[2].label,'DEFLECTOR');
  team[5].links=2;
  assert.equal(Honors.stories(team,en)[2].label,'EARLY CODE ×2');
});
test('QR carries team statistics only; no nickname, link or picture',()=>{
  const r=raid();
  const expected='SKYBREAK / FULL #02\nCUP SAVED / 99K / 03:21\n9 RUNS / 6 GOLD / 8 ASSISTS';
  assert.equal(Honors.ticket(r),expected);
  r.team[0].name='PRIVATE';
  r.team[2].picture='data:image/png;never';
  assert.equal(Honors.ticket(r),expected);
  r.team=Array(1200).fill(r.team[0]);r.number=111111;r.elapsed=172800;
  assert.ok(Honors.ticket(r).length<=78);
  assert.match(Honors.ticket(r),/1200 RUNS/);
});
test('QR 4-L byte mode, fixed mask 0: independent reference modules match',()=>{
  // Reference generated locally by npm qrcode-terminal, not required at runtime.
  const expected='1fc44447f 104888841 17522225d 17499995d 17499995d 104777741 1fd55557f 1222200 1df1111c4 90bbbb98 56777743 18bdddd13 e7666675 14a666622 1c78888bf 326222e0 184911194 1f1fbbb98 18eb7774f 1ab9ddd11 1ad266674 4126662e 1760888bb 892222e9 13f1111f5 1bbbb14 1fd377553 1055ddd16 1756667f4 174a6676a 175088a6d 105e220ba 1fdd111ef';
  const actual=Honors.receipt('SKYBREAK').map(row=>parseInt(row.join(''),2).toString(16)).join(' ');
  assert.equal(actual,expected);
  assert.throws(()=>Honors.receipt('A'.repeat(79)),/Invalid/);
  assert.throws(()=>Honors.receipt('不应包含昵称'),/Invalid/);
});
test('posters cannot include any other run name or camera image',()=>{
  const r=raid();
  const labels=[],images=[];
  Honors.init({cover:'cover',brand:'brand'});
  const canvas={getContext:()=>new Proxy({
    drawImage:src=>images.push(src),
    fillText:value=>labels.push(String(value)),
    createLinearGradient:()=>({addColorStop(){}})
  },{get:(obj,key)=>obj[key]||(()=>{})})};
  for(const [pick,consent] of [[-1,false],[2,false],[2,true]]){
    labels.length=images.length=0;
    Honors.poster(canvas,r,en,pick,consent);
    assert.equal(canvas.width,1080);assert.equal(canvas.height,1350);
    assert.deepEqual(images,['cover','brand']);
    assert.deepEqual(labels.filter(s=>s.includes('pilot-')),consent?['pilot-2']:[]);
  }
  labels.length=0;
  r.team.unshift({...r.team[0],won:false,grade:0});
  Honors.poster(canvas,r,en,-1,false);
  assert.ok(!labels.includes('01')&&labels.includes('10'),'wing labels follow actual run numbers, not clear order');
});
test('a failed deflector leaves the next operator only new returns to claim',()=>{
  const create=load('raid.js','createRaidStore',{Relay});
  const Duel=load('duel.js','Duel');
  let data=null;
  const store=create({getItem:()=>data,setItem:(_,s)=>{data=s;}});
  function settle(id,won,returns){
    const g=Duel.create('P'+id);
    assert.ok(store.begin(g,'T'+id));
    g.started=true;g.won=won;g.phase=won?'win':'lose';
    g.raid.progress=won?g.raid.goal:2;
    g.raid.grade=won?2:0;g.raid.style=70;g.raid.reflections+=returns;
    store.update(g);
  }
  for(let i=1;i<=4;i++)settle(i,true,0);
  settle(5,false,1);
  settle(6,true,1);
  const {team}=store.state();
  assert.equal(team[4].role,5);assert.equal(team[5].role,5);
  assert.equal(team[4].returns,1);
  assert.equal(team[5].returns,1);
});
