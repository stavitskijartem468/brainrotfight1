// Presentation only. All durations in seconds. No prediction from range or defender state.
const cameraModes=['MK','Legacy','Neutral'];
let cameraMode='MK';
try{const saved=localStorage.getItem('arena.camera');if(cameraModes.includes(saved))cameraMode=saved;}catch{}
function cameraMenu(){
 const button=menuButton('',()=>{
  cameraMode=cameraModes[(cameraModes.indexOf(cameraMode)+1)%3];
  try{localStorage.setItem('arena.camera',cameraMode);}catch{}
  refresh();
 });
 function refresh(){button.textContent='Камера · '+cameraMode;}
 refresh();
}
const arenaLens={
 levels:[[0,0,0],[0,.001,.05],[.02,.002,.08],[.04,.0035,.11],[.07,.0055,.15]],
 slots:['2431','4321','1432','3322','2312','1342','1233','2332'],
 reset(){
  this.time=0;this.lastStrong=-Infinity;this.rig=null;this.safe=null;this.lastTop=null;
  this.confirmed=new WeakSet();this.pending=[];this.pulses=[];
  this.envelope=null;this.zoom=0;this.pre=0;this.dodge=null;this.projectile=null;
  this.throwAt=this.fallAt=-Infinity;this.throwSource=this.fallSource=null;
 },
 hit(source,slot){
  if(cameraMode!=='MK'||!source?.skill||slot==null)return;
  const local=this.confirmed.has(source);
  if(local&&isSharkTripleSpin(id,source))return;
  this.confirmed.add(source);
  this.pending.push({level:+this.slots[id][slot],local});
 },
 impulse(dt){
  const now=this.time;
  this.pending.sort((a,b)=>Number(a.local)-Number(b.local)||b.level-a.level);
  let primary=false;
  for(const event of this.pending){
   let level=event.level;
   const local=event.local||primary;
   if(!local&&level>=3){
    if(now-this.lastStrong<.35-1e-8)level=1;
    else this.lastStrong=now;
   }
   const [zoom,amp,duration]=this.levels[level];
   if(!local){
    primary=true;
    if(zoom>0&&(!this.envelope||this.envelope.zoom<=zoom||now-this.envelope.start>=.33))
     this.envelope={start:now,zoom,from:this.zoom||0};
   }
   this.pulses.push({start:now,amp:amp*(local?.35:1),duration:local?.06:duration});
  }
  this.pending.length=0;
  let amplitude=0;
  this.pulses=this.pulses.filter(p=>{
   const u=(now-p.start)/p.duration;
   if(u>=1)return false;
   amplitude=Math.max(amplitude,p.amp*(1-u)**2);
   return true;
  });
  const a=Math.sin(now*118),b=Math.sin(now*151);
  const factor=amplitude*(matchMedia('(prefers-reduced-motion: reduce)').matches?.35:1)/Math.max(1,Math.hypot(a,b));
  return [a*factor,b*factor];
 },
 approach(move,fighter){
  if(isSharkTripleSpin(fighter,move))return 0;
  if(!move?.skill||this.confirmed.has(move)||this.time-this.lastStrong<.35)return 0;
  const level=+this.slots[fighter][move.k];
  if(level<3)return 0;
  const remaining=rebalance&&fighter===0&&move.k===2
   ? (move.flightDuration===undefined ? .25-move.t+.1 : move.flightDuration-move.flightTime)
   : firstStrikeTime[fighter][move.k]-move.t;
  if(remaining<0)return 0;
  return .15*this.levels[level][0]*(1-THREE.MathUtils.smoothstep(remaining,0,level===3?.16:.18));
 },
 bounds(w,h){
  if(this.safe&&this.safe.w===w&&this.safe.h===h)return this.safe;
  const rect=s=>document.querySelector(s).getBoundingClientRect();
  const hud=rect('header'),infoBox=rect('#info'),l=rect('#left'),r=rect('#right');
  const debug=rect('#hitTests');
  const css=getComputedStyle(document.documentElement);
  const inset=k=>parseFloat(css.getPropertyValue('--inset-'+k))||0;
  return this.safe={w,h,top:Math.max(hud.bottom,debug.bottom,inset('top'))+h*.02,
   bottom:Math.min(infoBox.top||h*.8,h-inset('bottom'))-h*.02,
   left:Math.max(.03*w,inset('left')),right:Math.min(.97*w,w-inset('right')),
   pads:Math.min(l.top,r.top),innerL:l.right,innerR:r.left};
 },
 frame(w,h,dt,span,left,right,bottom,top,minScale=0){
  this.time+=dt;
  const now=this.time, mk=cameraMode==='MK',safe=this.bounds(w,h);
  const clamp=THREE.MathUtils.clamp,smooth=THREE.MathUtils.smoothstep;
  const [sx,sy]=this.impulse(dt);
  const pair=action?.pairedThrow||duel?.attack?.pairedThrow||counterRoll?.update;
  const fall=[hitStates[id],hitStates[opponentId()]].find(v=>v?.strength==='strong');
  if(pair&&pair!==this.throwSource){
   this.throwSource=pair;this.throwAt=now;this.throwSpan=this.rig?.width??span;
  }
  if(fall&&fall!==this.fallSource){this.fallSource=fall;this.fallAt=now;}
  const t=now-this.throwAt,s=now-this.fallAt;
  if(t<.98)span=THREE.MathUtils.lerp(this.throwSpan,span,smooth(t,.66,.98));
  const landing=Math.max(smooth(t,0,.14)*(1-smooth(t,.66,.98)),smooth(s,0,.1)*(1-smooth(s,.32,.6)));
  const pre=mk?Math.max(this.approach(action,id),duel?this.approach(duel.attack,duel.cpu):0):0;
  this.pre+= (pre-this.pre)*(1-Math.exp(-4.75*dt/(pre>this.pre?.18:.1)));
  const e=this.envelope,age=e?now-e.start:Infinity;
  if(age>=.33)this.envelope=null;
  const accent=age<.05?THREE.MathUtils.lerp(e.from,e.zoom,smooth(age,0,.05)):
    age<.33?e.zoom*(1-smooth(age,.05,.33)):0;
  const dodge=this.dodge,elapsed=dodge?now-dodge.start:Infinity;
  const avoid=mk&&elapsed<.29?smooth(elapsed,0,.1)*(1-smooth(elapsed,.1,.29))*(1-landing)*(age<.05?0:1):0;
  this.zoom=mk?Math.min(.07,Math.max(accent,this.pre*(1-avoid)))*(1-landing):0;
  // Read only the previous render matrix. Updating bones here would affect hit tests.
  if(id===2||opponentId()===2){
   const bat=id===2?action:duel?.attack;
   if(bat?.skill&&bat.k===1&&bat.t>dt){
    const club=actors[2].parts.find(p=>p.mesh.name==='Club').mesh;
    const tip=tipRest.clone().applyMatrix4(club.matrixWorld);
    left=Math.min(left,tip.x);right=Math.max(right,tip.x);top=Math.max(top,tip.y);
   }
  }
  for(const move of [action,duel?.attack])if(move?.lastClub){
   for(const p of [move.lastClub.grip,move.lastClub.tip]){
    left=Math.min(left,p.x);right=Math.max(right,p.x);top=Math.max(top,p.y);
   }
  }
  const previous=this.lastTop??top;
  this.lastTop=top;
  top+=clamp((top-previous)*.1/Math.max(.001,dt),0,.22);
  const mid=(x+enemy)/2,y=(top+bottom)/2;
  const rig=this.rig??={x:mid,y,width:span,vx:0};
  const follow=(v,to,T,dead=0)=>v+(to-v-clamp(to-v,-dead,dead))*(1-Math.exp(-4.75*dt/T));
  // Never replace the pan integrator on a new cast, hit or side change.
  // Substep the damped response; shake is applied only after integration.
  const width=rig.width;
  const steps=Math.max(1,Math.ceil(dt*120)),step=dt/steps;
  for(let i=0;i<steps;i++){
   const offset=mid-rig.x;
   const error=offset-clamp(offset,-.05*width,.05*width);
   const omega=4.75/.25;
   const accel=clamp(omega*omega*error-2*omega*rig.vx,-3*width,3*width);
   const previousV=rig.vx;
   const desired=clamp(previousV+accel*step,-.8*width,.8*width);
   rig.vx+=clamp(desired-previousV,-3*width*step,3*width*step);
   rig.x+=(previousV+rig.vx)*.5*step;
  }
  rig.y=follow(rig.y,y,.2,.05*rig.width*h/w);
  rig.width=follow(rig.width,span,span<rig.width?.18:.1);
  const center=(safe.top+safe.bottom)/2,cos=Math.cos(cameraPitch);
  const height=Math.max(.1,top-bottom)*cos;
  const fitY=(safe.bottom-safe.top)/height;
  const fitX=Math.min((w/2-safe.left)/Math.max(.01,rig.x-left),
    (safe.right-w/2)/Math.max(.01,right-rig.x));
  let size=w/Math.min(maxCameraWidth,rig.width*(1+.09*avoid)/(1+this.zoom));
  size=Math.min(size,fitX,fitY);
  // Keep the feet above the sticks when zooming out would hide the action.
  const overlap=(right-left)*size-(safe.innerR-safe.innerL);
  const low=THREE.MathUtils.lerp(safe.bottom,Math.min(safe.bottom,safe.pads-h*.01),
    smooth(overlap,-w*.08,0));
  size=Math.min(size,(low-safe.top)/height);
  scale=Math.max(1,size,minScale);
  const panMin=right-(safe.right-w/2)/scale,panMax=left+(w/2-safe.left)/scale;
  cx=panMin<=panMax?clamp(rig.x-h*sx/scale,panMin,panMax):(panMin+panMax)/2;
  const floor=clamp(center+rig.y*cos*scale+h*sy,safe.top+top*cos*scale,low+bottom*cos*scale);
  cameraRig.current={x:cx,y:rig.y,width:w/scale,yaw:0,foreground:avoid*(dodge?.side||0)};
  return floor;
 }
};
window.addEventListener('resize',()=>{arenaLens.safe=null;});
