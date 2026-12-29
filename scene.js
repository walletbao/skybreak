'use strict';

function createStage(canvas, art) {
  const c = canvas.getContext('2d',{alpha:false});
  const {mix, clamp, ease, index, clips} = Motion;
  const {PI, cos, sin, atan2, hypot, abs, max, min} = Math;
  const tau=2*PI, rad=PI/180, navy='#090d32', gold='#ffdd23';
  const tips = [], bolts = [];
  let p,clock;
  const scope=(fn)=>{ c.save(); fn(); c.restore(); };
  function path(coords) {
    c.beginPath();
    for(let i=0;i<coords.length;i+=2) c.lineTo(coords[i],coords[i+1]);
  }
  function poly(color,...coords) {
    path(coords); c.closePath(); c.fillStyle=color; c.fill();
  }
  function line(color,w,...coords) {
    path(coords); c.lineWidth=w; c.strokeStyle=color; c.stroke();
  }
  function oval(x,y,rx,ry,color) {
    c.beginPath(); c.ellipse(x,y,rx,ry,0,0,tau); c.fillStyle=color; c.fill();
  }
  function halo(x,y,r,col,opacity=1) {
    if(opacity<=0 || r<=0) return;
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col); g.addColorStop(1,col.slice(0,7)+'00');
    const a=c.globalAlpha;
    c.globalAlpha=a*clamp(opacity); c.fillStyle=g; c.fillRect(x-r,y-r,r*2,r*2); c.globalAlpha=a;
  }
  function shine(x,y,size,angle=0,col='#fff') {
    if(size<.1) return;
    scope(()=>{
      c.translate(x,y); c.rotate(angle); c.scale(size,size);
      poly(col,0,-1.3,.12,-.14,1,0,.12,.13,0,1.3,-.12,.13,-1,0,-.12,-.14);
    });
  }
  function sprite(img,x,y,w,h,ax,ay) {
    c.drawImage(img,x,y,w,h,x-ax,y-ay,w,h);
  }
  function point(x,y,a,b,r,s=1) {
    return [x+s*(a*cos(r)-b*sin(r)),y+s*(b*cos(r)+a*sin(r))];
  }
  function torsoPoint(x,y) {
    return point(440+p.dx,583+p.dy,x-601,y-386,p.tilt,.72);
  }
  function screen(x,y) {
    return [p.camX+(x-p.camX)*p.zoom+p.jitterX,p.camY+(y-p.camY)*p.zoom+p.jitterY];
  }

  function dial() {
    const v=p.pressure;
    c.translate(626,220);
    path([-80,25,-80,-91,80,-91,80,25,63,40,47,18,-35,16,-60,39]); c.clip();
    const g=c.createRadialGradient(0,6,10,0,0,83);
    g.addColorStop(0,p.fall>.6?'#586878':v>.8?'#fc5c13':'#00deb1');
    g.addColorStop(.77,p.fall>.6?'#303950':v>.8?'#ad1910':'#00715f'); g.addColorStop(1,'#07222a');
    oval(0,-7,79,82,g);
    for(let i=0;i<=16;i++) {
      const a=(-174+10.5*i)*rad;
      const r=76-9*abs(cos(a));
      const h=i%2 ? r-9:r-21;
      line(i>12?'#ff7853':'#e4ffff',i%2?3:6,r*cos(a),r*sin(a),h*cos(a),h*sin(a));
    }
    c.rotate(mix(-3.02,-.10,v));
    poly('#170712',-7,0,0,-17,79,0,0,16);
    poly('#ff1414',-6,0,0,-12,74,0,0,12);
    line('#fffdcf',2.8,15,-6,64,-1);
    oval(0,0,18,18,'#110915'); oval(0,0,14,14,'#fc2821'); oval(1,2,9,9,'#471c2b');
    oval(-6,-8,4,2,'#fff');
  }
  function helmet() {
    const k=p.helmet;
    const [nx,ny,lx,ly]=[[320,555,495,298],[303,563,466,294],[320,572,510,340],[309,572,458,346]][k];
    const spring=p.spring;
    const hx=580+54*spring*sin((p.t-17.34)*10);
    const hy=51+12*p.wag+64*p.slump-196*spring;
    if(hy<22 && spring) {
      scope(()=>{
        const coil=[580,29];
        for(let i=1;i<11;i++) coil.push(mix(580,hx,i/11)+(i%2?28:-28),mix(29,hy,i/11));
        coil.push(hx,hy);
        c.lineJoin='round';
        line('#0b0b1b',13,...coil); line('#f59320',7,...coil); line('#ffeb89',3,...coil);
      });
    }
    c.translate(hx,hy);
    c.rotate(p.headR+.14*p.slump-.7*spring);
    c.scale(.64+.078*p.taunt,.64-.02*p.wag-.08*spring);
    c.translate(-nx,-ny);
    c.drawImage(art.heads,627*(k%2),k<2?0:627,627,627,0,0,627,627);
    if(k===2) {
      const flash=p.game ? .58+.32*cos(clock*9) : .55+.45*cos(clock*29);
      halo(323,123,210,'#ff2c00',flash);
      halo(323,123,65,'#fffdd1',flash);
      shine(323,123,76*flash,0,'#fff8b2');
    } else if(k===0) {
      const bright=max(0,1-abs(p.t-.66)*4,1-abs(p.t-4.53)*3);
      if(p.wag>0) scope(()=>{
        // Sliding lens shutter squints in sync with the beckoning claw.
        c.translate(lx,ly); c.rotate(.11); c.beginPath(); c.ellipse(0,0,33,44,0,0,tau); c.clip();
        const lid=-57+54*p.wag;
        poly('#0f1530',-44,-54,44,-54,44,lid+12,-44,lid-10);
        line('#50ffda',5,-44,lid-10,44,lid+12);
      });
      halo(lx,ly,94,'#3bffdf',.17+.65*bright);
      shine(lx-9,ly-10,64*bright,.18);
      if (bright>.2) line('#bcffff',3,lx-151*bright,ly+8,lx+133*bright,ly-26);
    } else if(k===3 && p.t>17.98) {
      // Dizzy stars stay level as the head settles askew.
      c.translate(270,-4); c.rotate(-.52);
      c.globalAlpha=ease((p.t-17.98)/.19);
      for(let i=0;i<3;i++){
        const a=i*tau/3+clock*5;
        c.beginPath(); c.ellipse(0,0,204,32,0,a-1.3,a-.3);
        c.lineWidth=5; c.strokeStyle='#fff599'; c.stroke();
        scope(()=>{
          c.translate(204*cos(a),32*sin(a)); c.rotate(a*.85);
          const star=[];
          for(let j=0;j<10;j++){
            const r=j%2===0?43:20;
            star.push(r*cos(j*PI/5),r*sin(j*PI/5));
          }
          poly(gold,...star); c.strokeStyle=navy; c.lineWidth=6; c.stroke();
          shine(-11,-8,14);
        });
      }
    }
  }
  function mech() {
    const {dx,dy,tilt}=p;
    if(p.flight)scope(p.flight.draw);
    else scope(()=>{
      c.translate(440,865);
      c.transform(.575,0,-dx/565,(286-dy)/565,0,0);
      sprite(art.body,178,428,800,596,596,1016);
    });
    scope(()=>{
      c.translate(440+dx,583+dy); c.rotate(tilt); c.scale(.72,.72);
      c.translate(-601,-386);
      scope(()=>{
        c.translate(278,158); c.rotate(p.fistR); c.scale(.925,.925);
        path([-65,-13,70,-13,65,116,181,147,181,599,-150,599,-150,145,-65,121]); c.clip();
        sprite(art.body,1040,306,360,614,1207,324);
      });
      sprite(art.body,170,0,770,419,0,0);
      scope(dial); scope(helmet);
    });
  }
  function arm() {
    const [sx,sy]=torsoPoint(822,169);
    const len=hypot(p.wx-sx,p.wy-sy);
    const r=atan2(p.wy-sy,p.wx-sx);
    const scale=max(.347,min(.458,len/814));
    if(p.game && p.shatter>0) {
      shatteredArm(sx,sy,r,len,scale);
      return null;
    }
    scope(()=>{
      c.translate(sx,sy); c.rotate(r);
      if(p.thrust>0) {
        // Streaks follow the actual ram axis, not the camera.
        const reach=len-41;
        c.globalAlpha=p.thrust;
        for(let j=0;j<10;j++) {
          const y=(j%2?-1:1)*(69+j*9);
          const x=reach-rnd(j+4)*100;
          poly(j%3?'#fffbd2':'#ff9d20',x,y, x+32,y+9, x-59-rnd(j+2)*123*p.thrust,y+6);
        }
      }
      if(len>310) {
        c.globalAlpha=ease((len-310)/75);
        const d=len-177, h=64+min(63,(len-310)*.3)+47*p.thrust-21*p.slam;
        c.lineCap='round';
        for(const [color,w,offset] of [['#0e091a',33,0],['#372a43',23,0],['#735973',7,-6]]) {
          c.beginPath(); c.moveTo(1,14+offset);
          c.bezierCurveTo(d*.23,h+offset,d*.6,h+offset,d,43+offset);
          c.strokeStyle=color; c.lineWidth=w; c.stroke();
        }
      }
      c.globalAlpha=1;
      c.scale(scale,scale*1.16);
      const end=len/scale;
      if(end>723) {
        c.drawImage(art.arm,442,0,347,392,220,-219,end-723,404);
        // Outer sleeve retracts under the cuff on the return stroke.
        const stop=215+(end-811)*.45;
        if(stop>225){
          c.drawImage(art.arm,442,0,347,392,191,-244,stop-191,449);
          c.drawImage(art.arm,268,77,145,269,stop-40,-99,102,197);
        }
      }
      sprite(art.arm,0,0,430,392,144,213);
      scope(()=>{
        c.rotate(-r*1.4+.23*p.jab);
        poly('#55445b',-52,0,-27,-44,27,-44,52,0,27,44,-27,44);
        poly('#a28e9b',-52,0,-27,-44,27,-44,52,0,18,-21,-26,-21);
        oval(0,0,22,22,'#25172d'); line('#6e5664',7,-15,6,15,-6);
      });
      sprite(art.arm,802,0,717,392,1394-end,224);
    });
    return ()=>{
      scope(()=>{
        c.translate(p.wx,p.wy); c.rotate(r); c.scale(scale,scale*1.16);
        path([-103,0,-53,-81,47,-81,96,0,51,80,-53,80]); c.clip();
        c.rotate(-.38*stagger(0));
        sprite(art.arm,1280,134,218,175,1394,224);
        if(p.game && p.trident && !p.wristHot) {
          poly('#40364c',-95,0,-50,-80,50,-80,92,0,50,79,-50,79);
          poly('#968590',-95,0,-50,-80,50,-80,69,-48,-29,-47,-80,43);
          oval(0,0,59,59,'#181630');oval(0,0,45,45,'#796b7e');
          line('#251830',19,-38,20,38,-20);
          line('#ded9da',7,-36,29,34,-7);
        }
      });
      if(broken(0)) blownFuse(p.wx,p.wy,0,scale*99);
    };
  }

  // After the rail strike the piston, cuff and three hooks travel independently.
  function shatteredArm(sx,sy,r,len,scale) {
    const q=clamp(p.shatter), fall=1320*q*q;
    scope(()=>{
      c.translate(sx,sy);c.rotate(r+.96*ease(q*1.5));
      c.scale(scale,scale*1.16);
      sprite(art.arm,0,0,430,392,144,213);
      c.translate(233,0);
      poly('#19172e',-24,-142,39,-142,0,-74,58,-35,-8,18,51,82,-18,123,-32,123);
      line('#ffd044',11,15,-128,-19,-68,29,-34,-29,16,28,78);
      const spring=sin(13*q)*max(0,1-q);
      for(let i=0;i<3;i++){
        const vx=94+47*i, vy=149-105*i+spring*(150-30*i);
        line('#100f2f',24,0,50-i*37,36,63-39*i,vx,vy);
        line(i===0?'#2378ea':'#b94426',11,0,50-i*37,36,63-39*i,vx,vy);
        shine(vx,vy,25+26*(.5+.5*sin(19*clock+i*2)),.5,'#fff69a');
      }
    });
    if(q<1) {
      const l=max(50,len-320);
      scope(()=>{
        c.translate(sx+cos(r)*(109+l*.5)+115*q,sy+sin(r)*(109+l*.5)-245*q+fall);
        c.rotate(r-3.8*q);
        c.drawImage(art.arm,442,0,347,392,-l*.5,-109,l,203);
        for(const s of [-1,1]) {
          line('#091025',10,l*s*.5,-36,(l*.5+16)*s,-12,(l*.5-4)*s,2,(l*.5+28)*s,33);
        }
      });
      scope(()=>{
        c.translate(p.wx+400*q,p.wy-340*q+fall);
        c.rotate(r+4.8*q);c.scale(scale,scale*1.16);
        sprite(art.arm,802,0,717,392,1394,224);
      });
      for(let i=0;i<7;i++){
        const k=rnd(i+103), u=mix(sx+96,p.wx,k);
        const v=mix(sy,p.wy,k)-q*(135+240*rnd(i+75))+fall;
        steam(u,v,clamp(q*1.8-i*.067),48+12*k,43);
      }
      sparkBurst(sx+108,sy, q,.41,303,true);
      sparkBurst(p.wx-135,p.wy, q-.113,.47,338);
    }
    for(let i=0;i<3;i++)steam(sx+47,sy+18,((clock+i*.41)%1.23)/1.23,67,53+i*29);
  }

  const broken=id=>p.game && p.broken?.includes(id);
  const stagger=id=>p.game && p.stagger===id ? p.punch || 0 : 0;

  function blownFuse(x,y,id,size) {
    scope(()=>{
      c.translate(x,y);
      const pulse=.5+.5*sin(9*clock+id), smoke=clock*.93+.24*id;
      for(let i=0;i<2;i++) steam(0,0,(smoke+i*.5)%1,size*.81,12+14*i);
      c.rotate(-.23-.7*stagger(id)); c.scale(size/30,size/30);
      const hex=[-33,0,-17,-29,17,-29,33,0,17,29,-17,29];
      poly('#151126',...hex);
      poly('#898aa2',...hex.slice(0,8),26,0,11,-18,-11,-18,-25,3);
      poly('#494764',...hex.slice(6),-33,0,-24,1,-10,17,11,17,25,0);
      poly('#272039',-22,0,-11,-16,12,-16,22,0,11,17,-11,17);
      halo(0,0,21,'#f0451f',.47+.29*pulse);
      line('#160d1b',8,-8,-25,-1,-7,8,-3,1,3,10,24);
      line('#ff9353',2.8,-4,-14,-1,-7,8,-3,1,3,7,14);
      shine(6,-4,10*pulse,.35,'#ffdc72');
      for(let j=0;j<3;j++) {
        const f=(smoke*1.65+j/3)%1, u=(j-1)*39*f, v=71*f*f-89*f;
        line(j%2?'#ffab17':'#ffe86e',3*(1-f),u,v,u+4*(j-1),v-6);
      }
    });
  }

  // Keep both pivots on the same world-space axis even for the mirrored claw.
  function finger(x,y,a,b,scale,flip,back=false) {
    // The wrist is prepended only once all three fingers have been drawn.
    const id=bolts.length+1, kick=stagger(id);
    const tri=p.game && p.trident;
    const q=p.game?clamp(p.shatter||0):0;
    const loose=broken(id)||q>0;
    const release=p.game && p.stagger===id && p.impact>=0 ? ease(p.impact/.125) : 1;
    const repair=tri && p.repair===id && p.repairAge>=0 && p.repairAge<.5;
    const opening=loose ? release : repair ? 1-ease(p.repairAge/.27) : 0;
    const spread=opening*(tri?1:.36+.64*p.flip)*(1+.067*sin(clock*5+id));
    const [rx,ry,kx,ky,tx,ty]=back?[350,854,861,846,1169,1014]:[351,557,799,501,1178,719];
    const root=atan2(ky-ry,kx-rx), joint=atan2(ty-ky,tx-kx);
    // Keep the hinge registered to the mounting plate when a blade springs loose.
    if(!tri)a-=flip*(spread*.38+kick*.12);
    if(tri && !q && opening<1){
      const [u,v]=point(x,y,hypot(kx-rx,ky-ry),0,a,scale);
      const contactX=p.cupX+[0,92,-35,26][id], contactY=p.cupY-[0,232,123,90][id];
      const grip=atan2(contactY-v,contactX-u);
      b+=max(-.41,min(.41,grip-b))*(1-opening);
    }
    b-=flip*(spread*(back?1.54:1.28)+kick*.47);
    if(q>0){
      x+=q*[0,540,-386,406][id];
      y+=q*(1570*q-[0,475,202,142][id]);
      const spin=q*[0,-3.5,4.9,5.6][id];
      a+=spin;b+=spin;
    }
    const [ex,ey]=point(x,y,hypot(kx-rx,ky-ry),0,a,scale);
    scope(()=>{
      c.translate(x,y); c.rotate(a); c.scale(scale,scale*flip); c.rotate(-root);
      if(back) sprite(art.arm,221,734,620,244,rx,ry);
      else sprite(art.arm,220,403,558,273,rx,ry);
    });
    const lost=broken(id)&&p.severed;
    const fall=lost&&lost.id===id?clamp(lost.age/.64):1;
    if(!lost||fall<1)scope(()=>{
      c.translate(ex,ey);
      if(lost){
        c.translate((id===2?-250:223)*fall,1080*fall*fall-215*fall);
        c.rotate(flip*fall*5);
      }
      c.rotate(b); c.scale(scale,scale*flip); c.rotate(-joint);
      if(loose) c.filter='grayscale(95%) brightness(74%)';
      if(back) {
        path([-104,4,-48,-81,68,-96,85,-136,210,-136,356,-84,356,180,-61,180]); c.clip();
        sprite(art.arm,743,710,487,314,kx,ky);
      } else {
        path([-126,5,-43,-76,9,-76,34,-100,403,-100,403,223,285,207,150,120,-72,82]); c.clip();
        sprite(art.arm,671,401,533,326,kx,ky);
        line('#17131e',7,-72,82,-126,5,-43,-76,9,-76);
      }
    });
    if(loose) blownFuse(ex,ey,id,scale*70);
    if(repair&&!loose){
      const t=p.repairAge;
      sparkBurst(ex,ey,t,.42,134,true);
      halo(ex,ey,108,'#50ffd2',.76*(1-2*t));
      shine(ex,ey,60*sin(t*tau),.44,'#efffff');
    }
    bolts.push([ex,ey]);
    tips.push(point(ex,ey,hypot(tx-kx,ty-ky),0,b,scale));
  }
  function claw() {
    const {wx,wy,flip,taunt,wag,grab,jab,slump,breath,rage,recoil,wind}=p;
    const idle=1-flip;
    const curl=6*breath+33*wag-19*wind+12*rage-22*recoil;
    const angle=(free,catching,down)=>rad*mix(mix(free,catching,flip),down,slump);
    const scale=.375+.056*jab+.024*taunt-.049*slump;
    const finish=arm();
    if(p.game && p.trident){
      const clampGrip=4*sin(clock*3)+3*rage;
      finger(wx-7,wy-6,-4*rad,(118+clampGrip)*rad,min(.395,(1501-wx)/511),1,true);
      trophy();
      finger(wx-14,wy+10,141*rad,(48-clampGrip)*rad,.4,-1);
      finger(wx+4,wy+8,55*rad,(126+clampGrip)*rad,.404,1);
      finish?.();
      bolts.unshift([wx,wy]);
      return;
    }
    const beckon=angle(mix(-58+curl*.12+14*p.burn,-26-12*wag,taunt),74,-27);
    const hook=angle(mix(6+curl*.55,-36-108*wag,taunt),86+21*grab,17);
    finger(wx-10,wy-10,beckon,hook,scale*.94,1,true);
    if (wag>.05 && wag<.99) {
      const [cx,cy]=bolts[0];
      scope(()=>{
        c.globalAlpha=sin(PI*wag); c.lineCap='round';
        for(let i=0;i<2;i++){
          c.beginPath(); c.arc(cx,cy,154+i*17,-2.38,-.84);
          c.strokeStyle=i?'#fff':gold; c.lineWidth=i?6:10; c.stroke();
        }
      });
    }
    trophy();
    finger(wx-13*flip,wy+15,angle(53+curl*.2,140,67),angle(4-curl*.33-4*taunt,139-93*grab,9),
      scale,-1);
    finger(wx+9*idle,wy-5,angle(-21+curl*.2+19*taunt,37,18),angle(mix(27+curl,24+wag*8,taunt),47+82*grab,49),
      scale,1);
    finish?.();
    bolts.unshift([wx,wy]);
  }
  function drone() {
    const {t,taunt,extend,rage,slump}=p;
    const approach=ease((t-16.38)/.87), turn=ease((t-16.82)/.2);
    const drop=clamp((t-17.5)/.56), bounce=clamp((t-18.06)/.6);
    const x=mix(724+cos(clock*2)*37+36*extend+469*(t>=16.36?1:rage),759+130*ease(bounce),approach);
    const y=164+16*sin(clock*4)+9*rage+61*approach+315*drop*drop-196*(1-(1-bounce)**3);
    if(drop>0) for(let i=0;i<2;i++) steam(x+41,y,((t-17.5)+.4*i)%.8/.8,33,39);
    scope(()=>{
      c.translate(x,y);
      c.rotate(.19+.18*sin(4*clock)-.42*approach+tau*drop+.41*bounce+.38*slump*sin(t*21)*(1-bounce));
      c.scale(.247*(1-2*turn),.247);
      sprite(art.props,1012,70,485,415,1300,280);
      halo(141,33,60,'#7affff',.25+.18*sin(9*clock));
      if(taunt>.6 || (approach>.9 && drop===0) || bounce>.55) for(let i=0;i<3;i++) {
        const u=i*.49-1.24;
        poly('#fff',172+cos(u)*114,6+sin(u)*114,166+cos(u-.1)*195,6+sin(u-.1)*195,
          166+cos(u+.1)*195,6+sin(u+.1)*195);
      }
    });
  }
  function podium() {
    oval(1260,869,222,16,'#0f327879');
    scope(()=>{
      c.translate(1270,752); c.scale(.43,.43);
      sprite(art.props,619,602,910,345,1070,650);
    });
  }
  function trophy() {
    scope(()=>{
      c.translate(p.cupX-13*p.lift,p.cupY);
      c.rotate(p.cupR); c.scale(.33,.33);
      halo(0,-574,585,'#ffed46',.18+.15*sin(clock*4)+.38*p.slump);
      scope(()=>{
        path([-380,-956,363,-956,363,-601,274,-391,228,-220,228,24,-380,24]); c.clip();
        sprite(art.props,14,30,712,958,370,967);
      });
      const pulse=max(0,sin(4*clock))**8;
      shine(114,-569,117*pulse,-.15);
      shine(-98,-517,83*max(0,-sin(4*clock))**9);
      shine(0,-916,135*max(0,1-abs(p.t-18.35)*1.6));
    });
  }
  function rnd(i) {
    const v=sin(i*3043.11)*5851.37;
    return v-Math.floor(v);
  }
  function sparkBurst(x,y,t,span,size,cold=false) {
    if(t<0 || t>span) return;
    const f=t/span, q=1-(1-f)**2;
    scope(()=>{
      c.translate(x,y);
      c.globalAlpha=1-f;
      const edge=cold?'#07daff':'#ff741c';
      halo(0,0,size*.73,edge,.87);
      for(let i=0;i<36;i++) {
        const a=tau*rnd(i), d=size*(.24+rnd(i+90)*.9)*q;
        const x=cos(a)*d,y=sin(a)*d+94*f*f;
        const len=size*(.04+.24*rnd(i+16))*(1-f);
        const u=len*cos(a), v=len*sin(a);
        poly(i%3?edge:'#fff',x-u,y-v,x+v*.12,y-u*.12,x+u*.65,y+v*.65,x-v*.08,y+u*.08);
        line(i%2?'#ffeb44':'#fff',3,x-u*.82,y-v*.82,x+u*.41,y+v*.41);
      }
      shine(0,0,size*.68*max(0,1-3*f),.32);
      c.beginPath(); c.arc(0,0,size*q*.49,0,tau);
      c.strokeStyle='#fff'; c.lineWidth=9*(1-f); c.stroke();
    });
  }
  function lightning(x0,y0,x1,y1,width,seed) {
    const coords=[x0,y0], r=atan2(y1-y0,x1-x0);
    for(let j=1;j<14;j++) {
      const d=(rnd(seed+j+Math.floor(p.t*26))-.5)*width*5;
      coords.push(mix(x0,x1,j/14)-sin(r)*d,mix(y0,y1,j/14)+cos(r)*d);
    }
    coords.push(x1,y1);
    c.lineJoin='bevel';
    line('#1762ff61',width*2.3,...coords); line('#00ebff',width,...coords);
    line('#fff',width*.46,...coords);
  }
  function steam(x,y,phase,r,sway) {
    if(phase<=0||phase>=1) return;
    scope(()=>{
      c.translate(x+sway*phase,y-r*phase*2.15);
      c.globalAlpha*=min(1,phase*7,1.6-1.6*phase);
      c.scale(r*phase,r*phase);
      for(let i=0;i<5;i++) {
        const rx=.53+.11*cos(i*3), a=i*tau/5;
        const tx=cos(a)*.46,ty=sin(a)*.42;
        oval(tx,ty,rx,rx,'#45547b'); oval(tx,ty-.07,rx-.035,rx-.04,'#b6c9e9');
        oval(tx,ty-.22,rx-.105,rx-.16,'#fcfdff');
      }
      oval(.05,-.26,.63,.55,'#fff');
    });
  }
  function backdrop() {
    const {t,wind,extend,impact,jab,blast,burn,rage,slump}=p;
    const hit=impact<0?0:clamp(1-impact*2.2);
    const speed=max(wind*.52,extend*.22,jab,.33*rage,burn,hit,blast);
    scope(()=>{
      c.fillStyle='rgba(16,26,116,'+(.11*extend+.32*hit+.15*burn)+')';
      c.fillRect(-60,-60,1720,1020);
      if(rage+blast>0) {
        c.globalAlpha=rage*.32+blast*.27;
        c.fillStyle='#ff4f2d'; c.fillRect(-50,-50,1700,1000);
      }
    });
    if(speed>.05) scope(()=>{
      c.translate(830,425); c.scale(1.68,1);
      c.globalAlpha=.83*speed;
      for(let i=0;i<104;i++) {
        const a=tau*rnd(i+14),d=622-((rnd(39+i)+clock*1.97)%1)*278;
        const h=d-(34+rnd(i)*80)*speed;
        const x=cos(a)*748, y=sin(a)*748;
        poly(i%5===0?gold:'#fff',x-7*sin(a),y+7*cos(a),h*cos(a),h*sin(a),x+6*sin(a),y-6*cos(a));
      }
    });
    for(let i=0;i<21;i++){
      const y=(rnd(i+18)*887+clock*26)%890;
      const x=(rnd(i)*1720+clock*102)%1720-60;
      line('#ffffffae',2,x,y,x+8+9*cos(clock*5+i),y-4);
    }
    const [sx,sy]=torsoPoint(255,45);
    for(let i=0;i<3;i++)steam(sx,sy,((clock*(.72+rage*.4)+i*.42)%1.26)/1.26,49+rage*35,-85-20*i);
    if(slump>0) for(let i=0;i<5;i++)steam(435,342,((t-16.72+i*.4)%2)/2,90,65*sin(3*i+t));
    // Pressure waves expand from each mechanical stop.
    for(const at of [6.73,13.36,14.66]) if(t>=at && t<at+.36) scope(()=>{
      const q=(t-at)/.36;
      c.translate(p.wx,p.wy); c.rotate(atan2(p.wy-sy,p.wx-sx)); c.scale(.52,1);
      c.globalAlpha=(1-q)**2;
      for(let i=0;i<3;i++){
        const a=tau*i/3+q;
        c.beginPath(); c.arc(0,0,86+225*q,a,a+1.71); c.lineWidth=20*(1-q);
        c.strokeStyle='#fff'; c.stroke();
      }
    });
  }
  function label(str,x,y,size,color,align='left',outline=0) {
    c.fillStyle=color; c.textAlign=align; c.textBaseline='middle';
    c.font='1000 '+size+'px "Arial Black", "Segoe UI", "Microsoft YaHei UI", sans-serif';
    if(outline){
      c.lineWidth=outline; c.strokeStyle=navy; c.lineJoin='round'; c.strokeText(str,x,y);
    }
    c.fillText(str,x,y);
  }
  function reticle(x,y) {
    const f=.5+.5*cos(tau*p.t*1.7);
    scope(()=>{
      c.translate(x,y); c.rotate(.055*sin(p.t*7));
      const r=43+5*f;
      for(let j=0;j<4;j++){
        c.rotate(PI/2);
        for(const [col,w] of [[navy,8],['#fff',4]]){
          c.strokeStyle=col; c.lineWidth=w;
          c.beginPath(); c.arc(0,0,r,.19,1.38); c.stroke();
          line(col,w+1,r-14,0,r+14,0);
        }
      }
    });
  }
  function effects(hit) {
    const {t,impact,burn,blast,rage,slump}=p;
    for(let i=0;i<bolts.length;i++){
      if(broken(i)||p.game&&(p.shatter>0||i===0&&p.trident&&!p.wristHot))continue;
      const [bx,by]=bolts[i];
      halo(bx,by,i===0?43:28,'#ff4915',(.57+.25*cos(clock*8+i))*p.alive);
    }
    if(!p.game && t<16.32 && !(impact>=0 && impact<.65)) reticle(p.wx,p.wy);
    if(!p.game && impact>=0 && impact<.7){
      const [x,y]=hit || [p.wx,p.wy];
      if(impact<.19) lightning(60,973,x,y,18,5);
      sparkBurst(x,y,impact,.51,300,true);
      scope(()=>{
        c.globalAlpha=clamp((.7-impact)*4);
        c.translate(min(x+60,1286),max(175,y-49-88*impact));
        c.rotate(-.12); c.transform(1,0,-.28,1,0,0);
        label('HIT!',0,0,65,gold,'left',11);
      });
    }
    if(t>=10.42 && t<10.83) sparkBurst(1270,750,t-10.42,.4,110);
    if(rage>0 && !(p.game && p.shatter>0)) {
      for(let j=0;j<3;j++){
        if(broken(j+1)) continue;
        const [x,y]=tips[j];
        const [bx,by]=bolts[j+1];
        if((t*12+j)%3<1.62 || burn>.2) lightning(bx,by,x,y,4+4*burn,15*j);
      }
    }
    if(burn>.07) {
      const [x,y]=torsoPoint(625,210);
      halo(x,y,254*burn,'#ff4915',burn*.87); shine(x,y,66*burn,-.4);
    }
    if(!p.game && t>16.38 && t<17.6) {
      sparkBurst(440,435,t-16.38,.84,700);
      sparkBurst(756,325,t-16.52,.58,330,true);
      for(let j=0;j<8;j++) steam(425+cos(j*2)*175,485+sin(j*2)*121,(t-16.4-j*.036)/.86,135,302*cos(j*2));
    }
    if(!p.game && blast) halo(458,376,492,'#fffad6',.88*blast);
    if(slump>0) {
      sparkBurst(766,561,t-18.06,.32,95);
      for(let j=0;j<5;j++) steam(278+j*79,871,(t-17.32-j*.017)/.66,49,149*(j-2));
      for(let j=0;j<82;j++){
        const age=t-17.3;
        const x=rnd(j)*1500+76*sin(j+age*3);
        const y=(rnd(j+64)*240+295)*age-840*rnd(j+20);
        line(['#0779ff',gold,'#fff','#f7472b'][j%4],5,x,y,x+10*sin(j+t*8),y+11*cos(j+t*5));
      }
      for(let i=0;i<4;i++) steam(491,281,(t-17.16-.62*i)/1.09,49,80);
    }
  }
  function hud() {
    const phase=index(p.t), v=p.pressure;
    poly(navy,0,0,305,0,275,53,0,92);
    poly('#ff3a4a',0,0,57,0,41,21);
    poly('#fff',29,96,97,57,94,66,239,45,101,76,112,64);
    scope(()=>{
      c.transform(1,-.073,-.31,1,36,43);
      c.scale(.93,1); label('SKYBREAK',0,0,44,'#fff');
    });
    scope(()=>{
      c.translate(924,36); c.transform(1,0,-.31,1,0,0);
      c.fillStyle='#4698ff'; c.fillRect(-339,-19,710,49);
      c.fillStyle=navy; c.fillRect(-344,-24,710,49);
      label('DR. OVERCLOCK',-324,1,25,'#fff');
      c.fillStyle='#454378'; c.fillRect(-70,-11,324,23);
      c.fillStyle=v>.78?'#ff4037':v>.5?'#ffc727':'#0cfcdd'; c.fillRect(-70,-11,324*v,23);
      for(let j=1;j<10;j++) line('#0c14367d',2,-70+32.4*j,-11,-70+32.4*j,12);
      label(Math.round(v*100)+'%',343,1,30,v>.78?'#ff6841':'#fff','right');
    });
    poly(navy,1394,12,1600,12,1600,62,1368,62);
    poly(gold,1381,12,1388,12,1362,62,1355,62);
    scope(()=>{
      c.transform(1,0,-.23,1,1396,37);
      label('0'+(phase+1),0,0,28,gold);
      label(clips[phase][2],184,0,20,'#fff','right');
    });
    if(p.t>19.65) {
      const x=2600*ease((p.t-19.65)/.35)-960;
      poly('#fff',x,0,x+684,0,x+143,900,x-556,900);
      poly('#0a6cff',x+98,0,x+555,0,x+56,900,x-467,900);
      poly(navy,x+230,0,x+480,0,x-71,900,x-307,900);
    }
  }
  function draw(pose,hit=null) {
    p=pose;
    clock=p.clock??p.t;
    bolts.length=tips.length=0;
    c.setTransform(1,0,0,1,0,0);
    c.imageSmoothingEnabled=true;
    c.drawImage(art.arena,0,0,1600,900);
    if(p.baton){
      c.fillStyle='#10195b44';c.fillRect(0,0,1600,900);
      const scale=p.flight?.613:.547;
      c.setTransform(scale,0,0,scale,p.flight?-61:-10,621-850*scale);
    }
    scope(()=>{
      const [x,y]=screen(0,0);
      c.translate(x,y); c.scale(p.zoom,p.zoom);
      backdrop();
      oval(p.flight?440+p.dx:417,857,290,20,'#10165b61');
      podium();
      if(!p.hideDrone && p.t<17.35) drone();
      mech();
      if(p.flight){
        trophy();
        bolts.push(...p.flight.mounts);
      }else claw();
      if(!p.hideDrone && p.t>=17.35) drone();
      if(!p.flight)effects(hit);
    });
    if(p.game) bolts.push(torsoPoint(626,220));
    else hud();
    return bolts.map(v=>screen(...v));
  }
  return draw;
}
