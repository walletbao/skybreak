'use strict';

// Clock-driven so both displays can join an attack at the same point.
const Burst=(()=>{
  const {clamp,ease}=Motion;
  const ink='#060e35',white='#fff',warning='#ff3551',ice='#42f8ff';
  const grades=['#94a4be','#45ceff','#d38aff','#ffde25'];
  const color=grade=>grades[grade]||grades[0];
  const title=(r,tr)=>r.role===9&&!r.canStrike?tr('破空一击','SKY SHOT'):Relay.ultimate(r.role,tr);

  function draw(c,g,tr,reduced){
    const r=g.raid;
    if(!r||g.phase!=='fight'||!g.started)return;
    const counter=r.alert>0,impact=g.clock-r.hurt;
    const hit=impact>=0&&impact<.42;
    if(!counter&&!hit&&!r.burst)return;
    const hot=counter||hit, tint=hot?warning:ice;
    const power=counter?clamp(1-r.alert/(r.alertSpan||2)):0;
    const time=r.burst?g.clock-r.burstAt:0;
    const flare=hit?1-ease(impact/.42):0;
    function shape(col,...pts){
      c.fillStyle=col;c.beginPath();c.moveTo(pts[0],pts[1]);
      for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
      c.closePath();c.fill();
    }
    function text(s,x,y,size,width,col){
      c.fillStyle=col;c.font='900 '+size+'px "Segoe UI","Microsoft YaHei UI",sans-serif';
      c.fillText(s,x,y,width);
    }
    c.save();
    c.textAlign='center';c.textBaseline='middle';
    for(const side of [0,1]){
      c.save();
      if(side){c.translate(1600,0);c.scale(-1,1);}
      // Keep the danger blades at the screen edges, clear of interactable objects.
      const reach=reduced?53:52+power*34+flare*70;
      const grad=c.createLinearGradient(0,0,reach+55,0);
      grad.addColorStop(0,tint+'b0');grad.addColorStop(1,tint+'00');
      c.fillStyle=grad;c.fillRect(0,85,reach+55,674);
      for(let j=0;j<2;j++){
        c.save();c.translate(0,425);c.scale(1,j?1:-1);
        shape(ink,0,323,0,61,35,260,24,242,reach,333);
        shape(tint,0,312,0,95,26,266,19,255,reach-4,337);
        shape(white,6,285,5,182,24,307);
        const phase=reduced?0:(g.clock*(hot?1.7:.8))%1;
        for(let i=0;i<4;i++){
          const x=11,y=(i+phase)*40;
          c.globalAlpha=.84*(1-y/168);
          shape(white,x,y,x+17,y+15,x+17,y+24,x,y+10);
        }
        c.restore();
      }
      c.restore();
    }
    if(counter){
      c.save();c.translate(0,314);
      shape(ink,0,-38,241,-38,218,29,0,29);
      shape(warning,0,-32,140,-32,119,19,0,19);
      text(tr('反击','COUNTER'),60,-5,32,103,white);
      text(r.alert.toFixed(1)+'s',179,-5,32,78,white);
      const x=210*(1-power);
      shape('#ffd540',0,21,x+4,21,x,28,0,28);
      c.restore();
    }
    if(r.burst){
      c.save();
      c.translate(reduced?0:-255*(1-ease(time/.14)),counter?413:332);
      shape(ink,0,-48,214,-48,249,-9,191,37,0,37);
      shape(ice,0,-49,112,-49,90,-19,0,-19);
      shape(white,108,-25,132,-48,229,-48,247,-18,213,-35);
      shape(ice,0,33,160,33,246,3,178,43,0,43);
      text(tr('绝招','BURST'),51,-33,23,84,ink);
      text(title(r,tr),107,8,35,195,white);
      c.restore();
    }
    c.restore();
  }
  return {draw,color,title};
})();
