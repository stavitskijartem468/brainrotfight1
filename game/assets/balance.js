// Only the isolated timing lab switches rules between runs.
let rebalance=true, preparationScale=.7;
const standardLock=.12;
// Baseline attack values remain in balanceMoves. Apply modifiers once on contact.
const roundRules={capyDamage:.8,capyTime:.9,sharkFall:true,firstTurn:.120}
const throwRelease=()=>1.04*roundRules.capyTime
const balanceMoves = [
  {"id":0,"slot":0,"keep":false,"damage":[8],"events":[291.7],"reaction":"M","hit":370,"miss":400,"mode":"points","resetEvents":"apk101"},
  {"id":0,"slot":1,"keep":false,"damage":[13],"events":[220,460],"reaction":"T","hit":390,"miss":490,"mode":"window","blockedReaction":"M","blockedHoldMs":100,"resetEvents":"apk101"},
  {"id":0,"slot":2,"keep":false,"damage":[6],"events":[250,480],"reaction":"U","hit":170,"miss":300,"mode":"window","hitFrom":"contact","missFrom":"windowEnd","resetEvents":"apk101"},
  {"id":0,"slot":3,"keep":false,"damage":[7],"events":[440],"reaction":"W","hit":180,"miss":180,"mode":"release","resetEvents":"apk101"},
  {"id":1,"slot":0,"keep":false,"damage":[11],"events":[166.7,208.3],"reaction":"S","hit":680,"miss":730,"mode":"window","resetEvents":"apk101"},
  {"id":1,"slot":1,"keep":false,"damage":[9],"events":[250,291.7],"reaction":"M","hit":530,"miss":600,"mode":"window","resetEvents":"apk101"},
  {"id":1,"slot":2,"keep":false,"damage":[8],"events":[600],"reaction":"W","hit":60,"miss":170,"mode":"points","resetEvents":"apk101"},
  {"id":1,"slot":3,"keep":false,"damage":[2,2,2,2],"events":[300,400,500,600],"reaction":"W","hit":100,"miss":190,"mode":"points","resetEvents":"apk101"},
  {"id":2,"slot":0,"keep":false,"damage":[7],"events":[310],"reaction":"W","hit":290,"miss":290,"mode":"release","resetEvents":"apk101"},
  {"id":2,"slot":1,"keep":false,"damage":[13],"events":[380],"reaction":"S","hit":670,"miss":750,"mode":"points","resetEvents":"apk101"},
  {"id":2,"slot":2,"keep":false,"damage":[8],"events":[160,600],"reaction":"T","hit":220,"miss":300,"mode":"window","resetEvents":"apk101"},
  {"id":2,"slot":3,"keep":false,"damage":[2,2,2,2,3],"events":[180,1680],"reaction":"W","hit":170,"miss":260,"mode":"window","resetEvents":"apk101"},
  {"id":3,"slot":0,"keep":false,"damage":[9],"events":[291.7],"reaction":"M","hit":458.3,"miss":510,"mode":"points","resetEvents":"apk101"},
  {"id":3,"slot":1,"keep":false,"damage":[10],"events":[333.3],"reaction":"M","hit":516.7,"miss":580,"mode":"points","resetEvents":"apk101"},
  {"id":3,"slot":2,"keep":false,"damage":[3,3,4],"events":[200,400,600],"reaction":"W","hit":210,"miss":300,"mode":"points","resetEvents":"firstIndexOnly"},
  {"id":3,"slot":3,"keep":false,"damage":[5,5],"events":[208.3,833.3],"reaction":"W","hit":390,"miss":520,"mode":"points","resetEvents":"apk101"},
  {"id":4,"slot":0,"keep":true,"damage":[3,3,3],"events":[315,835,1355],"reaction":"W","hit":285,"miss":285,"mode":"points","resetEvents":"apk101","controller":"apk101"},
  {"id":4,"slot":1,"keep":true,"damage":[10],"events":[375],"reaction":"W","hit":381,"miss":381,"mode":"points","resetEvents":"apk101","controller":"apk101"},
  {"id":4,"slot":2,"keep":true,"damage":[3],"events":[320],"reaction":"W","hit":380,"miss":380,"mode":"release","resetEvents":"apk101","controller":"apk101"},
  {"id":4,"slot":3,"keep":true,"damage":[3,3,3,3,3],"events":[354,614,874,1134,1394],"reaction":"W","hit":206,"miss":206,"mode":"points","resetEvents":"firstIndexOnly","controller":"apk101"},
  {"id":5,"slot":0,"keep":false,"damage":[8],"events":[833.3],"reaction":"W","hit":700,"miss":700,"mode":"release","resetEvents":"apk101"},
  {"id":5,"slot":1,"keep":false,"damage":[10],"events":[460,1220],"reaction":"T","hit":300,"miss":300,"mode":"window","resetEvents":"apk101"},
  {"id":5,"slot":2,"keep":false,"damage":[14],"events":[120,460],"reaction":"S","hit":670,"miss":750,"mode":"window","resetEvents":"apk101"},
  {"id":5,"slot":3,"keep":false,"damage":[9],"events":[340],"reaction":"M","hit":500,"miss":650,"mode":"points","resetEvents":"apk101"},
  {"id":6,"slot":0,"keep":true,"damage":[8],"events":[480],"reaction":"W","hit":1120,"miss":1120,"mode":"release","resetEvents":"apk101","controller":"apk101"},
  {"id":6,"slot":1,"keep":true,"damage":[3,3],"events":[240,460],"reaction":"W","hit":340,"miss":340,"mode":"points","resetEvents":"apk101","controller":"apk101"},
  {"id":6,"slot":2,"keep":true,"damage":[10,10],"events":[400,646.2],"reaction":"W","hit":400,"miss":400,"mode":"points","resetEvents":"apk101","controller":"apk101"},
  {"id":6,"slot":3,"keep":true,"damage":[3,3,3],"events":[480,740,900],"reaction":"W","hit":380,"miss":380,"mode":"points","resetEvents":"firstIndexOnly","controller":"apk101"},
  {"id":7,"slot":0,"keep":true,"damage":[3,3,3],"events":[480,820,1160],"reaction":"W","hit":360,"miss":360,"mode":"points","resetEvents":"firstIndexOnly","controller":"apk101"},
  {"id":7,"slot":1,"keep":true,"damage":[10],"events":[300,540],"reaction":"W","hit":340,"miss":340,"mode":"window","resetEvents":"apk101","controller":"apk101"},
  {"id":7,"slot":2,"keep":true,"damage":[12],"events":[460,880],"reaction":"M","hit":360,"miss":360,"mode":"window","resetEvents":"apk101","controller":"apk101"},
  {"id":7,"slot":3,"keep":true,"damage":[8],"events":[520],"reaction":"W","hit":720,"miss":720,"mode":"points","resetEvents":"apk101","controller":"apk101"}
];
const experimentLabels = {
 damage:'Урон', recovery:'Восстановление атакующего', reactions:'Реакции и падения',
 guard:'Защита гигантской биты', input:'Ввод обычных ударов'
};
const experiments = Object.fromEntries(Object.keys(experimentLabels).map(key=>[key,true]));
function experimentMenu(){
 menuScreen('Баланс · эксперимент');
 const polishButton=menuButton('Пластика 7 · '+polishLabels[polishMode],()=>{
  polishMode=(polishMode+1)%4;polishButton.textContent='Пластика 7 · '+polishLabels[polishMode];
 });
 for(const [key,label] of Object.entries(experimentLabels)){
  if(rebalance&&key==='comet')continue;
  const button=menuButton('',()=>{
   experiments[key]=!experiments[key];
   refresh();
  });
  function refresh(){button.textContent=label+' · '+(experiments[key]?'ВКЛ':'ВЫКЛ');}
  refresh();
 }
 menuButton('Назад',choose);
}
const wakeTime=Array(8).fill(0);
let nextNormal=0;
function experimentalMove(fighter,slot){
 const spec=balanceMoves[fighter*4+slot];
 return spec&&!spec.keep?spec:null;
}
function batGuarded(){
 if(!experiments.guard||!duel||opponentId()!==2)return false;
 const bat=id===duel.human?duel.attack:action;
 return bat?.skill&&bat.k===1&&bat.t>=.08&&bat.t<=.38;
}
function blockThrow(){
 const victim=opponentId();
 return batGuarded()||experiments.reactions&&(wakeTime[victim]>0||
  ['strong','throw'].includes(hitStates[victim]?.strength));
}
function registerImpact(a,slot,amount,reaction,special=true,index=0){
 if(!active||duel?.roundWinner!=null)return;
 if(a&&combatHits.capture(slot,index,experiments.damage&&experimentalMove(id,slot)?balanceMoves[id*4+slot].damage[index]:amount,
   ()=>registerImpact(a,slot,amount,reaction,special,index)))return;
 if(rebalance&&id===4&&slot===3)return fiveTurnImpact(amount,!special);
 const sharkFall=rebalance&&roundRules.sharkFall&&id===3&&(slot===1||slot===3&&index===1);
 const knockdown=sharkFall||rebalance&&((id===0&&slot===2)||(id===4&&slot===1)||(id===7&&slot===2));
 const ballet=rebalance&&id===4&&(slot===0||slot===3);
 if(ballet)return balletImpact(amount,slot);
 if(knockdown)reaction='strong';
 const spec=experimentalMove(id,slot);
 if(!spec&&!knockdown)return damage(amount,reaction,special,slot);
 const victim=opponentId();
 const base=spec&&experiments.damage?spec.damage[index]:amount;
 const power=rebalance&&id===0&&(slot===1||slot===2)?Math.round(base*roundRules.capyDamage*10)/10:base;
 const repeated=a?.connected;
 if(a){
  a.connected=true;
  a.contactAt??=a.t;
 }
 const current=hitStates[victim]?.strength;
 const protectedFall=experiments.reactions&&(current==='strong'||current==='throw');
 const skip=protectedFall||a?.guarded||experiments.reactions&&
  (repeated&&!sharkFall||wakeTime[victim]>0&&reaction==='strong');
 const micro=!rebalance&&id===0&&slot===2&&experiments.comet;
 if(micro&&!skip)reaction='medium';
 damage(power,reaction,special,slot,skip);
 if(skip||!reaction||a?.pairedThrow)return;
 if(knockdown&&duel?.human===victim)duel.cancelJump=true;
 const state=hitStates[victim];
 if(!state||!experiments.reactions)return;
 if(reaction!=='medium'&&reaction!=='strong')return;
 const strong=reaction==='strong';
 const duration = micro ? .197 : strong ? (id===0&&slot===2&&rebalance ? .68*roundRules.capyTime : .68) : standardLock;
 const height=fighterHeight[victim];
 const direction=Math.sign(enemy-x)||1;
 const original=state.update;
 const longFall=[2,4,5,7].includes(victim);
 let elapsed=0;
 state.locked=true;
 state.releaseIn=duration;
 state.experimentalFall=strong;
 state.update=dt=>{
  const before=elapsed;
  elapsed+=dt;
  const pose=original(dt*(strong ? (longFall?.9:.68)/duration : 1));
  if(strong){
   // Keep the original impulse. Hold only the grounded pose, then finish the rise.
   const clipEnd=longFall ? .90 : .68;
   const floorTime=clipEnd*.5;
   const phase=elapsed*(.68/duration);
   const falling=Math.min(1,phase/.32);
   const rising=Math.max(0,Math.min(1,(phase-.42)/.26));
   pose.time=floorTime*falling+(clipEnd-floorTime)*rising;
  }else{
   const push=t=>1-(1-Math.min(1,t/.10))**2;
   pose.dx=direction*.24*height*(push(elapsed)-push(before));
  }
  state.releaseIn=Math.max(0,duration-elapsed);
  state.locked=state.releaseIn>1e-8;
  if(strong)pose.done=!state.locked;
  return pose;
 };
 if(duel?.human===victim){
  queued=null;path='';progress('');playerLocked=true;locked=true;
 }
}
// End the original strike at its authored speed. Only compress the return
// if it cannot fit, or let idle play through the remaining recovery.
function tickMove(a,dt){
 if(rebalance&&id===0&&a.skill&&a.k===2)return tickTimedComet(a,dt);
 const spec=a.skill&&experimentalMove(id,a.k);
 if(!spec||!experiments.recovery||a.pairedThrow)return tickOriginalMove(a,dt);
 if(a.resting){
  a.carry=Math.max(0,dt-a.resting);
  a.resting=Math.max(0,a.resting-dt);
  return a.resting<1e-8;
 }
 const boundary=(a.slideStop??spec.events.at(-1)/1000)+(a.roll?.blocked ? .10 : 0);
 if(a.t+1e-8<boundary){
  const done=tickOriginalMove(a,dt);
  if(!done||a.pairedThrow)return done;
  const recovery=(a.connected?spec.hit:spec.miss)/1000;
  a.resting=Math.max(0,boundary+recovery-a.t);
  a.pose={};a.strike=null;
  return !a.resting;
 }
 if(!a.recovery){
  const originalEnd=[[.60,.64,.60,.60],[.5428,.5712,.61,.61],[.60,.60,.82,1.82],
   [14/24,26/24,20/24,38/24],null,[1.65,1.52,1.78,.94]][id][a.k];
  const end=a.slideStop!==undefined?a.slideStop+.30:originalEnd+(a.roll?.blocked ? .10 : 0);
  const target=(a.connected?spec.hit:spec.miss)/1000;
  a.recovery={remaining:target-(a.t-boundary),rate:Math.max(1,(end-boundary)/target)};
 }
 const r=a.recovery;
 r.remaining-=dt;
 const done=tickOriginalMove(a,dt*r.rate);
 if(a.pairedThrow)return done;
 if(r.remaining<1e-8){
  a.carry=Math.max(0,-r.remaining);
  return true;
 }
 if(done){
  a.pose={};a.strike=null;a.resting=r.remaining;
 }
 return false;
}

// Advance the authored clock so animation, trails and local audio cues stay together.
// Split steps at phase boundaries, preserving any unused simulation time.
function authoredStep(a,dt){
 let start=0,end,rate;
 if(id===4&&(a.k===0||a.k===3)){
  const beats=ballerinaSpecials[a.k].beats;
  start=beats[0];end=beats.at(-1);
  rate=(beats[1]-start)/(a.k===0 ? .35 : 16/60);
 }else if(id===6&&a.k===1||id===7&&a.k===2){
  end=.24;
  rate=1/preparationScale;
 }else return dt;
 const budget=Math.max(0,dt-Math.max(0,start-a.t));
 const used=Math.min(budget,Math.max(0,end-Math.max(start,a.t))/rate);
 return dt+used*(rate-1);
}

function balletImpact(amount,slot){
 const victim=opponentId(), human=duel?.human===victim;
 const falling=['strong','throw'].includes(hitStates[victim]?.strength);
 const pose=victimPose;
 if(human){
  queued=null;path='';deadline=readyAt=0;progress('');inputStatus.textContent='';
  if(!falling){locked=false;duel.cancelJump=true;}
 }
 if(!falling&&pose.clip==='HalfJump'){
  if(duel&&!human)duel.motion=createVerticalMovement();
  else if(botMatch)botMatch.defense=createVerticalMovement();
  if(!pose.airborne)victimPose={};
 }
 // Don't consume an attacker's buffered next command on each follow-up.
 if(action)action.cameraFinished=true;
 cameraRig.shake(shotProfiles[id][slot][2]);
 // A later turn can hit during descent. Keep the existing fall clock.
 const descending=slot===3&&!!falls[victim];
 damage(amount,'weak',false,slot,falling||descending);
 if(falling||slot===3||!active)return;
 const state=hitStates[victim],update=state.update;
 state.locked=true;state.releaseIn=standardLock;
 if(human){playerLocked=true;duel.interrupted[victim]=true;}
 state.update=dt=>{
  state.releaseIn=Math.max(0,state.releaseIn-dt);
  state.locked=state.releaseIn>1e-8;
  return update(dt);
 };
}

// The ground shock extends beyond the moving shell. Its outer edge tapers
// upward, leaving clearance for feet near the apex, behind the impact.
function cometReach(lift){
 return 1.04-.62*THREE.MathUtils.smoothstep(lift,.45,.5);
}
function cometIntersects(offset,lift){
 return offset>=-1.6&&offset<=cometReach(lift);
}
function tickTimedComet(a,dt){
 dt=approachImpact(a,dt);
 const before=a.t;
 if(a.flightDuration===undefined){
  a.t=Math.min(.25,before+dt);
  if(before+dt>=.25-1e-9){
   a.flightDuration=.1+THREE.MathUtils.smoothstep(a.castGap,.5,2)*.233333333;
   a.flightTime=0;
   dt=Math.max(0,before+dt-.25);
  }
 }
 if(a.flightDuration!==undefined){
  a.flightTime+=dt;
  if(a.cometTarget===undefined&&a.flightTime>=1/30-1e-8)a.cometTarget=enemy;
  const u=Math.min(1,a.flightTime/a.flightDuration);
  const rest=Math.max(0,a.flightTime-a.flightDuration);
  a.t=.25+.23*u+.12*Math.min(1,rest/(a.connected ? .17 : .30));
 }
 const target=a.cometTarget??enemy;
 const pose=comet.cometPose(a.t,a.origin,target,.48);
 Object.assign(a.pose,pose);
 x=limitGround(pose.x,a.dir);
 window.arenaAudio?.motion(a);
 if(!a.swept&&a.flightTime>=a.flightDuration-1e-8){
  a.swept=true;
  if(cometIntersects((enemy-target)*a.dir,victimPose.heightFraction||0))a.damage();
  else showDodge();
 }
 if(a.swept){
  const remaining=a.flightDuration+(a.connected ? .17 : .30)-a.flightTime;
  a.carry=Math.max(0,-remaining);
  return remaining<1e-8;
 }
 return false;
}

function fiveTurnImpact(amount,followUp){
 const victim=opponentId(),human=duel?.human===victim
 const falling=['strong','throw'].includes(hitStates[victim]?.strength)
 if(duel&&online?.controls)online.controls[human?0:1].queue=null
 if(online?online.fighter===victim:human){
  queued=null;path='';deadline=readyAt=0;progress('');inputStatus.textContent=''
  if(!falling)locked=false
 }
 if(!falling&&victimPose.clip==='HalfJump'){
  if(human)duel.cancelJump=true
  else if(duel)duel.motion=createVerticalMovement()
  if(!victimPose.airborne)victimPose={}
 }
 if(action)action.cameraFinished=true
 cameraRig.shake(shotProfiles[4][3][2])
 damage(amount,'weak',false,3,falling||!!falls[victim])
 if(falling||followUp||!active||!roundRules.firstTurn)return
 const state=hitStates[victim]
 if(!state)return
 const update=state.update
 state.turnLock=true;state.locked=true;state.releaseIn=roundRules.firstTurn
 if(human)playerLocked=true
 if(duel)duel.interrupted[victim]=true
 state.update=dt=>{
  state.releaseIn=Math.max(0,state.releaseIn-dt)
  state.locked=state.releaseIn>1e-8
  return update(dt)
 }
}
