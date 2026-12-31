import {fieldSound} from './field-audio.js';
import {highlands} from './core/country.js';
import {reaction} from './core/sizzle.js';
// The world is synthesized locally. Dialogue reels get a separate mixer strip.
export class Sound{
 constructor(enabled){this.enabled=enabled;this.cool=0;this.moos=4;this.spark=0}
 unlock(){
  if(!this.enabled)return;
  if(!this.ctx){
   const C=window.AudioContext||window.webkitAudioContext;
   if(!C)return;
   const c=this.ctx=new C();
   this.bus=c.createGain();this.bus.gain.value=.6;
   const comp=c.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=5;
   this.bus.connect(comp);comp.connect(c.destination);
   this.dialogue=c.createGain();this.dialogue.connect(comp);
   this.noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate);
   const a=this.noise.getChannelData(0);
   for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
   this.wind=this.loop('lowpass',488);
   this.rain=this.loop('highpass',5200);
   this.hiss=this.loop('highpass',3850);
   this.fat=this.loop('bandpass',1370);
   this.sounds=new Map();
   this.tap=this.loop('bandpass',1760);
   this.motor=this.loop('lowpass',136,true);
  }
  if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{});
 }
 enable(v){
  this.enabled=v;if(v)this.unlock();
  this.bus?.gain.setTargetAtTime(v?.6:0,this.ctx.currentTime,.035);
  this.dialogue?.gain.setTargetAtTime(v?1:0,this.ctx.currentTime,.015);
 }
 playSample(id,seconds){return fieldSound(this,id,{seconds})?.stop}
 duck(active){
  this.bus?.gain.setTargetAtTime(!this.enabled?0:active?.23:.6,this.ctx.currentTime,active?.042:.22);
 }
 loop(type,hz,engine=false){
  const c=this.ctx;
  const filter=c.createBiquadFilter(),gain=c.createGain();
  const src=engine?c.createOscillator():c.createBufferSource();
  if(engine){src.type='sawtooth';src.frequency.value=44}
  else{src.buffer=this.noise;src.loop=true}
  filter.type=type;filter.frequency.value=hz;filter.Q.value=.71;gain.gain.value=0;
  src.connect(filter).connect(gain).connect(this.bus);src.start();
  return {src,filter,set(v,delay=.16){gain.gain.setTargetAtTime(v,c.currentTime,delay)}};
 }
 burst(f,to,duration,level,type='sine',delay=0){
  if(!this.ctx||!this.enabled)return;
  const c=this.ctx,t=c.currentTime+delay;
  const gain=c.createGain(),noise=type==='noise';
  const src=noise?c.createBufferSource():c.createOscillator();
  const param=noise?c.createBiquadFilter():src;
  if(noise){src.buffer=this.noise;param.type='bandpass';param.Q.value=.9;src.connect(param)}
  else src.type=type;
  param.frequency.setValueAtTime(f,t);
  param.frequency.exponentialRampToValueAtTime(to,t+duration);
  gain.gain.setValueAtTime(.0001,t);
  gain.gain.exponentialRampToValueAtTime(level,t+Math.min(.023,duration*.127));
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  param.connect(gain).connect(this.bus);
  src.start(t);src.stop(t+duration+.04);
 }
 fx(id){
  if(!this.ctx||!this.enabled)return;
  const play=(...args)=>this.burst(...args);
  switch(id){
   case 'start_fork':case 'start_takeStraw':case 'start_bedStall':
    play(1150,2700,.24,.135,'noise');play(5300,1400,.53,.18,'noise',.099);break;
   case 'fork':case 'takeStraw':case 'bedStall':
    play(370,91,.19,.21,'noise');play(2470,550,.37,.145,'noise');break;
   case 'start_tipCart':case 'start_pumpWell':
    play(425,795,.175,.052,'triangle');play(2560,717,.15,.092,'noise');break;
   case 'tipCart':
    play(620,116,.45,.19,'noise');play(227,66,.26,.17,'triangle',.26);break;
   case 'start_fillTrough':case 'pumpWell':case 'fillTrough':
    play(2530,775,.37,.154,'noise');
    for(let i=0;i<6;i++)play(465+103*i,1099+121*i,.064,.046,'sine',i*.046);break;
   case 'tune':
    play(596,185,.085,.09,'triangle');play(3850,745,.15,.13,'noise');
    play(296,163,.074,.08,'triangle',.114);break;
   case 'chime':
    for(const [f,d] of [[2123,0],[1918,.106],[2500,.245]])play(f,f*.986,.408,.054,'sine',d);
    play(630,170,.326,.113,'noise');break;
   case 'bell':case 'deliver':case 'open':case 'next':
    for(const [n,h] of [[1,.125],[2.04,.055],[2.76,.026]])play(n*986,n*982,.98,h);
    play(4000,1800,.071,.18,'noise');break;
   case 'shutter':
    play(5720,841,.092,.28,'noise');play(620,146,.069,.16,'triangle');
    play(2300,493,.094,.166,'noise',.119);break;
   case 'unlatch':
    play(566,366,.145,.19,'triangle');play(6130,886,.218,.245,'noise');
    play(330,186,.98,.065,'triangle',.125);play(195,126,.64,.039,'sawtooth',.35);
    play(312,47,.266,.157,'noise',1.24);break;
   case 'soap':
    play(2060,890,.185,.094,'noise');play(790,1120,.11,.018,'triangle',.062);break;
   case 'lather':play(641,1038,.087,.046,'sine');break;
   case 'scrape':
    play(980,3020,.38,.11,'noise');play(3120,661,.35,.082,'noise',.26);break;
   case 'scrapeGrid':
    play(1630,761,.121,.094,'noise');play(311,207,.123,.058,'triangle',.024);break;
   case 'covey':
    for(let j=0;j<7;j++)play(901+j*153,422,.25,.144-j*.011,'noise',j*.122);
    play(2981,2281,.189,.034,'sine');play(2261,2576,.117,.03,'sine',.19);break;
   case 'strayBell':
    for(const t of [0,.12,.51]){
     play(658,644,.388,.062,'triangle',t);play(1413,1398,.23,.046,'sine',t+.006);
    }
    break;
   case 'firmPeg':play(962,1164,.23,.038,'sine',.22);
   // The mallet reaches the iron head a short beat after the arm moves.
   case 'peg':
    play(1328,307,.144,.19,'noise',.139);play(196,81,.184,.24,'triangle',.136);
    play(511,257,.082,.08,'sine',.144);break;
   case 'ratchet':case 'torque':
    for(let i=0;i<4;i++){
     play(1326,479,.051,.075,'triangle',i*.068);
     play(2860,1109,.059,.113,'noise',i*.068);
    }break;
   case 'rinseRack':
    play(1863,1610,.206,.04,'sine');play(1250,987,.23,.056,'sine',.07);break;
   case 'placeLoad':case 'takeLoad':case 'tieLoad':case 'clearLoad':
    play(380,76,.212,.224,'noise');play(660,168,.1,.07,'triangle');break;
   case 'refuel':
    play(1680,470,.17,.17,'noise');play(811,805,.26,.065,'sine',.165);break;
   case 'pluck':
    play(272,688,.09,.105,'triangle');play(1654,610,.147,.112,'noise');break;
   case 'spray':
    play(2580,1465,.37,.118,'noise');play(468,942,.06,.025,'sine',.05);break;
   case 'toss':play(2600,600,.143,.12,'noise');break;
   case 'hayNet':
    play(2920,688,.59,.12,'noise');play(182,66,.25,.082,'triangle',.24);break;
   case 'searchCalf':
    play(912,1340,.18,.064,'sine');play(1161,715,.28,.061,'sine',.175);break;
   case 'soothe':
    play(499,639,.27,.05,'sine');play(633,391,.58,.063,'sine',.24);
    play(227,185,.6,.065,'triangle',.83);break;
   case 'reunite':
    play(134,89,1.31,.097,'triangle');play(244,202,.715,.052,'triangle',.73);
    play(363,156,.71,.021,'sine',.96);break;
   case 'throwDisc':
    play(1490,4250,.126,.12,'noise');play(3940,721,.435,.087,'noise',.083);break;
   case 'fetch':
    play(1620,2460,.162,.073);play(2170,1780,.215,.075,'sine',.244);break;
   case 'cutCow':
    play(700,1045,.178,.045,'triangle');play(916,1442,.246,.035,'sine',.174);break;
   case 'bumpBarrel':
     play(138,71,.29,.164,'triangle');play(682,119,.267,.16,'noise');play(836,574,.19,.047,'sine',.043);break;
   case 'passBarrel':
     play(1537,1519,.35,.06,'sine');play(2780,2722,.22,.024,'sine');play(860,385,.05,.084,'noise');break;
   case 'saddle':
    play(904,1322,.23,.043,'sine');play(1537,1066,.256,.036,'sine',.174);break;
   case 'bark':
    for(const offset of [0,.29]){
     play(268,109,.165,.139,'triangle',offset);
     play(482,224,.121,.085,'sawtooth',offset+.015);
     play(1827,475,.178,.17,'noise',offset+.018);
    }
    break;
   case 'whistle':case 'roundUp':
    play(1226,1993,.256,.124);play(1910,1423,.308,.125,'sine',.167);
    if(id==='roundUp')play(1402,2140,.399,.091,'sine',.32);break;
   case 'turnout':case 'stable':case 'abandonTrail':
    play(356,149,.32,.18,'noise');play(518,247,.19,.092,'triangle',.16);
    if(id==='stable')this.fx('bell');break;
   case 'cow':case 'groom':
    play(121,81,1.44,.105,'triangle');play(242,162,1.4,.026,'sine',.058);play(385,171,1.2,.018,'sine',.098);break;
   case 'mow':
    play(2190,391,.256,.141,'noise');play(133,61,.122,.07,'triangle');break;
   case 'plant':case 'pickCrop':case 'compost':case 'bale':
    play(1680,326,.215,.158,'noise');play(236,84,.124,.132,'triangle',.085);break;
   case 'waterBed':case 'water':case 'pump':case 'wash':
    for(let i=0;i<7;i++)play(393+i*55,671+i*99,.16,.037,'sine',i*.061);
    play(1011,4740,.77,.11,'noise');break;
   case 'ice':
    for(let i=0;i<5;i++)play(2080+i*133,1480+103*i,.136,.041,'sine',i*.057);
    play(2287,1101,.256,.12,'noise');break;
   case 'lower':case 'raise':case 'takeSide':case 'shake':
    play(1312,986,.131,.071,'triangle');play(3201,7321,.117,.157,'noise');
    if(id==='lower')play(872,5781,.678,.39,'noise',.024);
    if(id==='shake')play(3120,1560,.112,.164,'noise',.128);
    break;
   case 'sprinkle':play(4820,6900,.313,.101,'noise');break;
   case 'pour':play(421,165,.141,.103,'triangle');break;
   case 'lift':case 'flip':case 'press':
    play(1680,4700,.217,.26,'noise');play(169,74,.114,.15,'triangle',.115);play(5320,2560,.384,.146,'noise',.123);break;
   case 'drop':case 'side':
    play(152,64,.236,.19,'sine');play(5320,1920,.69,.35,'noise');break;
   case 'trim':case 'mill':case 'loadHopper':
    play(136,67,.16,.14);play(845,214,.217,.154,'noise',.036);break;
   case 'slice':
    play(4100,837,.127,.155,'noise');play(193+Math.random()*23,78,.106,.159,'triangle',.061);
    play(1288,227,.107,.154,'noise',.057);break;
   case 'crank':
    play(361,117,.157,.123,'noise');play(99,56,.132,.042,'triangle');
    play(1743,708,.054,.051,'triangle',.062);play(672,129,.122,.104,'noise',.063);break;
   case 'grind':
    play(460,149,.99,.29,'noise');play(71,116,.255,.043,'sawtooth');
    play(108,62,.747,.032,'sawtooth',.083);
    for(let j=0;j<7;j++)play(372,188,.119,.21,'noise',.043+j*.081);
    play(910,155,.14,.17,'noise',.61);break;
   case 'weigh':case 'reshape':
    play(116,67,.16,.118);play(922,177,.198,.23,'noise');
    if(id==='weigh')play(1795,1795,.119,.052,'sine',.152);break;
   case 'form':
    play(566,176,.315,.154,'noise');play(161,63,.186,.21,'sine',.105);
    play(845,1321,.095,.103,'noise',.192);break;
   case 'pack':case 'packLoose':case 'combine':case 'thaw':
    play(3800,1823,.36,.116,'noise');play(1032,788,.141,.055,'triangle',.172);
    play(284,87,.188,.162,'triangle',.197);break;
   case 'error':play(181,95,.19,.089,'triangle');break;
   case 'truck':play(81,38,.327,.167,'sine');play(1200,78,.39,.229,'noise');break;
   case 'add':case 'close':case 'feed':case 'season':
    play(2580,143,.279,.225,'noise');play(242,107,.15,.09,'sine');break;
   default:play(650,386,.067,.066,'triangle');play(1440,1120,.044,.024,'noise');
  }
 }
 muteAmbience(){
  if(!this.ctx)return;
  for(const loop of [this.wind,this.rain,this.motor,this.hiss,this.fat,this.tap])loop.set(0,.066);
 }
 footstep(g,inside,barn,wet){
  if(!g?.contact)return;
  const weight=.38+.53*Math.min(1,g.pace/2.42)+.18*g.run;
  const pitch=g.contact==='L'?1.04:.96;
  // Heel and toe on boards, a short rustle over straw or wet pasture.
  this.burst((inside?131:112)*pitch,53,.144,.078*weight,'sine');
  if(inside){
   this.burst(452*pitch,183,.14,.235*weight,'noise');
   this.burst(720*pitch,245,.088,.081*weight,'noise',.069);
  }else{
   this.burst((barn?2600:wet?920:1600)*pitch,181,.178,.181*weight,'noise');
   this.burst((wet&&!barn?3480:4250)*pitch,780,.144,(barn?.164:.093)*weight,'noise',.029);
  }
 }
 frame(s,world,dt,gait,land,seat=0,barn=false){
  if(!this.ctx||!this.enabled)return;
  const indoors=!barn&&!s.outing&&world&&Math.abs(world.person.x)<7.4&&Math.abs(world.person.z)<5.6;
  // Contacts last a frame, unlike wind and engine levels.
  if(s.state==='ranch'&&!world?.driving&&!land)this.footstep(gait,indoors,barn,s.weather==='rain');
  this.cool-=dt;if(this.cool>0)return;
  const elapsed=.07-this.cool;this.cool=.07;
  const c=this.ctx,t=c.currentTime;
  const outside=s.state==='ranch'&&!s.k;
  const rain=s.weather==='rain';
  const wind=outside?(s.weather==='wind'?.129:.065)*(indoors?.32:1):0;
  this.wind.set(wind*(1+.33*Math.sin(t*.618)));
  this.wind.filter.frequency.setTargetAtTime(311+86*Math.cos(t*.81),t,.12);
  this.rain.set(outside&&rain?(indoors?.019:.056):0);
  const mowing=outside&&land?.kind==='tractor'&&s.fuel>=.1&&s.minute<1200;
  const driving=outside&&!s.outing&&(world?.driving||mowing);
  this.motor.set(mowing?(land.low?.122:.075):driving?.14:0,.052);
  if(driving){
   const rpm=mowing?51+Math.abs(land.speed)*8+(land.low?20:0):43+Math.abs(world.speed)*6.1;
   this.motor.src.frequency.setTargetAtTime(rpm+Math.sin(t*11),t,.063);
  }
  if(outside&&!driving){
   this.moos-=elapsed;
   if(this.moos<0&&(s.outing||world?.person.x< -9)){this.fx('cow');this.moos=13+Math.random()*26}
  }
  if(s.outing){
   const p=s.outing,r=p.riders[seat]||p.riders[0];
   const mount=r.horse;
   this.trot=(this.trot||0)-elapsed;
   if(mount?.speed>.51&&this.trot<=0&&Math.hypot(mount.x-r.x,mount.z-r.z)<17){
    const fast=mount.speed>5,close=mount.mode==='ride'?1:.57;
    for(const delay of fast?[0,.098,.21]:[0,.139]){
     this.burst(174,59,.141,.154*close,'triangle',delay);
     this.burst(841,339,.083,.139*close,'noise',delay);
    }
    this.trot=fast?.376:.488;
   }
   const scope=p.herd.filter(v=>Math.hypot(v.x-r.x,v.z-r.z)<10);
   if(p.dog.bark>=0&&p.time-p.dog.bark<.4&&p.dog.bark!==this.barked){
    this.barked=p.dog.bark;this.fx('bark');
   }
   this.hoof=(this.hoof||0)-elapsed;
   if(this.hoof<0&&scope.some(v=>v.speed>.6)){
    this.burst(155,56,.128,.098,'triangle');this.burst(548,123,.154,.094,'noise');
    this.hoof=.19+Math.random()*.124;
   }
   // Ring only a real, moving bell. Use its distance to the listener and
   // the number stamped on the ear to vary the same brass strike.
   this.bell=(this.bell||0)-elapsed;
   if(this.bell<=0){
    let closest=10,tag=0,speed=0;
    for(const v of scope)if(v.speed>.68&&s.herd.find(c=>c.id===v.id)?.friend?.days>=3){
     const gap=Math.hypot(v.x-r.x,v.z-r.z);
     if(gap<closest){closest=gap;tag=v.id;speed=v.speed}
    }
    if(tag){
     const pitch=773+tag%11*24,k=Math.max(.04,(1-closest/10)*Math.min(1,speed*.46));
     this.burst(pitch,pitch*.989,.46,.029*k);
     this.burst(pitch*1.956,pitch*1.91,.34,.015*k);
     this.burst(pitch*3.167,pitch*3.129,.185,.01*k,'sine',.012);
     this.bell=.63+1.22/speed+.34*Math.random();
    }
   }
   if(scope.some(v=>v.munch)&&Math.random()<.167)this.burst(3517,482,.315,.095,'noise');
   if(scope.some(v=>v.drinking)&&Math.random()<.36){
    this.burst(347,740,.11,.036,'sine');this.burst(1410,560,.236,.081,'noise');
   }
  }else this.barked=null;
  const cup=s.k?.cup;
  const brook=s.outing?.riders[seat];
  const creek=brook?Math.max(0,1-Math.abs(brook.x-25)/14,
    ...highlands.map(({pool})=>.61*Math.max(0,1-Math.hypot(brook.x-pool.x,brook.z-pool.z)/18))):0;
  this.tap.set(cup?.running?.174:creek*.093,.1);
  if(creek)this.tap.filter.frequency.setTargetAtTime(1275+300*Math.sin(t*1.58),t,.27);
  if(cup?.running){
   this.tap.filter.frequency.setTargetAtTime(1060+cup.liquid*2310,t,.071);
   this.burst(306+cup.liquid*390,550+cup.liquid*330,.11,.021,'sine');
  }
  const k=s.k&&!s.review?s.k:null,seen=new Set();
  const fried=k?.fryer?.down?.44+k.fryer.moisture*.5:0;
  let activity=fried,rendered=0;
  if(k)k.pans.forEach((p,i)=>{
   if(!p)return;
   const {sizzle,spit,oil}=reaction(p,k.plates[i]);
   seen.add(p.serial);
   const prev=this.sounds.get(p.serial);
   const fresh=!prev||p.flips!==prev.flips||p.pressed!==prev.pressed||i!==prev.pad;
   this.sounds.set(p.serial,{flips:p.flips,pressed:p.pressed,pad:i});
   if(!sizzle)return;
   // Steam fizzes continuously. Hot grease makes short, irregular pops.
   activity+=sizzle;rendered+=spit*(.51+.8*oil);
   const chance=Math.min(1,elapsed*(1.4+spit*10));
   if(fresh){
    const delay=prev&&prev.flips!==p.flips?.309:.062;
    this.burst(6270,1730,.486,.37*sizzle,'noise',delay);
    this.burst(1820,411,.227,.18*sizzle,'noise',delay+.02);
   }
   for(let j=0;j<2;j++)if(Math.random()<chance*(j?.41:1)){
    const pop=.04+.15*Math.random(),delay=Math.random()*.061;
    this.burst(2450+Math.random()*4930,840+1270*Math.random(),.023+Math.random()*.059,pop*spit,'noise',delay);
    if(Math.random()<.37)this.burst(960+Math.random()*530,309,.057,pop*spit*.32,'sine',delay);
   }
  });
  for(const id of this.sounds.keys())if(!seen.has(id))this.sounds.delete(id);
  this.hiss.set(Math.min(.173,activity*.106)*(1+.095*Math.sin(t*18.4)),.062);
  this.fat.set(Math.min(.204,rendered*.145)*(1+.151*Math.sin(t*13.8)),.054);
  this.fat.filter.frequency.setTargetAtTime(1250+486*Math.sin(t*5.8),t,.08);
  if(fried&&Math.random()<fried*.37)this.burst(2000+Math.random()*5000,1100,.039+Math.random()*.092,.1,'noise');
 }
}
