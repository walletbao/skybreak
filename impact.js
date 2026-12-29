'use strict';

// Clock-sampled VFX: live play, slow-motion highlights and missed frames share a pose.
function drawImpact(c,g,muzzle,target,cursor,reduced){
  const {cos,sin,min,max,atan2,hypot,PI}=Math;
  const tau=2*PI, {clamp,ease}=Motion;
  const ink='#070e32',blue='#1461ef',ice='#42fcff',gold='#ffcd1f',white='#fff',hot='#ff6614';
  const random=n=>{const a=sin(n*76.19)*4913.11;return a-Math.floor(a);};
  const local=fn=>{c.save();fn();c.restore();};
  function path(color,stroke,coords){
    c.beginPath();c.moveTo(coords[0],coords[1]);
    for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);
    if(!stroke){c.closePath();c.fillStyle=color;c.fill();}
    else {c.strokeStyle=color;c.lineWidth=stroke;c.stroke();}
  }
  function poly(col,...xy){path(col,0,xy);}
  function halo(x,y,r,col){
    if(r<1)return;
    const l=c.createRadialGradient(x,y,0,x,y,r);
    l.addColorStop(0,col);l.addColorStop(1,col.slice(0,7)+'00');
    c.fillStyle=l;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function arc(x,y,r,col,w,a=0,b=tau){
    c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke();
  }
  function lance(to,width,color,overrun=0){
    const [x,y]=muzzle, dx=to[0]-x,dy=to[1]-y,len=hypot(dx,dy);
    local(()=>{
      c.translate(x,y);c.rotate(atan2(dy,dx));
      const out=len+overrun, beam=width*(reduced ? .78 : 1), edge=color===gold?'#ff6b0e':blue;
      for(const [col,q] of [[ink,1.1],[edge,1],[color,.79],[white,.46]]){
        const w=beam*q;
        poly(col,-3,-w*.52,20,-w,len*.8,-w*.51,out,-w*.32,out+14,0,
          out,w*.35,len*.6,w*.58,19,w,-3,w*.61);
      }
      if(reduced)return;
      const n=width>34?14:7;
      for(const side of [-1,1]){
        const coords=[0,0];
        for(let i=1;i<n;i++){
          const t=i/n;
          const amp=sin(t*PI)*side*beam*(1.17+.47*sin(i*3+g.clock*25)+.34*sin(i*5+side));
          coords.push(len*t,amp);
        }
        coords.push(len,0);
        path(edge,width>34?9:5,coords);path(white,width>34?4:2,coords);
        for(let j=0;j<3;j++){
          const k=(g.clock*2+j*.33+(side<0 ? .17 : 0))%1;
          const u=len*k,v=side*(1.1+.53*j)*beam;
          poly(j===1?color:white,u-78,v,u,v-3,u+27,v,u-11,v+2);
        }
      }
    });
  }
  function flash(x,y,size,color,a=0){
    local(()=>{
      c.translate(x,y);c.rotate(a);c.scale(size,size);
      poly(color,-1,0,-.19,-.1,-.38,-.41,-.09,-.2,0,-.83,.09,-.19,.49,-.44,.25,-.08,
        1,0,.21,.08,.38,.41,.09,.19,0,.84,-.1,.21,-.48,.44,-.21,.07);
      poly(white,-.9,0,-.1,-.07,0,-.71,.1,-.08,.85,0,.08,.07,0,.7,-.08,.08);
    });
  }
  function shards(q,size,n,color,armor){
    if(reduced||q>=1)return;
    const d=1-(1-q)**3;
    local(()=>{
      c.globalAlpha*=clamp((1-q)*2.25);
      for(let i=0;i<n;i++){
        const a=i*2.4,b=random(i+12),r=size*d*(.29+.71*b);
        const x=r*cos(a),y=r*sin(a)+q*q*size*(armor ? .86 : .23);
        local(()=>{
          c.translate(x,y);c.rotate(a+q*(armor?i%3-1:0));
          const h=armor?6+9*b:2+2*b, w=armor?8+21*b:(20+46*b)*(1-q);
          if(armor){
            poly(ink,-w,-h,w,-h*.7,w*.36,h,-w*.4,h);
            poly(i%3?'#616987':color,-w+3,-h+4,w-5,-h*.7+3,w*.21,h-3,-w*.29,h-2);
            poly(i%2?white:gold,-w+5,-h+1,w-3,-h*.7,w-6,-h*.7+4);
          }else poly(i%2?white:color,-w,0,w*.45,-h,w,0,w*.42,h);
        });
      }
    });
  }
  function nine(q,r){
    local(()=>{
      c.globalAlpha*=1-ease((q-.52)/.48);
      c.rotate(reduced?0:q*.89);
      for(let i=0;i<9;i++){
        c.rotate(tau/9);
        const k=r*(reduced ? .8 : .41+.59*ease(q*1.88));
        poly(ink,k-14,-13,k+15,-10,k+47,41,k+5,16);
        poly(gold,k-8,-9,k+10,-6,k+36,31,k+7,12);
        arc(0,0,k-18,white,4,.04,.49);
      }
    });
  }
  function guard(q){
    local(()=>{
      c.globalAlpha*=1-ease(q);
      for(let i=0;i<7;i++){
        const points=[],r=i===0?0:64, a=i*PI/3;
        for(let j=0;j<6;j++){
          const b=j*PI/3+PI/6;
          points.push(r*cos(a)+37*cos(b),r*sin(a)+37*sin(b));
        }
        path(i===0?'#9d0865ce':'#31154db5',0,points);
        c.lineWidth=4;c.strokeStyle='#ff6aaf';c.stroke();
      }
      for(const i of [-1,1])path(white,9,[-18,-18*i,18,18*i]);
    });
  }
  function repair(q){
    local(()=>{
      c.globalAlpha*=1-ease(q);
      const r=57+q*30;
      for(let i=0;i<4;i++){
        c.rotate(PI*.5);
        arc(0,0,r,ink,14,.2,1.24);arc(0,0,r,'#41ffb4',7,.2,1.24);
      }
      for(const [col,w] of [[ink,26],['#50ffbc',15]]){
        path(col,w,[-27,0,27,0]);path(col,w,[0,-27,0,27]);
      }
    });
  }
  function caption(s,t){
    const label=s.kind==='guard'?(g.en?'INSULATED':'绝缘区'):
      s.kind==='repair'?(g.en?'REPAIRED':'修复完成'):!s.hit?'MISS':
      s.broken||s.kind==='break'?'BREAK!':s.kind==='drone'?'DOWN!':s.critical?'PERFECT!':'HIT!';
    const col=s.kind==='guard'?'#ff92b6':s.kind==='repair'?'#56ffb2':s.hit?gold:white;
    const [tx,ty]=target||[-640,0];
    const offset=s.x>1290 || (tx>s.x && tx<s.x+332 && Math.abs(ty-s.y)<184 && s.x>350)?-162:162;
    const x=max(146,min(1454,s.x+offset)), y=max(161,min(654,s.y-49-t*109));
    local(()=>{
      c.globalAlpha*=clamp((.62-t)*4.4);c.translate(x,y);c.rotate(-.12);
      const pop=reduced?1:1+.18*clamp(1-t*3);
      c.scale(pop,pop);c.transform(1,0,-.14,1,0,0);
      c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
      function line(text,y,size,color){
        c.font='900 '+size+'px "Segoe UI","Microsoft YaHei UI",sans-serif';
        c.strokeStyle=ink;c.lineWidth=11;c.strokeText(text,0,y,218);
        c.fillStyle=color;c.fillText(text,0,y,218);
      }
      line(label,0,s.critical||s.broken?42:34,col);
      const points=g.raid?s.damage:s.points;
      if(points&&!g.runback)line((points>0?'+':'')+points,44,40,white);
    });
  }
  function lastStrike(s,t){
    if(t<0||t>1.24)return;
    const [mx,my]=muzzle;
    const [x,y]=[s.x,s.y];
    const q=clamp((t-.18)/.96), lane=Math.atan2(y-my,x-mx);
    if(!reduced){
      // Collapse to the muzzle before the main audio transient at +180 ms.
      const shade=t<.18?ease(t/.18):1-ease(q*2.25);
      local(()=>{
        c.globalAlpha=.48*shade;
        c.fillStyle=ink;c.fillRect(0,0,1600,900);
      });
    }
    if(t<.18){
      const u=t/.18;
      halo(mx,my,92+u*93,'#10cdff');
      arc(mx,my,42+(1-u)*134,white,5);
      flash(mx,my,50+130*u,gold,lane);
      return;
    }
    if(q<.57)local(()=>{
      const a=ease(q/.078), pulse=1-ease((q-.25)/.32);
      c.globalAlpha=pulse;
      const width=(35+103*a)*(.42+.58*pulse);
      lance([x,y],width,gold,304*a);
      lance([x,y],width*.64,ice,322*a);
      if(!reduced)local(()=>{
        c.translate(mx,my);c.rotate(lane);c.scale(.39,1);
        for(let i=0;i<3;i++){
          const r=74+q*239+i*34;
          arc(166+q*368,0,r,i===1?gold:white,i===1?16:7);
        }
      });
    });
    local(()=>{
      c.translate(x,y);
      const size=(reduced ? .55 : 1)*(1-ease((q-.21)/.44));
      if(size>0){
        halo(0,0,390*size,'#1bffff');
        flash(0,0,490*size,gold,lane+.21);
        flash(0,0,346*size,ice,lane-.49);
      }
      if(q<.9)nine(q/.9,reduced?149:311);
      shards(q,396,22,gold,true);
      shards(q,559,39,ice,false);
    });
  }
  c.save();
  c.lineJoin='bevel';
  const s=g.shot;
  if(g.holding&&cursor){
    const locked=g.locked;
    const to=locked&&target?target:cursor;
    const width=locked?(g.power>0?31:19)+g.charge*8:4;
    lance(to,width,g.power>0?gold:ice);
    if(locked)halo(...to,139,'#06dafe');
  }
  if(s) {
    const t=g.clock-s.at;
    if(s.kind==='final')lastStrike(s,t);
    else if(t>=0 && t<.62 && !s.pulse && s.kind!=='beam'){
      const crack=s.broken||s.kind==='break', bot=s.kind==='drone';
      const blocked=s.kind==='guard', heal=s.kind==='repair';
      const color=crack?hot:s.critical||g.power>0?gold:ice;
      if(!heal&&!g.holding&&t<.27)local(()=>{
        c.globalAlpha=clamp((.27-t)*8);
        lance([s.x,s.y],!s.hit?3:crack||s.surge?30:s.critical?24:17,
          blocked?'#ff4baf':!s.hit?'#ffa17b':color,crack?32:0);
      });
      const q=t/.62;
      local(()=>{
        c.translate(s.x,s.y);
        if(blocked){guard(q);return;}
        if(heal){repair(q);return;}
        if(!s.hit){
          c.globalAlpha=1-q;
          for(const k of [-1,1])path('#ff754f',7,[-18,-18*k,18,18*k]);
          return;
        }
        if(s.surge)nine(q,130);
        if(crack||bot){
          shards(q,crack?233:149,crack?15:9,crack?hot:ice,true);
          local(()=>{
            c.globalAlpha=1-ease(q*1.3);
            const r=40+(1-(1-q)**3)*(crack?117:83);
            arc(0,0,r,ink,12);arc(0,0,r,crack?gold:ice,7);
          });
        }
        const f=1-ease((t-.12)/.28);
        if(f>0){
          const radius=f*(crack?179:bot?137:s.critical?128:97)*(reduced ? .65 : 1);
          halo(0,0,radius,color);
          flash(0,0,radius*1.09,ink,.25);
          flash(0,0,radius,color,.25);
          if(crack||s.critical)flash(0,0,radius*.85,gold,-.39);
        }
        shards(t/.4,crack?229:152,19,color,false);
      });
      caption(s,t);
    }
  }
  c.restore();
}
