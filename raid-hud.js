'use strict';

function createRaidHUD(c,art,reduced,wall,tr){
  const sky='#64fbff',blue='#0961e9',red='#fe355c',gold='#ffe32d',dark='#050e33',white='#fff';
  const fmt=new Intl.NumberFormat('en-US');
  function panel(x,y,w,h,color,skew=12){
    c.fillStyle=color;c.beginPath();
    c.moveTo(x+skew,y);c.lineTo(x+w,y);c.lineTo(x+w-skew,y+h);c.lineTo(x,y+h);c.fill();
  }
  function label(s,x,y,n,color=white,w=1400,italic=false){
    c.font=(italic?'italic ':'')+'900 '+n+'px "Segoe UI","Microsoft YaHei UI",sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(s,x,y,w);
  }
  function hex(x,y,r,bg,line){
    c.beginPath();
    for(let i=0;i<6;i++){
      const a=(i+.5)*Math.PI/3;
      c.lineTo(x+r*Math.cos(a),y+r*Math.sin(a));
    }
    c.closePath();c.fillStyle=bg;c.fill();c.lineWidth=7;c.strokeStyle=line;c.stroke();
  }
  function hint(g){
    const r=g.raid,k=Relay.op(r);
    if(g.phase==='lose'&&g.previewLeg)return tr('光翼保留 · 重试本棒','WINGS SAFE · RETRY THIS LEG');
    if(g.phase==='lose')return tr('战果保留 · 等待支援','DAMAGE BANKED · SEND BACKUP');
    if(g.phase==='countdown')return tr('跟着全场倒数 · 暂停开火','COUNT WITH THE CROWD · WAIT');
    if(g.phase==='signal')return wall?tr('大声告诉选手！','CALL IT OUT!'):tr('听报点，按顺序点击','HEAR THE CALL · TAP IN ORDER');
    if(!g.started){
      if(Relay.held(r))return tr('按住金环继续 · ','HOLD GOLD TO RESUME · ')+Relay.role(r.role,tr);
      return tr('点击金环开始 · ','TAP GOLD TO START · ')+Relay.role(r.role,tr);
    }
    if(g.jam)return tr('反击命中！暂停开火','STUNNED! HOLD FIRE');
    if(r.cooling)return g.holding?tr('松开鼠标！等待冷却','LET GO! VENT THE HEAT'):tr('稍等 · 金环亮起再按住','WAIT · HOLD AGAIN ON GOLD');
    if(k==='repair')return tr('博士抢修！打掉维修机','REPAIR INBOUND · SHOOT THE DRONE');
    if(k==='ward')return r.clocked<.91?tr('红盾反击！停火等金环','REFLECT SHIELD · WAIT FOR GOLD'):tr('现在开枪，打断重击！','SHOOT NOW TO STOP THE SLAM!');
    if(k==='jam')return tr('干扰启动！打掉信标，阻止加甲','BLAST THE BEACON BEFORE IT ARMS');
    if(k==='tether')return tr('按住拉紧，快到红线时松开','HOLD TO PULL · RELEASE BEFORE RED');
    if(k==='load')return tr('按住蓄力，满蓄可击穿护甲','HOLD TO CHARGE · FULL POWER PIERCES');
    if(k==='charge')return tr('按住金环 · 为九翼蓄能','HOLD GOLD TO CHARGE');
    if(k==='wire')return r.role===7?tr('按住跟线 · 过热松开再按','TRACK THE CABLE · RELEASE TO COOL'):tr('按住跟踪发光管线','HOLD AND TRACK THE CABLE');
    if(k==='fire')return r.canStrike?tr('点击胸口！九翼齐射！','FIRE! TAP THE GOLD CORE'):tr('点击胸口，发射重炮','TAP THE CHEST · FIRE');
    if(r.saboteur>0)return tr('抢修机要加甲！先拦它，或继续拆','ARMOR BOT · HIT IT OR BREAK THROUGH');
    if(k==='finger')return tr('自由拆爪 · 避开红盾','BREAK THE GRIP · AVOID RED');
    if(k==='rush')return tr('快速连击！连续击中可定身','RAPID FIRE · CHAIN HITS TO FREEZE');
    if(k==='stake')return tr('打入电磁锚，准备拉紧','SET THE ANCHORS');
    if(k==='vent')return tr('任选装甲 · 蓝边弱点能定身','ANY PLATE · CYAN RIM FREEZES ARM');
    if(k==='swarm')return tr('先拦紧急目标 · 抢修机会加盾','STOP URGENT DRONES FIRST');
    if(k==='flock')return Relay.gathered(r)?tr('点击领航机，引爆整队！','HIT THE LEADER FOR A CHAIN BLAST!'):tr('可等领航机亮起蓝圈再引爆','WAIT FOR CYAN TO CHAIN BLAST');
    if(k==='salvo'||k==='storm')return tr('点金环拦截 · 等蓝圈可反弹','TAP TO BLOCK · WAIT FOR CYAN TO RETURN');
    if(k==='plate')return tr('击破旋转盾片','BREAK THE ROTATING PLATE');
    if(Relay.isScan(k))return r.clocked<r.trackTime?tr('记住金环，跟住它，停下再点','FOLLOW THE GOLD CORE · WAIT FOR STOP'):tr('找出真核！等提示也能过关','PICK THE CORE · OR WAIT FOR A HINT');
    if(k==='lens')return tr('点中移动的侦察信标','HIT THE MOVING BEACON');
    if(k==='lock')return tr('击碎磁锁，校准主炮','BREAK THE LOCKS');
    if(r.goal===r.progress+1)return r.shields?tr('打碎残余装甲','BREAK THE EXTRA ARMOR'):tr('点击金环 · ','TAP GOLD · ')+Relay.feat(r.role,tr);
    return tr('点击金环，击破接点','TAP GOLD TO BREAK THE LINK');
  }
  function telemetry(g){
    const r=g.raid,k=Relay.op(r);
    if(g.phase!=='fight')return;
    const task=[
      tr('拦住反击，绝招两连','BLOCK & CHAIN TWO'),tr('红线前主动松手','VENT BEFORE RED'),
      tr('两次弱点 ＋ 蓄满','2 WEAK HITS + CHARGE'),tr('领航机连锁空爆','CHAIN THE LEADER'),
      tr('精准反弹一发','PERFECT RETURN'),tr('抢答整组密码','FAST CODE'),
      tr('红线前主动散热','VENT BEFORE RED'),tr('提示前识破真核','FIND BEFORE REVEAL'),
      tr('0.88 秒内开火','FIRE IN 0.88s')
    ][r.role-1];
    panel(-18,88,457,52,dark,14);
    label(r.special?tr('金翼挑战达成！需 90 分','FEAT COMPLETE · AIM FOR 90'):
      tr('金翼 · ','GOLD · ')+task,202,115,27,r.special?gold:white,373,true);
    if(!g.started)return;
    let amount,caption,tone=gold;
    if(k==='wire'&&r.role===7||k==='tether'){
      amount=r.heat;tone=amount>=.79||r.cooling?red:sky;
      caption=r.cooling?tr('松开冷却','RELEASE'):k==='wire'?tr('温度','HEAT'):tr('张力','TENSION');
    }else if(Relay.isScan(k)){
      amount=Math.min(1,r.clocked/r.trackTime);tone=amount<1?sky:gold;
      caption=amount<1?tr('追踪','TRACK'):tr('选择','PICK');
    }else if(k==='load'||k==='charge'){
      amount=g.charge;caption=tr('蓄力','POWER');
    }else if(k==='fire'){
      amount=Math.max(0,1-r.clocked/(1.65+.36*r.assistTier));caption=tr('开火','FIRE');
    }else if(k==='salvo'||k==='storm'){
      amount=Math.min(1,r.reflections/3);caption=tr('反弹 ×','RETURN ×')+r.reflections;
    }
    if(amount==null)return;
    panel(526,690,548,60,dark,18);
    label(caption,626,721,29,tone,146,true);
    panel(715,711,321,19,'#3c528b',7);
    if(amount>.01)panel(715,711,7+314*amount,19,tone,7);
    if(k==='tether'||k==='wire'){
      panel(911,704,72,5,gold,3);
      panel(995,703,12,34,red,6);
      if(!r.cooling&&amount>.61&&g.holding)label(tr('松开！','LIFT!'),860,692,25,gold,135,true);
    }
  }
  function countdown(g){
    const r=g.raid,scale=reduced?1:1+.09*Math.sin(g.age%1*Math.PI);
    c.fillStyle='#03123bc7';c.fillRect(0,126,1600,640);
    for(let i=0;i<r.wings.length;i++){
      const x=i%2?1272:328,y=211+Math.floor(i/2)*105;
      const active=i<=Math.floor(g.age*3);
      panel(x-188,y-39,376,79,active?Burst.color(r.wings[i].grade):dark,26);
      label(r.wings[i].name,x,y,39,active?dark:white,298,true);
    }
    c.beginPath();c.arc(800,419,211,-Math.PI/2,Math.PI*2*(g.age%1)-Math.PI/2);
    c.strokeStyle=sky;c.lineWidth=24;c.stroke();
    label(String(r.tick),800,417,324*scale,gold,370,true);
    label(wall?tr('全场一起倒数！','COUNT OUT LOUD!'):r.canStrike?tr('准备齐射','GET READY'):tr('准备发射','GET READY'),800,693,55,white,515,true);
  }
  function signal(g,marks){
    const r=g.raid;
    const answered=r.guess!=null,show=wall||!r.heard||g.age-r.callStart>=r.reveal||answered;
    const names=r.role===6?['1','2','3']:[tr('左','LEFT'),tr('中','CENTER'),tr('右','RIGHT')];
    c.fillStyle='#041034d9';c.fillRect(0,0,1600,900);
    const heading=answered?(r.linked?tr('应援命中！','CROWD LINKED!'):
      r.correct?tr('锁定成功！','CORE LOCKED!'):tr('干扰信号 · 继续战斗','DECOY · KEEP GOING')):
      wall?tr('大声告诉选手：','SHOUT TO THE PLAYER: ')+names[r.signal]+'!':
      !show?(r.role===6?tr('护盾密码？听观众报数！','LISTEN FOR THE CODE!'):tr('听观众喊方向！','LISTEN TO THE CROWD!')):
        tr('点击金环！','TAP THE GOLD RING!');
    panel(286,126,1028,117,blue,37);
    panel(275,115,1028,116,wall||answered?gold:sky,37);
    label(heading,790,175,69,dark,920,true);
    if(r.code){
      const seq=r.sequence.map((v,i)=>i<r.digit?'✓':wall||!r.heard||i===r.digit&&show?names[v]:'?');
      const retry=g.age-r.badAt<.72;
      label(retry?tr('误码！从第一位重试','BAD CODE · RESTART SEQUENCE'):seq.join('    ›    '),800,277,43,retry?red:gold,827,true);
    }else label(r.heard?tr('全场应援   /   三选一','CROWD ASSIST   /   PICK ONE'):tr('核心扫描','CORE SCAN'),800,274,34,white,827,true);
    for(const m of marks){
      const live=show&&m.id===r.signal, wrong=m.id===r.guess&&!live;
      const col=live?gold:wrong?red:sky;
      const {x,y}=m;
      c.save();c.translate(x,y);
      hex(0,0,130,dark,col);
      hex(0,0,111,wrong?'#871342':live?'#ff9d0a':'#0c49ae',live?white:'#3ca8ed');
      if(live){
        c.beginPath();c.arc(0,0,90,0,Math.PI*2);
        c.fillStyle=dark;c.fill();c.strokeStyle=gold;c.lineWidth=13;c.stroke();
        const bounce=reduced?0:Math.sin(13*g.age)*7;
        c.fillStyle=gold;c.beginPath();c.moveTo(-33,-164+bounce);c.lineTo(33,-164+bounce);
        c.lineTo(0,-125+bounce);c.fill();
      }
      label(wrong?'×':names[m.id],0,0,59,live?gold:white,155,true);
      c.restore();
    }
    if(!answered){
      const duration=show?4.8:r.reveal;
      panel(315,618,970,19,'#2d4487',6);
      panel(315,618,6+964*Math.max(0,1-(g.age-r.callStart)/duration),19,show?gold:sky,6);
    }
    const tip=r.linked?tr('全队额外伤害 +900','TEAM DAMAGE +900'):
      answered?tr('锁定下一个金环','LOOK FOR THE NEXT RING'):
      wall?tr('给 '+g.name+' 报点','CALL IT OUT FOR '+g.name):
      !show?tr('抢先命中 +900 · 稍后自动显现','Hit early for +900. Gold reveals shortly.'):
      r.code?tr('按顺序点击金环','Tap the sequence in order'):tr('只需点一次','One tap only');
    label(tip,800,694,41,white,1100,true);
  }
  function draw(g,prompt){
    const r=g.raid, count=r.wings.length;
    const danger=g.danger>.68,final=r.assault||r.hp<=r.max*.1;
    const health=r.hp/r.max;
    const color=final?red:health<=.25?'#ff8758':sky;
    c.save();
    c.drawImage(art.brand,8,5,240,84);
    panel(239,10,1065,76,dark,22);
    panel(245,16,229,64,final?red:blue,18);
    label(final?tr('最终决战','FINAL RAID'):'RAID #'+String(r.number).padStart(2,'0'),361,47,34,white,191,true);
    const x=503,w=601;
    panel(x,31,w,31,'#263765',10);
    panel(x,31,10+(w-10)*health,31,color,10);
    for(let i=1;i<10;i++)panel(x+w*i/10-6,28,14,38,dark,10);
    label(r.hp&&health<.01?'<1%':Math.ceil(health*100)+'%',1196,45,44,color,153,true);
    panel(514,85,572,41,dark,9);
    label('BOSS    '+fmt.format(r.hp)+' / '+fmt.format(r.max),800,104,28,white,503,true);
    if(wall){
      panel(1322,12,296,65,red,18);
      label(tr('现场 · 第 '+r.turn+' 棒','LIVE  /  RUN '+r.turn),1461,45,32,white,238,true);
    }
    if(g.phase==='countdown')countdown(g);
    if(g.phase==='fight'){
      panel(1120,98,481,57,dark);
      const series=r.pace>1?'   MK '+r.cycle:'';
      label(Relay.role(r.role,tr)+series+'    '+r.progress+' / '+r.goal,1362,126,32,white,419,true);
    }
    telemetry(g);
    const loaded=r.canStrike;
    panel(-30,762,484,143,dark,34);
    panel(-25,763,491,48,sky,15);
    label(g.name,211,788,33,dark,386);
    label('+'+fmt.format(r.damage),164,854,55,white,285,true);
    const grade=Relay.rank(r.style),tint=Burst.color(grade);
    if(g.started){
      label(tr(['','蓝翼','紫翼','金翼'][grade],['','BLUE','VIOLET','GOLD'][grade]),348,835,25,tint,104,true);
      label(String(r.style),348,872,35,tint,86,true);
    }else label(tr('伤害','DMG'),357,854,31,sky,95,true);
    panel(396,760,829,145,dark,40);
    panel(425,766,781,69,blue,22);
    label(prompt,810,802,37,white,702,true);
    const stages=[tr('断臂','DISARM'),tr('破盾','BREACH'),tr('决战','CLUTCH')];
    label(g.phase==='signal'?tr('应援','ASSIST'):stages[r.stage-1],527,865,27,white,174,true);
    label(g.combo+' HIT',683,865,27,g.power?gold:sky,119,true);
    label(tr('夺杯','LIFT'),811,865,24);
    panel(867,855,190,20,'#455988',5);
    if(g.danger)panel(867,855,5+185*g.danger,20,danger?red:gold,5);
    label(Math.ceil((1-g.danger)*r.span)+'s',1104,865,25,danger?red:sky,67);
    panel(1139,761,493,145,dark,38);
    panel(1173,761,473,50,loaded?gold:blue,16);
    label(loaded?(count===9?tr('九翼就绪','WINGS READY'):tr('这棒发动合击','FIRE ALL NINE')):
      tr('九翼合击   ','SKY NINE   ')+count+' / 9',1389,788,32,loaded?dark:white,348,true);
    if(wall&&count&&!loaded){
      const idx=Math.floor(g.clock/2)%count,member=r.wings[idx];
      label('0'+(idx+1)+'   '+member.name+'    +'+fmt.format(member.damage),1380,839,32,white,343);
    }
    for(let i=0;i<9;i++){
      const on=i<count;
      const col=on?Burst.color(r.wings[i].grade):i===count&&g.started?sky:'#314680';
      const h=wall&&count&&!loaded?14:on?49:37;
      panel(1183+42*i,879-h,47,h,col,Math.min(h/2,14));
    }
    if(wall && (!r.impact||g.clock-r.impact.at>2.34) && g.shot?.damage>0 && g.clock-g.shot.at<.88 && g.phase==='fight'){
      panel(-23,151,348,91,dark);
      panel(-23,141,356,49,gold);
      label(g.name,147,167,30,dark,270);
      label('+'+fmt.format(g.shot.damage)+'  DMG',145,215,32,white,255,true);
    }
    if(!g.started&&g.phase==='fight'){
      const who=r.previous?tr('第 '+r.turn+' 棒 · 接力 '+r.previous,'AFTER '+r.previous+'   /   RUN '+r.turn):
        tr('第一棒 · 全场共同守杯','RUN 01  /  DEFEND THE CUP');
      const instruction=r.base?tr('续战 · 已保留 '+r.base+' / '+r.goal+' 步','RESUME · '+r.base+' / '+r.goal+' SAVED'):Relay.task(r.role,tr);
      panel(333,649,938,99,dark,23);
      label(who,800,675,30,sky,860,true);
      label(instruction,800,719,36,white,851,true);
    }else if(g.phase==='fight'&&danger){
      c.lineWidth=14;c.strokeStyle=red;c.strokeRect(0,0,1600,900);
      panel(577,134,446,49,red);
      label(tr('夺杯倒计时 ','LIFT ETA ')+((1-g.danger)*r.span).toFixed(1)+' s',800,159,28,white,370,true);
    }
    c.restore();
  }
  function handoff(g){
    const r=g.raid;
    const chapters=[tr('解除武装','DISARM'),tr('摧毁防御','BREACH'),tr('最终决战','OVERDRIVE')];
    const relay=r.nextRole===r.role+1&&g.won;
    const replacement=g.won&&r.nextCycle>r.cycle;
    const desc=[
      tr('拉紧锁链时，张力增长更慢','Slower tension buildup'),tr('暂时固定巨臂，延长瞄准时间','Hold the arm in place'),
      tr('延长领航机的连锁引爆时机','Wider chain blast window'),tr('减缓来袭导弹，更容易反弹','Slower missiles'),
      tr('延长观众报数的奖励窗口','More time to enter the code'),tr('周期性关闭管线护区','Open safe gaps on cables'),
      tr('减缓真核残影，方便跟踪','Slow the decoys'),tr('延长最后一炮的开火时间','Extend the firing window')
    ];
    const tint=relay?Burst.color(r.grade):sky;
    c.save();
    c.drawImage(art.brand,21,22,328,115);
    panel(372,34,404,88,dark,24);
    label('0'+r.nextStage+'   /   '+chapters[r.nextStage-1],571,79,38,white,326,true);
    panel(-52,649,779,270,dark,63);
    panel(-36,628,752,67,relay?tint:gold,25);
    const tag=relay?tr('光翼就位','WING READY'):replacement?tr('备用装甲上线','NEXT ARMOR'):g.won?tr('新一组出战','NEXT SQUAD'):tr('任务进度保留','PROGRESS SAVED');
    label(tag+'    /    '+g.name,334,662,38,dark,592,true);
    if(relay){
      const a=reduced?0:Math.sin(g.clock*3)*5;
      c.save();c.translate(35,741+a);
      c.fillStyle=tint;c.beginPath();c.moveTo(0,-28);c.lineTo(147,33);c.lineTo(63,41);c.lineTo(26,18);c.lineTo(91,29);c.lineTo(18,5);c.fill();
      c.restore();
    }
    const title=relay?Relay.aid(r.role,tr):g.won?tr('协同作战','TEAM UP'):r.progress+' / '+r.goal;
    label(title,relay?391:335,765,65,white,relay?411:591,true);
    label(relay?desc[r.role-1]:replacement?tr('装甲组 '+r.nextCycle+' 启动 · 伤害已保留','MK '+r.nextCycle+' online. Damage retained.'):g.won?tr('接力继续，守住奖杯！','Keep defending the cup!'):
      tr('从断点继续，不必重新开始','Resume where they left off'),335,849,34,sky,582);
    c.restore();
  }
  return {draw,signal,hint,handoff};
}
