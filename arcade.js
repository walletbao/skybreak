'use strict';

async function boot(){
  const $=id=>document.getElementById(id);
  const params=new URLSearchParams(location.search);
  if(params.has('showcase')){
    await Showcase.boot(params);
    return;
  }
  const spectator=params.has('screen'), staff=!spectator&&params.has('staff');
  const stage=$('stage');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let english=params.get('lang')==='en' || (!params.has('lang') && !navigator.language.startsWith('zh'));
  const t=(zh,en)=>english?en:zh;
  let campaign=params.get('mode')!=='solo';
  let storage;
  try{storage=window.localStorage;}catch{}
  const raids=createRaidStore(storage);
  if(!staff&&!spectator&&campaign&&['full','flash'].includes(params.get('format'))){
    raids.manage('switch',params.get('format')==='full');
    // A reload after a staff switch must not silently restore the URL's old slot.
    const url=new URL(location.href);
    url.searchParams.delete('format');
    history.replaceState(null,'',url);
  }
  let latestRaid=null,temporaryLobby=null,lastDraw=0,passAt=0;
  const fmt=new Intl.NumberFormat('en-US').format;
  let g=null,rival=null,id='',cursor=null,pressed=null,target=[],pointer=null;
  let mode='home',muted=false,last=0,lastInput=performance.now(),deadline=0,loaded=false;
  const art={};
  if(spectator)$('game').classList.add('spectator');
  Board.init({spectator,t});Rival.init({spectator,t});
  RaidUI.init({spectator,staff,t,refresh:record,pass,
    select(active){
      if(mode!=='home'||spectator)return;
      campaign=active;labels();booth.publish(true);
    },
    manage(action,pace){
      if(staff || (action==='format' && !spectator && campaign && mode==='home')){
        raids.manage(staff?action:'select',pace);
        record();booth.publish(true);
      }
    }
  });
  const paint=arenaRenderer(stage,art,spectator,reduced,t);
  const booth=createBooth({spectator,staff,t,paint,receive,leader:()=>campaign?null:Scores.leader(),
    cleared:()=>campaign&&latestRaid,
    snapshot:()=>({mode,g,cursor,id,english,campaign,temporary:campaign&&mode==='home'?temporaryLobby:null})});
  function record(){
    Rival.refresh();
    if(loaded)$('launch').textContent=Scores.leader()?t('挑战擂主','BEAT THE CHAMP'):t('开始挑战','PLAY NOW');
    const state=raids.state();
    latestRaid=state.history[0]?.number;
    if(!spectator){
      // A storage-blocked player still owns a usable in-memory relay.
      temporaryLobby=state.memory?{number:state.number,hp:state.hp,max:state.max,memory:true,
        role:state.role,progress:state.progress,pace:state.pace,done:state.done,full:state.full,nextFull:state.nextFull,
        wings:state.wings,team:{length:state.team.length},history:latestRaid?[{number:latestRaid}]:[]}:null;
    }
    RaidUI.refresh(campaign,state);
  }
  function labels(){
    const words={
      title:t('守护冠军','CUP DEFENSE'),tag:t('点击金环，打断机械爪，守住奖杯！','Hit the gold rings. Break the claw. Save the cup!'),
      helpLabel:t('玩法','How to play'),castLabel:t('观众屏','Audience'),snapLabel:t('合影上屏','Photo'),
      privacy:booth.available?t('昵称和成绩会进入本机今日榜，并同步到观众屏','Name & score appear on today’s local board and audience screen.'):t('昵称和成绩会进入本机今日榜','Name & score appear on today’s local board.'),
      how:t('怎么守住奖杯？','How to defend'),got:t('明白了','Got it'),
      paused:t('比赛暂停','Paused'),resumeText:t('继续战斗','Resume'),exit:t('退出本局','Leave round'),
      againText:t('再来一局','Play again'),home:t('换人','Next'),rotate:t('横屏体验更佳','Rotate for a larger arena'),
      lang:english?'中':'EN',accuracyTitle:t('点射命中率','Accuracy'),chainTitle:t('最高连击','Best combo'),reactionTitle:t('平均点射','Avg. shot'),
      launch:loaded?t('开始挑战','PLAY NOW'):t('装配中…','Loading…')
    };
    for(const [key,word] of Object.entries(words))$(key).textContent=word;
    document.documentElement.lang=english?'en':'zh-CN';
    document.title='SKYBREAK 7.0 · '+(staff?t('展台管理','Booth desk'):spectator?t('观众屏','Audience'):campaign?t('全场讨伐','Crowd raid'):words.title);
    $('sprint').hidden=staff||spectator||!campaign;
    $('sprint').href='?showcase&lang='+(english?'en':'zh');
    $('sprintTitle').textContent=t('双屏体验赛','PLAY THE DEMO');
    $('sprintLabel').textContent=t('一人接三棒 · 单屏试玩','Three roles · One screen');
    $('game').setAttribute('aria-label',campaign?t('全场讨伐','Crowd raid'):words.title);
    stage.setAttribute('aria-label',words.tag);
    $('name').placeholder=t('公开昵称（选填）','Public name (optional)');
    $('name').setAttribute('aria-label',$('name').placeholder);
    $('cast').href='?screen&lang='+(english?'en':'zh')+(campaign?'':'&mode=solo');
    const list=campaign?[
      [t('打金环，守住奖杯','Hit gold, defend the cup'),t('打金环，避开红盾。按住跟枪，温度或张力逼近红线时松开，再次按住。','Tap gold, dodge red. Hold to track; release near the redline, then hold again.')],
      [t('听观众报方向或数字','Listen for a lane or number'),t('大屏先亮，按顺序报点。整组抢答加 900 基础伤害。没人喊就等提示。','The crowd sees gold first. Hit early for 900 damage or wait for the reveal.')],
      [t('九翼合击，接力打倒博士','Nine wings, one strike'),t('过关点亮蓝翼，65 分紫翼。完成左上挑战且达到 90 分获金翼。失手由下一棒接手。','Win for Blue, 65 for Violet. Complete the feat and score 90 for Gold. The next player can rescue a loss.')]
    ]:[
      [t('打金环，拆掉机械指','Tap gold rings'),t('先拆爪，再拦截维修机、打碎腕锁。奖杯升满即失守，有一次护盾救场。','Disarm the claws, intercept repair bots and shoot wrist locks. One shield can save a stolen cup.')],
      [t('按住亮线，避开红叉','Hold on the bright cable'),t('跟住发光区给重炮充能。避开红叉。九连击可减慢夺杯。','Follow the glow, avoid red Xs. Chain nine hits to slow the lift.')],
      [t('击碎磁锁，择机开炮','Release the cannon'),t('击碎所有磁锁。红盾出现时停火，胸口变金环时点击发射！','Break the magnets. Wait out the red shield. Tap the gold core to fire!')]
    ];
    $('guide').replaceChildren(...list.map(([a,b])=>{
      const li=document.createElement('li'),strong=document.createElement('b');
      strong.textContent=a;li.append(strong,b);return li;
    }));
    toolLabels();Board.refresh();record();
  }
  function toolLabels(){
    const tools={sound:muted?t('打开音效 (M)','Unmute (M)'):t('关闭音效 (M)','Mute (M)'),
      expand:document.fullscreenElement?t('退出全屏','Exit full screen'):t('全屏 (F)','Full screen (F)'),pause:t('暂停 (Esc)','Pause (Esc)')};
    for(const [key,val] of Object.entries(tools)){$(key).title=val;$(key).setAttribute('aria-label',val);}
  }
  const sound=key=>{if(!muted && !spectator)MechSfx.play(key);};
  function unlock(cue='scan'){
    if(!muted && !spectator)MechSfx.unlock().then(ok=>{if(ok)sound(cue);});
  }
  function toggleSound(){
    muted=!muted;
    if(muted)MechSfx.stop();else unlock();
    $('sound').querySelector('use').setAttribute('href',muted?'#silent':'#audio');
    toolLabels();
  }
  function setMode(next){
    mode=next;
    $('game').dataset.mode=mode;
    $('lobby').hidden=mode!=='home';$('lobby').inert=false;
    $('rules').hidden=true;$('break').hidden=mode!=='paused';$('summary').hidden=mode!=='result';
    $('lang').hidden=mode!=='home'||spectator;
    $('pause').hidden=mode!=='playing'||spectator;
    $('sound').hidden=spectator || (mode==='playing'&&innerWidth<840);
    if(mode==='paused'){
      $('tip').textContent=spectator?t('等待选手继续比赛','Waiting for player'):
        Duel.hold(g)?t('按住并跟随亮线，避开红叉。','Hold and follow the lit cable. Avoid red Xs.'):t('打金环、避开红盾。别让夺杯进度达到 100%。','Hit gold, avoid red. Keep the lift below 100%.');
      deadline=performance.now()+30000;
    }
    if(mode==='result')report();
    if(mode==='home'){Board.refresh();record();}
    if(!spectator)booth.publish(true);
  }
  function report(){
    if(g.raid){
      passAt=performance.now();lastDraw=0;
      RaidUI.report(g);deadline=passAt+10000;
      if(!spectator){
        booth.review();
        if(g.raid.final)$('home').focus({preventScroll:true});
      }
      return;
    }
    $('summary').classList.toggle('lost',!g.won);
    $('verdict').textContent=(g.won?'VICTORY':'DEFEAT')+'  /  '+(g.won&&g.rank?t('今日第 '+g.rank+' 名','TODAY #'+g.rank):t('防守 ','WAVES ')+g.blocks+' / 4');
    $('outcome').textContent=g.won?t('守住了！','CUP SAVED!'):t('奖杯失守！','CUP LOST!');
    $('playerName').textContent=g.name;
    $('total').textContent=fmt(g.score);
    $('medal').textContent=g.won?(g.record?t('新纪录','RECORD'):g.shield?t('无伤防守','SHIELD INTACT'):t('绝地反击','COMEBACK')):t('再战','RETRY');
    $('chain').textContent=g.chain+'×';
    $('accuracy').textContent=g.accuracy+'%';
    $('reaction').textContent=g.reaction?g.reaction+' ms':'—';
    const offer=!g.runback && !g.won;
    $('summary').classList.toggle('has-return',offer);
    $('runback').hidden=!offer;
    $('secondChance').hidden=!offer;
    if(offer){
      $('task').textContent=[
        t('再拆剩下的机械指，补上最后一炮','Finish the claw. Fire the cannon.'),
        t('击破 1 道腕锁、3 架维修机，再开炮','One wrist lock, three drones, then fire.'),
        t('保留能量，充满后开炮','Keep your charge. Fill it and fire.'),
        g.exposed<0?t('打完剩余磁锁，变金再开炮','Finish the locks. Fire on gold.'):t('只打一次，等胸口变金','One clean shot. Wait for gold.')
      ][g.wave-1];
      $('offboard').textContent=t('9 秒内救回奖杯  /  不计排名','9s to save the cup  /  Unranked');
    }
    $('again').className=offer?'alt':'cta';
    $('againText').textContent=offer||g.runback?t('重开一局','Full run'):t('再来一局','Play again');
    $('rewindText').textContent=t('限时救杯','Run it back');
    Rival.report(g);
    deadline=performance.now()+20000;
    if(!spectator){booth.review();$(offer?'runback':'again').focus({preventScroll:true});}
  }
  function end(){
    MechSfx.stop();
    if(g.raid){
      g.accuracy=g.shots?Math.round(g.hits*100/g.shots):0;
      setMode('result');return;
    }
    const {record,rank,entry}=Scores.save(g);
    Object.assign(g,{record,rank,entryId:entry.id,accuracy:entry.accuracy,reaction:entry.reaction});
    setMode('result');
  }
  function receive(data){
    if(!loaded)return;
    if(typeof data.campaign==='boolean'&&data.campaign!==campaign){campaign=data.campaign;labels();}
    if(typeof data.english==='boolean' && data.english!==english){english=data.english;labels();}
    g=data.g;cursor=data.cursor;
    if(mode!==data.mode||id!==data.id)setMode(data.mode);
    id=data.id;
    if(g&&!(mode==='result'&&g.raid&&!g.raid.final&&!reduced&&lastDraw))paint(g,cursor);
    else if(campaign&&mode==='home'&&data.temporary){
      latestRaid=data.temporary.history[0]?.number;
      RaidUI.refresh(true,data.temporary);
    }else if(campaign&&mode==='home'&&latestRaid!==raids.state().history[0]?.number)record();
  }
  function frame(){
    if(!g)return;
    $('game').classList.toggle('cinematic',!g.finished&&(g.phase==='win'||g.phase==='rewind'));
    if(g.raid){
      if(g.phase==='signal'&&g.raid.heard===undefined)g.raid.heard=booth.online();
      const settled=g.raid.settled;
      raids.update(g);
      if(g.raid.detached){home();return;}
      if(!settled&&g.won)sound(g.raid.final?'raidWin':g.raid.strike?'raidStrike':
        g.raid.segmentEnd?(g.raid.role===3?'armBreak':'shieldBreak'):'raidHit');
      target=paint(g,cursor);return;
    }
    const previous=g.diff;
    g.diff=Scores.compare(rival,g);
    if(rival && g.diff>0 && previous<=0 && g.clock-g.glory>3 && g.started && !g.finished && !g.won){
      g.glory=g.clock;sound('lead');
    }
    target=paint(g,cursor);
  }
  function xy(e){
    const r=stage.getBoundingClientRect();
    return [(e.clientX-r.left)*1600/r.width,(e.clientY-r.top)*900/r.height];
  }
  function contact(){
    return Field.select(target,cursor,pointer==='touch'?Math.min(82,20*1600/stage.clientWidth):0);
  }
  function start(e=null,rematch=false){
    if(staff||spectator||!loaded||Board.isOpen()||RaidUI.isOpen()||!$('rules').hidden)return false;
    if(mode==='result'&&g?.raid){home();return false;}
    const retry=rematch && mode==='result'?Duel.runback(g):null;
    if(rematch&&!retry)return false;
    const previous=mode==='result'?g:null;
    if(previous){
      booth.reset();
      if(!previous.won&&!previous.runback)Scores.choose(retry?'taken':'restart');
    }
    $('name').blur();MechSfx.stop();unlock(retry?'rewind':'start');
    id=String(Date.now());
    const guest=()=>campaign?String(raids.state().team.length+1).padStart(2,'0'):Scores.guest();
    g=retry||Duel.create(previous?.name||Scores.cleanName($('name').value.trim()||t('挑战者 ','Pilot ')+guest()),english);
    if(campaign&&!raids.begin(g,id+'-'+Math.random())){
      g=null;id='';record();$('launch').textContent=t('已有选手上场','Station busy');return false;
    }
    rival=retry||campaign?null:Scores.leader();
    if(rival)g.rival={name:rival.name,score:rival.score,splits:rival.splits};
    cursor=!retry&&e?.detail&&e.pointerType!=='touch'?xy(e):null;
    pressed=pointer=target=null;
    last=lastInput=performance.now();frame();
    if(!g)return false;
    setMode('playing');
    return true;
  }
  function pass(nickname){
    if(mode!=='result'||spectator||!g?.raid||g.raid.final||RaidUI.isOpen())return;
    booth.reset();MechSfx.stop();$('name').value=nickname;
    mode='home';g=null;id='';
    if(!start())setMode('home');
  }
  function home(){
    if(spectator)return;
    Honors.close();
    raids.release(g);RaidUI.close();booth.reset();Board.close();MechSfx.stop();$('name').value='';
    g=cursor=target=pressed=rival=null;id='';
    setMode('home');
    if(campaign&&!staff&&innerWidth>=840)$('name').focus({preventScroll:true});
  }
  function pause(){
    if(spectator||mode!=='playing')return;
    g.holding=g.locked=false;pressed=cursor=null;
    booth.reset();MechSfx.stop();setMode('paused');
  }
  function resume(){
    if(spectator||mode!=='paused')return;
    last=lastInput=performance.now();setMode('playing');
  }
  labels();
  window.addEventListener('scoreschange',record);
  $('lang').onclick=()=>{english=!english;labels();booth.publish(true);};
  if(!spectator){
    window.addEventListener('pagehide',()=>raids.release(g));
    window.addEventListener('pageshow',e=>{
      if(e.persisted&&campaign)home();
    });
  }
  window.addEventListener('storage',e=>{if(e.key===raids.key&&mode==='home'&&campaign)record();});
  $('ranks').onclick=()=>{if(!campaign)Board.open();};
  $('cast').onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey)return;
    const viewer=window.open($('cast').href,'skybreak-7-audience','popup,width=1280,height=720');
    if(viewer){e.preventDefault();viewer.focus();}
  };
  $('help').onclick=()=>{$('rules').hidden=false;$('lobby').inert=true;$('got').focus();};
  $('got').onclick=()=>{$('rules').hidden=true;$('lobby').inert=false;$('help').focus();};
  $('join').onsubmit=e=>{e.preventDefault();if(mode==='home')start();};
  $('name').onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing&&!e.repeat){e.preventDefault();e.stopPropagation();start();}
  };
  $('start').onclick=e=>{e.preventDefault();if(mode==='home')start(e);};
  $('pause').onclick=pause;$('resume').onclick=resume;$('exit').onclick=home;
  $('runback').onclick=e=>start(e,true);
  $('again').onclick=start;$('home').onclick=home;$('sound').onclick=toggleSound;
  async function full(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{$('expand').hidden=true;}
  }
  $('expand').onclick=full;$('expand').hidden=!document.fullscreenEnabled;
  document.addEventListener('fullscreenchange',()=>{
    $('expand').querySelector('use').setAttribute('href',document.fullscreenElement?'#min':'#full');
    toolLabels();
  });
  for(const event of ['pointerdown','keydown','input'])document.addEventListener(event,()=>{lastInput=performance.now();});
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing||e.repeat||e.target.closest('input,a')||Board.isOpen()||RaidUI.isOpen()||Honors.isOpen())return;
    const k=e.key.toLowerCase();
    if(k==='f')full();
    if(spectator)return;
    if(k==='m')toggleSound();
    if(k==='enter'&&mode==='result'&&g?.raid&&!g.raid.final&&e.target.tagName!=='BUTTON'){
      e.preventDefault();pass($('batonName')?.value||'');return;
    }
    if(k==='enter'&&mode==='result'&&g?.raid&&(e.target===$('home')||e.target.tagName!=='BUTTON')){
      e.preventDefault();home();return;
    }
    if(k==='escape'||k===' '&&mode==='playing'){
      e.preventDefault();
      if(!$('rules').hidden)$('got').click();
      else if(mode==='paused')resume();
      else if(mode==='playing')pause();
    }
    if(k==='enter' && e.target.tagName!=='BUTTON' && (mode==='home'||mode==='result')){
      e.preventDefault();start();
    }
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&!spectator){pause();booth.reset();}
  });
  stage.onpointermove=e=>{
    if(spectator||mode!=='playing'||!e.isPrimary)return;
    if(e.pointerType!=='touch'||pressed===e.pointerId)cursor=xy(e);
  };
  stage.onpointerleave=()=>{if(pressed===null)cursor=null;};
  stage.oncontextmenu=e=>e.preventDefault();
  stage.onpointerdown=e=>{
    if(spectator || mode!=='playing'||e.button!==0||!e.isPrimary||!target)return;
    e.preventDefault();
    cursor=xy(e);pointer=e.pointerType;
    const first=!g.started;
    (g.raid?Relay:Duel).shoot(g,contact(),cursor,sound);
    if(first&&g.started)booth.capture();
    if(g.holding){pressed=e.pointerId;stage.setPointerCapture(pressed);}
    frame();booth.publish(true);
  };
  function release(e){
    if(spectator || !g)return;
    if(e.pointerType==='touch')cursor=null;
    if(pressed===e.pointerId){
      pressed=null;
      if(g.raid&&g.holding&&mode==='playing'&&e.type==='pointerup')Relay.release(g,sound);
      g.holding=g.locked=false;
    }
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(event,release);
  function tick(now){
    const dt=Math.max(0,Math.min(.3,(now-last)/1000));
    last=now;
    if(!spectator){
      if(mode==='playing'){
        if(!g.started&&now-lastInput>45000)home();
        else{
          (g.raid?Relay:Duel).update(g,dt,contact(),sound);
          if(!muted)MechSfx.update(g);
          frame();
          if(g?.finished)end();
        }
      }else if(mode==='result'&&g?.raid&&!g.raid.final){
        if(now-lastInput>45000){
          lastInput=now;home();
        }
      }else if(mode==='result'||mode==='paused'){
        if(mode==='result'&&Honors.isOpen())deadline=now+10000;
        const left=Math.ceil((deadline-now)/1000);
        if(mode==='result')$('reset').textContent=t(left+' 秒后自动换人','Next player in '+left+'s');
        if(left<=0)home();
      }else if(!staff&&!Honors.isOpen()&&now-lastInput>45000){
        lastInput=now;home();
      }
    }
    if(mode==='result'&&g?.raid&&!g.raid.final&&!reduced&&now-lastDraw>42){
      lastDraw=now;
      paint({...g,clock:g.clock+(now-passAt)/1000},null);
    }
    booth.tick(now);
    requestAnimationFrame(tick);
  }
  await Promise.all(['arena','body','heads','arm','props','runner','cannon','cover','brand'].map(async key=>{
    const img=new Image();img.src=key==='brand'?'brand.svg':'assets/'+key+'.png';
    await img.decode();art[key]=img;
  }));
  Honors.init(art);
  loaded=true;$('start').disabled=staff;labels();
  BoothOps.init({staff,spectator,t,raids,booth,home,mode:()=>mode,campaign:()=>campaign,
    activate:()=>{campaign=true;home();labels();}});
  requestAnimationFrame(tick);
}
boot().catch(error=>{
  console.error(error);
  document.getElementById('launch').textContent='加载失败 · Reload';
});
