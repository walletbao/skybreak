(() => {
  'use strict';

  // Render a small bank of one-shot Foley buffers once, not a graph of
  // oscillators per pellet. Only the crowd uses a separately decoded sound.
  const rate=32000;
  const lengths={
    start:1.12, rewind:.71, miss:.24, hit:.46, crit:.63, zap:.16, snap:.88, drone:.68, repair:.64, fault:.45,
    ready:.67, lead:1.1, nova:3.21, surge:1.53, break:.85, guard:.51, boing:.61,
    defeat:2.1,
    cheer:1.32, scan:.31, clank:.37, servo:.49, grip:.32, alarm:.43, charge:.85,
    burst:.95, powerdown:.91, land:.61, drop:.57, arc:1, rotor:1, danger:.34,
    raidCall:.46, raidLink:.52, raidHit:1.84, raidStrike:4.14, raidWin:8.48,
    wingSave:.91, wingLink:.69, armBreak:3.3, shieldBreak:3.3, tick3:.84, tick2:.84, tick1:.96,
    parry:.59, airburst:1.02, cooling:.71, counterCue:.56, goldWing:.89
  };

  // Pure PCM renderer. It also runs in a one-shot local worker before play.
  function render(name,seconds,rate) {
    const tau=2*Math.PI, {min,max,sin,exp,sqrt}=Math;
    const count=Math.ceil(rate*seconds);
    const left=new Float32Array(count), right=new Float32Array(count);
    let seed=32767+name.charCodeAt(0)*1877+count;
    function noise(){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/2147483648-1;
    }
    function layer(at,len,level,pan,render,rise=.001,decay=5) {
      const offset=Math.round(at*rate), n=min(count-offset,Math.round(len*rate));
      const a=level*sqrt(1-pan), b=level*sqrt(1+pan);
      const attack=max(1,rise*rate), slope=exp(-decay/max(1,n-attack));
      let gain=1;
      for(let i=0;i<n;i++){
        const v=render(i/rate,i/n)*min(i/attack,gain,(n-i)/96);
        if(i>attack)gain*=slope;
        left[offset+i]+=a*v;
        right[offset+i]+=b*v;
      }
    }
    // Swept drivers: a low piston, and a rapidly decelerating electrical arc.
    function bend(at,len,hz,end,level,pan=0,rise=.001,grit=0,decay=5){
      let ph=0, step=tau*hz/rate;
      const slide=(end/hz)**(1/(len*rate));
      layer(at,len,level,pan,(t,u)=>{
        ph+=step;step*=slide;
        return sin(ph+grit*(1-u)*sin(ph*2.357));
      },rise,decay);
    }
    // Two independent band edges simulate hot air, casing grit and servo hiss.
    function spray(at,len,lo,hi,level,pan=0,rise=.001,decay=5,chop=0) {
      let a=0,b=0;
      const lp=1-exp(-tau*hi/rate), hp=1-exp(-tau*lo/rate);
      layer(at,len,level,pan,t=>{
        a+=(noise()-a)*lp;b+=(a-b)*hp;
        return (a-b)*(chop ? .65+.35*sin(t*tau*chop) : 1);
      },rise,decay);
    }
    function steel(at,hz,level,pan,len=.35){
      spray(at,.055,450,5900,.68*level,pan);
      // Inharmonic modes decay at different rates as the plate comes to rest.
      [1,1.472,2.186,3.415,4.73].forEach((ratio,i)=>{
        const freq=hz*ratio;
        bend(at,len/(1+.25*i),freq*1.027,freq*.99,level/(2+i),pan);
      });
    }
    function chips(at,n,level){
      for(let i=0;i<n;i++){
        steel(at+.032*i+.02*noise(),720+430*noise(),level/(1+.26*i),noise()*.85,.14+.06*noise());
      }
    }
    function thump(at,level,len=.4) {
      bend(at,.069,197,84,.51*level,0,.002,.24,3);
      bend(at+.019,len,108,41,.7*level,0,.003,.43,4);
      spray(at+.012,len,34,820,level,0,.0015,4);
    }
    function gun(level){
      spray(0,.083,760,6200,.64*level,-.49);
      bend(.002,.133,1090,68,.21*level,-.33,.002,1.4,3.9);
      thump(.014,.56*level,.24);
      spray(.033,.22,530,4700,.68*level,.41);
      steel(.042,362,.31*level,.36,.23);
    }
    // The same short double catch is cocked, reversed, jammed or released.
    function catchBolt(at,level,pan){
      steel(at,624,.61*level,pan,.098);
      spray(at+.012,.08,390,2870,.59*level,pan,.009);
      steel(at+.046,219,level,pan,.18);
      thump(at+.047,.48*level,.15);
    }
    // A capacitor flashes up into the ringing shell. Inharmonic partials
    // disappear independently; leave space between accents rather than hissing.
    function flare(at,len,drive,peak,pan){
      let p=0;
      layer(at,len,drive,pan,(t,u)=>{
        p+=tau*peak*(1-.86*exp(-u*21)+.005*sin(tau*19*t))/rate;
        return sin(p+.74*exp(-u*8)*sin(2.83*p))*(.78+.22*sin(tau*13*t));
      },len*.105,3.7);
      for(const [ratio,gain,w] of [[1.883,.46,.07],[2.734,.24,-.32],[3.379,.16,.44]]){
        bend(at+len*.105,len*.83,peak*ratio*1.036,peak*ratio*.97,drive*gain,w,.003,.045,4.9);
      }
    }
    function whistle(at,len,level,pan){
      let p=0;
      layer(at,len,level,pan,(t,u)=>{
        const flutter=sin(tau*34*t+sin(tau*7*t));
        p+=tau*(1736+184*min(1,u*6)-190*u*u+32*flutter+6*noise())/rate;
        return (.77+.22*flutter)*(sin(p)+.26*sin(p*1.031));
      },.027,1.45);
      spray(at,len,1340,3720,1.31*level,pan,.018,1.9,37);
    }
    function crowd(at,len,level){
      for(const side of [-1,1]){
        spray(at,len,240,1180,.69*level,side*.86,.21,2.3);
        spray(at+.023,len*.93,710,2950,.48*level,side*.76,.28,2.6);
        // Independent drifting bands suggest a mass of people rather than a siren.
        for(let i=0;i<7;i++){
          let p=0;
          const f=283+120*noise(), wobble=5+noise();
          layer(at+.155+.14*noise(),len*.82,.042*level,side*.77,(t,u)=>{
            p+=tau*f*(1+.63*sin(3.9*u)+.072*sin(wobble*tau*t)+.039*noise())/rate;
            return sin(p)+.52*sin(2*p)+.21*sin(3*p);
          },.174,2);
        }
        for(let i=0;i<len*19;i++){
          const t=at+.13+(i+noise())*.044;
          spray(t,.061,380,4330,.45*level,side*.74);
          spray(t+.014,.037,780,2880,.33*level,-side*.31);
        }
      }
    }

    function cannon(){
      // Vacuum, gate slam, cannon body and separated pieces of flying armor.
      for(const side of [-1,1]){
        spray(0,.175,310,3150,.26,side*.77,.155);
        bend(0,.167,67,820+side*109,.18,side*.59,.145,.7);
        spray(.19,.175,210,4060,.48,side*.64,.004,4);
      }
      steel(.167,457,.46,-.31,.12);
      bend(.184,.263,1850,49,.55,-.25,.001,1.55,3.6);
      thump(.187,1.39,.47);thump(.345,.79,.26);
      steel(.357,226,.55,.55,.266);chips(.394,5,.29);
      bend(.458,.203,441,31,.16,.21,.003,.78,3);
    }
    function relay(at){
      // Stamp damage, lock the remaining HP, shunt the bolt to the next pilot.
      steel(at,311,.61,0,.31);thump(at,.79,.28);
      catchBolt(at+.42,.57,-.25);
      bend(at+.71,.184,189,1260,.124,.58,.071,.51);
      steel(at+.78,821,.33,.51,.21);
    }
    function salvo(){
      // Tear open the screen. Four left/right pairs and one center latch.
      bend(.68,.19,1357,96,.26,0,.023,1.85,2.4);
      spray(.68,.18,280,3190,.5,-.6,.039,3,61);
      for(let i=0;i<9;i++){
        const at=.90+.11*i, pan=i===8?0:i%2?.72:-.72;
        bend(at-.064,.071,176,1342,.103,pan,.054,.6);
        steel(at,482,.32,pan,.098);
        bend(at,.068,1174,147,.215,pan,.001,.84,3.4);
      }
      thump(1.78,.88,.18);
      bend(1.81,.214,103,1518,.16,0,.183,.59);
      // Wide launch -> narrowing beams -> a single center impact.
      thump(2.10,1.02,.32);
      for(const side of [-1,1]){
        bend(2.10,.36,1946+side*162,162,.24,side*.79,.002,.88,3);
        bend(2.18,.338,96+side*27,701,.17,side*.29,.252,1.57,4);
      }
      thump(2.52,1.47,.57);steel(2.524,159,.67,0,.51);
      bend(2.533,.36,984,46,.33,0,.002,2.12,3.64);
      steel(2.84,314,.6,-.43,.19);chips(2.87,5,.29);
    }
    switch(name){
      case 'start':
        // Two distinct strokes of the breech, clear gaps, then the starter.
        catchBolt(0,.89,-.47);catchBolt(.24,.95,.47);
        thump(.541,1,.39);
        bend(.543,.18,1052,72,.245,-.25,.002,.97,3.1);
        spray(.544,.22,590,3020,.54,.25,.003,4);
        whistle(.563,.333,.174,.12);
        whistle(.681,.322,.034,-.55);break;
      case 'rewind':
        // Tape shuttles backwards; the bolt and cropped whistle tie it to START.
        for(let i=0;i<10;i++){
          const u=i/10;
          spray(.4*(1-(1-u)**1.6),.055,540,3100,.5+.24*u,.62-1.24*u,.039);
        }
        bend(0,.385,1520,107,.18,0,.19,1.48,2);
        catchBolt(.376,.81,-.24);whistle(.447,.223,.117,.22);break;
      case 'defeat':
        // Two power faults, arm winch at .32, lock at 1.13, failing flywheel.
        for(const at of [0,.33]){
          bend(at,.29,306,175,.32,0,.025,2.38,1.77);
          bend(at,.28,297,163,.19,.32,.017,1.91,1.92);
          spray(at,.25,370,1730,.48,-.38,.022,2,31);
        }
        spray(.32,.78,260,1880,.54,.45,.512,3.35,39);
        bend(.344,.73,91,214,.148,.46,.487,1.17);
        steel(1.072,279,.56,.16,.178);thump(1.13,1.01,.49);
        catchBolt(1.13,.65,-.17);
        bend(1.158,.872,365,33,.26,0,.068,1.78,2.66);
        spray(1.183,.85,90,1330,.55,-.28,.115,3,21);
        chips(1.27,5,.19);
        for(const at of [1.658,1.764,1.928])spray(at,.11,230,840,.46,.31);
        break;
      case 'miss':
        spray(0,.15,1150,5100,.23,-.54);
        bend(.008,.2,402,92,.092,.23,.001,.8); break;
      case 'hit': gun(.83); break;
      case 'crit':
        gun(.89);steel(.053,885,.25,.42,.32);
        bend(.088,.24,2150,575,.063,.29,.003,.2);
        chips(.11,4,.11); break;
      case 'zap':
        bend(0,.088,823,150,.1,-.3,.002,1.72);
        spray(.009,.12,1300,4500,.32,.2,.002,5,73); break;
      case 'snap':
        gun(.82);
        steel(.038,204,.68,.39,.59);
        spray(.065,.22,320,4200,.82,.48,.022,5,63);
        bend(.074,.18,715,85,.28,.34,.004,2.7);
        thump(.129,.94,.57);
        chips(.197,14,.33);break;
      case 'drone':
        gun(.55);bend(.012,.34,575,49,.28,.65,.003,2.57,3);
        spray(.038,.39,720,4100,.62,.48,.004,4,84);
        spray(.152,.31,230,2140,.5,-.34,.05,4,22);
        chips(.155,6,.15);break;
      case 'repair':
        spray(0,.49,280,1900,.63,.27,.26,4,44);
        bend(0,.33,103,493,.16,.32,.16,.78,2);
        for(const [at,hz] of [[.07,537],[.24,315],[.347,188]])steel(at,hz,.41,.43,.22);
        thump(.347,.56,.21);break;
      case 'fault':
        for(const at of [0,.108]){
          bend(at,.205,201,87,.27,0,.005,2.88,3.6);
          spray(at,.16,660,2300,.52,-.15,.003,3,83);
        }
        steel(.215,343,.26,-.3,.19);break;
      case 'ready':
        bend(0,.27,84,852,.136,-.36,.155,.57);
        spray(.024,.24,500,5300,.47,-.42,.131);
        steel(.197,926,.34,-.41,.4);steel(.236,328,.29,-.26);break;
      case 'lead': case 'cheer': crowd(0,1.08,.68);break;
      case 'surge':
        // Three dry, discrete three-pulse relays followed by one long flash.
        [0,.076,.151,.351,.42,.489,.692,.756,.819].forEach((at,i)=>{
          const pan=(Math.floor(i/3)-1)*.5, level=i%3===0?1:.78;
          bend(at,.052,1590,431,.33*level,pan,.002,.76,2.94);
          bend(at+.004,.048,632,177,.29*level,-pan*.3,.002,.31,3.17);
          spray(at,.025,1050,4610,.31*level,pan);
        });
        thump(.943,.52,.24);
        flare(.946,.569,.242,1243,.06);break;
      case 'raidCall':
        // An open radio squelch; the matching lock closes it on a good call.
        spray(0,.088,670,2970,.39,-.42);
        for(const at of [0,.168])bend(at,.204,481,1444,.187,-.2,.061,.29,2.42);
        bend(.185,.26,213,612,.142,.5,.139,.7);break;
      case 'raidLink':
        catchBolt(0,.55,.21);flare(.06,.45,.218,1182,.25);break;
      case 'parry':
        // Arrest the incoming whine, ring the deflector, then ricochet away.
        bend(0,.051,1813,219,.18,.67,.011,1.92,2);
        steel(.042,476,.54,.12,.237);thump(.044,.57,.146);
        bend(.05,.15,211,2357,.19,.03,.043,1.18,2.4);
        spray(.084,.23,570,6200,.39,-.31,.057,3.3);
        bend(.156,.42,2201,232,.133,-.76,.006,.62,4.2);break;
      case 'airburst':
        // The leader detonates, followed by its two escorts, then falling debris.
        gun(.51);
        for(const [at,side] of [[.064,0],[.177,-.79],[.324,.79]]){
          const hz=189+side*51;
          steel(at,hz,.49,side,.239);
          bend(at,.217,998+side*120,61,.31,side,.005,2.3,3.6);
          spray(at+.013,.245,260,5100,.61,side,.008,3.4);
          spray(at+.054,.47,95,1010,.52,side,.009,3,33);
        }
        thump(.072,.68,.255);thump(.355,.89,.46);chips(.456,11,.206);break;
      case 'cooling':
        // Pressure valve opens wide; hot steam decays into a dry double latch.
        steel(0,357,.43,-.37,.124);
        bend(.018,.36,493,76,.119,-.42,.008,1.56,3);
        spray(.018,.38,1760,8070,.44,-.41,.017,3.2,84);
        spray(.052,.54,524,4370,.57,.15,.042,2.49);
        spray(.11,.464,197,1430,.45,.36,.097,3.2,25);
        catchBolt(.461,.33,.24);break;
      case 'counterCue':
        // Two distorted warning shutters: short and sharp, then long and falling.
        for(const [at,len,pan] of [[0,.147,-.32],[.19,.339,.32]]){
          bend(at,len,564,298,.215,pan,.008,2.37,1.83);
          bend(at,len,252,111,.163,-pan,.02,1.89,2.1);
          spray(at,len,570,2705,.36,pan,.009,2.27,66);
        }
        steel(.191,172,.31,0,.19);break;
      case 'goldWing':
        // Wing hinges open outwards over the existing victory impact.
        for(const side of [-1,1]){
          bend(0,.182,169,1282+118*side,.117,side*.7,.144,.69);
          spray(.049,.259,1620,5880,.23,side*.84,.128);
          steel(.18,992+side*17,.205,side*.51,.57);
          bend(.19,.671,1529+side*7,1492,.064,side*.83,.003,.083,3.69);
        }
        steel(.164,437,.43,0,.285);
        flare(.161,.63,.135,1110,0);break;
      case 'wingSave': case 'wingLink':
        // The wing fires from the left banner and reaches the target in 1/6 s.
        bend(0,.123,1323,315,.187,-.76,.002,.64,3);
        bend(.061,.129,224,1390,.157,-.17,.094,.5,3);
        if(name==='wingSave'){
          // Parry on the right, reverse the projectile, ring the reclaimed cup.
          steel(.167,294,.58,.54,.235);thump(.17,.87,.26);
          bend(.183,.187,103,1062,.194,.34,.032,1.28,2);
          steel(.34,618,.42,.45,.56);flare(.338,.52,.157,1081,-.18);
        }else{
          steel(.167,487,.39,.23,.18);thump(.17,.47,.16);
          flare(.18,.49,.173,827,.34);
        }
        break;
      case 'tick3': case 'tick2': case 'tick1': {
        // A single count for the crowd, two quieter catches for the wing cards.
        const step=3-Number(name[4]);
        // Leave the first 24 ms to the charge-complete transient.
        thump(.024,.79+.09*step,.36);
        bend(.03,.208,1138,853,.22,0,.003,.13,2.54);
        steel(.037,363,.36,0,.16);
        for(let i=1;i<=2;i++){
          const pan=(step+i)%2?.67:-.67;
          steel(i/3,687,.185,pan,.108);
          bend(i/3,.075,634,204,.132,pan,.002,.73);
        }
        if(name==='tick1'){
          bend(.26,.673,72,921,.179,0,.578,.82);
          spray(.43,.51,325,2420,.29,0,.405,4,38);
        }
        break;
      }
      case 'armBreak': case 'shieldBreak':
        if(name==='armBreak'){
          // Detonate the joint, shear the retaining pins, drop the whole arm.
          bend(0,.193,86,1170,.207,-.37,.154,1.4);
          thump(.2,1.28,.52);steel(.201,182,.59,-.32,.41);
          bend(.207,.252,1564,49,.393,.16,.003,1.71,3.2);
          thump(.39,.83,.29);chips(.407,7,.32);
          bend(.477,.609,486,76,.171,-.29,.17,2.13,2.32);
          spray(.58,.505,110,1490,.47,.32,.368,3,26);
          thump(1.15,1.31,.61);steel(1.153,128,.73,.18,.54);
          steel(1.218,239,.44,-.4,.32);chips(1.25,8,.19);
        }else{
          // Pinch the field from both sides. Six cracks race out before it bursts.
          for(const side of [-1,1]){
            bend(0,.297,176+side*57,1380,.159,side*.68,.246,.62);
            steel(.54,897+side*116,.289,side*.79,.41);
          }
          steel(.30,725,.56,0,.29);thump(.30,.82,.266);
          bend(.303,.198,1842,145,.274,0,.003,1.42,3.2);
          for(let i=0;i<6;i++){
            const pan=i%2?.76:-.76;
            bend(.45+i*.087,.12,1624+243*noise(),551,.15,pan,.001,1.24);
          }
          bend(.75,.355,542,1672,.138,0,.246,.36);
          thump(1.20,1.09,.42);steel(1.20,511,.51,0,.46);
          for(let i=0;i<26;i++){
            const at=1.21+.68*(i/26)**1.78;
            steel(at,1251+582*noise(),.224/(1+i*.097),noise()*.89,.29+.16*noise());
          }
        }
        // The three pilots' card seats at 1.44; NEXT appears at 2.09.
        catchBolt(1.392,.63,-.15);
        flare(1.458,.55,.156,1012,.18);
        bend(2.008,.217,172,1318,.137,.47,.08,.53);
        steel(2.09,473,.42,.53,.42);thump(2.09,.54,.33);break;
      case 'raidHit': case 'raidStrike': case 'raidWin':
        cannon();
        if(name==='raidHit'){relay(.78);break;}
        salvo();
        if(name==='raidStrike'){relay(3.08);break;}
        // Shoulder plates cartwheel away, helmet springs off, rift snaps shut.
        for(const side of [-1,1]){
          const at=3.18+(side===1?.095:0);
          steel(at,237+side*62,.57,side*.48,.38);
          bend(at+.021,.415,617,61+side*26,.162,side*.83,.007,1.72,3);
        }
        chips(3.34,7,.25);
        bend(3.78,.205,114,792,.252,0,.009,.51,2);
        bend(3.91,.216,726,83,.206,.26,.039,.33,3);
        spray(3.96,.22,120,2530,.53,0,.17,4,32);
        bend(4.14,.18,1398,39,.36,0,.002,1.33,3);
        thump(4.15,.77,.16);
        // Trophy on its plinth, team name die-stamp and lingering shell ring.
        steel(4.40,618,.64,0,.68);thump(4.40,.72,.21);
        steel(4.64,324,.7,.07,.53);thump(4.645,1.04,.61);
        flare(4.68,1.14,.233,1039,0);
        bend(4.817,3.6,1321,1278,.089,-.48,.017,.075,4.28);
        bend(4.824,3.6,1328,1282,.086,.48,.017,.075,4.28);break;
      case 'nova':
        cannon();
        // Freeze the mix with the picture, then charge the cup and spread wings.
        thump(1.32,.82,.28);steel(1.321,587,.58,0,.37);
        flare(1.55,.753,.228,968,.01);
        for(const side of [-1,1]){
          bend(1.552,.315,174,1624+side*149,.098,side*.74,.174,.59,4);
          bend(1.842,.386,2746+side*249,1628,.058,side*.72,.004,.041,3.91);
        }
        // Die-stamp: deep, close, with the fine ringing of hot metal.
        steel(2.38,366,.76,.01,.61);thump(2.385,1.03,.56);
        bend(2.386,.53,171,51,.24,.13,.004,.3,3.96);
        bend(2.407,.69,1480,1422,.139,.16,.009,.116,3.6);
        bend(2.432,.65,1516,1498,.085,-.55,.003,.08,3.7);
        chips(2.47,4,.145);break;
      case 'break': case 'burst': case 'land':
        thump(0,.81,.54);spray(.055,.49,180,2570,.64,.29,.024);
        steel(.059,180,.34,-.32);
        if(name!=='land'){chips(.128,7,.21);thump(.151,.54,.45);}
        break;
      case 'guard':
        bend(.004,.28,158,1378,.16,.29,.063,.51,3);
        spray(0,.29,660,3510,.44,-.3,.07);thump(.157,.66,.29);break;
      case 'boing':
        bend(0,.24,117,693,.25,.14,.012,.41,2);
        bend(.145,.434,691,77,.28,.31,.031,.14);break;
      case 'scan':
        bend(.006,.219,497,1710,.093,-.23,.09,.12);
        spray(.054,.213,1090,4100,.26,.31,.083);break;
      case 'clank': steel(0,371,.49,.3);thump(.018,.32,.25);break;
      case 'drop':
        steel(0,523,.5,.5,.4);steel(.16,412,.17,.3);break;
      case 'grip':
        steel(0,420,.41,.65,.16);steel(.078,277,.31,.38,.23);break;
      case 'servo':
        bend(0,.41,73,290,.121,.55,.25,2.34);
        spray(.025,.44,430,2200,.42,.45,.21,5,25);break;
      case 'alarm':
        bend(0,.38,304,674,.16,.39,.185,1.34);
        spray(0,.39,750,1970,.43,.53,.22);break;
      case 'charge':
        bend(0,.78,48,472,.17,-.54,.59,1.3);
        spray(0,.81,320,4500,.43,-.46,.68,4,32);break;
      case 'powerdown':
        bend(0,.82,272,29,.14,.33,.019,1.93,3);
        spray(0,.819,120,2320,.57,.25,.114,4,24);break;
      case 'danger':
        thump(0,.32,.18);bend(.097,.19,310,170,.12,.1,.009,.65,3);break;
      case 'arc':
        spray(0,1,120,3460,.42,-.4,.018,0,68);
        spray(0,1,860,3760,.28,.47,.01,0,26);
        layer(0,1,.12,-.21,t=>sin(tau*113*t+1.24*sin(tau*304*t)),.016,0);break;
      case 'rotor':
        spray(0,1,358,1750,.26,.54,.01,0,51);
        layer(0,1,.112,.26,t=>sin(tau*92*t+1.84*sin(tau*32*t)),.012,0);break;
    }
    // Round rare summing peaks without normalising away event dynamics.
    for(const channel of [left,right]) for(let i=0;i<count;i++)channel[i]=Math.tanh(channel[i]);
    return [left,right];
  }

  let ctx,master,duckUntil=0,nextAlert=0,surgeUntil=0;
  const bank=new Map(), voices=new Set(), loops=new Map();
  const lastPlayed=new Map(), prepared=new Map();
  function build(ctx,name) {
    const data=prepared.get(name)||render(name,lengths[name],rate);
    prepared.delete(name);
    const out=ctx.createBuffer(2,data[0].length,rate);
    out.copyToChannel(data[0],0);out.copyToChannel(data[1],1);
    return out;
  }
  function sample(key){
    if(!bank.has(key))bank.set(key,build(ctx,key));
    return bank.get(key);
  }
  function warm(){
    // A Blob works on the air-gapped kiosk, including file://. If a browser
    // forbids workers, build() still renders any requested sound on demand.
    if(!window.Worker)return;
    let url,worker;
    function release(){
      worker?.terminate();
      if(url)URL.revokeObjectURL(url);
      window.removeEventListener('pagehide',release);
    }
    try{
      const code=`const render=${render};
        onmessage=({data:{lengths,rate}})=>{
          for(const [name,len] of Object.entries(lengths)){
            const pcm=render(name,len,rate);
            postMessage({name,pcm},[pcm[0].buffer,pcm[1].buffer]);
          }
          postMessage(null);
        };`;
      url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
      worker=new Worker(url);
      window.addEventListener('pagehide',release);
      worker.onerror=release;
      worker.onmessage=({data})=>{
        if(!data){release();return;}
        if(!bank.has(data.name))prepared.set(data.name,data.pcm);
      };
      worker.postMessage({lengths,rate});
    }catch{release();}
  }
  if(window.Worker&&!new URLSearchParams(location.search).has('screen')){
    if(window.requestIdleCallback)window.requestIdleCallback(warm,{timeout:700});
    else setTimeout(warm,75);
  }
  async function unlock(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return false;
    try{
      if(!ctx){
        ctx=new Audio({latencyHint:'interactive'});
        master=ctx.createBiquadFilter();
        master.type='highpass';master.frequency.value=38;master.Q.value=.56;
        const compressor=ctx.createDynamicsCompressor();
        compressor.threshold.value=-13;compressor.knee.value=8;
        compressor.ratio.value=6;compressor.attack.value=.002;compressor.release.value=.118;
        const cap=ctx.createWaveShaper();
        cap.curve=Float32Array.from({length:2049},(_,i)=>.88*Math.tanh((i-1024)/1024));
        master.connect(compressor).connect(cap).connect(ctx.destination);
        if(typeof crowdMP3==='string'){
          const bytes=Uint8Array.from(atob(crowdMP3),c=>c.charCodeAt(0));
          ctx.decodeAudioData(bytes.buffer).then(buf=>bank.set('crowd',buf)).catch(()=>{});
        }
      }
      if(ctx.state!=='running')await ctx.resume();
      return ctx.state==='running';
    }catch{return false;}
  }
  function launch(name,loop,gain,speed,at=0){
    const source=ctx.createBufferSource(), env=ctx.createGain();
    source.buffer=sample(name);source.loop=loop;
    source.playbackRate.value=speed;env.gain.value=gain;
    source.connect(env).connect(master);
    const v={source,env};
    voices.add(v);
    source.onended=()=>{voices.delete(v);source.disconnect();env.disconnect();};
    source.start(at);
    return v;
  }
  function cut(v){
    voices.delete(v);
    const t=ctx.currentTime;
    const gain=v.env.gain;
    if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(t);
    else gain.cancelScheduledValues(t);
    gain.setTargetAtTime(0,t,.004);
    v.source.stop(t+.025);
  }
  function stop(){
    for(const v of voices)cut(v);
    loops.clear();lastPlayed.clear();
    duckUntil=nextAlert=surgeUntil=0;
  }
  function stands(now,at,speed,envelope){
    if(!bank.has('crowd'))return;
    const voice=launch('crowd',false,0,speed,now+at);
    const gain=voice.env.gain;
    gain.setValueAtTime(0,now+envelope[0][0]);
    for(const [time,level] of envelope.slice(1)){
      gain.linearRampToValueAtTime(level,now+time);
    }
    voice.source.stop(now+envelope[envelope.length-1][0]+.02);
  }
  function play(name){
    if(ctx?.state!=='running'||!Object.hasOwn(lengths,name))return;
    const now=ctx.currentTime;
    if(now-(lastPlayed.get(name)??-10)<.056)return;
    const segment=name==='armBreak'||name==='shieldBreak';
    const finish=segment||name==='nova'||name==='defeat'||name==='raidHit'||name==='raidStrike'||name==='raidWin';
    if(finish){
      stop();duckUntil=now+lengths[name];
    }else if((now<duckUntil&&name!=='goldWing')||voices.size>=16)return;
    lastPlayed.set(name,now);
    // Leave room for the nine catches even when the same input also breaks armor.
    if(name==='surge')surgeUntil=now+1.12;
    const timed=finish||name==='start'||name==='rewind'||name==='surge'||name==='raidCall'||name==='raidLink'||
      name.startsWith('wing')||name.startsWith('tick')||
      name==='parry'||name==='airburst'||name==='cooling'||name==='counterCue'||name==='goldWing';
    const speed=timed?1:.962+.076*Math.random();
    launch(name,false,!timed&&now<surgeUntil ? .36 : 1,speed);
    if(name==='nova'){
      // Let the stands rise with the wings; duck under the 2.38 s stamp.
      stands(now,1.19,1,[[1.43,0],[1.76,1.45],[2.26,1.8],[2.37,.62],[2.48,.62],[2.63,1.85],[2.98,1.25],[3.21,0]]);
    }else if(segment){
      stands(now,.99,1,[[1.39,0],[1.72,1.08],[1.97,.98],[2.08,.41],[2.21,.41],[2.46,1.09],[2.92,.82],[3.26,0]]);
    }else if(name==='raidStrike'||name==='raidWin'){
      // A brief reaction to the armor crack. Save the full roar for the team.
      stands(now,2.21,1.08,[[2.52,0],[2.91,.92],[3.07,.41],[3.37,.66],[3.78,0]]);
      if(name==='raidWin')stands(now,4.36,.84,[[4.64,0],[5.04,1.48],[5.47,1.83],[6.61,1.68],[7.53,0]]);
    }
  }
  function sustain(name,amount,speed){
    let v=loops.get(name);
    if(!amount){
      if(v){cut(v);loops.delete(name);}
      return;
    }
    if(!v){
      v=launch(name,true,0,speed);loops.set(name,v);
    }
    const t=ctx.currentTime;
    if(v.amount!==amount){
      v.amount=amount;v.env.gain.setTargetAtTime(amount,t,.023);
    }
    if(v.speed!==speed){
      v.speed=speed;v.source.playbackRate.setTargetAtTime(speed,t,.052);
    }
  }
  function update(g){
    if(ctx?.state!=='running')return;
    const live=g.started&&g.phase==='fight';
    const threat=live?g.repairThreat||0:0;
    const amp=g.power>0 ? .17 : 0;
    const duck=ctx.currentTime<surgeUntil ? .52 : 1;
    const fire=live&&g.holding,locked=fire&&g.locked;
    const arc=locked ? .52+.22*g.charge+amp : .18;
    sustain('arc',fire ? arc*duck : 0,locked ? .92+.79*g.charge : .56);
    sustain('rotor',threat>0 ? (.25+.59*threat)*duck : 0,.76+threat*.84);
    if(live&&g.danger>=.65&&ctx.currentTime>=nextAlert){
      nextAlert=ctx.currentTime+.78-(g.danger-.65);
      play('danger');
    }
  }
  window.MechSfx={unlock,play,stop,update};
})();
