'use strict';

// Three playable turns from one Flash raid. The other six are named demo teammates.
const Showcase=(()=>{
  const names=['LUX','KAI','NOVA','JET','ACE','DASH','LEO','ECHO','YOU'];
  const roles=[5,6,9];
  const samples=[79,94,68,95,null,null,78,94];
  const bonus=grade=>(.24*grade).toFixed(2);
  const two=n=>String(n).padStart(2,'0');
  const time=s=>two(Math.floor(s/60))+':'+two(s%60);

  function demo(now=Date.now){
    // Only this private string can be read or written by the usual raid store.
    let snapshot=null;
    const store=createRaidStore({getItem:()=>snapshot,setItem:(_,s)=>{snapshot=s;}},now);
    const team=samples.map((style,i)=>style==null?null:{
      role:i+1,name:names[i],won:true,grade:Relay.rank(style),style,links:0,
      damage:7000+style*19,combo:0,breaks:0,bots:0,helpers:[],progress:Relay.goal(i+1)
    });
    const initial=store.state();
    function begin(role,english,elapsed){
      const prior=team.slice(0,role-1);
      if(!roles.includes(role)||prior.includes(null))throw Error('Missing relay leg');
      const parts=Array(10).fill(0),crew={};
      for(const p of prior){parts[p.role]=1;crew[p.role]=p;}
      snapshot=JSON.stringify({...initial,role,done:prior.length,stage:Math.ceil(role/3),
        hp:initial.max-prior.reduce((v,p)=>v+p.damage,0),team:prior,wings:prior,crew,parts,
        startedAt:elapsed?now()-Math.round(elapsed*1000):0});
      const g=Duel.create(names[role-1],english);
      g.previewLeg=true;
      store.begin(g,'demo-'+role);
      return g;
    }
    function sync(g){
      const r=g.raid;
      if(g.phase==='signal')r.heard=true;
      if(r.settled)return;
      store.update(g);
      if(g.won)team[r.role-1]=r.team.at(-1);
    }
    return {begin,sync};
  }

  // The callout belongs to the audience monitor, never to the player's hit test.
  function cue(g,t){
    const r=g.raid,k=Relay.op(r);
    if(g.phase==='lose')return ['red',t('奖杯失守','CUP STOLEN'),t('从本棒重新挑战，保留队友的光翼。','Try this leg again. Your earlier wings are safe.')];
    if(g.won){
      if(r.role===5)return ['cyan',t('传给 DASH','PASS TO DASH'),
        t('ACE 的光翼让下一棒每位密码多出 ','ACE gives DASH +')+bonus(r.grade)+t(' 秒抢答。','s per digit.')];
      if(r.role===6)return ['cyan',t('护盾击穿','SHIELD DOWN'),
        t('LEO 和 ECHO 接力完成两棒演示。下一炮交给你。','Demo pilots LEO and ECHO cover 7 and 8. The last shot is yours.')];
      return ['gold',t('九翼合击','NINE AS ONE'),t('九个名字，一座奖杯。','Nine names. One cup.')];
    }
    if(g.phase==='signal'){
      if(r.guess!=null)return ['cyan',r.linked?'+900':t('已锁定','LOCKED'),t('继续击破金环。','Keep shooting gold.')];
      const lanes=[t('左','LEFT'),t('中','CENTER'),t('右','RIGHT')];
      const message=r.code?r.sequence.map((n,i)=>i<r.digit?'✓':n+1).join(' › '):lanes[r.signal];
      const tip=r.code?t('观众按顺序报数，玩家点对应数字。','Call the code in order. Tap the numbers on the player screen.'):
        t('大声报方向，玩家点对应格。','Shout the lane. Tap it on the player screen.');
      return ['call',message,g.age-r.badAt<.72?t('从头重试。','Try again from the start.'):tip];
    }
    if(g.phase==='countdown')return ['red',String(r.tick),t('全场一起倒数，等金环亮起。','Count with the crowd. Wait for gold.')];
    if(!g.started){
      if(r.role===5)return ['gold',t('点击金环','TAP GOLD'),t('四位队友已出战。首击开始计时。','Four pilots went first. Your first hit starts the clock.')];
      if(r.role===6)return ['gold',t('点金环破盾','TAP GOLD'),t('ACE 的光翼延长抢答时间。看观众屏报数。','ACE extended your code window. Watch the crowd screen.')];
      return ['gold',t('点击金环','TAP GOLD'),t('八翼就绪。打碎磁锁，拦导弹，再蓄能。','Eight wings ready. Break the locks, block missiles, then charge.')];
    }
    if((k==='ward'&&r.clocked<.91)||g.jam>0)return ['red',t('停火','HOLD FIRE'),t('避开红盾，等金环出现。','Wait for the shield to turn gold.')];
    if(Relay.flying(r)){
      if(r.role===5&&r.fleet.some(m=>m.life>=.58))return ['cyan',t('现在反弹','REFLECT NOW'),t('点击蓝圈把导弹打回去！','Shoot the cyan ring to send it back!')];
      if(r.role===5)return ['gold',t('等蓝圈','WAIT FOR CYAN'),t('点金环拦截，等到蓝圈再点可反弹。','Gold blocks. Wait for a cyan ring to reflect.')];
      return ['gold',t('拦截导弹','BLOCK'),t('点中每一发导弹。','Shoot every incoming missile.')];
    }
    if(k==='charge')return ['gold',t('按住金环','HOLD GOLD'),t('按住并跟随直到蓄满，倒数时松开。','Hold on the ring until full. Release at the countdown.')];
    if(k==='fire')return ['gold',t('发射！','FIRE NOW!'),t('点胸口金环，九翼齐射！','Tap the gold core to fire all nine wings!')];
    if(k==='gun')return ['gold',t('拆掉肩炮','BLAST IT'),t('反弹可以削甲。连点金环摧毁肩炮。','Each return strips armor. Keep tapping gold.')];
    if(k==='ward')return ['gold',t('打断反击','BREAK IT'),t('现在点金环！','Tap the gold ring now!')];
    return ['gold',t('点击金环','TAP GOLD'),Relay.task(r.role,t)];
  }

  async function boot(params){
    let en=params.get('lang')!=='zh';
    const t=(zh,english)=>en?english:zh;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const art={};
    await Promise.all(['arena','body','heads','arm','props','runner','cannon','brand'].map(async key=>{
      const img=new Image();
      img.src=key==='brand'?'brand.svg':'assets/'+key+'.png';
      await img.decode();art[key]=img;
    }));
    const root=document.createElement('main');
    root.className='sc';
    root.innerHTML=`
      <div class="sc-bar">
        <img src="brand.svg" alt="SKYBREAK">
        <div class="sc-title"><b id="sc-title"></b><span id="sc-desc"></span></div>
        <div class="sc-path"><span></span><span></span><span></span></div>
        <div class="sc-controls">
          <button id="sc-pause"><svg><use href="#hold"/></svg></button>
          <button id="sc-audio"><svg><use href="#audio"/></svg></button>
          <button id="sc-language"></button>
          <button id="sc-full"><svg><use href="#full"/></svg></button>
          <a id="sc-exit"></a>
        </div>
      </div>
      <div class="sc-split">
        <div class="sc-seat">
          <div class="sc-ribbon"><b id="sc-player"></b><span id="sc-role"></span><time id="sc-clock"></time></div>
          <canvas id="sc-stage" width="1600" height="900"></canvas>
          <div class="sc-overlay" hidden>
            <b id="sc-stop"></b><button id="sc-action"></button><button id="sc-restart"></button>
          </div>
        </div>
        <aside class="sc-crowd">
          <div class="sc-ribbon"><b id="sc-audience"></b><span id="sc-monitor"></span></div>
          <canvas id="sc-wall" width="1600" height="900"></canvas>
          <div class="sc-card">
            <div id="sc-tag"></div>
            <div class="sc-verb"><i></i><strong id="sc-cue" aria-live="polite"></strong></div>
            <p id="sc-detail"></p>
            <div id="sc-aid"></div>
            <button id="sc-again" hidden></button>
          </div>
        </aside>
      </div>
      <div class="sc-wings"></div>`;
    const $=id=>root.querySelector('#sc-'+id);
    const set=(id,value)=>{const el=$(id);if(el.textContent!==value)el.textContent=value;};
    const stage=$('stage'),wall=$('wall'),panel=root.querySelector('.sc-card');
    const overlay=root.querySelector('.sc-overlay');
    const roster=root.querySelector('.sc-wings');
    const path=root.querySelector('.sc-path');
    document.getElementById('game').hidden=true;
    document.body.classList.add('sc-page');
    document.body.append(root);
    const paint=arenaRenderer(stage,art,false,reduced,t),cast=arenaRenderer(wall,art,true,reduced,t);
    const units=names.map((name,i)=>{
      const el=document.createElement('div');
      el.innerHTML='<i></i><span>'+two(i+1)+'</span><b>'+name+'</b>';
      if(roles.includes(i+1))el.className='sc-human';
      roster.append(el);return el;
    });
    let game,run,elapsed,playing,paused,muted=false,index,last,lastCast=0;
    let marks,cursor,pressed,touch,reflected,calls;
    const sound=key=>{if(!muted)MechSfx.play(key);};
    const unlock=()=>{if(!muted)MechSfx.unlock().then(ok=>{if(ok)sound('start');});};
    const title=(id,label)=>{$(id).title=label;$(id).setAttribute('aria-label',label);};
    function labels(){
      document.documentElement.lang=en?'en':'zh-CN';
      document.title='SKYBREAK 7.0 · '+t('60 秒接力演示','60s relay demo');
      set('title',t('60 秒接力演示','60s RELAY DEMO'));
      set('desc',t('玩三棒 · 六名模拟队友 · 不计榜','3 playable legs · 6 demo allies · unranked'));
      [...path.children].forEach((el,i)=>{
        el.textContent=two(roles[i])+' '+[t('反导','Reflect'),t('破译','Decode'),t('齐射','Fire')][i];
      });
      title('pause',t('暂停 / 继续 (Esc)','Pause / resume (Esc)'));
      title('audio',muted?t('开启音效 (M)','Unmute (M)'):t('静音 (M)','Mute (M)'));
      title('full',t('全屏 (F)','Fullscreen (F)'));
      set('language',en?'中':'EN');
      set('exit',t('返回大厅','Lobby'));
      $('exit').href='?lang='+(en?'en':'zh');
      set('player',t('玩家屏','PLAYER'));
      set('audience',t('观众屏','CROWD'));
      set('monitor',t('提前报点','CALL FIRST'));
      set('restart',t('从头挑战','Restart demo'));
      set('again',t('再来一次','PLAY AGAIN'));
      title('stage',t('玩家屏，点击金环','Player view. Tap the gold rings.'));
      title('wall',t('观众屏，提前报出情报','Crowd view. Call the answers early.'));
      if(game){game.en=en;leg();}
    }
    function leg(){
      set('role',two(game.raid.role)+'  /  '+game.name+'  ·  '+Relay.role(game.raid.role,t));
      [...path.children].forEach((el,i)=>el.dataset.step=i===index?'now':i<index?'done':'');
      roster.dataset.count='';
    }
    function wings(){
      const r=game.raid;
      const key=r.role+'-'+r.wings.length;
      if(roster.dataset.count===key)return;
      roster.dataset.count=key;
      units.forEach((el,i)=>{
        const pilot=r.wings[i];
        el.dataset.state=pilot?'ready':i===r.role-1?'now':'';
        el.style.setProperty('--wing',pilot?Burst.color(pilot.grade):'');
        el.title=Relay.role(i+1,t)+' · '+(roles.includes(i+1)?t('亲自操作','Playable'):t('模拟队友','Demo ally'));
      });
    }
    function readout(){
      const g=game,r=g.raid,done=g.finished&&r.final;
      const secs=Math.ceil(60-elapsed);
      set('clock',r.final?t('用时 ','TIME ')+time(r.elapsed):secs>=0?time(secs):'+'+time(-secs));
      $('clock').classList.toggle('overtime',elapsed>60);
      const [tone,cueText,help]=cue(g,t);
      let note;
      if(r.role===5)note=t('反弹 ','REFLECTED  ')+r.reflections;
      if(r.role===6)note=g.won?t('抢答 ','EARLY CALLS  ')+r.links+' / 2':
        'ACE  +'+bonus(r.assistTier)+t(' 秒 / 位','s per digit');
      if(r.role===9)note=Relay.op(r)==='charge'?t('蓄力 ','POWER  ')+Math.floor(g.charge*100)+'%':
        t('光翼 ','WINGS  ')+r.wings.length+' / 9';
      if(panel.dataset.tone!==tone)panel.dataset.tone=tone;
      set('tag',done?t('演示完成','DEMO COMPLETE'):tone==='call'?t('大声报点','SHOUT THIS'):
        g.won?t('接力战果','TEAM PLAY'):t('本棒行动','YOUR MOVE'));
      set('cue',done?(elapsed<=60?t('限时成功','BEAT 60s!'):t('守杯成功','CUP SAVED')):cueText);
      set('detail',done?t('反弹 '+reflected+' 次，提前报点 '+calls+' 次。',reflected+' reflected · '+calls+' early calls'):help);
      set('aid',note);
      $('again').hidden=!done;
      $('aid').hidden=done;
      wings();
    }
    function render(force=false){
      // The booth handoff promises a saved checkpoint. Demo retries restart a leg.
      const frame=game.finished?{...game,finished:false}:game;
      marks=paint(frame,cursor);
      const now=performance.now();
      if(force||now-lastCast>65){
        cast(frame,cursor);lastCast=now;readout();
      }
    }
    function release(){
      if(pressed!=null&&stage.hasPointerCapture(pressed))stage.releasePointerCapture(pressed);
      pressed=null;
      if(game)game.holding=game.locked=false;
      if(touch)cursor=null;
    }
    function startLeg(i){
      release();
      index=i;game=run.begin(roles[i],en,elapsed);
      cursor=null;paused=false;overlay.hidden=true;$('pause').disabled=false;
      last=performance.now();leg();render(true);
    }
    function restart(){
      MechSfx.stop();elapsed=reflected=calls=0;playing=false;
      // Use the same active clock for the countdown and both victory screens.
      const epoch=Date.now();
      run=demo(()=>epoch+Math.round(elapsed*1000));startLeg(0);
    }
    function sync(){
      const r=game.raid;
      const fresh=!r.settled;
      run.sync(game);
      if(fresh&&game.won){
        if(r.role===5)reflected=r.reflections;
        calls+=r.links;
        sound(r.final?'raidWin':r.segmentEnd?'shieldBreak':'raidHit');
      }
    }
    function hold(){
      if(game.finished)return;
      paused=!paused;
      last=performance.now();release();MechSfx.stop();
      overlay.hidden=!paused;
      if(paused){set('stop',t('暂停','PAUSED'));set('action',t('继续','RESUME'));}
    }
    function tick(now){
      const delta=Math.max(0,(now-last)/1000);
      last=now;
      if(!paused&&!game.finished){
        if(playing&&!game.raid.final&&game.phase!=='lose')elapsed+=delta;
        const before=game.phase;
        Relay.update(game,Math.min(delta,.3),contact(),sound);
        if(!muted)MechSfx.update(game);
        sync();
        if(game.finished&&game.won&&!game.raid.final)startLeg(index+1);
        else{
          render(game.phase!==before||game.finished);
          if(game.finished){
            $('pause').disabled=true;
            if(!game.won){
              overlay.hidden=false;set('stop',t('再接再厉','CUP STOLEN'));
              set('action',t('重试本棒','RETRY LEG'));
            }
          }
        }
      }
      requestAnimationFrame(tick);
    }
    function contact(){
      return Field.select(marks,cursor,touch?Math.min(100,20*1600/stage.clientWidth):0);
    }
    const xy=e=>{
      const rect=stage.getBoundingClientRect();
      return [(e.clientX-rect.left)*1600/rect.width,(e.clientY-rect.top)*900/rect.height];
    };
    stage.onpointerdown=e=>{
      if(paused||game.finished||e.button!==0||!e.isPrimary)return;
      e.preventDefault();
      cursor=xy(e);touch=e.pointerType==='touch';
      if(!game.started)unlock();
      Relay.shoot(game,contact(),cursor,sound);
      if(game.started&&!playing){playing=true;last=performance.now();}
      if(game.holding){pressed=e.pointerId;stage.setPointerCapture(pressed);}
      sync();render(true);
    };
    stage.onpointermove=e=>{if(e.isPrimary&&(e.pointerType!=='touch'||pressed===e.pointerId))cursor=xy(e);};
    stage.onpointerleave=()=>{if(pressed==null)cursor=null;};
    stage.oncontextmenu=e=>e.preventDefault();
    for(const event of ['pointerup','pointercancel','lostpointercapture']){
      stage.addEventListener(event,e=>{if(e.pointerId===pressed||touch&&pressed==null)release();});
    }
    $('action').onclick=()=>{
      if(paused)hold();
      else{playing=false;startLeg(index);}
    };
    $('restart').onclick=$('again').onclick=restart;
    $('pause').onclick=hold;
    $('language').onclick=()=>{
      en=!en;labels();render(true);
      if(!overlay.hidden){
        set('stop',paused?t('暂停','PAUSED'):t('再接再厉','CUP STOLEN'));
        set('action',paused?t('继续','RESUME'):t('重试本棒','RETRY LEG'));
      }
    };
    $('audio').onclick=()=>{
      muted=!muted;
      if(muted)MechSfx.stop();else unlock();
      $('audio').querySelector('use').setAttribute('href',muted?'#silent':'#audio');labels();
    };
    $('full').hidden=!document.fullscreenEnabled;
    $('full').onclick=async()=>{
      try{
        if(document.fullscreenElement)await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      }catch{$('full').hidden=true;}
    };
    document.addEventListener('keydown',e=>{
      if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
      const key=e.key.toLowerCase();
      if(key==='escape')hold();
      if(key==='m')$('audio').click();
      if(key==='f')$('full').click();
    });
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&!paused)hold();});
    labels();restart();requestAnimationFrame(tick);
  }
  return {boot,demo,cue};
})();
