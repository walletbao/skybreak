'use strict';

// Final blow, sampled from match time so a broadcast replay can seek directly into it.
function createEncore(c,art,reduced,spectator,tr){
  const {sin,PI,max}=Math, {mix,clamp,ease}=Motion;
  const navy='#040c31',blue='#1068ef',sky='#41f6ff',gold='#ffe536',white='#fff';
  const tau=2*PI, number=new Intl.NumberFormat('en-US');
  const save=fn=>{c.save();fn();c.restore();};
  function poly(color,...xy){
    c.beginPath();
    for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
    c.closePath();c.fillStyle=color;c.fill();
  }
  function title(str,x,y,size,width,color,stroke=0){
    c.font='900 '+size+'px "Segoe UI","Microsoft YaHei UI",sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    if(stroke){c.lineWidth=stroke;c.strokeStyle=navy;c.strokeText(str,x,y,width);}
    c.fillStyle=color;c.fillText(str,x,y,width);
  }
  function gleam(x,y,r){
    if(r<=0)return;
    save(()=>{
      c.translate(x,y);c.scale(r,r);
      poly(white,-1.6,0,-.12,-.1,0,-1.2,.1,-.09,1.6,0,.12,.08,0,1.2,-.1,.1);
    });
  }
  function camera(g,p){
    if(reduced)return;
    const t=g.age;
    // Hang on the snapped piston, then release its weight just before touchdown.
    const q=clamp((t-.18)/1.12);
    p.shatter=q*(.62+.38*q*q*q);
    p.zoom=1+.56*ease((t-.21)/.22)*(1-ease((t-.64)/.54));
    p.camX=412+534*ease((t-.37)/.5);
    p.camY=390;
  }

  // Two rival eyelines meet across the lightning cut.
  function duel(t){
    const q=1-ease((t-.18)/.18);
    if(q<=0)return;
    save(()=>{
      c.translate(800,405);c.transform(1,-.105,0,1,0,0);
      const h=195*q;
      poly(navy,-860,-h-19,864,-h-19,867,h+21,-860,h+21);
      poly(white,-860,-h-7,845,-h-7,845,h+7,-860,h+7);
      poly('#bc2717',-850,-h,850,-h,850,h,-850,h);c.clip();
      const j=44*(1-ease(t/.17));
      save(()=>{
        poly(blue,-845,-220,112,-220,6,-10,58,-27,-121,220,-845,220);c.clip();
        c.translate(-252-j,8);
        c.drawImage(art.runner,0,0,712,1010,-584*2.5,-273*2.5,712*2.5,1010*2.5);
        gleam(9,-7,29+6*q);
      });
      save(()=>{
        poly('#be1c1b',112,-220,860,-220,860,220,-121,220,58,-27,6,-10);c.clip();
        c.translate(269+j,5);c.scale(-1.89,1.89);
        c.drawImage(art.heads,0,627,627,627,-270,-317,627,627);
        gleam(0,0,17);
      });
      for(const side of [-1,1]){
        for(let i=0;i<13;i++){
          const y=(i*83)%367-183;
          poly(i%3?'#ffffffac':sky,side*850,y-7,side*(392+i%5*87),y,side*850,y+6);
        }
      }
      poly(navy,47,-204,172,-204,57,-43,125,-63,-94,204,-169,204,-12,24,-85,36);
      poly(gold,76,-204,140,-204,34,-29,91,-43,-125,204,-33,4,-57,14);
    });
  }

  function rupture(t,p){
    const a=clamp((t-.39)/.63);
    if(!a||a===1)return;
    const x=746*p.zoom+p.camX*(1-p.zoom), y=396;
    save(()=>{
      c.globalAlpha=ease(a*4)*(1-ease((a-.64)*3));
      c.translate(x,y);c.rotate(-.21);
      const n=1-ease(a);
      // Opposing white cuts peel off the severed arm, framing the falling metal.
      for(const sign of [-1,1])save(()=>{
        c.scale(sign,sign);
        c.translate(110*a,122*n);
        poly(navy,-37,-39,0,-164,-26,-157,122,-476,71,-259,134,-296,38,-91,52,-111);
        poly(gold,-25,-69,18,-182,-7,-168,110,-439,51,-224,109,-270);
        poly(white,9,-144,34,-215,15,-197,101,-410,43,-208,77,-231);
      });
      gleam(0,0,92*(1-a));
    });
  }

  function wing(side,f){
    save(()=>{
      c.scale(side,1);c.translate(134,18);c.rotate((1-f)*.97);
      c.scale(.63+.37*f,.86+.14*f);
      for(let i=3;i>=0;i--)save(()=>{
        c.translate(32,27*i);c.rotate(i*(.08+.15*f)-.735);
        const w=250+(3-i)*63;
        poly(navy,-52,-11,55,-57,w*.7,-59,w,-97,w-57,-22,
          w*.74,21,w*.37,59,22,56,-35,30);
        poly(blue,-27,-8,59,-48,w*.7,-47,w-25,-78,w-70,-21,w*.71,15,w*.37,47,27,43);
        poly(white,-16,-4,65,-45,w*.72,-47,w-25,-77,w-68,-33,w*.62,4,76,22);
        poly('#a0ffff',-21,2,83,17,w*.58,2,w*.78,-19,w*.64,9,80,35);
        poly(navy,34,0,112,-30,209,-28,122,-18);
      });
    });
  }

  function crown(t,px,py){
    const lift=reduced?1:ease((t-1.3)/.4);
    const flex=reduced?1:ease((t-1.55)/.43);
    const snap=reduced?0:sin(PI*clamp((t-1.55)/.33));
    const cx=mix(px,1099,lift),cy=mix(py-151,366,lift)-48*snap;
    save(()=>{
      c.translate(cx,cy);
      if(flex>0)save(()=>{
        const k=flex+.075*snap;
        c.scale(k,k);
        // Nine notches echo the ring on the rail cannon. The pilot's headband
        // becomes a pair of full-length armored wings around the rescued cup.
        c.beginPath();c.arc(0,0,282,0,tau);
        c.fillStyle=navy;c.fill();c.strokeStyle=white;c.lineWidth=8;c.stroke();
        for(let i=0;i<9;i++)save(()=>{
          c.rotate(tau*i/9+(reduced?0:t*.34));
          c.beginPath();c.arc(0,0,256,.03,.618);
          c.strokeStyle=sky;c.lineWidth=14;c.stroke();
          poly(gold,281,0,283,-22,332,-75,312,-32);
        });
        wing(-1,flex);wing(1,flex);
      });
      const scale=.33+.307*lift+.03*snap;
      c.scale(scale,scale);
      save(()=>{
        // Match the stage's cup mask, centered here instead of resting on its base.
        c.beginPath();
        c.moveTo(-380,-498);c.lineTo(363,-498);c.lineTo(363,-143);
        c.lineTo(274,67);c.lineTo(228,238);c.lineTo(228,482);
        c.lineTo(-380,482);c.closePath();c.clip();
        c.drawImage(art.props,14,30,712,958,-356,-479,712,958);
      });
      gleam(108,-124,reduced?88:65+37*sin(8*t));
      gleam(-179,-37,43);
    });
  }

  function backdrop(t){
    const grad=c.createLinearGradient(240,0,820,881);
    grad.addColorStop(0,'#011e89');grad.addColorStop(.53,blue);grad.addColorStop(1,'#051556');
    c.fillStyle=grad;c.fillRect(0,0,1600,900);
    save(()=>{
      c.translate(1100,394);
      for(let i=0;i<46;i++){
        c.rotate(tau/46);
        const d=160+(i*173)%515;
        poly(i%3?'#04b4ff5e':'#77ffff83',d,0,1350,-12-i%6*13,1350,35);
        if(i%5===3)poly('#ffffffc0',d+231,0,1250,2,1250,16);
      }
    });
    save(()=>{
      const slide=reduced?0:550*(1-ease((t-1.38)/.42));
      c.translate(-slide,0);
      c.drawImage(art.runner,0,0,712,1010,-139,-16,818,1161);
    });
    if(!reduced)for(let i=0;i<44;i++){
      const dt=max(0,t-1.55);
      const x=(i*557)%1650+49*sin(i*120+dt*3);
      const y=((i*119)%900-346+dt*(216+i%4*33))%903;
      const w=sin(i*7+dt*11)*8;
      poly(i%2?white:gold,x-w,y,x+w,y-5,x+w+9,y+17,x-w+8,y+19);
    }
  }

  function banner(g,t){
    const upset=!g.runback&&g.rival&&g.score>g.rival.score;
    const tag=g.runback?tr('复仇成功！','COMEBACK!'):
      upset?tr('超越擂主！','CHAMP BEATEN!'):tr('奖杯守住了！','CUP SAVED!');
    const points=g.runback?g.time.toFixed(2)+' s':number.format(g.score);
    const extra=g.runback?tr('9 秒返场','RUNBACK'):upset?'+'+number.format(g.score-g.rival.score):g.chain+'× '+tr('连击','COMBO');
    save(()=>{
      const enter=reduced?1:ease((t-1.4)/.37);
      c.translate(-955*(1-enter),517);c.transform(1,-.105,0,1,0,0);
      poly(navy,-55,-30,386,-26,325,-42,863,-43,795,43,874,32,731,258,-55,281);
      poly(sky,-50,-32,392,-23,256,-19,443,-10,-50,4);
      poly(gold,-46,8,745,-10,716,9,792,7,727,91,-46,100);
      save(()=>{
        c.transform(1,0,-.17,1,0,0);
        title(tag,397,52,86,678,navy);
      });
      title(g.name,372,173,145,680,white);
      poly(white,-38,274,628,255,517,270,754,251,632,290,-55,319);
      const beat=reduced?1:ease((t-2.03)/.35);
      if(beat>0)save(()=>{
        c.translate(-960*(1-beat),290);
        poly(navy,-30,-14,745,-19,824,-32,756,81,-45,105);
        title(points,244,28,100,392,gold);
        title(extra,598,25,55,255,sky);
      });
    });
    save(()=>{
      const k=reduced?1:ease((t-1.65)/.3);
      c.translate(1121,780);c.scale(k,k);
      c.drawImage(art.brand,-300,-105,600,210);
    });
  }
  function finish(g,p,replay){
    const t=g.age;
    save(()=>{
      if(t<1.52){
        if(!reduced){
          duel(t);rupture(t,p);
        }
        c.drawImage(art.brand,12,2,237,83);
        if(spectator){
          poly(navy,-5,98,337,98,309,164,-5,164);
          title(g.name,155,129,39,275,sky);
        }
      }
      if(t>=1.3){
        const x=reduced?0:1800*(1-ease((t-1.3)/.22));
        save(()=>{
          poly(white,x-157,910,x+112,-10,1640,-10,1640,910);
          if(x>0)c.clip();
          backdrop(t);
        });
        crown(t,p.cupX-13*p.lift,p.cupY);
        banner(g,t);
      }
      if(spectator){
        poly(replay?gold:'#d60a40',1360,10,1592,10,1579,69,1348,69);
        title(replay?tr('精彩回放','REPLAY'):'● LIVE',1470,39,33,193,replay?navy:white);
      }
    });
  }
  return {camera,finish};
}
