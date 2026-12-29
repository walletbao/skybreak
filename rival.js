'use strict';

// The live race uses equal elapsed time. The finish card compares equal checkpoints.
const Rival=(()=>{
  const el=id=>document.getElementById(id);
  const format=new Intl.NumberFormat('en-US',{maximumFractionDigits:0});
  const fmt=value=>format.format(value);
  const signed=value=>(value>0?'+':value<0?'−':'')+fmt(Math.abs(value));
  const ink='#050f36',blue='#1263ef',ice='#62f5ff',gold='#ffe123',white='#fff';
  let t,splits;

  function append(parent,tag,cls,label){
    const node=document.createElement(tag);
    node.className=cls;
    node.textContent=label;
    parent.append(node);
    return node;
  }
  function init(options){
    t=options.t;
    splits=document.createElement('div');
    splits.className='versus-card';
    el('nextGoal').before(splits);
    refresh();
  }
  function refresh(){
    const button=el('ranks'), target=Scores.leader();
    button.classList.toggle('has-target',!!target);
    button.innerHTML='<svg aria-hidden="true"><use href="#trophy"/></svg>';
    const title=append(button,'span','rival-name','');
    append(title,'span','rival-label',target?t('挑战今日擂主','CHAMP TO BEAT'):t('今日挑战榜','TODAY’S BOARD'));
    append(title,'bdi','',target?target.name:t('守住奖杯，成为首位擂主','First win takes the crown'));
    if(target)append(button,'b','rival-score',fmt(target.score));
    append(button,'span','rival-more','›');
    button.title=t('查看今日挑战榜','See today’s leaderboard');
  }
  function report(g){
    const other=g.rival, gap=g.score-(other?.score||0);
    const stages=[t('破甲','Break'),t('截击','Intercept'),t('失控','Overdrive'),t('决胜','Clutch')];
    const current=g.splits||[];
    splits.replaceChildren();
    if(g.runback){
      splits.hidden=true;
      el('verdict').textContent=t('9 秒返场  /  不计排名','RUNBACK  /  UNRANKED');
      el('outcome').textContent=g.won?t('夺回来了！','CUP RECOVERED!'):t('时间到！','TIME UP!');
      el('medal').textContent=stages[g.sourceWave-1];
      el('total').textContent=g.time.toFixed(2)+' s';
      el('nextGoal').textContent=g.won?t('还剩 '+(9-g.time).toFixed(2)+' 秒！完整守杯才计入排名。',
        (9-g.time).toFixed(2)+'s to spare. Only full runs count for rank.'):t('从破甲开始，完整守杯再冲榜','Start with Break for another ranked run.');
      return;
    }
    splits.hidden=!other&&!current.length;
    const head=append(splits,'div','versus-head','');
    append(head,'span','',other?t('各阶段累计分差','Checkpoint gaps'):t('各阶段累计得分','Checkpoint scores'));
    if(other){
      append(head,'bdi','', 'VS  '+other.name);
      append(head,'strong','',fmt(other.score));
    }else append(head,'strong','',g.time.toFixed(1)+' s');
    const grid=append(splits,'div','versus-grid','');
    for(let i=0;i<stages.length;i++){
      const a=current.find(s=>s.wave===i+1), b=other?.splits?.find(s=>s.wave===i+1);
      const diff=a&&b?a.score-b.score:null;
      const complete=a&&(!other||b);
      const key=!complete?'unreached':diff<0?'trailing':'';
      const part=append(grid,'div',key,'');
      append(part,'span','',stages[i]);
      append(part,'b','',!complete?'—':other?signed(diff):fmt(a.score));
    }
    // A losing run can have more raw points than the benchmark. It never wins the duel.
    if(!g.won){
      const taps=g.hp.reduce((a,b)=>a+b,0);
      const hits=g.locks.reduce((a,b)=>a+b,0);
      const charge=Math.ceil((1-g.charge)*100);
      const why=[
        t('还差 '+taps+' 次命中就能拆掉机械爪',taps+' more hit'+(taps===1?'':'s')+' to break the claw'),
        t('漏过 '+g.repairs+' 架维修机 · 腕锁 '+g.seals+'/3',g.repairs+' repairs allowed · Wrist '+g.seals+'/3'),
        t('还差 '+charge+'% 能量 · 按住亮线避开红叉',charge+'% charge left to collect · Hold on the cable'),
        hits?t('磁锁还差 '+hits+' 枪，瞄准金环',hits+' more hit'+(hits===1?'':'s')+' to strip the locks'):
          t('只差最后一炮，胸口变金再打','One shot away. Fire when the core turns gold.')
      ];
      el('outcome').textContent=g.wave===4&&!hits?t('只差一炮！','ONE SHOT AWAY!'):t('奖杯失守！','CUP LOST!');
      el('medal').textContent=stages[g.wave-1];
      el('nextGoal').textContent=why[g.wave-1];
      return;
    }
    if(!other){
      el('outcome').textContent=t('首位擂主！','FIRST CHAMP!');
      el('nextGoal').textContent=t('下一位挑战者将追赶你的成绩','Your run sets the pace for the next challenger.');
    }else{
      el('outcome').textContent=gap>0?t('超越擂主！','RIVAL BEATEN!'):gap<0?t('守杯成功！','CUP SAVED!'):t('战平擂主！','TIE GAME!');
      el('nextGoal').textContent=gap>0?t('领先 '+fmt(gap)+' 分','Won by '+fmt(gap)+' pts'):
        gap<0?t('距擂主还差 '+fmt(-gap)+' 分',fmt(-gap)+' pts behind the rival'):
        t('再多 1 分就能超越','One more point to take the lead');
    }
  }

  function draw(c,g,spectator){
    const en=g.en, rival=g.rival, combo=g.combo||0;
    const final=g.phase==='win'||g.phase==='lose';
    const gap=!g.started?0:final&&rival?g.score-rival.score:g.diff;
    const accent=gap<0?gold:ice;
    function plate(x,y,w,h,color,slope=14){
      c.fillStyle=color;c.beginPath();
      c.moveTo(x+slope,y);c.lineTo(x+w,y);
      c.lineTo(x+w-slope,y+h);c.lineTo(x,y+h);c.closePath();c.fill();
    }
    function label(value,x,y,w,size,color,align='center',italic=false){
      c.font=(italic?'italic ':'')+'900 '+size+'px "Segoe UI","Microsoft YaHei UI",sans-serif';
      c.fillStyle=color;c.textAlign=align;c.fillText(String(value),x,y,w);
    }

    c.save();
    c.textBaseline='middle';
    c.lineJoin='round';
    if(g.phase==='rewind'){
      c.fillStyle='#06123f79';c.fillRect(0,0,1600,900);
      for(let i=0;i<16;i++){
        const x=1600-((i*199+g.age*1350)%1950),y=23+i*58;
        plate(x,y,189+(i%4)*44,6,i%3===0?white:ice,6);
      }
      plate(283,306,1034,259,blue,85);plate(270,290,1030,260,ink,85);
      label(en?'RUN IT BACK':'9 秒返场',799,395,760,116,gold,'center',true);
      label(en?'SAVE THE CUP  /  UNRANKED':'救回奖杯  /  不计排名',800,495,754,42,ice);
      c.restore();return;
    }
    if(g.runback){
      plate(-68,778,1770,146,ink,36);
      plate(-42,782,435,118,ice,38);
      label(g.name,176,841,300,44,ink);
      label(g.prompt,806,826,803,42,white,'center',true);
      label(en?'ONE CHANCE   /   UNRANKED':'仅此一次   /   返场不计排名',800,874,648,28,ice);
      plate(1219,782,450,118,gold,38);
      label(en?'RUNBACK':'9 秒返场',1422,843,299,48,ink,'center',true);
      c.restore();return;
    }

    // Keep the active instruction at the same spot even when a rival joins the board.
    plate(383,746,834,75,blue,24);
    plate(378,739,844,74,ink,24);
    for(let i=0;i<3;i++){
      plate(408+i*14,756,18,40,i===2?gold:blue);
      plate(1143+i*14,756,18,40,i===0?gold:blue);
    }
    label(g.prompt||'',800,777,657,40,white,'center',true);

    plate(-24,780,455,125,ink,33);
    plate(-26,775,463,49,ice,14);
    plate(-25,775,132,49,blue,14);
    label(spectator?'P1':en?'YOU':'选手',49,800,74,27,white,'center',true);
    label(g.name,118,801,284,30,ink,'left');
    label(fmt(g.score),20,858,201,56,white,'left',true);
    plate(231,835,158,51,combo>=9?gold:'#183578');
    label(combo+' HIT',310,861,121,32,combo>=9?ink:ice,'center',true);

    plate(1197,780,454,125,ink,33);
    plate(1217,775,433,49,rival?gold:ice,14);
    if(rival){
      plate(1217,775,94,49,'#ff9222',14);
      label('VS',1265,800,60,30,ink,'center',true);
      label(rival.name,1579,801,264,30,ink,'right');
      label(en?'TARGET':'目标分',1295,861,124,25,gold,'center');
      label(fmt(rival.score),1578,858,207,52,white,'right',true);
      const low=g.phase==='lose', ahead=gap>0;
      const caption=!g.started?(en?'BEAT THE CHAMP':'挑战擂主'):
        low?(en?'CUP LOST':'未守住奖杯'):final?(en?'FINAL GAP':'终局分差'):
        gap===0?(en?'LEVEL':'同期持平'):ahead?(en?'AHEAD':'同期领先'):(en?'BEHIND':'同期落后');
      plate(468,826,665,59,ink);
      label(caption,650,854,296,30,white,'center',true);
      label(!g.started||low?'VS':signed(gap),949,853,267,37,accent,'center',true);
      // One centre line; fill toward whichever side is ahead. Scale by current points.
      plate(487,882,626,8,'#264b97',3);
      const extent=Math.min(309,Math.abs(gap||0)/Math.max(1100,g.score,g.score-gap)*309);
      if(extent>0&&!low)plate(ahead?800-extent:800,882,extent+3,8,accent,3);
      plate(797,877,7,17,white,2);
    }else{
      label(en?'FIRST WIN TAKES THE CROWN':'守住奖杯，成为首位擂主',1412,800,334,26,ink,'center',true);
      label(en?'TIME':'用时',1306,859,108,26,ice,'center');
      const seconds=g.started?(final?g.time:g.clock):0;
      label((seconds||0).toFixed(1)+' s',1577,857,210,49,white,'right',true);
      plate(468,826,665,63,ink);
      label('SKY 9',580,857,163,37,g.power>0?gold:white,'center',true);
      for(let i=0;i<9;i++)plate(692+45*i,844,41,26,i<combo%9?gold:g.power>0?ice:'#2d488f',8);
    }
    c.restore();
  }

  return {init,refresh,report,draw};
})();
