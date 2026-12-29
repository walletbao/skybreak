'use strict';

// The venue keeps the names. Nothing is uploaded, and the QR carries only team totals.
const Honors=(()=>{
  const two=n=>String(n).padStart(2,'0');
  const clock=n=>two(Math.floor(n/60))+':'+two(n%60);
  const fmt=new Intl.NumberFormat('en-US').format;
  let art,dialog;
  function init(images){art=images;}
  function totals(r){
    const gold=r.team.filter(p=>p.grade===3).length;
    const assists=r.team.reduce((sum,p)=>sum+p.helpers.length,0);
    return {gold,assists,runs:r.team.length,time:clock(r.elapsed)};
  }
  function ticket(r){
    const {gold,assists,runs,time}=totals(r);
    const title='SKYBREAK / '+(r.full?'FULL':'FLASH')+' #'+two(r.number);
    const score='CUP SAVED / '+r.max/1000+'K / '+time;
    const footer=runs+' RUNS / '+gold+' GOLD / '+assists+' ASSISTS';
    const text=[title,score,footer].join('\n');
    return text.length<=78?text:'SKYBREAK\n'+score+'\n'+runs+' RUNS / '+gold+' GOLD';
  }

  // Fixed QR Version 4-L: one block of 80 bytes + 20 parity bytes, mask 0.
  // Only anonymous short ASCII score receipts are supported.
  function receipt(text){
    if(text.length>78||/[^\x00-\x7f]/.test(text))throw RangeError('Invalid score ticket');
    const bits=[];
    function push(value,count){
      for(let i=count-1;i>=0;i--)bits.push((value>>i)&1);
    }
    push(4,4);push(text.length,8);
    for(const ch of text)push(ch.charCodeAt(0),8);
    push(0,4);
    for(let i=0;bits.length<640;i++)push(i%2?17:236,8);
    function multiply(a,b){
      let p=0;
      while(b){
        if(b&1)p^=a;
        b>>=1;a=(a<<1)^(a&128?0x11d:0);
      }
      return p;
    }
    const generator=[1];
    for(let k=0,root=1;k<20;k++,root=multiply(root,2)){
      generator.push(0);
      for(let j=k+1;j>0;j--)generator[j]^=multiply(generator[j-1],root);
    }
    const parity=Array(20).fill(0);
    for(let i=0;i<640;i+=8){
      const factor=parseInt(bits.slice(i,i+8).join(''),2)^parity.shift();
      parity.push(0);
      for(let j=0;j<20;j++)parity[j]^=multiply(generator[j+1],factor);
    }
    for(const value of parity)push(value,8);
    const grid=Array.from({length:33},()=>Array(33));
    for(let i=0;i<33;i++)grid[i][6]=grid[6][i]=1-(i&1);
    for(const [x,y] of [[3,3],[3,29],[29,3],[26,26]]){
      const align=x===26,n=align?2:4;
      for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
        if(x+i<0||x+i>32||y+j<0||y+j>32)continue;
        const d=Math.max(Math.abs(i),Math.abs(j));
        grid[y+j][x+i]=Number(align?d!==1:d!==2&&d!==4);
      }
    }
    for(let i=0;i<15;i++){
      const bit=(0x77c4>>i)&1;
      grid[i<6?i:i<8?i+1:i+18][8]=bit;
      grid[8][i<8?32-i:i===8?7:14-i]=bit;
    }
    grid[25][8]=1;
    let up=true,at=0;
    for(let col=32;col>0;col-=2){
      if(col===6)col--;
      for(let j=0;j<33;j++){
        const y=up?32-j:j;
        for(const x of [col,col-1]){
          if(grid[y][x]==null)grid[y][x]=(bits[at++]||0)^Number((x+y)%2===0);
        }
      }
      up=!up;
    }
    return grid;
  }
  function qr(parent,r){
    const canvas=add(parent,'canvas','honors-qr');
    const text=ticket(r);
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label',text);
    canvas.width=canvas.height=41*8;
    const c=canvas.getContext('2d');
    c.fillStyle='#fff';c.fillRect(0,0,328,328);c.fillStyle='#050e32';
    receipt(text).forEach((row,i)=>row.forEach((on,j)=>{
      if(on)c.fillRect((j+4)*8,(i+4)*8,8,8);
    }));
  }

  // A rescue belongs to the last successfully banked deflector, not the saved pilot.
  function stories(team,t){
    let wing=-1,rescue=-1,reflect=-1,code=-1;
    team.forEach((p,i)=>{
      if(p.saved&&wing>=0)rescue=wing;
      if(p.role===5&&p.won)wing=i;
      if(p.returns>(team[reflect]?.returns||0))reflect=i;
      if(p.role===6&&p.links>(team[code]?.links||0))code=i;
    });
    const last=team.length-1;
    const moments=[[0,t('开战先锋','FIRST RUN')]];
    const arm=team.findIndex(p=>p.role===3&&p.won);
    if(arm>0)moments.push([arm,t('轰断巨臂','ARM BREAK')]);
    if(rescue>=0)moments.push([rescue,t('护翼救杯','CUP SAVE')]);
    else if(reflect>=0)moments.push([reflect,t('反弹导弹','REFLECT')+' ×'+team[reflect].returns]);
    else if(code>=0)moments.push([code,t('抢先破译','EARLY CODE')+' ×'+team[code].links]);
    else if(wing>=0)moments.push([wing,t('反导护航','DEFLECTOR')]);
    if(last>0)moments.push([last,t('最后一击','FINAL HIT')]);
    return moments.map(([index,label])=>({index,label}));
  }
  function feat(p,t){
    if(p.returns)return t('反弹导弹','REFLECT')+' ×'+p.returns;
    if(p.links)return t('提前命中','EARLY')+' ×'+p.links;
    if(p.won)return Relay.feat(p.role,t);
    return p.damage?t('战果保留','BANKED'):t('接力出战','RELAY');
  }
  function add(parent,tag,cls,value){
    const el=document.createElement(tag);
    el.className=cls;
    if(value!=null)el.textContent=value;
    parent.append(el);
    return el;
  }
  function button(parent,cls,text,fn){
    const el=add(parent,'button',cls,text);
    el.type='button';el.onclick=fn;
    return el;
  }
  function summary(parent,r,t,wall){
    const wrap=add(parent,'div','honors-roll');
    const moments=add(wrap,'div','honors-moments');
    for(const {index,label} of stories(r.team,t)){
      const line=add(moments,'div','honors-moment');
      add(line,'span','',two(index+1));
      add(line,'strong','',label);
      add(line,'bdi','',r.team[index].name);
    }
    if(wall){
      const right=add(wrap,'div','honors-scan');
      qr(right,r);
      add(right,'b','',t('扫码读战绩','SCAN STATS'));
    }else{
      button(parent,'honors-ticket',t('领取团队纪念票','Get team poster')+'  ↗',()=>open(r,t));
    }
  }
  function history(parent,r,t){
    button(parent,'alt honors-history',t('领取团队纪念票','Get team poster')+'  ↗',()=>open(r,t));
  }
  function isOpen(){return !!dialog?.open;}
  function close(){if(isOpen())dialog.close();}

  // Render from an explicit score projection, never from the camera or a screenshot.
  function poster(canvas,r,t,pick,withName){
    const {gold,assists,time,runs}=totals(r);
    const p=r.team[pick];
    canvas.width=1080;canvas.height=1350;
    const c=canvas.getContext('2d');
    const navy='#050e32',ice='#59f8ff',yellow='#ffdf2c',white='#fff';
    function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
    function slash(color,x,y,w,h){
      c.save();c.translate(x+12,y);c.transform(1,0,-.16,1,0,0);
      rect(color,0,0,w,h);c.restore();
    }
    function word(text,x,y,size,width,color=white,align='left',italic=false){
      c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
      c.font=(italic?'italic ':'')+'900 '+size+'px "Segoe UI","Microsoft YaHei UI",sans-serif';
      c.fillText(text,x,y,width);
    }
    rect(navy,0,0,1080,1350);
    c.drawImage(art.cover,0,0,1080,608);
    const glow=c.createLinearGradient(0,0,0,581);
    glow.addColorStop(0,'#06103800');glow.addColorStop(.49,'#06103800');glow.addColorStop(1,navy);
    rect(glow,0,0,1080,608);
    c.drawImage(art.brand,28,23,421,147);
    slash(navy,747,52,356,68);
    word((r.full?'FULL':'FLASH')+'  /  RAID #'+two(r.number),918,87,34,279,white,'center',true);
    slash(yellow,63,366,387,62);
    word(t('全场合力 · 守杯成功','THE CUP IS OURS'),262,397,33,351,navy,'center',true);
    word(t('九翼合击','SKY NINE'),47,516,131,688,white,'left',true);
    word(time,1017,529,65,238,ice,'right',true);
    const scores=[[fmt(r.max),t('团队伤害','TEAM DMG')],[runs,t('接力棒数','RUNS')],[assists,t('光翼支援','ASSISTS')],[gold,t('金翼','GOLD')]];
    scores.forEach(([count,title],i)=>{
      const x=64+i*244;
      slash(i===3?'#532967':'#123684',x,606,226,119);
      word(count,x+113,652,50,194,i===3?yellow:white,'center',true);
      word(title,x+113,699,25,194,i===3?yellow:ice,'center');
    });
    const wings=r.team.filter(q=>q.won);
    const squads=Math.ceil(wings.length/9);
    const pitch=143/squads;
    wings.forEach((q,i)=>{
      const x=65+i%9*108,y=771+Math.floor(i/9)*pitch;
      const color=Burst.color(q.grade);
      c.save();c.translate(x,y);c.scale(1,(pitch-6)/137);
      c.beginPath();c.moveTo(1,0);c.lineTo(99,23);c.lineTo(87,99);
      c.lineTo(24,137);c.lineTo(70,79);c.lineTo(4,92);
      c.lineTo(58,50);c.closePath();c.fillStyle=color;c.fill();
      c.restore();
      if(squads===1)word(two(r.team.indexOf(q)+1),x+68,y+48,26,48,navy,'center',true);
    });
    if(p){
      const name=withName?p.name:t('第 '+(pick+1)+' 棒','RUN '+two(pick+1));
      const paint=Burst.color(p.grade);
      slash(paint,66,959,472,62);
      word('#'+two(pick+1)+'  /  '+Relay.role(p.role,t),305,990,37,415,navy,'center',true);
      word(name,61,1094,90,946,white,'left',true);
      word(feat(p,t)+'    /    '+fmt(p.damage)+' DMG    /    '+p.style+' '+t('技巧','STYLE'),64,1180,39,946,paint);
    }else{
      stories(r.team,t).forEach(({index,label},i)=>{
        const x=66+i%2*481,y=956+Math.floor(i/2)*122;
        slash('#13317b',x,y,461,104);
        word('#'+two(index+1),x+29,y+52,41,87,yellow,'left',true);
        word(label,x+132,y+54,36,304,white);
      });
    }
    rect('#0c2872',0,1240,1080,110);
    for(let i=0;i<9;i++)slash(ice,60+i*25,1273,13,43);
    word(t('交出鼠标，留下光翼。','PASS THE MOUSE. KEEP YOUR WINGS.'),1010,1297,34,686,ice,'right',true);
    rect(ice,0,1339,1080,11);
  }

  function open(r,t){
    if(!art||isOpen())return;
    const box=dialog=add(document.getElementById('game'),'dialog','honors-dialog');
    box.setAttribute('aria-label',t('团队纪念票','Team poster'));
    const preview=add(box,'canvas','honors-preview');
    preview.setAttribute('aria-label',t('纪念票预览','Poster preview'));
    const panel=add(box,'div','honors-options');
    button(panel,'honors-close',t('返回','Back')+'  ×',close);
    add(panel,'strong','',t('带走这一战','YOUR RAID POSTER'));
    const owner=add(panel,'label','',t('选择你的棒次（选填）','Your run (optional)'));
    const pick=add(owner,'select','');
    add(pick,'option','',t('全队 · 匿名','Team · anonymous')).value=-1;
    r.team.forEach((p,i)=>{
      add(pick,'option','','#'+two(i+1)+'   '+Relay.role(p.role,t)+'   /   '+p.name).value=i;
    });
    const consent=add(panel,'label','honors-consent');
    const check=add(consent,'input','');
    check.type='checkbox';
    add(consent,'span','',t('这是我的棒次，票面显示我的昵称','This is my run. Print my nickname.'));
    const download=add(panel,'a','honors-download',t('下载纪念票 PNG','Save poster · PNG'));
    const filename='SKYBREAK-'+(r.full?'Full':'Flash')+'-'+two(r.number)+'.png';
    const status=add(panel,'span','honors-message');status.setAttribute('role','status');
    let file,url,version=0,timer;
    const share=button(panel,'honors-send',t('分享图片','Share image'),async()=>{
      try{await navigator.share({files:[file]});}
      catch(e){if(e.name!=='AbortError')status.textContent=t('分享不可用，请下载图片。','Sharing unavailable. Save the PNG instead.');}
    });
    const scan=add(panel,'div','honors-code');
    qr(scan,r);
    add(scan,'p','',t('扫码读取匿名团队成绩（文字）。图片仅在本机生成，不含照片。','Scan for anonymous team stats (text). Posters are created here, without photos.'));
    function refresh(){
      const index=Number(pick.value),stamp=++version;
      consent.hidden=index<0;
      download.removeAttribute('href');share.hidden=true;
      status.textContent='';
      if(url)URL.revokeObjectURL(url);
      poster(preview,r,t,index,check.checked);
      preview.toBlob(blob=>{
        if(!box.open||version!==stamp)return;
        if(!blob){
          status.textContent=t('无法导出图片。','Unable to export poster.');return;
        }
        url=URL.createObjectURL(blob);download.href=url;download.download=filename;
        if(navigator.share&&navigator.canShare&&typeof File!=='undefined'){
          file=new File([blob],filename,{type:'image/png'});
          share.hidden=!navigator.canShare({files:[file]});
        }
      },'image/png');
    }
    pick.onchange=()=>{check.checked=false;refresh();};
    check.onchange=refresh;
    function active(){clearTimeout(timer);timer=setTimeout(()=>box.close(),45000);}
    box.onkeydown=box.onpointerdown=active;
    box.onclose=()=>{
      clearTimeout(timer);
      if(url)URL.revokeObjectURL(url);
      if(dialog===box)dialog=null;
      box.remove();
    };
    box.showModal();refresh();active();
  }
  return {init,isOpen,close,summary,history,feat,stories,ticket,receipt,poster};
})();
