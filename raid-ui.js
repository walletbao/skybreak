'use strict';

const RaidUI=(()=>{
  const $=id=>document.getElementById(id);
  const fmt=new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format;
  const two=n=>String(n).padStart(2,'0');
  const hp=(value,max)=>value>0&&value<max/100?'<1%':Math.ceil(value*100/max)+'%';
  const clock=s=>two(Math.floor(s/60))+':'+two(Math.floor(s%60));
  let t,staff,spectator,manage,reload,select,pass,active,state,tabs,raid,solo,meter,wall,result,desk,back;
  let openStaff=false,confirming='',lastView='';

  function add(parent,tag,cls,label){
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(label!=null)el.textContent=label;
    parent.append(el);
    return el;
  }
  function action(parent,cls,label,fn){
    const button=add(parent,'button',cls,label);
    button.type='button';button.onclick=fn;
    return button;
  }
  function name(parent,value){
    const who=add(parent,'bdi','raid-name',value);
    who.title=value;
    return who;
  }
  function logo(parent){
    const brand=add(parent,'img','raid-brand');
    brand.src='brand.svg';brand.alt='SKYBREAK';
  }
  function label(r){return t('讨伐战 ','RAID ')+'#'+two(r.number);}
  const tasks=pace=>[9,18,36][pace-1];
  const format=full=>full?t('完整讨伐','Full raid'):t('快闪讨伐','Flash raid');
  function duration(full){
    const range=full?'15–30':'10–20';
    return t('每棒约 '+range+' 秒','~'+range+'s per run');
  }
  function gradeName(n){
    return [t('未点亮','Unlit'),t('蓝翼','Blue'),t('紫翼','Violet'),t('金翼','Gold')][n];
  }
  function quality(parent,p){
    const tag=add(parent,'span','wing-tier tier-'+p.grade);
    add(tag,'i');
    add(tag,'b','',gradeName(p.grade));
    add(tag,'strong','',p.style);
    tag.title=t('技巧分 ','Style ')+p.style+' / 100';
  }
  function legend(parent){
    const line=add(parent,'div','wing-key');
    add(line,'b','',t('过关技巧分','ON CLEAR'));
    for(const [i,min] of [0,65,90].entries()){
      add(line,'span','tier-'+(i+1),gradeName(i+1)+' '+min+'+'+(i===2?t(' 且达成绝招',' & feat'):''));
    }
  }
  function toggleFormat(full){
    if(!staff&&(state.busy||state.team.length))return;
    manage('format',full);reload();
  }
  function formats(parent,r){
    if(r.team.length||r.busy){
      const banner=add(parent,'div','raid-format-live');
      add(banner,'strong','',format(r.full));
      add(banner,'span','',duration(r.full));
      add(banner,'b','',t('已完成 ','CLEARED ')+r.done+' / '+tasks(r.pace));
      return;
    }
    const group=add(parent,'div','raid-formats');
    group.setAttribute('role','group');
    group.setAttribute('aria-label',t('选择讨伐模式','Choose raid format'));
    for(const full of [false,true]){
      const button=action(group,'raid-format',null,()=>toggleFormat(full));
      button.id=full?'raidFull':'raidFlash';
      button.setAttribute('aria-pressed',String(!!r.full===full));
      const resume=r.parked?.full===full;
      const hint=resume?t('续战 · 第 '+(r.parked.team.length+1)+' 棒','Resume · run '+(r.parked.team.length+1)):duration(full);
      const desc=full?t('追加反击和强化绝招','More counters and enhanced ultimates'):t('精简任务，保留绝招','Shorter missions with ultimates');
      button.title=desc;
      button.setAttribute('aria-label',format(full)+' · '+hint+' · '+desc);
      add(button,'i');
      const body=add(button,'span');
      add(body,'strong','',format(full));
      add(body,'span','',hint);
    }
  }
  function stage(r){
    const f=r.hp/r.max;
    if(f<=0)return t('讨伐成功','DEFEATED');
    if(r.role===9&&r.done+1===tasks(r.pace))return t('最终决战','FINAL RAID');
    if(f<=.25)return t('暴走','OVERDRIVE');
    if(f<=.5)return t('重创','CRITICAL');
    if(f<=.75)return t('破甲','DAMAGED');
    return t('超频博士','DR. OVERCLOCK');
  }
  const leg=n=>t('第 '+n+' 棒','RUN '+two(n));
  const quantity=(n,zh,en)=>n+t(' '+zh,' '+en+(n===1?'':'s'));
  function wingState(r){
    if(r.nextStrike??((r.done+1)%9===0))return t('九翼合击','SKY NINE');
    if(!r.strike&&r.wings.length===9)return t('满翼待命','CHARGED');
    return t('九翼蓄能','WINGS');
  }
  function bar(parent,r){
    const track=add(parent,'div','raid-hp');
    if(r.startHp!=null)add(track,'i','raid-burn').style.width=100*r.startHp/r.max+'%';
    add(track,'i').style.width=100*r.hp/r.max+'%';
    track.classList.toggle('raid-danger',r.hp/r.max<=.25);
    track.setAttribute('aria-label',t('博士剩余生命 ','Boss HP ')+fmt(r.hp)+' / '+fmt(r.max));
  }
  function health(parent,r){
    const header=add(parent,'div','raid-meter-head');
    add(header,'span','raid-id',label(r));
    add(header,'b','',stage(r));
    const life=add(header,'strong');
    add(life,'small','',t('剩余','HP'));
    life.append(hp(r.hp,r.max));
    bar(parent,r);
  }
  function wings(parent,r){
    const row=add(parent,'div','raid-wings');
    add(row,'span','',wingState(r));
    const wings=r.strike?[]:r.wings;
    const rail=add(row,'div','wing-rail');
    for(let i=0;i<9;i++){
      const entry=wings[i];
      const blade=add(rail,'i',entry?'lit tier-'+entry.grade:i===wings.length?'next':'');
      if(entry)blade.title=entry.name+' · '+gradeName(entry.grade)+' '+entry.style+' · '+fmt(entry.damage);
    }
    add(row,'strong','',wings.length+' / 9');
  }
  function lobby(r){
    const last=r.team.at(-1);
    const focus=document.activeElement;
    const previous=meter.contains(focus)?focus.id:'';
    meter.replaceChildren();
    formats(meter,r);
    health(meter,r);wings(meter,r);
    const relay=add(meter,'div','raid-baton');
    if(last){
      name(relay,last.name);
      if(last.won)quality(relay,last);
      else add(relay,'span','',r.progress+'/'+Relay.goal(r.role,r.full)+t(' 已保存',' SAVED'));
    }else add(relay,'span','',r.full?t('强敌反击 · 轮流接棒','HARDER COUNTERS'):t('一人一棒 · 合力破甲','PASS THE MOUSE'));
    add(relay,'i','baton-arrow');
    add(relay,'b','',leg(r.team.length+1)+' · '+Relay.role(r.role,t));
    if(previous)$(previous)?.focus({preventScroll:true});
  }
  function audience(r){
    wall.replaceChildren();
    logo(wall);
    const panel=add(wall,'div','raid-wall-card');
    const title=add(panel,'div','raid-air');
    add(title,'strong','',format(r.full));
    add(title,'b','',duration(r.full));
    add(title,'span','',t('任务 ','MISSION ')+Math.min(tasks(r.pace),r.done+1)+' / '+tasks(r.pace));
    health(panel,r);
    const head=add(panel,'div','raid-squad');
    add(head,'span','',wingState(r));
    add(head,'strong','',r.wings.length+' / 9');
    add(head,'b','',t('已接力 '+r.team.length+' 棒',r.team.length+(r.team.length===1?' RUN':' RUNS')));
    const roster=add(panel,'div','raid-formation');
    for(let i=0;i<9;i++){
      const pilot=r.wings[i];
      const open=i===r.wings.length;
      const tile=add(roster,'div',pilot?'lit tier-'+pilot.grade:open?'next':'');
      add(tile,'b','',two(i+1));
      if(pilot){
        const stats=add(tile,'div','raid-pilot');
        name(stats,pilot.name);quality(stats,pilot);
      }
      else if(!r.team.length||open)add(tile,'strong','raid-vacancy',Relay.role(open?r.role:i+1,t));
      else add(tile,'i');
    }
    legend(panel);
    add(panel,'strong','raid-call',r.team.length?t('下一棒 · ','NEXT UP · ')+Relay.role(r.role,t):t('全场接力，谁开第一枪？','WHO STARTS THE RAID?'));
    add(panel,'p','raid-cheer',Relay.task(r.role,t));
  }
  function refresh(enabled,current){
    state=current;active=enabled;
    $('game').classList.toggle('is-raid',active);
    if(tabs){
      tabs.setAttribute('aria-label',t('游戏模式','Game mode'));
      raid.textContent=t('全场讨伐','Crowd raid');
      solo.textContent=t('个人竞技','Solo');
      raid.setAttribute('aria-pressed',String(active));
      solo.setAttribute('aria-pressed',String(!active));
    }
    if(back)back.textContent=t('返回讨伐战报','Raid management');
    if(active){
      $('title').textContent=t('全场讨伐','CROWD RAID');
      $('tag').textContent=Relay.task(current.role,t);
      if(!$('start').disabled)$('launch').textContent=current.team.length?t('接力出战','TAKE OVER'):t('打响第一枪','START THE RAID');
      $('privacy').textContent=current.memory?t('昵称与战绩会在大屏展示。本机仅临时记录。','Name and stats appear on screen. Temporary storage only.'):t('昵称与战绩会保留在本机今日战报，并在大屏展示。','Name and stats appear on today’s local board and big screen.');
      const ranks=$('ranks');
      ranks.replaceChildren();
      ranks.title=t('查看今日战报','Today’s raids');
      add(ranks,'span','',t('查看今日战报','Today’s raids'));
      add(ranks,'b','',t('已击败 '+current.history.length+' 次',current.history.length+' cleared'));
      add(ranks,'span','','›');
    }else{
      $('title').textContent=t('守护冠军','CUP DEFENSE');
      $('tag').textContent=t('点击金环，打断机械爪，守住奖杯！','Hit the gold rings. Break the claw. Save the cup!');
    }
    $('game').setAttribute('aria-label',$('title').textContent);
    $('stage').setAttribute('aria-label',$('tag').textContent);
    // The spectator also receives identical idle heartbeats. Don't restart its animation.
    const key=[active,t('中','EN'),current.number,current.team.length,current.hp,current.max,current.role,current.progress,
      current.wings.length,current.history.length,current.pace,current.nextPace,current.full,current.nextFull,current.busy,current.memory,current.revision,current.day].join(':');
    if(key!==lastView){
      lastView=key;
      if(active) (spectator?audience:lobby)(current);
      if(isOpen()){confirming='';renderDesk();}
    }
    if(openStaff){openStaff=false;open();}
  }
  function stat(parent,value,caption){
    const cell=add(parent,'div');
    add(cell,'strong','',value);add(cell,'span','',caption);
  }
  function enlist(){
    const controls=add(result,'div','baton-controls');
    const entry=add(controls,'label','nickname');
    const input=add(entry,'input');
    input.id='batonName';input.maxLength=12;
    input.placeholder=t('下一位，请输入昵称（选填）','Next player: name (optional)');
    input.autocomplete='off';input.spellcheck=false;input.enterKeyHint='go';
    input.setAttribute('aria-label',input.placeholder);
    input.setAttribute('aria-describedby','batonPrivacy');
    add(entry,'kbd','','ENTER ↵');
    const start=()=>{
      const nickname=input.value.trim();
      input.blur();input.value='';pass(nickname);
    };
    input.onkeydown=e=>{
      e.stopPropagation();
      if(e.key!=='Enter'||e.isComposing||e.keyCode===229)return;
      e.preventDefault();
      if(!e.repeat)start();
    };
    const go=action(controls,'cta',t('接棒出战','TAKE OVER'),start);
    go.id='batonGo';go.append($('start').querySelector('svg').cloneNode(true));
    add(controls,'small','',$('privacy').textContent).id='batonPrivacy';
    const nav=add(controls,'nav');
    const leave=()=>{input.value='';$('home').click();};
    action(nav,'',t('返回大厅','Lobby'),leave);
    action(nav,'',t('查看战报','Raid log'),()=>{reload();open();});
    action(nav,'',t('个人竞技','Solo'),()=>{leave();select(false);});
    if(innerWidth>=840)input.focus({preventScroll:true});
  }
  function aidEffect(role){
    return [null,t('稳住锁链','Steadier chain'),t('定住巨臂','Arm frozen'),
      t('压缩机群','Drones grouped'),t('更易拦截','Slower missiles'),t('延长破译','Extra decode time'),
      t('解除防护','Guard opened'),t('更易追踪','Slower decoys'),t('延长开火时间','Longer firing window')][role];
  }
  function support(parent,r){
    const row=add(parent,'div',r.supports.length>1?'baton-support duo':'baton-support');
    if(r.supports.length){
      if(r.supports.length>2){
        // The last cannon can call in most of the squad. Full credits stay in the log.
        add(row,'b','',quantity(r.supports.length,'次队友支援','wing assist'));
        for(const help of r.supports.slice(-2))name(row,help.name);
        add(row,'span','',t('等','+'+(r.supports.length-2)));
      }else{
        for(const [i,help] of r.supports.entries()){
          if(i)add(row,'span','','＋');
          const unit=add(row,'div','baton-helper tier-'+help.grade);
          name(unit,help.name);
          const save=help.kind==='save';
          const title=save?t('护翼救杯','CUP SAVE'):Relay.aid(help.role,t);
          const effect=r.supports.length===1&&!save?' · '+aidEffect(help.role):'';
          add(unit,'b','',title+effect);
        }
      }
      if(r.early)add(row,'span','',t('＋ 现场报点','+ CROWD'));
    }else if(r.nextRole===r.role+1){
      add(row,'b','',t('下一棒：','NEXT: ')+Relay.aid(r.role,t)+' · '+aidEffect(r.role));
    }else if(r.previous){
      add(row,'span','',t('上一棒','AFTER'));
      name(row,r.previous);
      add(row,'b','',t('战果已保留','DAMAGE CARRIED OVER'));
    }else{
      add(row,'b','',t('全场共用一条血量，战果传给下一棒。','One boss. Every hit carries over.'));
    }
  }
  function handoff(g){
    const r=g.raid;
    result.dataset.sector=r.nextStage;
    const air=add(result,'div','baton-air');
    add(air,'strong','',format(r.full));
    add(air,'span','',duration(r.full));
    add(air,'span','',label(r));
    const row=add(result,'div','baton-health');
    const life=add(row,'strong');
    add(life,'span','',t('博士','BOSS'));
    life.append(hp(r.startHp,r.max)+' → '+hp(r.hp,r.max));
    wings(row,r);bar(row,r);
    const recap=add(result,'div','baton-recap');
    const partial=r.progress&&r.goal?r.progress+' / '+r.goal:'';
    const feat=g.won?Relay.feat(r.role,t):t('战果保留','BANKED')+(partial?' · '+partial:'');
    add(recap,'h2','',feat);
    const impact=add(recap,'strong');
    impact.append('−'+fmt(r.damage));add(impact,'span','','HP');
    support(recap,r);

    const strip=add(result,'div','baton-strip');
    const from=add(strip,'div','baton-from');
    add(from,'span','',leg(r.turn)+' · '+Relay.role(r.role,t));
    const pilot=name(from,g.name);
    if(Array.from(g.name).length>6)pilot.classList.add('long-name');
    quality(from,r);
    add(strip,'i','baton-arrow');
    const to=add(strip,'div','baton-to');
    const next=r.nextProgress?t('续战','RESUME'):t('接棒','NEXT');
    add(to,'span','',next+'  /  '+leg(r.turn+1));
    add(to,'strong','',Relay.role(r.nextRole,t));
    add(to,'b','baton-ultimate',t('绝招 · ','ULT · ')+Relay.ultimate(r.nextRole,t));
    add(result,'strong','baton-task',Relay.task(r.nextRole,t));
    if(!spectator){enlist();return;}
    const invitation=add(result,'div','baton-invite');
    add(invitation,'strong','',r.nextRole===9?t('谁来开炮？','WHO WILL FIRE?'):t('下一棒，就等你！','YOU’RE UP NEXT!'));
    const cheer=r.nextRole===6?t('按顺序念出亮起的数字！','Read the glowing numbers in order!'):
      [2,5,8].includes(r.nextRole)?t('大屏先亮金环，喊出它的方位！','See gold first? Shout left, center or right!'):
      r.nextRole===9?t('先报方位，再一起倒数！','Call the target, then count down!'):
      t('到操作台，输入昵称，接过这一棒。','Step up to the station. Take the next run.');
    add(invitation,'span','',cheer);
  }
  function report(g){
    const r=g.raid;
    $('summary').classList.remove('lost','has-return');
    $('summary').classList.toggle('raid-finish',!!r.final);
    $('summary').classList.toggle('raid-pass',!r.final);
    result.replaceChildren();
    if(!r.final){handoff(g);return;}
    $('home').textContent=t('开启下一轮','Next raid');
    const lead=add(result,'div','raid-event');
    add(lead,'span','',format(r.full)+' #'+two(r.number));
    add(lead,'b','',t('全队 '+r.team.length+' 棒',r.team.length+' RUNS'));
    quality(lead,r);
    add(result,'h2','',t('全场合力 · 讨伐成功！','BOSS DEFEATED!'));
    name(result,g.name);
    const score=add(result,'div','raid-impact');
    add(score,'strong','',fmt(r.damage));
    add(score,'span','',r.bonus?t('含合击 +','STRIKE +')+fmt(r.bonus):t('本棒伤害','RUN DMG'));
    const stats=add(result,'div','raid-statline');
    stat(stats,fmt(r.max),t('全场伤害','Team damage'));
    stat(stats,clock(r.elapsed),t('战役用时','Raid time'));
    stat(stats,r.team.reduce((n,p)=>n+p.helpers.length,0),t('队友支援','Team assists'));
    const strip=add(result,'div','raid-delta');
    add(strip,'span','',t('博士生命','BOSS HP'));
    add(strip,'strong','',hp(r.startHp,r.max)+'  →  '+hp(r.hp,r.max));
    bar(result,r);
    Honors.summary(result,r,t,spectator);
  }

  function isOpen(){return !!desk?.open;}
  function close(){if(isOpen())desk.close();}
  function open(){
    if(!desk||isOpen())return;
    confirming='';renderDesk();desk.showModal();
  }
  function management(parent){
    const box=add(parent,'div','raid-manage');
    BoothOps.controls(box,{add,action,t,state,manage,format,duration,tasks,hp,stat,reload});
    const bar=add(box,'div','raid-options');
    action(bar,'alt',t('刷新','Refresh'),()=>{confirming='';reload?.();renderDesk();});
    action(bar,'alt',t('个人榜','Solo scores'),()=>{close();Board.open();});
    if(state.memory)return;
    if(state.busy){
      add(bar,'span','',t('战斗中，暂不可重置。','Reset locked during play.'));
    }else if(confirming){
      const reset=confirming==='reset';
      add(bar,'strong','',reset?t('只丢弃当前讨伐进度？','Discard this raid only?'):t('清空两种讨伐进度和今日战报？','Erase both slots and today’s raids?'));
      action(bar,'alt',t('取消','Cancel'),()=>{confirming='';renderDesk();}).focus();
      action(bar,'alt rank-delete',t('确认','Confirm'),()=>{
        const command=confirming;confirming='';manage(command);renderDesk();
      });
    }else{
      for(const cmd of ['reset','clear']){
        action(bar,'alt',cmd==='reset'?t('重开本轮','Restart raid'):t('清空讨伐','Clear raids'),()=>{
          confirming=cmd;renderDesk();
        });
      }
    }
  }
  function details(parent,entry,lead){
    const team=entry.team;
    const item=add(parent,'details','raid-log');
    const header=add(item,'summary');
    add(header,'strong','',format(entry.full)+' #'+two(entry.number));
    add(header,'span','',lead);
    if(team.length){
      const bonus=entry.max-(entry.hp||0)-team.reduce((n,p)=>n+p.damage,0);
      const info=add(item,'p');
      if(entry.last){
        add(info,'span','',t('最后一击：','Final hit: '));
        add(info,'bdi','',entry.last);
        add(info,'span','','  ·  ');
      }
      const total=team.reduce((n,p)=>n+p.helpers.length,0);
      add(info,'span','',quantity(total,'次队友支援','team assist'));
      const early=team.reduce((n,p)=>n+p.links,0);
      if(early)add(info,'span','','  ·  '+quantity(early,'次提前命中','early hit'));
      if(entry.strikes){
        const credit=quantity(entry.strikes,'次合击','strike')+' +'+fmt(bonus);
        add(info,'span','','  ·  '+credit);
      }
      if(entry.last)Honors.history(item,entry,t);
      const grid=add(item,'table','rank-grid');
      const tr=grid.createTHead().insertRow();
      const headings=['#',t('玩家','Player'),t('职业','Role'),t('个人伤害','DMG'),t('光翼 · 技巧','Wing · Style'),t('支援者','Assisted by'),t('连击','Combo')];
      for(const title of headings)add(tr,'th','',title).scope='col';
      const body=grid.createTBody();
      team.forEach((p,i)=>{
        const row=body.insertRow();
        add(row,'td','',two(i+1));
        const player=add(row,'td');name(player,p.name);
        quality(player,p);
        add(row,'td','',Relay.role(p.role,t));
        add(row,'td','',fmt(p.damage));
        quality(add(row,'td'),p);
        const wing=add(row,'td','',p.helpers.length?'':'—');
        for(const helper of p.helpers)name(wing,helper);
        add(row,'td','',p.combo+'×');
      });
    }else add(item,'p','',t('等待首位挑战者。','Waiting for the first challenger.'));
    return item;
  }
  function renderDesk(){
    desk.replaceChildren();
    const panel=add(desk,'div','rank-panel');
    const head=add(panel,'div','rank-head');
    add(head,'h2','',staff?t('展台控制台','Booth control'):t('今日讨伐战报','Today’s raids')).id='raid-log-title';
    action(head,'alt rank-back',staff?t('EN','中文'):t('返回','Back'),()=>{
      if(staff)$('lang').click();else close();
    });
    add(head,'span','',staff?t('今日 · 本机','TODAY · LOCAL'):t('每日重置','Resets daily'));
    if(state.memory)add(panel,'p','raid-memory',t('仅临时记录，刷新后会丢失。','Memory only. Reloading clears these results.'));
    if(staff)management(panel);
    const records=state.history;
    if(!staff){
      const all=add(panel,'div','raid-statline');
      const metrics=boothStats(state);
      stat(all,records.length,t('已击败','Raids cleared'));
      stat(all,metrics.runs,t('参战人次','Runs'));
      stat(all,fmt(metrics.damage),t('累计伤害','Total damage'));
    }
    legend(panel);
    const lead=t('本轮 ','LIVE ')+hp(state.hp,state.max)+'  ·  '+quantity(state.team.length,'棒','run');
    details(panel,state,lead).open=!staff&&!!state.team.length;
    if(state.parked)details(panel,state.parked,t('已暂存 ','SAVED ')+hp(state.parked.hp,state.parked.max)+' · '+quantity(state.parked.team.length,'棒','run'));
    for(const r of records){
      details(panel,r,quantity(r.count,'棒','run')+'  ·  '+clock(r.elapsed)+'  ·  MVP '+r.mvp);
    }
  }
  function init(options){
    ({staff,spectator,t,manage,select,pass,refresh:reload}=options);
    result=document.createElement('div');result.className='raid-result';
    document.querySelector('#summary .actions').before(result);
    if(spectator){
      wall=add($('lobby'),'div','raid-wall');
      return;
    }
    tabs=add($('lobby'),'div','raid-tabs');
    tabs.setAttribute('role','group');
    raid=action(tabs,'','',()=>options.select(true));
    solo=action(tabs,'','',()=>options.select(false));
    meter=document.createElement('div');meter.className='raid-meter';
    $('tag').before(meter);
    $('ranks').addEventListener('click',()=>{if(active)open();});
    desk=add($('game'),'dialog','rank-dialog raid-desk');
    desk.setAttribute('aria-labelledby','raid-log-title');
    if(staff){
      desk.classList.add('ops-desk');
      desk.addEventListener('cancel',e=>e.preventDefault());
      Board.close();openStaff=true;
      const scores=document.querySelector('.rank-dialog:not(.raid-desk)');
      back=action(scores,'alt raid-return','',()=>{Board.close();open();});
      scores.addEventListener('close',()=>{if(state&&!Board.isOpen())open();});
    }
  }
  return {init,refresh,report,isOpen,close};
})();
