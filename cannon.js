'use strict';

// Draw the pilot and the rail cannon in screen space. The beam starts at the
// same local emitter as the flash, including the entire recoil displacement.
function drawCannon(c,art,g,aim,reduced) {
  const {sin,cos,min,max,atan2,PI}=Math;
  const {clock,holding,shot}=g;
  const charge=g.charge||0;
  const final=shot?.kind==='final';
  const hot=shot?.hit && (shot.critical || shot.broken || shot.surge);
  const age=shot ? max(0,clock-shot.at) : 10;
  const shotAge=final ? age-.18 : age;
  const flash=shotAge<0 ? 0 : max(0,1-shotAge/(final ? .47 : hot ? .19 : .14));
  const kick=shotAge<0 ? 0 : min(1,.34+shotAge*29)*max(0,1-shotAge/(final ? .53 : .25))**2;
  const pulse=reduced ? .5 : .5+.5*sin(clock*17);
  const surge=g.power>0;
  const primed=final ? 1-Motion.ease((age-.72)/.6) : max(surge ? .77 : 0,charge*.95);
  const power=max(primed,holding ? (g.locked===false ? .16 : .56+.44*charge) : 0);
  const recoil=(reduced ? .17 : 1)*((final?67:hot?36:25)*kick+(holding?power*(5+6*pulse):0));
  if(final)aim=[shot.x,shot.y];
  const up=max(0,min(1,(725-aim[1])/max(150,aim[0]-156)));
  const sx=156-28*up, sy=724+16*up+(reduced?0:2.5*sin(clock*4));
  const angle=max(-1.03,min(.035,atan2(aim[1]-sy,max(50,aim[0]-sx))))-(final?0:.001)*recoil;
  const ux=cos(angle), uy=sin(angle);
  const x=sx-recoil*ux, y=sy-recoil*uy;
  const scale=.154, barrel=(2063-216)*scale;
  const color=primed>.74 || hot && !holding ? '#ffcf25' : '#23faff';

  function poly(col,...xy) {
    c.beginPath();
    for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
    c.closePath(); c.fillStyle=col; c.fill();
  }
  function light(x,y,r,tint,opacity) {
    if(!opacity)return;
    const grad=c.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,tint); grad.addColorStop(1,tint+'00');
    c.save(); c.globalAlpha*=opacity;
    c.fillStyle=grad; c.fillRect(x-r,y-r,r*2,r*2); c.restore();
  }

  // These are side mounts. The center rail alone owns recoil and the hit ray.
  function mount(stage,side){
    const ink='#060d31',blue='#175af0',ice='#46ffff',gold='#ffc921',white='#fff';
    const surge=reduced?0:flash*.8+power*.43;
    c.save();c.scale(1,side);c.lineJoin='round';
    function pin(u,v,col){
      for(const [r,fill] of [[15,ink],[11,white],[8,blue],[5,col]]){
        c.beginPath();c.arc(u,v,r,0,2*PI);c.fillStyle=fill;c.fill();
      }
    }
    if(stage===1){
      // Twin electromagnetic jaws pivot inward when the lock takes hold.
      c.translate(179,29);c.rotate(.12-.19*surge);
      poly(ink,-45,-11,-5,-27,37,12,113,11,147,-2,123,40,97,47,18,55,-10,25);
      poly(blue,-27,-8,-7,-15,31,24,76,30,36,47,21,45);
      poly(gold,15,8,39,17,114,17,134,9,117,33,96,40,30,46);
      poly('#ed6116',39,34,117,25,105,34,33,43);
      for(let i=0;i<3;i++){
        const u=47+i*17;
        poly(ink,u,18,u+10,18,u+18,31,u+9,32);
      }
      poly(white,116,17,134,9,115,26,102,27);
      poly(ice,-11,7,0,8,25,36,16,32);
      pin(4,17,ice);
    }else if(stage===2){
      // Swept interceptor fins carry a separate pair of short flak barrels.
      c.translate(180,31);c.rotate(.065*surge);
      poly(ink,-39,-9,62,-8,43,48,4,90,-77,130,-60,77,-85,83,-59,19);
      poly(white,-30,-3,35,20,-8,81,-65,116,-33,57,-72,72);
      poly(blue,-55,105,-23,47,40,27,-1,84);
      poly(ice,-34,90,-18,49,12,52);
      c.translate(-10*surge,0);
      poly(ink,-47,33,49,18,63,27,115,23,116,58,49,68,5,80,-46,69);
      poly(blue,-39,39,43,25,56,33,46,61,3,71,-39,64);
      poly(white,-36,39,43,25,49,32,2,52,-38,52);
      poly(ice,-12,58,32,39,25,51,-32,64);
      poly('#819dd1',57,35,106,30,106,51,54,59);
      poly(white,58,35,105,30,105,35,58,44);
      poly(ink,85,24,99,24,103,56,85,56);
      poly(gold,89,32,96,31,97,52,90,52);
      poly(ink,-44,40,-60,29,-58,70,-44,64);
      poly(ice,-56,40,-88-23*surge,61,-55,60);
      pin(-4,26,gold);
      light(116,42,27,ice,.32+.45*flash);
    }else{
      // A three-pronged bow draws two strings back to the capacitor.
      const arc=114+30*power+15*surge;
      const tip=296-23*power+13*surge;
      poly(ink,99,1,tip+2,arc-6,tip-7,arc+5,95,8);
      poly(ice,98,1,tip,arc-3,tip-3,arc+2,98,6);
      poly(white,98,4,tip,arc-1,tip-2,arc+1);
      poly(ink,169,-3,252,19,239,52,281,79,tip+27,arc-10,
        tip+4,arc+17,220,arc-9,173,68,185,51,146,48);
      poly(blue,177,13,224,22,207,58,229,84,197,63,192,41,161,43);
      poly(gold,226,21,241,23,231,54,tip+16,arc-10,tip-1,arc+6,
        226,arc-15,188,68,208,73,218,49);
      poly('#f47a13',205,77,231,87,tip-1,arc+3,229,arc-17);
      poly('#fff8b6',238,67,tip+13,arc-10,tip-9,arc-15);
      poly(ink,255,81,285,76,339,arc-29,tip-10,arc-9);
      poly(ice,272,85,288,83,323,arc-29,tip-7,arc-19);
      poly(white,292,86,327,arc-28,301,arc-26);
      pin(217,53,gold);
      light(tip,arc-14,46,ice,.29+.31*power+.17*pulse);
    }
    c.restore();
  }

  c.save();
  c.translate(x,y);
  if(g.raid){
    const stage=g.finished&&g.raid.nextStage||g.raid.stage;
    c.save();c.rotate(angle);
    mount(stage,-1);mount(stage,1);
    c.restore();
  }
  c.save();
  // Lean back as the muzzle rises so the vent fins clear the pilot's eye.
  c.rotate(-.28*up-.002*recoil);
  c.scale(.37,.37);
  c.drawImage(art.runner,0,0,712,1010,-607,-519,712,1010);
  c.restore();

  c.rotate(angle);
  if(power&&!g.raid) {
    // Twin hinged heat sinks unfold behind the barrel, not a scaled sprite.
    for(const side of [-1,1]) {
      c.save();
      c.translate(217,side*28); c.scale(1,side); c.rotate(-power*.74);
      poly('#060e30',9,-8,-88,-8,-110,14,-28,14,3,6);
      poly('#1262ff',2,-5,-86,-5,-102,10,-28,10,2,3);
      poly('#fff',-3,-5,-86,-5,-102,10,-52,5,-42,-1);
      poly('#ffe344',-50,7,-40,1,-11,1,-29,7);
      light(-55,3,46,'#53ffff',power*.66);
      c.restore();
      if(primed>.15) {
        c.save();
        c.translate(247,side*(24+38*primed));c.scale(1,side);
        // Gold split rails slide apart around the charged barrel.
        poly('#080f37',-112,-32,-74,10,20,12,64,-11,9,-6,-62,-13);
        poly('#006ce1',-95,-23,-71,6,19,8,45,-5,8,-1,-57,-8);
        poly('#ffcc21',-69,4,18,6,43,-4,8,-3,-64,-6);
        poly('#ffffdd',-61,1,16,2,37,-2,7,-1,-52,-4);
        light(15,1,23,'#fff77d',.37+.43*pulse);
        c.restore();
      }
    }
  }
  c.drawImage(art.cannon,-216*scale,-409*scale,2172*scale,724*scale);
  const loaded=min(1,(g.combo||0)/8);
  light(98,2,35,color,.23+.24*loaded+.48*flash);
  if(primed>.04){
    c.save();c.translate(98,2);
    for(let i=0;i<9;i++){
      c.rotate(2*PI/9);
      poly(i<primed*9?'#fff679':'#1742a2',16,-4,24,-5,24,5,16,4);
    }
    c.restore();
    c.save();c.globalAlpha=primed;
    poly('#ffbc2c',120,2,157,-7,247,-7,253,0,247,9,157,9);
    poly('#ffffcf',120,2,171,-3,250,-3,250,4,171,5);
    c.restore();
  }
  if(power || flash>0) {
    c.save(); c.globalAlpha=max(power,flash);
    for(let i=0;i<3;i++) {
      const t=(i/3+(reduced?0:clock*3))%1;
      const tx=143+97*t;
      poly('#fff',tx,-6,tx+9,0,tx,6,tx+5,6,tx+15,0,tx+5,-6);
    }
    c.restore();
  }

  c.translate(barrel,0);
  light(0,0,43+power*39,'#00efff',.23+.19*loaded+.38*power);
  if(flash>0 || holding || final&&age<.18) {
    const burst=max(flash,power*(.74+.19*pulse))*(reduced ? .6 : 1);
    light(0,0,112*burst,color,.93);
    c.save();
    c.scale(burst,burst);
    poly(color,-29,0,8,-14,-4,-77,26,-29,79,-53,46,-11,135,0,
      47,11,82,54,19,30,-6,76,3,17);
    poly('#fff',-21,0,13,-10,1,-55,24,-19,55,-34,34,-6,110,0,
      33,8,62,36,19,21,-1,57,10,10);
    c.restore();
    c.globalAlpha*=burst;
    const front=flash>0?1-flash:1-pulse;
    c.beginPath(); c.ellipse(14+52*front,0,13+10*front,43+52*front,0,0,PI*2);
    c.strokeStyle='#fff'; c.lineWidth=2+4*burst; c.stroke();
  }
  c.restore();
  return [x+ux*barrel,y+uy*barrel];
}
