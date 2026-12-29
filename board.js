'use strict';

const Board=(()=>{
  let t,dialog,panel,spectator,staff,confirming=false;
  const points=entry=>entry.score.toLocaleString('en-US');
  const isOpen=()=>!!dialog?.open;

  function add(parent,tag,cls,text) {
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text!=null)el.textContent=text;
    parent.append(el);
    return el;
  }

  function action(parent,label,run,cls='') {
    const button=add(parent,'button','alt '+cls,label);
    button.type='button';
    button.onclick=run;
    return button;
  }

  function close() {
    if(isOpen())dialog.close();
  }

  function open() {
    if(!dialog||isOpen())return;
    refresh();
    dialog.showModal();
  }

  function changed() {
    refresh();
    window.dispatchEvent(new Event('scoreschange'));
  }

  function table(rows,pinned) {
    const grid=add(panel,'table','rank-grid');
    const header=grid.createTHead().insertRow();
    const columns=[['place','#'],['player',t('挑战者','Player')],['waves',t('防守','Waves')],['score',t('得分','Score')]];
    if(!spectator)columns.push(['combo',t('连击','Combo')],
      ['accuracy',t('命中率','Accuracy')],['reaction',t('平均点射','Avg. shot')] );
    if(staff)columns.push(['pin',t('擂主','Target')]);
    for(const [key,label] of columns)add(header,'th','rank-'+key,label).scope='col';

    const body=grid.createTBody();
    rows.forEach((entry,i)=>{
      const row=body.insertRow();
      add(row,'td','rank-place',String(i+1).padStart(2,'0'));
      const name=add(row,'td','rank-player');
      add(name,'bdi','',entry.name).title=entry.name;
      add(row,'td',entry.won?'rank-waves rank-win':'rank-waves',entry.won?t('守住','WIN'):entry.blocks+'/4');
      add(row,'td','rank-score',points(entry));
      if(spectator)return;
      add(row,'td','rank-combo',entry.chain);
      add(row,'td','rank-accuracy',entry.accuracy+'%');
      add(row,'td','rank-reaction',entry.reaction==null?'—':entry.reaction+' ms');
      if(staff){
        const cell=add(row,'td','rank-pin');
        if(!entry.won){cell.textContent='—';return;}
        const active=pinned?.id===entry.id;
        const btn=action(cell,active?t('取消','Unpin'):t('固定','Pin'),()=>{
          const index=Scores.list().findIndex(r=>r.id===entry.id);
          if(index!==-1)Scores.pin(active?null:index);
          changed();
        },active?'rank-active':'');
        btn.setAttribute('aria-label',btn.textContent+' #'+(i+1)+' '+entry.name);
      }
    });
  }

  function controls(pinned) {
    const {offers,taken,saved,restart}=Scores.counts();
    if(offers){
      const pct=Math.round((taken+restart)/offers*100);
      add(panel,'p','rank-note',t(
        '失守后立即再战 '+pct+'%  ·  共 '+offers+' 场失守，返场 '+taken+' 场（救回 '+saved+' 场），重开 '+restart+' 场',
        'Immediate retry: '+pct+'% of '+offers+' losses · '+taken+' runbacks ('+saved+' saves) · '+restart+' full retries'));
    }
    const bar=add(panel,'div','rank-controls');
    if(pinned)action(bar,t('恢复自动榜首','Use top score'),()=>{Scores.pin(null);changed();});
    else add(bar,'span','',t('通关者中最高分自动成为擂主','Highest winning score sets the target'));
    action(bar,t('清空今日榜','Clear board'),()=>{
      confirming=true;
      bar.replaceChildren();
      add(bar,'strong','',t('清除全部成绩、返场统计和擂主？','Delete scores, retry counts and target?'));
      action(bar,t('取消','Cancel'),refresh).focus();
      action(bar,t('确认清空','Delete all'),()=>{Scores.clear();changed();},'rank-delete');
    });
  }

  function refresh() {
    if(!panel)return;
    confirming=false;
    panel.replaceChildren();
    const rows=Scores.list().slice(0,spectator?5:10);
    const pinned=Scores.pinned(),target=Scores.leader();
    const head=add(panel,'div','rank-head');
    const title=add(head,'h2','',t('今日挑战榜',"Today's Leaders"));
    title.id='rank-title';
    if(!spectator)action(head,t('返回','Back'),close,'rank-back');
    add(head,'span','',staff?t('展台管理','STAFF'):spectator?'TOP 5':t('本机 · 每日重置','Local · Resets daily'));
    if(target){
      const strip=add(panel,'div','rank-target');
      strip.innerHTML='<svg aria-hidden="true"><use href="#trophy"/></svg>';
      add(strip,'span','',pinned?t('指定擂主','Pinned'):t('今日擂主','Champ'));
      add(strip,'bdi','',target.name).title=target.name;
      add(strip,'strong','',points(target));
    }else if(rows.length){
      add(panel,'div','rank-target',t('暂无擂主 · 今天谁会第一个守住奖杯？','No champion yet. Be the first to save the cup!'));
    }else{
      const empty=add(panel,'div','rank-empty');
      empty.innerHTML='<svg aria-hidden="true"><use href="#trophy"/></svg>';
      add(empty,'strong','',t('首胜即擂主','Claim the crown'));
      add(empty,'p','',t('率先守住奖杯，留下今天第一个挑战分数。','Save the cup to set today’s first target.'));
    }
    if(rows.length){
      table(rows,pinned);
      if(staff)controls(pinned);
      else if(!spectator)add(panel,'p','rank-note',
        t('通关者按总分排名；其余按守住波数、总分排名。同分先到者优先。','Wins first, then waves cleared, then score. Earlier runs win ties.'));
    }
    if(spectator)add(panel,'strong','rank-next',t('下一位挑战者，请上场！','Next challenger, step up!'));
  }

  function init(options) {
    ({t,spectator}=options);
    staff=!spectator&&new URLSearchParams(location.search).has('staff');
    if(spectator){
      const side=add(document.getElementById('lobby'),'div','rank-side');
      const brand=add(side,'img');
      brand.src='brand.svg';brand.alt='SKYBREAK';
      panel=add(side,'div','rank-panel');
      refresh();
    }else{
      dialog=add(document.getElementById('game'),'dialog','rank-dialog');
      dialog.setAttribute('aria-labelledby','rank-title');
      panel=add(dialog,'div','rank-panel');
      dialog.addEventListener('cancel',e=>{
        if(confirming){e.preventDefault();refresh();}
      });
      if(staff)open();
    }
    window.addEventListener('storage',e=>{
      if(e.key===Scores.key||e.key===null)changed();
    });
    function resetAtMidnight(){
      const now=new Date();
      const midnight=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
      setTimeout(()=>{changed();resetAtMidnight();},midnight-now);
    }
    resetAtMidnight();
  }
  return {init,open,close,refresh,isOpen};
})();
