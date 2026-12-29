'use strict';

// Count completed attempts, not unique people. A handoff is not combat time.
function boothStats(state){
  const groups=[state,...state.history];
  if(state.parked)groups.push(state.parked);
  let runs=0,misses=0,early=0,seconds=0,timed=0,damage=0;
  for(const raid of groups){
    damage+=raid.max-(raid.hp||0);
    for(const p of raid.team){
      runs++;if(!p.won)misses++;
      early+=p.links||0;
      if(Number.isFinite(p.durationMs)){seconds+=p.durationMs/1000;timed++;}
    }
  }
  return {runs,early,damage,failed:runs?Math.round(100*misses/runs):null,
    mean:timed?Math.round(10*seconds/timed)/10:null};
}

const BoothOps=(()=>{
  let env,channel,room,probing=false;
  const peers=new Map(),opened={};
  const roles=['station','wall'];

  function init(options){
    env=options;
    const {staff,spectator,raids,mode,campaign,booth,activate}=env;
    if(!staff&&!spectator){
      let pending=false;
      const sync=()=>{
        if(!pending)return;
        if(mode()==='home'||(campaign()&&mode()==='result')){
          pending=false;activate();
        }
      };
      window.addEventListener('storage',event=>{
        if(event.key!==raids.key||!event.newValue)return;
        // A handoff is a result, not a lobby: explicitly leave the OLD recap.
        try{
          const fresh=JSON.parse(event.newValue),prior=JSON.parse(event.oldValue||'{}');
          if(!fresh.revision||fresh.revision===prior?.revision||fresh.owner)return;
        }catch{return;}
        pending=true;sync();
      });
      setInterval(sync,450);
    }
    if(location.protocol!=='file:'&&window.BroadcastChannel){
      channel=new BroadcastChannel('skybreak.operations.v7');
    }
    if(staff){
      if(channel){
        channel.onmessage=({data})=>{
          if(!data||!roles.includes(data.role)||typeof data.id!=='string')return;
          if(data.left)peers.delete(data.id);
          else peers.set(data.id,{...data,seen:performance.now()});
          draw();
        };
        probing=true;
        channel.postMessage({poll:true});
        setTimeout(()=>{probing=false;draw();},420);
      }
      draw();
      setInterval(()=>{
        draw();
        if(!room?.bar.isConnected)return;
        const {state,reload}=room;
        if((state.busy&&Date.now()-state.beat>48000)||state.day!==new Date().toDateString())reload();
      },1500);
      return;
    }
    if(!channel)return;
    const id=Math.random().toString(36).slice(2);
    const role=spectator?'wall':'station';
    let live=true;
    function signal(){
      if(live)channel.postMessage({role,id,mode:mode(),raid:campaign(),visible:!document.hidden,linked:booth.online()});
    }
    channel.onmessage=e=>{if(e.data?.poll)signal();};
    document.addEventListener('visibilitychange',signal);
    window.addEventListener('pagehide',()=>{live=false;channel.postMessage({role,id,left:true});});
    window.addEventListener('pageshow',()=>{live=true;signal();});
    setInterval(signal,1350);signal();
  }

  // Some browsers allow only one new window per gesture. Reuse the desk for the wall.
  function projectHere(uri,t){
    const screenBox=document.createElement('dialog');
    screenBox.className='ops-project';
    const wall=document.createElement('iframe');
    wall.title=t('观众屏','Audience screen');
    wall.src=uri;
    const exit=document.createElement('button');
    exit.type='button';
    exit.textContent=t('返回控制台','Back to desk');
    const hint=document.createElement('p');
    hint.textContent=t('当前窗口用作观众屏，可拖到大屏。','This window is the audience display. Move it to the big screen.');
    screenBox.append(wall,hint,exit);
    document.body.append(screenBox);
    exit.onclick=()=>screenBox.close();
    screenBox.onclose=()=>{
      screenBox.remove();
      room.note.textContent=t('已返回控制台。点击观众屏可独立打开。','Click Audience to reopen it in a separate window.');
      draw();
    };
    screenBox.showModal();
  }
  function launch(request){
    const {t}=env;
    const targets=request?[request]:roles.filter(k=>!active(k).length);
    let blocked='',stationOpened=false;
    for(const role of targets){
      const handle=opened[role];
      if(handle&&!handle.closed){handle.focus();continue;}
      if(active(role).length)continue;
      const wall=role==='wall';
      const uri=(wall?'?screen&':'?')+'lang='+t('zh','en');
      const w=Math.floor(screen.availWidth/2);
      const x=(screen.availLeft||0)+(wall?w:0);
      const target=wall?'skybreak-7-audience':'skybreak-7-station';
      const popup=window.open(uri,target,'popup,left='+x+',top='+(screen.availTop||0)+',width='+w+',height='+screen.availHeight);
      if(popup){
        opened[role]=popup;
        if(!wall)stationOpened=true;
      }
      else if(wall&&stationOpened&&!request)projectHere(uri,t);
      else blocked=wall?t('观众屏','the audience'):t('玩家端','the station');
    }
    room.note.textContent=blocked?t('弹窗被拦截，请单独点击「'+blocked+'」打开。','Pop-up blocked. Click '+blocked+' button to open it.'):
      t('请保持两端可见，必要时把观众窗口拖到大屏。','Keep both windows visible. Move the audience window to the big screen.');
    draw();
  }
  const active=role=>Array.from(peers.values()).filter(p=>p.role===role);
  function draw(){
    if(!env||!room?.bar.isConnected)return;
    const {t}=env;
    for(const [id,p] of peers)if(performance.now()-p.seen>4900)peers.delete(id);
    const {bar,launchBoth,lights}=room;
    for(const role of roles){
      const rows=active(role),p=rows[0],many=rows.length>1;
      const {label,button}=lights[role];
      const mood=many?'warn':!p?'off':!p.visible?'warn':p.linked?'on':'wait';
      button.dataset.status=mood;
      const caption=role==='wall'?t('观众屏','Audience'):t('玩家端','Station');
      const phase=!channel?t('无法检测','No signal'):probing&&!p?t('检测中','Checking'):
        many?t(rows.length+' 个窗口',rows.length+' windows'):
        !p?t('点击开启','Open'):!p.visible?t('已隐藏','Hidden'):!p.raid?t('个人竞技','Solo'):
        !p.linked?t('待连接','Waiting'):role==='wall'?t('已同步','Linked'):
        p.mode==='playing'?t('战斗中','Playing'):p.mode==='result'?t('结算中','Result'):
        p.mode==='paused'?t('暂停','Paused'):t('待机','Ready');
      if(label.textContent!==phase)label.textContent=phase;
      button.disabled=probing||!!p&&(!opened[role]||opened[role].closed);
      button.title=caption+' · '+phase;
    }
    const both=roles.every(role=>active(role).length);
    launchBoth.disabled=probing||both;
    launchBoth.textContent=both?t('两端已开启','Both open'):t('启动双屏','Launch both');
    bar.dataset.connected=String(both);
  }
  function controls(box,options){
    const {add,action,t,state,manage,format,duration,tasks,hp,stat}=options;
    const bar=add(box,'div','ops-line');
    const lights={};
    for(const role of roles){
      const button=action(bar,'ops-light','',()=>launch(role));
      button.id=role==='wall'?'opsWall':'opsStation';
      add(button,'i');
      add(button,'strong','',role==='wall'?t('观众屏','Audience'):t('玩家端','Station'));
      const label=add(button,'span','',t('检测中','Checking'));
      lights[role]={label,button};
    }
    const launchBoth=action(bar,'ops-start',t('启动双屏','Launch both'),()=>launch());
    launchBoth.id='opsLaunch';
    const note=add(box,'p','ops-notice',t('同一浏览器打开两端，保持可见。','Open in the same browser and keep both screens visible.'));
    note.setAttribute('role','status');
    room={...options,bar,launchBoth,note,lights};
    draw();
    const slots=add(box,'div','ops-slots');
    for(const full of [false,true]){
      const current=state.full===full;
      const lane=current?state:state.parked;
      const button=action(slots,'ops-slot','',()=>manage('switch',full));
      button.id=full?'opsFull':'opsFlash';
      button.disabled=current||state.busy||state.memory;
      button.setAttribute('aria-pressed',String(current));
      const title=add(button,'span','ops-route');
      add(title,'b','',format(full));
      add(title,'em','',duration(full));
      const status=current?(state.busy?t('战斗中','LIVE'):t('当前','ACTIVE')):
        lane?t('恢复','RESUME'):t('切换','SWITCH');
      add(button,'b','ops-flag',status);
      const progress=lane?t('第 '+(lane.team.length+1)+' 棒','Run '+(lane.team.length+1))+
        '   /   '+t('已完成 ','Cleared ')+lane.done+' / '+tasks(lane.pace)+'   /   HP '+hp(lane.hp,lane.max):
        t('新战场 · 独立进度','Fresh raid · separate slot');
      add(button,'span','ops-progress',progress);
    }
    const tip=state.busy?t('选手正在操作。切换已锁定，可预约下一轮。','Switch locked during a turn. Queue the next raid instead.'):
      state.memory?t('未连接共享存档，无法远控。','Shared storage unavailable. No remote control.'):
      t('换模式时自动保存当前战场，切回即可续战。','Switching parks this raid. Switch back to resume.');
    add(box,'p','ops-hint',tip);
    if((state.busy||state.nextFull!==state.full)&&!state.memory){
      const queue=add(box,'div','raid-speeds');
      add(queue,'strong','',t('下轮模式','Next raid'));
      for(const full of [false,true]){
        const opt=action(queue,'alt',format(full),()=>manage('format',full));
        opt.setAttribute('aria-pressed',String(state.nextFull===full));
      }
    }
    const queueing=state.busy||state.team.length;
    const resume=state.nextFull!==state.full&&state.parked;
    const speed=add(box,'div','raid-speeds');
    add(speed,'strong','',queueing?t('下轮任务数','Next length'):t('任务数','Missions'));
    for(const pace of [1,2,3]){
      const button=action(speed,'alt',String(tasks(pace)),()=>manage('pace',pace));
      button.disabled=state.memory||!!resume;
      button.setAttribute('aria-pressed',String((resume?resume.pace:state.nextPace)===pace));
    }
    add(speed,'span','ops-length',resume?t('下轮恢复暂存战局','Resuming saved slot next'):t('每 9 关合击一次','Team strike every 9 clears'));
    const metrics=boothStats(state);
    const stats=add(box,'div','raid-statline ops-stats');
    stat(stats,metrics.runs,t('已结算棒数','Runs'));
    stat(stats,metrics.mean===null?'—':metrics.mean+'s',t('平均战斗','Avg. play'));
    stat(stats,metrics.failed===null?'—':metrics.failed+'%',t('未过关率','Uncleared'));
    stat(stats,metrics.early,t('提前命中','Early calls'));
    stat(stats,state.history.length,t('已击败','Victories'));
  }
  return {init,controls};
})();
