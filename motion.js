'use strict';

// All joints and secondary motion are sampled from the same 20 s clock.
// Seeking and slow motion must not depend on how many frames were rendered.
const Motion = (() => {
  const clips = [
    [0, '待机', 'IDLE'], [2.6, '挑衅', 'TAUNT'], [5.6, '抢杯', 'SNATCH'],
    [9.6, '受击', 'IMPACT'], [11.9, '暴走', 'REDLINE'], [16.1, '过载失败', 'SHUTDOWN']
  ];
  const duration = 20;
  const cues = [
    [.6,'scan'], [2.73,'servo'], [3.56,'clank'], [4.02,'clank'], [4.53,'scan'],
    [5.72,'charge'], [6.31,'servo'], [7.3,'grip'], [7.84,'servo'], [9.63,'hit'],
    [10.42,'drop'], [10.84,'clank'], [11.98,'charge'], [12.5,'alarm'],
    [13.06,'servo'], [13.39,'clank'], [13.93,'alarm'], [14.35,'servo'],
    [14.69,'clank'], [15.12,'charge'], [15.84,'alarm'], [16.38,'burst'],
    [16.65,'powerdown'], [17.32,'land'], [17.38,'servo'], [18.06,'clank'], [18.35,'scan']
  ];
  const mix = (a,b,f) => a + (b-a)*f;
  const clamp = a => Math.max(0,Math.min(1,a));
  const ease = t => {const u=clamp(t);return u*u*(3-2*u);};
  const index = t => clips.findLastIndex(([start]) => t >= start);
  function pose(t, strike=-1, heldHeight=1) {
    const sin = Math.sin, cos = Math.cos;
    const s = (a,b) => ease((t-a)/(b-a));
    const w = (a,b,c,d) => s(a,b)*(1-s(c,d));
    const wave = (a,b) => sin(Math.PI*clamp((t-a)/(b-a)));
    const taunt = w(2.6,3.18,4.9,5.6);
    const wag = w(3.24,3.49,3.55,3.76) + w(3.79,3.98,4.1,4.34);
    const wind = w(5.6,6.14,6.31,6.62);
    const extend = w(6.35,6.76,9.7,10.16);
    const grab = w(7.12,7.33,9.65,9.89);
    const lift = w(7.77,8.53,9.7,10.42)*heldHeight;
    const recoil = Math.max(w(9.68,9.83,9.98,10.65),strikePulse(strike));
    const charge = wave(11.90,12.94);
    const rage = w(12.12,12.94,16.36,16.54);
    // The piston leads the mass of the torso. Overshoot is spent before the lock.
    const jab = w(13.17,13.38,13.47,13.88) + w(14.45,14.68,14.77,15.04);
    const brace = wave(13.01,13.27) + wave(14.28,14.56);
    const thrust = wave(6.35,6.83) + wave(13.17,13.43) + wave(14.45,14.74);
    const slam = wave(6.68,6.98) + wave(13.33,13.58) + wave(14.63,14.9);
    const clampKick = wave(7.27,7.45);
    const settle = wave(6.78,7.10) + wave(13.39,13.72) + wave(14.69,14.99);
    const burn = w(15.03,16.3,16.36,16.66);
    const blast = w(16.36,16.5,16.62,17.18);
    const fall = s(16.72,17.37);
    const slump = fall - .21*wave(17.36,17.71) - .035*wave(17.71,17.98);
    const spring = wave(17.34,18.06) + .23*wave(18.06,18.34) + .055*wave(18.34,18.52);
    const alive = 1-fall;
    const shake = rage * (1+2*burn);
    const breath = alive*sin(t*3);
    const dx = 13*breath + 35*taunt - 54*recoil - 27*wind + 42*extend +
      42*jab + 2*shake*cos(72*t) - 43*blast + 5*slump - 23*thrust + 19*settle;
    const dy = 6*breath + 17*taunt - 18*recoil - 19*wind + 23*extend -
      13*lift + 53*charge + 29*jab - 20*burn - 20*blast + 85*slump +
      47*wind + 23*brace + 14*settle + 10*wave(7.42,7.85);
    const tilt = .016*breath + .11*taunt-.21*recoil-.12*wind + .08*extend +
      .17*charge+.14*jab + .012*shake*sin(60*t) - .2*blast + .19*slump + .055*settle;
    const wristX = 884+27*sin(3*t)-23*taunt-91*wind+169*jab+36*rage - 135*burn
      - 67*recoil - 82*blast + 13*shake*sin(42*t) - 55*brace - 25*wag;
    const wristY = 374+32*cos(3*t)+19*taunt+14*wag+53*wind+151*jab-18*rage
      - 36*recoil - 38*blast - 9*burn + 7*shake*cos(27*t);
    const cupX = 1270-139*lift;
    const cupY = 752-173*lift-18*wave(8.42,9.72)*heldHeight;
    const wx = mix(mix(wristX,cupX,extend),808,slump)+16*slam-9*settle;
    const wy = mix(mix(wristY,cupY-399+18*grab-22*wave(6.9,7.35),extend),659,slump)
      - 51*thrust - 31*brace + 20*slam - 10*settle + 10*clampKick;
    const flip = w(6.16,6.75,9.82,10.33);
    const tDrop = clamp((t-9.72)/.7);
    const caught = s(7.42,8.00)*(1-s(9.71,9.73));
    const trophyY = t < 9.72 ? cupY : 752-heldHeight*((1-tDrop*tDrop)*173 +
      33*wave(10.42,10.73)+8*wave(10.73,10.89));
    const hint = .5+.5*sin(2*Math.PI*t);
    const pressure = clamp((.25 + .045*breath + .23*taunt + .09*wag +
      .38*extend + .17*lift - .18*recoil + .28*charge + .60*rage +
      .07*rage*sin(t*19) + .18*burn + .66*blast) * (1-s(16.53,17.33)));
    const helmet = t>16.59 ? 3 : (recoil>.23 || blast>.25) ? 1 : rage>.36 ? 2 : 0;
    const zoom = 1 + .345*taunt + .05*wind + .07*extend + .073*recoil + .07*charge +
      .05*rage + .048*jab + .16*burn + .14*blast + .065*slump;
    const impact = strike>=0 && strike < .72 ? strike : t-9.62;
    const kick = (impact<0?0:Math.max(0,1-Math.abs(impact-.09)*3.1)) + blast + .4*burn
      + .65*slam + .35*clampKick + .8*wave(17.30,17.52) + .45*wave(18.04,18.18);
    return {t,taunt,wag,wind,extend,grab,lift,recoil,charge,rage,jab,burn,blast,fall,slump,alive,shake,
      breath,dx,dy,tilt,wx,wy,flip,pressure,helmet,zoom,impact,thrust,slam,spring,
      camX: 750-104*taunt+136*extend-87*burn,
      camY: 426-312*taunt-241*burn-110*blast + 138*slump - 90*lift,
      jitterX: kick*sin(151*t)*11, jitterY:kick*cos(109*t)*8,
      cupX,cupY:trophyY,cupR: -.083*lift + .02*hint*caught + .1*wave(9.74,10.42)*heldHeight,
      cupBounce: wave(10.42,10.73),
      headR:-.061+.051*sin(3*t+.35)-.23*taunt+.24*wag-.23*recoil+.16*charge+
        .25*slump-.25*blast+.033*shake*sin(t*32),
      fistR:.035+.07*sin(3*t)-.64*taunt+.21*wag+.25*extend-.23*recoil+
        .31*charge-.35*rage-.32*burn+.034*shake*sin(31*t)+.17*blast-.42*slump};
  }
  function strikePulse(t) {
    return t<0 ? 0 : ease(t/.068) * (1-ease((t-.13)/.28));
  }
  return {clips, duration, cues, index, pose, clamp, ease, mix};
})();
if (typeof module !== 'undefined') module.exports = Motion;
