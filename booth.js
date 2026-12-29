'use strict';

// Local only: a second browser window, on the same origin and browser profile.
function createBooth({spectator,staff,t,receive,snapshot,paint,leader,cleared=()=>null}) {
  const $=id=>document.getElementById(id);
  const bus=location.protocol!=='file:' && window.BroadcastChannel && !staff
    ? new BroadcastChannel('skybreak.crown.v7'):null;
  let heartbeat=-10000, lastSend=-10000, seen=-10000;
  const online=()=>performance.now()-seen<4400;
  let reel=[],playback=null,queued=null,playerId='',lastMode='home';
  let best=null,celebration=null;
  let finish=[],champion=null,idleAt=0,attracting=false;
  let picture=null,stream=null,session='',showUntil=0,enabled=false,withdrawUntil=0;
  const video=document.createElement('video');
  video.muted=true;video.playsInline=true;

  function stopCamera(){
    stream?.getTracks().forEach(track=>track.stop());
    stream=null;video.srcObject=null;
  }
  function discard(){
    picture=null;
    for(const key of ['preview','spotlight'])$(key).removeAttribute('src');
    $('photoReview').hidden=$('spotlight').hidden=true;
    showUntil=0;
  }
  function reset(){
    if(withdrawUntil)withdraw();
    discard();stopCamera();session='';enabled=false;
    $('snap').classList.remove('on');
  }
  $('snap').onclick=()=>{
    if(enabled){reset();return;}
    if(!online() || !navigator.mediaDevices?.getUserMedia)return;
    if(!confirm(t('允许摄像头在本局首次命中时拍一张照片？赛后先由你查看，只有再次同意才会在本机观众屏显示 6 秒。不保存照片。','Take one picture at your first hit? You review it first. Only a second approval shows it for 6 seconds on the local audience display. No photos saved.')))return;
    const token=session=crypto.randomUUID();
    enabled=true;
    $('snap').classList.add('on');
    navigator.mediaDevices.getUserMedia({video:{width:640,height:480},audio:false}).then(async source=>{
      if(token!==session){source.getTracks().forEach(track=>track.stop());return;}
      stream=source;video.srcObject=source;await video.play();
    }).catch(()=>{
      if(token===session){
        reset();
        if(lastMode==='home')alert(t('无法开启摄像头，可照常游戏。','Camera unavailable. Play without a photo.'));
      }
    });
  };
  function capture(){
    if(!enabled)return;
    session='';enabled=false;
    try{
      if(stream && video.readyState>=2 && online()){
        const canvas=document.createElement('canvas');
        canvas.width=480;canvas.height=Math.round(480*video.videoHeight/video.videoWidth);
        const c=canvas.getContext('2d');
        c.translate(480,0);c.scale(-1,1);c.drawImage(video,0,0,480,canvas.height);
        picture=canvas.toDataURL('image/jpeg',.85);
      }
    }finally{stopCamera();}
  }
  function review(){
    if(!picture||!online())return;
    $('preview').src=picture;$('photoReview').hidden=false;
    $('showPhoto').textContent=t('同意上屏 6 秒','Show for 6s');
    $('discard').textContent=t('删除','Delete');
  }
  $('showPhoto').onclick=()=>{
    if(picture && online() && lastMode==='result'){
      bus.postMessage({type:'photo',id:playerId,picture});
      $('withdraw').textContent=t('已发送合影 · 点击撤下','Photo sent · Take down');
      $('withdraw').hidden=false;
      withdrawUntil=performance.now()+10000;
    }
    discard();
  };
  function withdraw(){
    bus.postMessage({type:'withdraw',id:playerId});
    withdrawUntil=0;
    $('withdraw').hidden=true;
  }
  $('withdraw').onclick=withdraw;
  $('discard').onclick=discard;
  function publish(force=false){
    if(!bus||spectator)return;
    const now=performance.now();
    const state=snapshot();
    if(!force && now-lastSend<(state.mode==='playing'?33:950))return;
    const previousId=playerId;
    lastSend=now;lastMode=state.mode;playerId=state.id;
    if(!online() || !force && state.mode==='home')return;
    const {trace,reactions,...g}=state.g||{};
    bus.postMessage({...state,g:state.g?g:null,type:'display',previousId});
  }
  function audience(data){
    const {mode,g,id}=data;
    const now=performance.now();
    if(data.type==='withdraw' && id===playerId){discard();return;}
    if(data.type==='photo'){
      if(id===playerId && lastMode==='result' && data.picture?.startsWith('data:image/jpeg;base64,')){
        $('spotlight').src=data.picture;showUntil=now+6000;$('spotlight').hidden=false;
      }
      return;
    }
    if(data.type!=='display')return;
    // A second idle lobby also hears the heartbeat. Only the active run can hand off.
    if(mode==='home' && playerId && data.previousId!==playerId)return;
    seen=now;
    if(mode==='home' && lastMode!=='home')idleAt=now;
    if(mode!=='home')stopAttract();
    if(id!==playerId || mode==='home'){
      discard();reel=[];finish=[];best=playback=queued=null;playerId=id;
    }
    if(mode==='playing' && g && !g.finished && !g.raid){
      if(g.phase==='win'&&!g.runback && finish.length<112)finish.push(g);
      if(g.phase==='fight'||g.age<1.04){
        reel.push(data);
        while(reel.length>125 || g.clock-reel[0].g.clock>2.7)reel.shift();
        // Keep a single short highlight: favor a lead change, save or streak over raw score.
        const shot=g.shot;
        if(shot?.hit && shot.kind!=='final' && g.clock-shot.at<.29){
          const weight=(g.clock-g.glory<.5?7:0)+(g.clock-g.rescue<1?5:0)+
            (shot.surge?4:shot.broken?3:shot.critical?2:1);
          if(!best || weight>best.weight)best={weight,at:shot.at,clip:reel.slice(-18)};
        }
        if(best && g.clock>best.at && g.clock-best.at<.52 && best.clip.at(-1)!==data)best.clip.push(data);
      }
    }
    if(mode==='result' && lastMode!=='result' && g?.raid?.final){
      // Keep only the most recent real raid finish for the idle wall, never its photo.
      celebration={game:g,day:new Date().toDateString()};
    }
    if(mode==='result' && lastMode==='playing' && reel.length>=12 && !g.raid){
      if(g.record && g.entryId && !g.runback && finish.length>=12 && finish.at(-1).age>2.4){
        // Only display snapshots, never camera frames. Keep at most one champion finish.
        champion={frames:finish,id:g.entryId,score:g.score,name:g.name,day:new Date().toDateString()};
      }
      const extra=best && best.weight>=3 && g.clock-best.at>5 && best.clip.length>=8?best.clip:[];
      const clip=g.won?extra.concat(reel):extra;
      if(clip.length)playback={start:now,clip,duration:g.won?3600:1800};
      best=null;reel=[];
    }
    lastMode=mode;
    if(playback)queued=data;
    else receive(data);
  }
  function stopAttract(){
    if(!attracting)return;
    attracting=false;
    $('lobby').hidden=false;
  }
  function attract(now){
    const elapsed=now-idleAt;
    if(lastMode!=='home'||elapsed<7200)return;
    if(celebration){
      const {game,day}=celebration;
      if(cleared()===game.raid.number && day===new Date().toDateString()){
        const offset=(elapsed-7200)%22500;
        if(offset>=7600){stopAttract();return;}
        attracting=true;$('lobby').hidden=true;
        const age=.74+offset/1000;
        paint({...game,finished:false,age,clock:game.blastAt+age},null,true);
        return;
      }
      celebration=null;stopAttract();
    }
    if(!champion)return;
    const target=leader();
    if(!target || target.id!==champion.id || target.name!==champion.name ||
       target.score!==champion.score || champion.day!==new Date().toDateString()){
      champion=null;stopAttract();return;
    }
    const t=(elapsed-7200)%16200;
    if(t>=5400){stopAttract();return;}
    if(!attracting){
      attracting=true;
      $('lobby').hidden=true;
    }
    const frames=champion.frames;
    paint(frames[Math.min(frames.length-1,Math.floor(frames.length*t/4050))],null,true);
  }
  function tick(now){
    if(!bus)return;
    if(!spectator){
      if(withdrawUntil && now>withdrawUntil)withdraw();
      if(now-heartbeat>750){
        heartbeat=now;
        $('snap').hidden=!online()||!navigator.mediaDevices?.getUserMedia;
        if(!online()&&enabled)reset();
      }
      publish();return;
    }
    if(now-heartbeat>1300){
      heartbeat=now;bus.postMessage({type:'ready'});
      if(!online() && lastMode!=='home')audience({type:'display',mode:'home',id:'',previousId:playerId});
    }
    attract(now);
    if(playback){
      const clip=playback.clip;
      const p=Math.max(0,now-playback.start)/playback.duration;
      if(p<1){
        const f=clip[Math.floor(clip.length*p)];
        paint(f.g,f.cursor,true);
      }else{
        playback=null;receive(queued);queued=null;
        if(showUntil)showUntil=now+6000;
      }
    }
    if(showUntil && now>showUntil){
      discard();
      bus.postMessage({type:'photoEnded',id:playerId});
    }
  }
  if(bus)bus.onmessage=e=>{
    if(spectator)audience(e.data);
    else if(e.data.type==='photoEnded' && e.data.id===playerId){
      $('withdraw').hidden=true;withdrawUntil=0;
    }
    else if(e.data.type==='ready'){
      seen=performance.now();publish(true);
    }
  };
  window.addEventListener('pagehide',()=>{
    reset();
    if(bus && !spectator)bus.postMessage({type:'display',mode:'home',id:'',previousId:playerId});
  });
  $('cast').hidden=!bus || spectator;
  return {online,tick,publish,capture,review,reset,available:!!bus};
}
