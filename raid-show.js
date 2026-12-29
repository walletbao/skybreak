'use strict';

// The local and audience windows reconstruct the same sequence from the run clock.
function createRaidShow(c,art,reduced,spectator,tr){
  const {sin,cos,max,min,PI,ceil}=Math,{clamp,ease,mix}=Motion;
  const tau=2*PI,ink='#050e32',ice='#45f8ff',gold='#ffde25',white='#fff',orange='#ff6a18',blue='#085ae5';
  const hue=wing=>Burst.color(wing?.grade);
  const fmt=new Intl.NumberFormat('en-US').format, digits=x=>String(x).padStart(2,'0');
  const rnd=i=>Math.abs(sin(i*83.493+27.123)*974.893)%1;
  function local(fn){c.save();fn();c.restore();}
  function path(xy){
    c.beginPath();c.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
  }
  function poly(color,...xy){path(xy);c.closePath();c.fillStyle=color;c.fill();}
  function line(color,w,...xy){path(xy);c.lineWidth=w;c.strokeStyle=color;c.stroke();}
  function band(x,y,w,h,color,s=20){poly(color,x+s,y,x+w,y,x+w-s,y+h,x,y+h);}
  function ring(x,y,r,color,w,a=0,b=tau){
    c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  function star(x,y,r,col=white){
    if(r<=0)return;
    poly(col,x-1.6*r,y,x-r*.14,y-r*.11,x,y-r*1.14,x+r*.14,y-r*.11,x+1.6*r,y,x+r*.14,y+r*.11,x,y+r*1.14,x-r*.14,y+r*.11);
  }
  function label(value,x,y,size,width,color,stroke=0,align='center',lean=false){
    local(()=>{
      c.translate(x,y);
      if(lean)c.transform(1,0,-.16,1,0,0);
      c.font='900 '+size+'px "Segoe UI","Microsoft YaHei UI",sans-serif';
      c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';
      if(stroke){c.lineWidth=stroke;c.strokeStyle=ink;c.strokeText(value,0,0,width);}
      c.fillStyle=color;c.fillText(value,0,0,width);
    });
  }
  function flare(x,y,r,color){
    const grad=c.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r);
  }

  // Torn metal stays in the part's local coordinates as the rig swings.
  function tear(x,y,r,angle,t){
    local(()=>{
      c.translate(x,y);c.rotate(angle);c.scale(r,r);
      poly('#231c36',-1,-.37,-.41,-.23,-.66,-.76,-.12,-.37,.22,-.93,.26,-.42,.88,-.75,.45,-.14,.81,.39,.27,.31,.13,.78,-.28,.42,-.99,.8,-.58,.15);
      poly('#897b93',-.82,.65,-.22,.22,.09,.41,.09,.74,-.24,.35);
      poly(ink,-.54,-.2,-.12,-.19,.18,-.64,.22,-.14,.52,.18,.09,.22,.07,.5,-.2,.12,-.62,.42);
      const pts=[-1.13,.94,-.26,.16,-.02,.22,.12,-.16,.31,-.22,.84,-.91];
      line(ink,.16,...pts);line(orange,.08,...pts);
      line('#fffcaf',.038,...pts);
      line(ink,.083,.23,-.23,.6,-.15,1.32,-.44);
      star(.11,-.14,reduced?.21:.23+.13*sin(8*t+x));
    });
  }
  function damage(wear,t){
    if(wear>=.14)tear(342,85,55,.32,t);
    if(wear>=.32)tear(790,69,53,-1.6,t);
    if(wear>=.48)tear(466,197,48,1.43,t);
    if(wear>=.64)tear(690,278,47,1.75,t);
    if(wear>=.8)tear(501,80,37,-.48,t);
    if(wear<.32||reduced)return;
    for(let i=0;i<(wear<.64?1:2);i++)for(let j=0;j<5;j++){
      const q=(t*.91+j*.2+.17*i)%1;
      const x=(i?790:342)-63*q+23*sin(4*q+5*j),y=85-224*q;
      local(()=>{
        c.globalAlpha=.69*(1-q);
        c.beginPath();c.arc(x,y,14+31*q,0,tau);c.fillStyle='#131433';c.fill();
        star(x+23*q,y+11,11*(1-q),gold);
      });
    }
  }
  function scars(g,p,bolts){
    if(!g.raid||!g.raid.max)return;
    const wear=clamp(1-g.raid.hp/g.raid.max);
    if(wear<.14)return;
    local(()=>{
      c.translate(p.camX*(1-p.zoom)+p.jitterX,p.camY*(1-p.zoom)+p.jitterY);
      c.scale(p.zoom,p.zoom);
      c.translate(440+p.dx,583+p.dy);c.rotate(p.tilt);c.scale(.72,.72);c.translate(-601,-386);
      damage(wear,g.clock);
      if(wear>=.57 && !p.shatter){
        c.translate(580,51);c.rotate(p.headR);c.scale(.64,.64);
        tear(-186,-347,67,-.19,g.clock);
        if(wear>=.86)tear(41,-160,53,.69,g.clock);
      }
    });
    if(!p.flight && wear>=.73 && !p.shatter && bolts[0]){
      const [x,y]=bolts[0],[u,v]=bolts[4];
      local(()=>{
        c.translate(x,y);c.rotate(Math.atan2(y-v,x-u));
        tear(-141,-24,34,.12,g.clock);
      });
    }
  }

  // Finisher geometry is anchored to the last shot, not the next pose's reticle.
  function signature(g){
    const r=g.raid,k=r.role;
    const u=clamp(g.age/(r.segmentEnd&&!r.strike?.97:.6));
    if(reduced||!g.shot||u===1)return;
    const clr=hue(r),travel=ease(u),peak=sin(u*PI);
    local(()=>{
      c.translate(g.shot.x,g.shot.y);
      c.globalAlpha=1-ease((u-.61)/.39);
      if(k===1||k===7){
        // Three parallel claws, or two opposing plasma cutters.
        for(let i=0;i<(k===1?3:2);i++)local(()=>{
          const q=clamp(1.45*u-i*.18);
          c.rotate(k===1?-1.01:i?-.62:.62);
          c.translate(-602+ease(q)*1155,k===1?(i-1)*81:0);
          const w=sin(q*PI)*41;
          poly(ink,-593,-w*.14,-65,-w,350,0,13,w);
          poly(clr,-591,0,-18,-w*.78,322,0,12,w*.79);
          poly(white,-497,0,18,-w*.37,278,0,-56,w*.43);
          star(81,0,1.45*w);
        });
      }else if(k===2||k===8){
        const radius=283-209*ease(u*1.8);
        if(k===8){
          // Decoys fold into one targeting scope.
          for(const side of [-1,1]){
            const x=side*391*(1-travel);
            ring(x,0,100,clr,7);ring(x,0,65,white,3);
          }
        }
        for(let i=0;i<4;i++){
          c.rotate(PI/2);
          const d=radius+17;
          if(k===2){
            const y=594*ease(u*1.52)-530;
            for(let j=0;j<9;j++){
              const x=radius-y+j*58+95;
              ring(x,0,30,ink,15);ring(x,0,30,clr,8);
            }
          }
          ring(0,0,radius,ink,26,.09,1.48);
          ring(0,0,radius,clr,15,.09,1.48);
          poly(white,d+45,-28,radius-23,0,d+45,28);
        }
      }else if(k===4||k===5){
        for(let i=-2;i<=2;i++)local(()=>{
          const q=ease((u-.057*Math.abs(i))/.58);
          const a=k===4?i*1.253-.9:PI+i*.36;
          const x=cos(a)*(k===4?287:791),y=sin(a)*(k===4?199:635);
          const f=k===4?q:1-q;
          const path=[x*f,y*f,x*.55,y*.22,x*(1-f),y*(1-f)];
          line(ink,21,...path);line(clr,13,...path);line(white,6,...path);
          star(x*f,y*f,54*peak,clr);star(x*f,y*f,33*peak);
          if(k===4&&q===1)ring(x,y,85*(1-peak),white,11*peak);
        });
      }else if(k===6){
        for(let i=0;i<6;i++){
          c.rotate(PI/3);
          const d=225+354*travel;
          poly('#6eeaff91',d-100,-86,d+53,-28,d,88,d-89,109);
          line(white,8,d-100,-86,d+53,-28,d,88);
        }
      }else{
        c.rotate(k===3?-.28:.13);
        for(let j=0;j<5;j++)local(()=>{
          const q=clamp((u-.069*j)*1.61);
          c.translate(-1160*(1-ease(q)),0);c.scale(.34,1);
          ring(0,0,68+q*161,j%2?white:clr,15);
        });
        poly(clr,-1700,-96*peak,131,0,-1700,96*peak);
        poly(white,-1700,-45*peak,112,0,-1700,45*peak);
      }
      star(0,0,116*peak,clr);star(0,0,72*peak);
    });
  }

  function medal(g){
    const r=g.raid,group=r.segmentEnd,t=g.age-(group?1.24:.57);
    if(t<0||!r.grade)return;
    const clr=hue(r),enter=reduced?1:ease(t/.18);
    const rank=[null,tr('蓝翼','BLUE'),tr('紫翼','VIOLET'),tr('金翼','GOLD')][r.grade];
    local(()=>{
      c.translate(-687*(1-enter),group?144:759);
      c.rotate(-.045);
      poly(ink,-5,-66,619,-66,565,62,-4,62);
      band(174,-105,359,60,clr,26);
      label(rank+'  /  '+r.style,348,-73,38,280,ink,0,'center',true);
      label(Burst.title(r,tr),357,7,57,395,white,0,'center',true);
      for(let i=0;i<3;i++){
        const x=4+i*16,y=-72+44*i;
        poly(i<r.grade?clr:'#3d486c',x,y,151,y+34,180-i*19,y+60,x+54,y+33);
        if(i<r.grade)poly(white,x,y,x+120,y+29,x+79,y+28);
      }
      poly(clr,4,59,617,59,448,73,12,68);
      star(159,-36,25,clr);star(159,-36,15);
    });
  }

  function relay(g,age){
    if(age<0)return;
    const r=g.raid,team=r.team;
    const enter=reduced?1:ease(age/.17),meter=reduced?1:ease(age/.42);
    const value=min(r.max,r.hp+r.damage*(1-meter))/r.max;
    const ratio=min(100,ceil(100*value));
    local(()=>{
      // Keep the fallen helmet and the cup in view in the live camera.
      const x=r.strike?1038:1136,y=r.strike?413:257;
      c.translate(x+(1-enter)*1140,y);c.rotate(-.055);
      if(!r.strike)c.scale(.71,.71);
      poly('#003090',-555,-224,558,-224,445,287,-617,287);
      poly(ink,-531,-235,530,-235,428,260,-593,260);
      band(-509,-289,805,107,gold,37);
      const event=r.goldStrike?tr('全金九翼','GOLD NINE!'):tr('九翼合击','SKY NINE!');
      label(event,-103,-235,82,720,ink,0,'center',true);
      label(g.name,-291,-99,63,387,white);
      label('−'+fmt(r.damage)+' HP',141,-99,70,470,gold,0,'center',true);
      label(tr('博士本体','BOSS HP'),-360,47,50,250,ice);
      band(-204,13,430,62,'#392e68',14);
      if(value>0)band(-204,13,14+416*value,62,'#ff4355',14);
      for(let k=1;k<10;k++)line(ink,4,-190+41.6*k,13,-204+41.6*k,75);
      label(ratio+'%',329,44,62,193,white);
      if(age>=.66||reduced){
        const k=reduced?1:ease((age-.66)/.14);
        c.translate(-540*(1-k),0);
        band(-572,138,1046,143,ice,42);
        label(tr('下一棒  #','NEXT RUN  #')+digits(team.length+1),-54,207,88,938,ink,0,'center',true);
      }
    });
  }
  function gate(t,perfect){
    const closed=ease((t-3.84)/.33), k=reduced?1:1-closed;
    const grad=c.createRadialGradient(800,457,8,800,457,900);
    grad.addColorStop(0,'#060325');grad.addColorStop(.47,perfect?'#802c0c':'#361694');grad.addColorStop(1,'#020422');
    c.fillStyle=grad;c.fillRect(0,0,1600,900);
    if(k<=0)return;
    local(()=>{
      c.translate(800,450);c.scale(k,k);
      c.rotate(reduced?0:t*.32);
      c.beginPath();c.arc(0,0,385,0,tau);c.fillStyle='#070627';c.fill();
      for(let i=0;i<18;i++)local(()=>{
        c.rotate(i*tau/18);
        poly(perfect?'#d25b08':'#6814b6',260,274,514,44,485,141,732,-67,528,235);
        poly(perfect?gold:'#d948ff',258,276,447,120,397,194,553,129,356,252);
        poly('#fff2ff',258,276,409,154,357,214,411,200);
        for(let j=0;j<3;j++){
          const d=430+450*((rnd(47*i+j)-(reduced?0:t*.49)%1+1)%1);
          poly(perfect?'#ffab17da':'#8b6bffa5',d,0,1130,-9,1130,12);
          c.rotate(.09);
        }
      });
    });
  }

  // Three independent armor cutouts split apart, then fall into the rift.
  function doctor(t,wear){
    const burst=reduced?0:ease((t-2.82)/.56), sink=ease((t-3.36)/.62);
    const tiny=reduced?1:1-sink;
    const recoil=reduced?0:sin(PI*clamp((t-2.46)/.62));
    const y=514-50*recoil;
    const core=[800,y];
    if(t<3.98)local(()=>{
      c.translate(800,y);c.rotate(reduced?0:1.52*sink);
      c.scale(tiny,tiny);
      for(const side of [-1,1])local(()=>{
        c.scale(side,1);c.translate(201+218*burst,-98+99*burst);
        c.rotate(-.36-.19*recoil-1.96*burst);
        // Mask the duplicate shoulder above the elbow, as in the arena rig.
        path([-47,-7,39,-7,36,75,110,96,110,385,-102,385,-102,94,-47,79]);
        c.clip();
        c.drawImage(art.body,1040,306,360,614,-112,-10,230,393);
      });
      const pieces=[
        [-460,-228,-205,-228,-227,-103,-156,-111,-202,26,-148,213,-460,213],
        [-205,-228,106,-228,108,-96,148,-22,120,37,168,213,-148,213,-202,26,-156,-111,-227,-103],
        [106,-228,340,-228,340,213,168,213,120,37,148,-22,108,-96]
      ];
      for(let i=0;i<3;i++)local(()=>{
        const side=i-1;
        c.translate(side*342*burst,(side?113:-46)*burst);c.rotate(side*burst*1.07);
        c.scale(.83,.83);path(pieces[i]);c.closePath();c.clip();
        c.drawImage(art.body,170,0,770,419,-456,-220,770,419);
        c.translate(-626,-220);damage(wear,t);
      });
      if(t>2.53){
        const glow=ease((t-2.53)/.23);
        flare(0,0,235*glow,'#ffa600');
        star(0,0,145*glow);
      }
    });
    if(t<4.13)local(()=>{
      const fly=ease((t-3.47)/.64),pop=sin(PI*clamp((t-3.04)/.75));
      const k=reduced?1:1+.75*pop-.96*fly;
      c.translate(800,238+177*fly-43*recoil);
      c.rotate(reduced?0:.04*sin(t*5)+.23*pop+tau*.93*fly);c.scale(k,k);
      const head=t>2.52?3:t>2.08?1:2;
      c.drawImage(art.heads,627*(head%2),head<2?0:627,627,627,-180,-180,360,360);
      if(head===3)for(let i=0;i<4;i++){
        const a=i*PI/2+(reduced?0:t*5);
        star(173*cos(a),28*sin(a)-113,17,gold);
      }
    });
    return core;
  }

  function ribbon(entry,i,t,core){
    const start=.9+.11*i, q=t-start;
    if(q<-.19 || t>3.11)return;
    const middle=i===8;
    const side=i%2?1:-1, row=Math.floor(i/2);
    const fly=reduced?1:ease(1+q/.19), depart=ease((t-2.81)/.3);
    const slotX=middle?800:800+side*(523+74*sin(row*PI/3));
    const slotY=middle?786:157+167*row;
    const from=entry.shot||{};
    const x=mix(from.x??800,slotX,fly)+(middle||reduced?0:side*531*depart);
    const y=mix(from.y??490,slotY,fly)+(middle&&!reduced?178*depart:0);
    const angle=middle?0:side*(1.5-row)*.15;
    const color=hue(entry);
    const tx=middle?x:x-side*183*cos(angle),ty=middle?y-58:y-side*183*sin(angle);
    if(fly<1){
      line(color,8,from.x??800,from.y??490,x,y);
      star(x,y,54,color);
    }
    if(t>=2.1&&t<2.91)local(()=>{
      const dx=core[0]-tx,dy=core[1]-ty;
      const reach=ease((t-2.1)/.31);
      const len=Math.hypot(dx,dy)*reach,fade=1-ease((t-2.58)/.33);
      c.translate(tx,ty);c.rotate(Math.atan2(dy,dx));c.scale(1,fade*(.6+.22*entry.grade));
      poly(color,-4,-23,len,-8,len,9,-5,26);
      poly(white,-7,-11,len,-4,len,4,-7,11);
      for(let j=0;j<7;j++){
        const k=reduced?.5:((t-2.1)*4+j/7)%1;
        const a=k*len,b=(j%2?-1:1)*(25+13*sin(k*5+j));
        poly(color,a-87,b,a,b-3,a+28,b,a,b+4);
      }
      star(len,0,34);
    });
    local(()=>{
      c.globalAlpha=clamp(fly*2)*(1-depart);
      c.translate(x,y);c.rotate(angle);
      const scale=reduced?1:.65+.35*fly+.075*sin(PI*clamp(q/.19));
      c.scale(scale,scale);
      local(()=>{
        c.scale(middle?1:-side,1);
        // A fin unfolds from each participant's last real shot.
        poly(ink,-200,4,-276,-100,-97,-69,88,-54,181,-22,230,0,155,49,-197,58,-245,79);
        for(let j=0;j<entry.grade;j++){
          const rise=j*23;
          poly(color,-182,-14,-253+rise,-92-rise,-87,-52,-26,-27);
          poly(white,-172,-13,-247+rise,-87-rise,-98,-49,-86,-36);
        }
        poly(color,-191,-3,-261,-44,-82,-24,-18,1,37,25,-201,66,-141,15);
        poly(color,-179,-43,97,-45,206,-2,155,40,-191,48);
        poly(ink,-160,-35,119,-34,175,0,125,34,-179,37);
        poly(white,-122,51,-14,41,159,43,49,57);
        star(189,0,t>2.1?41:15);
      });
      label(entry.name,0,1,43,286,entry.grade===3?gold:white);
    });
  }

  // Nine gilded feathers become a solar corona centred on the final impact.
  function corona(t){
    const opening=ease((t-2.35)/.55),closing=ease((t-3.73)/.36);
    if(opening<=0||closing>=1)return;
    local(()=>{
      const amount=reduced?1:opening*(1-closing);
      c.translate(800,478);c.scale(amount,amount);c.rotate(reduced?0:t*.49);
      c.globalAlpha=opening*(1-closing);
      ring(0,0,348,orange,29);
      ring(0,0,357,gold,23);
      ring(0,0,372,white,6);
      for(let i=0;i<9;i++){
        c.rotate(tau/9);
        const length=655+(reduced?0:63*sin(t*4+i));
        poly(orange,357,110,466,-48,length+67,-331,588,-35,442,57);
        poly(gold,345,73,417,-12,length,-261,497,-4);
        poly(white,350,43,416,-21,612,-174,461,-29);
        poly(gold,395,115,577,32,546,72,436,123);
        star(374,57,32);
      }
    });
  }
  function fracture(t,pilots,perfect){
    const q=clamp((t-2.47)/.81);
    if(q<=0||q>=1)return;
    local(()=>{
      c.translate(800,500);
      const pop=sin(q*PI),radius=(reduced?.52:ease(q*2))*445;
      c.globalAlpha=1-ease((q-.48)/.52);
      for(let i=0;i<9;i++){
        c.rotate(tau/9);
        const color=hue(pilots[i]);
        ring(0,0,radius,color,23*pop,.045,.65);
        ring(0,0,max(.2,radius-1),white,9*pop,.045,.65);
        if(!reduced)for(let j=0;j<6;j++){
          const d=radius*(.32+rnd(i*77+j)),v=d*rnd(i*41+j)*.59;
          poly(color,d,v,d+47,v-23,d+31,v-3,d+11,v+14);
        }
      }
      flare(0,0,387*pop,perfect?'#ff8100':'#05efff');
      star(0,0,351*pop,perfect?gold:ice);
      star(0,0,239*pop);
    });
  }

  function strike(g){
    const r=g.raid,t=g.age,pilots=r.wings;
    local(()=>{
      if(t<.9&&!reduced){
        const x=1100*ease((t-.63)/.27);
        poly(white,780-x,-32,1181+x,-32,811+x,943,438-x,943);c.clip();
      }
      // The boss survives an ordinary volley. Only a depleted core closes the rift.
      const action=r.final?t:min(2.84,t);
      gate(action,r.goldStrike);
      if(r.goldStrike)corona(t);
      if(!r.final)c.translate(-482*(reduced?Number(t>=3.08):ease((t-2.98)/.26)),0);
      const core=doctor(action,1-r.hp/r.max);
      if(t<=3.11){
        pilots.forEach((entry,i)=>ribbon(entry,i,t,core));
        band(413,3,774,83,ink,34);
        const title=r.goldStrike?tr('全金九翼 · 日冕爆发','GOLD NINE · SOLAR FLARE'):
          r.strike?tr('九翼合击','SKY NINE!'):tr('全场终结','FINAL SALVO');
        label(title,800,44,63,675,gold,0,'center',true);
      }
      fracture(t,pilots,r.goldStrike);
      if(r.final&&t>3.94&&t<4.38){
        const q=sin(PI*clamp((t-3.94)/.44));
        star(800,450,284*q,r.goldStrike?gold:ice);star(800,450,197*q);
      }
    });
    if(!r.final)relay(g,t-3.08);
  }

  function stadium(x,y,t){
    c.drawImage(art.arena,0,0,1600,900);
    c.fillStyle=t?'#00226886':'#00226842';c.fillRect(0,0,1600,900);
    local(()=>{
      c.translate(x,y);c.rotate(reduced?0:.08*t);
      for(let i=0;i<34;i++){
        c.rotate(tau/34);
        poly(i%3?'#8afeff51':'#fff9c183',47,0,997,0,997,53);
      }
    });
    if(!reduced||!t)for(let i=0;i<91;i++){
      const x=1570*rnd(i)+43*sin(i*2+t*3);
      const y=((1281*rnd(i+95)+(t?t-4.18:0)*(211+129*rnd(i+32)))%1170)-134;
      const w=9*cos(i+9*t);
      poly(i%2?white:gold,x-w,y,x+w,y+7,x+w-3,y+22,x-w-4,y+15);
    }
  }
  function trophy(x,y,scale,t,perfect){
    local(()=>{
      c.translate(x,y);
      c.scale(scale,scale);
      flare(0,-42,682,'#ffd335');
      if(perfect)local(()=>{
        c.translate(0,-21);c.rotate(reduced?0:.17*t);
        for(let i=0;i<9;i++){
          c.rotate(tau/9);
          ring(0,0,415,gold,21,.03,.66);
          ring(0,0,445,white,6,.06,.63);
          poly(orange,370,0,407,-43,485,0,407,43);
          star(434,0,34);
        }
      });
      local(()=>{
        path([-380,-498,363,-498,363,-143,274,67,228,238,228,482,-380,482]);
        c.clip();c.drawImage(art.props,14,30,712,958,-356,-479,712,958);
      });
      star(87,-106,reduced?80:69+38*sin(8*t));
      star(-152,-49,53);
    });
  }
  const mvp=Relay.mvp;
  function halo(r,x,y,size,t){
    local(()=>{
      c.translate(x,y);c.scale(size,size);
      r.wings.forEach((wing,i)=>local(()=>{
        const a=i*tau/9-PI/2,bright=hue(wing);
        c.rotate(a);
        const d=reduced?0:11*sin(t*3+i);
        ring(0,0,258,ink,14,-.31,.31);
        ring(0,0,258,bright,8,-.31,.31);
        poly(ink,240,-32,283,-25,332+d,-51,308+d,0,266,27);
        poly(bright,247,-24,284,-16,324+d,-40,300+d,-2,267,20);
        poly(white,249,-22,285,-12,314+d,-32,283,-3);
        star(259,0,11);
      }));
    });
  }
  function podium(g){
    const team=g.raid.team;
    stadium(357,343,0);
    halo(g.raid,357,343,1,0);
    trophy(357,343,.65,0,g.raid.goldStrike);
    const winners=[mvp(team),team.at(-1)];
    winners.forEach((pilot,i)=>{
      const y=677+98*i;
      band(38,y,627,90,ink,21);
      band(38,y,215,90,i?ice:gold,21);
      label(i?tr('最后一击','FINAL HIT'):'MVP',145,y+44,40,166,ink,0,'center',true);
      label(pilot.name,448,y+44,53,357,white);
    });
  }
  function credits(g){
    const r=g.raid,t=g.age,team=r.team,total=team.length;
    const top=mvp(team);
    const time=digits(Math.floor(r.elapsed/60))+':'+digits(r.elapsed%60);
    const light=reduced?1:ease((t-4.14)/.26);
    const dense=total>20,cols=dense?4:2;
    const gap=dense?207:273,side=759-gap;
    stadium(800,429,t);
    if(light>0)halo(r,800,430,light*(dense?.62:.78),t);
    trophy(800,430,light*(dense?.49:.54),t,r.goldStrike);
    if(t<4.64&&!reduced)return;
    const entry=reduced?1:ease((t-4.64)/.22);
    const rows=ceil(total/cols),pitch=min(94,541/min(rows,10));
    const shift=max(0,rows-10)*pitch*clamp((t-5.06)/2.9);
    for(let i=0;i<cols;i++)local(()=>{
      const onLeft=i<cols/2, dir=onLeft?-1:1;
      const width=side*2/cols;
      const count=min(rows,total-i*rows);
      c.translate(800+dir*(gap+side/2+725*(1-entry))+
        (dense?(i%2-.5)*width:0),440);
      c.beginPath();c.rect(-width/2,-273,width,546);c.clip();
      const first=max(0,Math.floor(shift/pitch)-1);
      for(let j=first;j<min(count,first+13);j++){
        const id=i*rows+j,p=team[id];
        const y=(j-(min(count,10)-1)/2)*pitch-shift,h=pitch-5;
        const w=width-7,half=w/2;
        const flash=reduced?0:sin(PI*clamp((t-4.83-id*2.8/total)/.52));
        band(-half,y-h/2,w,h,id%2?'#051344ed':'#042577f5',13);
        if(flash>0)local(()=>{
          c.globalAlpha=.35*flash;
          band(-half,y-h/2,w,h,hue(p),13);
        });
        band(-half+6,y-h/2,23,h,hue(p),11);
        if(dense){
          label(p.name,0,y-11,26,w-43,white);
          label(digits(id+1),-half+31,y+11,20,54,ice,0,'left');
          label(fmt(p.damage)+' HP',half-26,y+11,21,w-106,gold,0,'right');
        }else if(h>=65){
          const feat=id===0?tr('开战先锋','FIRST RUN'):id===total-1?tr('最后一击','FINAL HIT'):Honors.feat(p,tr);
          label(digits(id+1),-half+53,y,28,50,ice);
          label(p.name,-half+94,y-h*.18,36,w-270,white,0,'left');
          label(feat,-half+94,y+h*.23,24,w-270,hue(p),0,'left');
          label(fmt(p.damage)+' HP',half-28,y+4,28,136,gold,0,'right');
        }else{
          const size=min(44,h*.65);
          label(digits(id+1),-half+53,y,25,50,ice);
          label(p.name,-half+97,y,size,w-287,white,0,'left');
          label(fmt(p.damage)+' HP',half-27,y,size*.78,154,gold,0,'right');
        }
      }
    });
    band(-20,0,1640,152,ink,20);
    band(54,39,308,77,blue);
    label(tr('讨伐 #','RAID #')+digits(r.number),209,76,43,251,white);
    const title=r.goldStrike?tr('全金九翼 · 完美守杯','GOLD NINE · PERFECT!'):tr('全场守杯成功！','RAID CLEARED!');
    label(title,800,76,98,801,gold,0,'center',true);
    band(1238,39,308,77,blue);
    label(time,1390,76,52,255,white);
    band(580,663,440,62,ink);
    const goldCount=team.filter(p=>p.grade===3).length;
    const tally=tr(total+' 棒合力  ·  '+goldCount+' 金翼',total+' RUNS  /  '+goldCount+' GOLD');
    label(tally,800,693,37,398,white,0,'center',true);
    for(const side of [-1,1]){
      const p=side===-1?top:team.at(-1);
      const x=800+side*402;
      band(x-413,749,812,151,ink,29);
      band(x-402,749,290,151,side===-1?gold:ice,29);
      label(side===-1?'MVP':tr('最后一击','FINAL HIT'),x-259,823,48,221,ink,0,'center',true);
      label(p.name,x+113,823,57,431,white);
    }
  }

  function finish(g,p){
    const r=g.raid,t=g.age;
    if(!r||g.finished)return;
    local(()=>{
      c.lineJoin='round';
      signature(g);
      if(!r.strike&&!r.final){
        medal(g);
        return;
      }
      if(t<.63)return;
      if(r.final&&t>=4.14)credits(g);
      else strike(g);
    });
  }
  return {scars,finish,podium};
}
