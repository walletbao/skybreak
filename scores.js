'use strict';

const Scores = (() => {
  const key='skybreak.daily.v3';
  let board, memoryOnly=false;

  function cleanName(value) {
    const name=String(value??'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim();
    return Array.from(name).slice(0,12).join('').trim()||'挑战者';
  }

  function persist() {
    if(memoryOnly)return;
    try {
      if(board.rows.length)localStorage.setItem(key,JSON.stringify(board));
      else localStorage.removeItem(key);
    } catch { memoryOnly=true; }
  }

  function today() {
    const day=new Date().toDateString();
    if(board?.day===day)return board;
    let raw;
    if(!memoryOnly){
      try { raw=localStorage.getItem(key); }
      catch { memoryOnly=true; }
    }
    if(raw){
      try {
        const saved=JSON.parse(raw);
        const valid=e=>Number.isInteger(e?.id)&&typeof e.name==='string'&&typeof e.won==='boolean'
          &&Number.isFinite(e.score)&&Number.isFinite(e.time)&&Array.isArray(e.trace)&&Array.isArray(e.splits);
        if(saved.day===day&&Number.isInteger(saved.next)&&saved.rows.length<=10&&saved.rows.every(valid)
          &&(!saved.fixed||(valid(saved.fixed)&&saved.fixed.won))){
          board=saved;
          return board;
        }
      } catch { /* Discard incomplete data, not the current run. */ }
    }
    board={day,rows:[],fixed:null,next:1};
    if(raw)persist();
    return board;
  }
  if(typeof window!=='undefined')window.addEventListener('storage',e=>{
    if(!memoryOnly&&(e.key===key||e.key===null))board=null;
  });

  const seconds=n=>Math.round(n*1000)/1000;
  // Aggregate button choices only. Never try to identify returning people by nickname.
  function counts(){
    const c=today().returns||{};
    const read=k=>Number.isSafeInteger(c[k])&&c[k]>=0?c[k]:0;
    return {offers:read('offers'),taken:read('taken'),saved:read('saved'),restart:read('restart')};
  }
  function choose(action){
    const c=counts();
    if(action==='saved'?c.saved>=c.taken:!['taken','restart'].includes(action)||c.taken+c.restart>=c.offers)return;
    c[action]++;board.returns=c;persist();
  }
  // A fast loss cannot dethrone someone who actually saved the cup.
  function byResult(a,b) {
    if(a.won!==b.won)return a.won?-1:1;
    if(!a.won&&a.blocks!==b.blocks)return b.blocks-a.blocks;
    return b.score-a.score;
  }

  function leader() {
    const b=today();
    return b.fixed||b.rows.find(row=>row.won)||null;
  }

  function save(g) {
    const {shots,hits,chain,blocks}=g;
    const clock=seconds(g.clock),score=Math.round(g.score);
    const time=seconds(g.time??g.clock);
    const splits=(g.splits||[]).map(split=>({
      wave:split.wave,score:Math.round(split.score),time:seconds(split.time)
    }));
    const times=(g.reactions||[]).filter(t=>Number.isFinite(t)&&t>=0);
    const reaction=times.length?Math.round(times.reduce((s,t)=>s+t,0)/times.length):null;
    const accuracy=shots?Math.round(hits*100/shots):0;
    if(g.runback){
      if(g.won)choose('saved');
      return {rank:null,record:false,entry:{accuracy,reaction}};
    }
    const b=today();
    const trace=[];
    // Keep score changes only, including rollbacks and any final bonus.
    for(const [stamp,points] of [...(g.trace||[]),[time,score]]){
      const t=seconds(stamp);
      if(!Number.isFinite(t)||t<0||t>time||!Number.isFinite(points))continue;
      if(trace.at(-1)?.[0]===t)trace.pop();
      if(points!==(trace.at(-1)?.[1]??0))trace.push([t,points]);
    }
    const entry={id:b.next++,name:cleanName(g.name),score,won:!!g.won,blocks,shots,hits,chain,accuracy,clock,time,reaction,trace,splits};
    let rank=null;
    if(Number.isFinite(score)&&score>0){
      // Earlier runs win ties. A pin belongs to a run, not to a name or rank.
      b.rows.push(entry);
      b.rows.sort(byResult);
      b.rows=b.rows.slice(0,10);
      rank=(b.rows.indexOf(entry)+1)||null;
      if(!entry.won){
        const c=counts();
        c.offers++;b.returns=c;
      }
      persist();
    }
    return {rank,record:rank===1&&entry.won,entry};
  }

  function pin(index) {
    const b=today();
    if(index===null)b.fixed=null;
    else if(Number.isInteger(index)&&b.rows[index]?.won)b.fixed=b.rows[index];
    else return b.fixed;
    persist();
    return b.fixed;
  }

  function clear() {
    const b=today();
    b.rows=[];
    b.fixed=null;
    delete b.returns;
    persist();
  }

  function compare(leader,g) {
    if(!leader)return 0;
    if(g.started===false)return 0;
    const t=seconds(g.clock);
    if(g.won||g.phase==='lose'||t>=leader.time)return g.score-leader.score;
    for(let i=leader.trace.length-1;i>=0;i--){
      const point=leader.trace[i];
      if(point?.[0]<=t)return g.score-point[1];
    }
    return g.score;
  }

  return {key,guest:()=>String(today().next).padStart(2,'0'),
    list:()=>today().rows.slice(),leader,
    pinned:()=>today().fixed,save,pin,clear,compare,cleanName,counts,choose};
})();

if(typeof module!=='undefined')module.exports=Scores;
