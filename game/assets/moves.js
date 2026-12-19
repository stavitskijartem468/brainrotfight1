const radians=Math.PI/180;
let missiles=[],bursts=[];
const skillHits=[
 [{hp:10,reaction:'medium'},{hp:12,reaction:'medium'},{hp:14,reaction:'strong'},{hp:8,reaction:'weak'}],
 [{hp:14,reaction:'strong'},{hp:12,reaction:'medium'},{hp:8,reaction:'weak'},{hp:2,reaction:'weak'}]
];
skillHits.push([{hp:8,reaction:'weak'},{hp:12,reaction:'medium'},{hp:12,reaction:'medium'},{hp:2,reaction:'weak'}]);
skillHits.push([{hp:10,reaction:'medium'},{hp:12,reaction:'medium'},{hp:3,reaction:'weak'},{hp:4,reaction:'weak'}]);
skillHits.push(ballerinaSpecials.map(move=>({hp:move.damage,reaction:"weak"})));
skillHits.push([{hp:8,reaction:'weak'},{hp:12},{hp:14,reaction:'strong'},{hp:10,reaction:'medium'}]);
skillHits.push([{hp:8,reaction:'weak'},{hp:3,reaction:'weak'},{hp:10,reaction:'weak'},{hp:3,reaction:'weak'}]);
skillHits.push([{hp:3,reaction:'weak'},{hp:10,reaction:'weak'},{hp:12,reaction:'medium'},{hp:8,reaction:'weak'}]);
function contactPower(fighter,amount){
 return rebalance&&(fighter===2||fighter===3)?amount*8/10:amount;
}
function damage(amount,reaction,special=true,skillSlot,skipReaction=false){
 if(!active||duel?.roundWinner!=null)return;
 amount=contactPower(id,amount);
 if(amount>0&&hp>0)window.arenaAudio?.hit(skillSlot,skipReaction?null:reaction,amount>=hp);
 if(special)finishImpact();
 if(skipReaction)reaction=null;
 else if(reaction)beginReaction(opponentId(),reaction);else if(hitStates[opponentId()]?.strength!=='throw')interruptJump(opponentId(),null);
 if(reaction==='medium'||reaction==='strong')impact=.22;
 if(amount>0&&hp>0&&skillSlot!=null)arenaLens.hit(arenaLens.projectile??action,skillSlot);
 if(duel||botMatch)hp=Math.max(0,rebalance?Math.round((hp-amount)*10)/10:hp-amount);
 if(duel){
  duel.health[opponentId()]=hp;
  if(reaction&&reaction!=='weak')duel.interrupted[opponentId()]=true;
 }
 if(botMatch)botMatch.health[opponentId()]=hp;
 bars();
 if(!hp){
  if(duel)duel.roundWinner=+(id!==duel.human);
  else end(true);
 }
}
// Fractions of the receiver's standing height, measured from the arena floor.
const crocLowTop=.18, crocSalvoTop=.12;
function crocFeet(p,height){return (p.heightFraction||0)+(p.height||0)/height;}
const arenaLines={low:.31,middle:.58,high:.85};
function receiverAbove(line){
 const pose=victimPose,i=opponentId();
 if(pose.clip==='HalfJump'){
  const base=i===1?.42:0,u=THREE.MathUtils.clamp((pose.time-.12)/.36,0,1);
  return base+(arenaGridHeight*arenaLines.middle-base)/.86*4*u*(1-u)>arenaGridHeight*arenaLines[line];
 }
 return posedBodyBounds(actors[i]).min.y>arenaGridHeight*arenaLines[line];
}
function crocMeleeDodged(k,p,height){
 return (k===0?receiverAbove('middle'):fullPress(p))&&showDodge();
}
function initializeMove(a){
 const k=a.k,dir=a.dir,start=a.origin;
 const hit=a.skill?skillHits[id][k]:{hp:3};
 a.pose={};
 if(id===6&&a.skill&&k===2){
  a.aim=enemy;
  a.inRange=(online?duel.trippiGap??closeGap():closeGap())<=duelReach[6][2]+1e-8;
 }
 a.damage=(followUp=false)=>{
  if(a.hit)return;
  if(!a.skill){
   const level=basics[id][k].level;
   const line=level<.30?'low':level>=.75?'high':'middle';
   const box=posedBodyBounds(actors[opponentId()]),y=arenaLines[line]*arenaGridHeight;
   if(box.min.y>y||box.max.y<y)return;
  }
  a.hit=true;
  if(id===0&&a.skill&&opponentId()===1&&k<3){
   a.contactTime=a.t;
   bursts.push({capyMark:k,dir:a.dir,age:0,spark:true,strong:k!==0,
    delay:Math.max(0,(k===0?7:k===1?11:12)/24-a.t),duration:(k===0?6:5)/24});
  }
  if(id===2&&(!a.skill||k===1||k===2)){
   const landmark=a.skill?(k===1?'club':null):['club','club','head','toe'][k];
   bursts.push({landmark,x:a.roll?.flashX??enemy,y:.28,age:0,spark:true,strong:a.skill});
  }else if(!a.skill&&id!==4)bursts.push({x:enemy-dir*(id===0?crocodileLength:capyLength)/2,
    y:basics[id][k].level,z:0,age:0,spark:true});
  if(id===4&&a.mark)bursts.push({...a.mark,age:0,spark:true,duration:5/24});

  if(a.skill)registerImpact(a,k,hit.hp,followUp||a.pairedThrow?null:hit.reaction,!followUp);
  else damage(hit.hp,hit.reaction,false);
 };
 if(id>=4)return;
 if(!a.skill){a.basic=basic_attack.startBasic(basics[id],k);return;}
 if(id===3){
  a.sharkSpec=[shark.leapBite,shark.handstandTailStrike,shark.tripleSpinRush,shark.twistFlipKick][k];
  if(k>=2)a.sequence=k===2?shark.startTripleSpinRush():shark.startTwistFlipKick();
  return;
 }
 if(id===2)return;
 if(!id){
  if(k===1)prepareRoll(a);
  if(k===2){
   if(rebalance){a.comet={};a.castGap=closeGap();return;}
   a.cometTarget=enemy;
   a.comet=comet.startComet(start,a.cometTarget,.48);
  }
  return;
 }
 if(k<2)return;
 const adapter={
  isInFront:()=>true,setLift:h=>a.pose.height=h,setPitch:d=>a.pose.pitch=-d*radians,
  setCameraYaw:d=>a.pose.yaw=-d*radians*dir,
  muzzlePosition:j=>({x:start+dir*(j%2?.40:.21),y:k===2?.46*spec_heavy_rocket.dropHeights+arenaGridHeight*arenaLines.low:.55+(a.pose.height||0),z:j%2?.16:-.16}),
  impactPosition:(target,side)=>{
   const height=fighterHeight[opponentId()];
   if(k===3)a.salvoZone??={x:enemy,feet:crocFeet(victimPose,height)};
   return {x:(a.salvoZone?.x??enemy)+side*.22,y:((a.salvoZone?.feet??0)+crocSalvoTop)*height,z:side*.16};
  },
  launch:(position,j,size)=>{
   const shot={...position,dir,length:k===2?size:.27,powered:k===3,castSource:a};
   if(!a.detachedRocket)missiles.push(shot);
   if(k===2&&!a.detachedRocket)window.arenaAudio?.rocket(position.x);
   if(k===3&&!a.detachedRocket)window.arenaAudio?.salvo(position.x,j);
   if(k===2&&!a.detachedRocket)polishRelease.add(a);
   if(k===3&&!a.detachedRocket)crocSalvoRelease.set(a,j);
   return shot;
  },
  setTurbine:(shot,v)=>shot.powered=v,
  moveProjectile:(shot,p,ahead,pitch)=>{Object.assign(shot,p);shot.angle=pitch!=null?-pitch*radians*dir:Math.atan2(-(ahead.y-p.y),(ahead.x-p.x)*dir||.00001)*dir;},
  explode:(shot,p)=>{if(!missiles.includes(shot))return;missiles=missiles.filter(m=>m!==shot);bursts.push({...p,age:0});const height=fighterHeight[opponentId()],feet=crocFeet(victimPose,height);
   const vertical=k===2?!receiverAbove('low'):(!victimPose.airborne||a.salvoZone.feet>0)&&feet<=a.salvoZone.feet+crocSalvoTop&&feet+1>=a.salvoZone.feet;
   const box=posedBodyBounds(actors[opponentId()]);
   if(!vertical&&p.x>=box.min.x&&p.x<=box.max.x)showDodge();
   if(vertical&&p.x>=box.min.x&&p.x<=box.max.x){bursts.push({...p,age:0,spark:true,strong:k===2});registerImpact(a,k,hit.hp,hit.reaction);}}
 };
 a.controller=k===2?heavy_rocket.createHeavyRocketAbility(spec_heavy_rocket,{height:.46,length:2.3},adapter):rocket_ability.createRocketAbility(spec_rocket_ability,.48,adapter);
 a.controller.activate(enemy);
}
const capyLength=1.10*1.26;
const crocodileLength=1.184*1.95;
function prepareRoll(a){
 const capyHalf=id===2?batterLength/2:capyLength/2, opponentHalf=(botMatch||duel)?bodySpacing(id,opponentId())-.5*(id===2?batterLength:capyLength):id===2?capyLength/2:crocodileLength/2;
 const touchDistance=capyHalf+opponentHalf;
 const travel=Math.min(3*capyLength,8-a.dir*a.origin);
 const target=(enemy-a.origin)*a.dir;
 const contact=target-touchDistance;
 const crossed=target>=0 && travel>=target+touchDistance;
 const blocked=target>=0 && !crossed && travel>=contact;
 a.roll={
  travel, contact, crossed, blocked, target,
  finish:crossed?enemy+a.dir*touchDistance:blocked?enemy-a.dir*touchDistance:a.origin+a.dir*travel,
  flashX:enemy-a.dir*opponentHalf
 };
}
function tickRoll(a){
 const windup=.22, duration=.24, hold=.10;
 const r=a.roll, pose=a.pose;
 if(a.t<windup){Object.assign(pose,{clip:'RollHop',time:a.t});return false;}
 const elapsed=a.t-windup;
 const distance=r.travel*Math.min(1,elapsed/duration);
 if(!r.contactChecked){
  const target=(enemy-a.origin)*a.dir;
  r.contact=target-contactSpacing;
  r.crossed=target>0&&r.travel>=target+contactSpacing;
  r.blocked=target>=0&&!r.crossed&&r.travel>=r.contact;
  r.finish=r.crossed?enemy+a.dir*contactSpacing:r.blocked?enemy-a.dir*contactSpacing:a.origin+a.dir*r.travel;
  r.flashX=enemy-a.dir*(contactSpacing-capyLength/2);
 }
 const endpoint=r.blocked?limitGround(a.origin+a.dir*r.travel,a.dir):a.origin+a.dir*r.travel;
 const movingX=r.blocked?limitGround(a.origin+a.dir*distance,a.dir):a.origin+a.dir*distance;
 if((r.crossed&&distance>=r.contact || r.blocked&&elapsed>=(id===0&&opponentId()===1?.20:duration)) && !r.contactChecked){
  r.contactChecked=true;
  if(receiverAbove('low')){
   showDodge();
   if(r.crossed)r.pass={from:x,progress:elapsed};
  }else{
  const flashX=r.blocked?Math.max(enemy-crocodileLength/2,Math.min(enemy+crocodileLength/2,movingX)):r.flashX;
  if(id!==2&&!(id===0&&opponentId()===1))bursts.push({x:flashX,y:.28,z:0,age:0});
  if(r.crossed){
   if((enemy-x)*a.dir>0)startPairedThrow(a);
   if(a.guarded){
    r.crossed=false;r.blocked=true;r.finish=enemy-a.dir*contactSpacing;
   }
  }
  a.damage();
  }
 }
 if(a.pairedThrow)return tickPairedThrow(a,0);
 if(r.pass){
  // A low attack can pass under a raised target without a paired throw.
  // Keep the pass continuous instead of pushing the roller out on either side.
  const u=THREE.MathUtils.smoothstep(elapsed,r.pass.progress,duration+.07);
  x=THREE.MathUtils.lerp(r.pass.from,r.finish,u);
  const rise=THREE.MathUtils.smoothstep(elapsed,duration+.07,duration+.18);
  Object.assign(pose,{clip:u<1?'RollCycle':'RollStand',time:u<1?.31*(u*2%1):.12*rise,
   facing:a.dir,yaw:a.dir*Math.PI*rise});
  return rise>=1;
 }
 if(elapsed<duration || r.blocked&&elapsed<duration+hold){
  x=a.guarded?limitGround(movingX,a.dir):movingX;
  Object.assign(pose,{clip:'RollCycle',time:(distance/1.76%1)*.31, facing:a.dir});
  return false;
 }
 const recovery=elapsed-duration-(r.blocked?hold:0);
 const u=Math.min(1,recovery/.18);

 x=r.blocked?limitGround(endpoint,a.dir):Math.max(-8,Math.min(8,endpoint+(r.finish-endpoint)*u*u*(3-2*u)));
 Object.assign(pose,{clip:'RollStand',time:recovery*2/3,facing:r.crossed?-a.dir:a.dir});
 if(id===2&&r.blocked&&a.hit){
  // The sweep starts after the roll stops. Recover from the floor before releasing the pose.
  const fall=Math.min(1,recovery/.18);
  const rise=Math.max(0,Math.min(1,(recovery-.30)/.24));
  const tilt=Math.sin(fall*Math.PI/2)*(1-rise*rise*(3-2*rise));
  const turn=fall*fall*(3-2*fall);
  victimPose=rise===1?{}:{
   clip:'Idle',facing:-a.dir,
   yaw:Math.PI*a.dir*turn*(1-rise),
   bank:-1.45*tilt,
   height:.20*Math.sin(Math.PI*fall)-.20*tilt
  };
  return rise===1;
 }
 return u>=1;
}
// Local +Z points towards the opponent. Keep turning through contact and land
// on a steeper arc while the embedded ShellCheck clip finishes its lunge.
function shellCheckPose(pose){
 const t=pose.time;
 const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);};
 const rise=smooth(t/.115);
 const drop=smooth((t-.155)/.075);
 const turn=smooth(t/.125);
 const follow=smooth((t-.125)/.145);
 pose.yaw=1.18*turn+(Math.PI*2-1.18)*follow;
 pose.pitch=-.30*rise*(1-drop)+.14*drop*(1-follow);
 pose.bank=.53*turn*(1-follow);
 pose.height=.23*rise*(1-drop);
}
function startPairedThrow(move){
 if(blockThrow()){
  move.guarded=true;
  return;
 }
 const receiver=opponentId();
 if(id===0||id===2){
  // Keep the original contact pose. The paired controller owns world motion
  // until done, but its generic sweep must not replace the authored roll.
  const phase=id===2?THREE.MathUtils.clamp((move.t-.16)/.44,0,1):
   Math.max(0,(x-move.origin)*move.dir/1.76);
  move.sweep={start:x,end:enemy,phase,dir:Math.sign(enemy-x),batter:id===2};
 }
 move.pairedThrow=startSideThrow(x,enemy,fighterHeight[id],fighterHeight[receiver],true);
 hitStates[receiver]={strength:'throw',pose:null};
 falls[receiver]=null;
 if(duel)duel.interrupted[receiver]=true;
 if(receiver===duel?.human)playerLocked=true;
}
function sweepPose(s,t){
 const u=THREE.MathUtils.smoothstep(t,0,.56);
 const rise=THREE.MathUtils.smoothstep(t,.56,s.batter?.78:.68);
 const facing=s.dir;
 if(s.batter)return {groundRoll:true,facing,logTilt:1-rise,
  logSpin:-facing*6*Math.PI*(s.phase+(1-s.phase)*u),
  recoveryTurn:-Math.PI*rise};
 const turns=s.phase+(Math.max(1,Math.ceil(s.phase+.25))-s.phase)*u;
 return {clip:t<.56?'RollCycle':'RollStand',time:t<.56?.31*(turns%1):Math.min(.12,t-.56),
  facing,yaw:facing*Math.PI*rise,wake:t<.56};
}
function tickPairedThrow(move,dt){
 const pair=move.pairedThrow(dt),receiver=opponentId();
 // Both bodies have landed and exchanged positions by .56. Only retime the
 // victim's grounded rise. The attacker keeps the full 1.04 second track.
 const roll=id===0&&move.skill&&move.k===1;
 const release=roll?throwRelease():1.04;
 if(move.released){
  move.pairTime=pair.time;
  move.pose=sweepPose(move.sweep,pair.time);
  return pair.done;
 }
 x=pair.attackerX;enemy=pair.victimX;
 if(pair.time>=.56&&pair.time-dt<.56)window.arenaAudio?.landing(enemy,receiver);
 if(move.sweep){
  move.pairTime=pair.time;
  x=THREE.MathUtils.lerp(move.sweep.start,move.sweep.end,THREE.MathUtils.smoothstep(pair.time,0,.56));
 }
 if(roll&&!pair.done&&pair.time+1e-8>=release){
  move.released=true;
  move.pose=sweepPose(move.sweep,pair.time);
  victimPose={facing:Math.sign(x-enemy)||1};
  hitStates[receiver]=null;
  if(receiver===duel?.human)playerLocked=false;
  if(experiments.reactions)wakeTime[receiver]=.18;
  return false;
 }
 if(pair.done){
  if(experiments.reactions)wakeTime[receiver]=.18;
  hitStates[receiver]=null;
  verticalPose={facing:pair.attackerFacing};
  victimPose={facing:pair.victimFacing};
  if(receiver===duel?.human)playerLocked=false;
  return true;
 }
 const attackerClip=id===2||actors[id].clips.some(clip=>clip.name===pair.attackerClip)?pair.attackerClip:'Idle';
 move.pose=move.sweep?sweepPose(move.sweep,pair.time):
  {clip:attackerClip,time:pair.attackerTime,height:pair.attackerDip,yaw:pair.attackerYaw,facing:pair.attackerFacing};
 const victimTime=roll&&pair.time>.56?.56+(pair.time-.56)*.48/(release-.56):pair.time;
 victimPose={clip:pair.clip,time:victimTime,height:pair.lift,foregroundOffset:pair.foregroundOffset,facing:pair.victimFacing};
 hitStates[receiver].pose=victimPose;
 return false;
}
function tickOriginalMove(a,dt){
 if(a.pairedThrow)return tickPairedThrow(a,dt);
 if(id===6&&a.skill&&(a.k===2||a.k===3)){
  const step=trippiStep(a,dt)
  const cameraStep=approachImpact(a,step)
  dt=a.k===3?step:cameraStep
 }else dt=approachImpact(a,dt);
 if(rebalance&&a.skill)dt=authoredStep(a,dt);
 const k=a.k,t=a.t+=dt,d=a.dir,p=a.pose;
 window.arenaAudio?.motion(a);
 if(id===3&&a.skill){
  const frame=t*24;
  const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);};
  const hitFrames=[[7],[8],[4.8,9.6,14.4],[5,20]][k];
  const stride=shark.length/2;
  const end=[14,26,20,38][k];
  const settleStart=[9,16,15,27][k],settlePeak=[11,21,17,31][k];
  p.recoveryFlex=smooth((frame-settleStart)/(settlePeak-settleStart))*(1-smooth((frame-settlePeak)/(end-settlePeak)));
  p.clip=a.sharkSpec.clip;
  p.time=k===2?t*.4:t;
  if(k===0){
   p.time=frame<=7?.32*frame/7:.32+.28*Math.min(1,(frame-7)/7);
   p.jaw=smooth(frame/4)*(1-smooth((frame-5)/2));
  }
  if(k===1){
   p.clip='Idle';p.time=0;
   const pose=sharkHandstand(frame);
   p.yaw=d*pose.turn;p.pitch=pose.pitch;p.stand=pose;
  }
  if(k===3){
   const travel=smooth(frame/5);
   const poseFrame=frame<=5?travel:frame-4;
   p.flipFrame=poseFrame;
   const launch=travel,land=1-smooth((poseFrame-17)/7);
   const flight=Math.max(0,Math.min(1,poseFrame/23));
   const rotation=poseFrame<=16?.5*smooth((poseFrame-2)/14):.5+.5*smooth((poseFrame-16)/8);
   p.clip='Idle';p.time=0;
   p.crouch=(1-launch)*smooth(poseFrame);
   p.flipBend=(.9+1.4*smooth((poseFrame-2)/4))*land;
   p.tailLift=smooth((poseFrame-7)/7)*(1-smooth((poseFrame-19)/5));
   p.curl=smooth((poseFrame-2)/4)*land*(1-p.tailLift);
   p.yaw=d*(2*Math.PI*rotation-.24*launch*land);
   p.bank=d*.72*Math.sin(Math.PI*flight);
   p.pitch=-.29*smooth(poseFrame)*(1-smooth((poseFrame-3)/6))+.25*Math.sin(Math.PI*flight);
   const rearPass=smooth((poseFrame-7)/9)*(1-smooth((poseFrame-17)/7));
   p.height=-.24*rearPass+.72*4*flight*(1-flight)+.14*launch*(1-smooth((poseFrame-2)/6));
   if(frame>=19){
    const holdFlight=15/23;
    const holdHeight=.72*4*holdFlight*(1-holdFlight)-.24*smooth(8/9);
    p.height=holdHeight*(1-smooth((frame-23)/4));
   }
   p.takeoffAdvance=shark.length*.20*travel*(1-smooth((poseFrame-4)/10));
   p.advance=p.takeoffAdvance+.55*rearPass;
   // The feet touch down on frame 27. Let the body take the weight before
   // the trailing tail settles and the idle clip resumes at its current phase.
   const compression=smooth((frame-26)/3)*(1-smooth((frame-29)/7));
   const overrun=smooth((frame-25)/6)*(1-smooth((frame-31)/7));
   p.dorsalBend=.62*overrun+.28*compression;
   p.crouch+=compression;
   p.yaw+=d*.32*overrun;
   p.bank+=d*.12*compression;
   p.pitch+=.16*compression;
   p.tailFollow=smooth((frame-27)/6)*(1-smooth((frame-33)/5));
   p.time=Math.max(0,(frame-29)/24);


  }
  if(k===2){
   const phase=Math.min(1,(t%0.2)/0.2);
   const beats=Math.min(3,t/.2);
   const recovery=smooth((t-.60)/.20);
   const turn=t<.20?smooth(t/.20)*.5:Math.min(2.5,.5+(t-.20)/.20)+.5*recovery;
   const lift=Math.sin(Math.PI*phase)*(1-recovery);
   p.clip='Idle';p.time=0;p.yaw=d*turn*2*Math.PI;
   p.spin=(1-recovery)*smooth(t/.10);
   const beat=Math.min(2,Math.max(0,Math.round(t/.2)-1));
   p.support=beat%2?'FrontR':'FrontL';
   const kickPhase=Math.min(1,Math.abs(t-(beat+1)*.2)/.10);
   p.extend=(1-smooth(kickPhase))*p.spin;
   p.hop=t<.115?.15*Math.sin(Math.PI*t/.115):.23*lift;
   p.bank=d*(beat%2?-1:1)*.38*p.spin;
   p.pitch=-.64*Math.sin(Math.PI*Math.min(1,t/.12))+.50*p.spin;
   p.height=.16*lift;
   x=limitGround(a.origin+d*shark.length*Math.min(3,beats+smooth((t-.60)/.16)),d);
  }else if(k===3)x=limitGround(a.origin+d*(shark.length*.20*smooth(frame/5)-p.takeoffAdvance),d);
  else if(k===1)x=frame>=end?(a.standLandingX??a.origin):a.origin;
  else x=limitGround(a.origin+d*stride*smooth(frame/(k===3?12:k===1?8:7)),d);
  p.strikeFrame=hitFrames.findIndex((f,i)=>frame>=f-1e-6&&!(a.checked||[]).includes(i));
  p.frame=frame;
  return frame>=end;

 }
 if(id===7)return tickPatapim(a,dt);
 if(id===6)return tickFishBear(a,dt);
 if(id===5)return tickElephant(a,dt);
 if(id===4){
  if(a.skill)return tickBallerinaSpecial(a,dt);
  const move=(a.skill?ballerinaSpecials:ballerinaBasics)[k];
  p.clip=move.clip;p.time=Math.min(t,move.duration);
  return t>=move.duration;
 }
 if(id===2)return tickBatter(a,dt);
 if(!a.skill){
  const gap=Math.max(0,Math.abs(enemy-x)-contactSpacing);
  Object.assign(p,a.basic(dt,gap,0,1,a.damage));
  if(id===0&&k===3)shellCheckPose(p);
  return p.done;
 }
 if(id){
  if(k>=2){a.rocketTick=last;a.controller.update(dt);return t>=.61;}
  const spec=k?spec_tail_strike:spec_bite;
  const hitTime=(k?6:4)/24;
  const poseTime=t<hitTime?t*spec.hit/hitTime:spec.hit+(t-hitTime)*(spec.recoverEnd-spec.hit)/(spec.recoverEnd-hitTime);
  const target=posedBodyBounds(actors[opponentId()]);
  const front=d>0?target.min.x:target.max.x;
  const markX=opponentId()===2?batterLandmark("head").x-d*.045:front+d*.08*(target.max.x-target.min.x);
  const markY=target.min.y+.53*(target.max.y-target.min.y);
  const reach=Math.min(.82,Math.max(0,(markX-a.origin)*d-crocodileLength*.43));
  const pulse=Math.max(0,Math.min(1,poseTime/spec.hit,(spec.recoverEnd-poseTime)/(spec.recoverEnd-spec.hit)));
  if(!k){
   const b=bite.bitePose(poseTime,.48,{x:reach*d,y:markY-.57,z:0},spec);
   p.height=b.offset.y;p.weights=b.weights;x=a.origin+b.offset.x;
  }else{
   const b=tail_strike.tailStrikePose(poseTime,.48,reach,spec);
   p.height=b.heightOffset*(1-pulse)+(markY-.52)*pulse;p.bend=b.bendDegrees*radians;p.bank=b.bankDegrees*radians;
   p.yaw=b.yawDegrees*radians;x=a.origin+d*b.forwardOffset;
  }
  x=Math.min(8,Math.max(-8,x));
  a.strike={x:markX,y:markY,pulse,ready:t>=hitTime-1e-7&&t<hitTime+1/24};
  return t>=spec.recoverEnd;
 }
 if(k===1)return tickRoll(a);
 if(k===0){p.clip='JumpBite';p.time=t;if(t>=7/24&&t-dt<7/24&&Math.abs(enemy-a.origin)<2.05){if(receiverAbove('middle'))showDodge();else a.damage();}if(t>=.60)x=Math.max(-8,Math.min(8,a.origin+d*.36*1.26));return t>=.60;}
 const s=coconutThrow.throwPose(t,a.origin,d);p.clip='CoconutThrow';p.time=t;p.swirl=s.swirl;
 if(s.visible&&!a.released && !s.released)p.coconut={x:a.origin+(s.x-a.origin)*1.26,y:s.height*1.26,z:-d*s.depth*1.26,spin:s.spin};
 if(s.released&&!a.released){
  a.released=true;p.coconut=null;const release=coconutThrow.throwPose(.44,a.origin,d);
  missiles.push({castSource:action,coconut:true,x:a.origin+(release.x-a.origin)*1.26,y:arenaGridHeight*arenaLines.middle,dir:d,life:1.5,spin:s.spin});
 }
 return s.done;
}
const coconutImage=new Image();coconutImage.src='models/coconut.png';
const butterflyImage=new Image();butterflyImage.src='butterfly.png';
const sparkCanvas=document.createElement('canvas');
Object.assign(sparkCanvas.style,{position:'absolute',inset:'0',pointerEvents:'none'});
document.body.insertBefore(sparkCanvas,document.querySelector('header'));
const sparks=sparkCanvas.getContext('2d');
function effects(background,screen,floor,dt,paint=true){
 // Keep rockets already in flight on the original path if their cast stops.
 if(id===1&&dt>0&&missiles.length){
  const casts=new Set(missiles.map(shot=>shot.castSource));
  for(const cast of casts){
   if(!cast?.controller||cast.rocketTick===last)continue;
   if(cast!==action)cast.detachedRocket=true;
   cast.rocketTick=last;
   cast.controller.update(dt);
  }
 }
 let g=background;
 if(paint&&(sparkCanvas.width!==canvas.width||sparkCanvas.height!==canvas.height)){
  sparkCanvas.width=canvas.width;sparkCanvas.height=canvas.height;
 }
 if(paint&&(!duel||id===duel.human))sparks.clearRect(0,0,sparkCanvas.width,sparkCanvas.height);
 function project(y,z=0){return floor-scale*(y*Math.cos(cameraPitch)-z*Math.sin(cameraPitch));}
 function nut(s){g.save();g.translate(screen(s.x),project(s.y,s.z));g.rotate(s.spin||0);if(coconutImage.naturalWidth)g.drawImage(coconutImage,-scale*.14,-scale*.14,scale*.28,scale*.28);g.restore();}
 const pose=action?.pose;
 function drawBall(p){g.fillStyle='#fffcf2';g.beginPath();g.arc(screen(p.x),project(p.y),scale*.075,0,7);g.fill();g.strokeStyle='#b84843';g.beginPath();g.arc(screen(p.x)-scale*.055,project(p.y),scale*.066,-1,1);g.stroke();}
 if(paint){
 if(pose?.ball)drawBall(pose.ball);
 if(pose?.wake){for(const line of roll.rollWake({rolling:true,x,facing:action.dir},action.t)){g.strokeStyle='#d7bd8877';g.beginPath();for(const point of line)g.lineTo(screen(point.x),project(point.height));g.stroke();}}
 if(pose?.glow){const ax=screen(x),ay=project((pose.height||0)+.46);g.save();g.translate(ax,ay);g.scale(action.dir,1);const glow=g.createRadialGradient(0,0,0,0,0,scale*.85);glow.addColorStop(0,'#ffec93');glow.addColorStop(.4,'#ff802bd0');glow.addColorStop(1,'#ff481000');g.fillStyle=glow;g.globalAlpha=pose.glow;g.beginPath();g.ellipse(-scale*.25,0,scale*.84,scale*.36,0,0,7);g.fill();g.restore();}
 if(pose?.hitSwirl){
  g.save();g.translate(screen(x+action.dir*.28),project(.82));g.scale(action.dir,1);
  g.lineWidth=Math.max(1,scale*.014);g.strokeStyle='#ffdc99cc';
  for(let j=0;j<3;j++){const phase=(action.t-.07)*20*Math.PI+j*2.1;
   g.beginPath();g.ellipse(0,0,scale*(.40-.04*j),scale*(.20-.025*j),-.25,phase,phase+1.9);g.stroke();}
  g.restore();
 }
 if(pose?.swirl){
   g.save();g.translate(screen(x),floor-scale*.14);g.strokeStyle='rgba(233,219,168,'+.65*pose.swirl+')';
   for(let j=0;j<3;j++){g.beginPath();const phase=action.t*28+j*2;g.ellipse(0,-j*scale*.075,scale*(.64-j*.07),scale*.11,0,phase,phase+2.6);g.stroke();}g.restore();
 }
 if(pose?.coconut)nut(pose.coconut);
 }
 for(const m of missiles){
  arenaLens.projectile=m.castSource;
  window.arenaAudio?.cast(m);
  g=m.passed?sparks:background;
  if(m.butterfly){
   const old=m.x,step=Math.min(dt,m.life);m.age+=step;m.life-=step;m.x+=m.dir*4.2*ballerinaScale*step;
   const box=posedBodyBounds(actors[opponentId()]);
   const crossing=Math.max(old,m.x)>=box.min.x&&Math.min(old,m.x)<=box.max.x;
   if(crossing&&!drawDodgedProjectile(m,crossing)&&m.y>=box.min.y&&m.y<=box.max.y){
    bursts.push({x:m.x,y:m.y,z:0,spark:true,age:0});damage(ballerinaSpecials[2].damage,'weak',true,2);m.life=0;
   }
   if(m.life<=0)missiles=missiles.filter(v=>v!==m);
   else if(paint&&butterflyImage.naturalWidth)for(let i=0;i<12;i++){
    const phase=m.age*11+i*2.4;
    g.drawImage(butterflyImage,screen(m.x+.08*Math.cos(phase)),project(m.y+.08*Math.sin(phase)),scale*.08,scale*.08);
   }
   continue;
  }
  if(m.thorn||m.bubble){
   const old=m.x;m.x+=m.dir*(m.bubble?3.24*fishBearScale:8)*Math.min(dt,m.life);m.life-=dt;
   const box=posedBodyBounds(actors[opponentId()]);
   const crossed=Math.max(old,m.x)>=box.min.x&&Math.min(old,m.x)<=box.max.x;
   if(crossed&&!drawDodgedProjectile(m,crossed)){
    const point={x:THREE.MathUtils.clamp(m.x,box.min.x,box.max.x),y:m.y};
    if(m.bubble)fishBearHit(0,point);else elephantHit(0,point);
    m.life=0;
   }
   if(m.life<=0)missiles=missiles.filter(v=>v!==m);
   else if(paint&&m.bubble){
    g.strokeStyle='#a8edff';g.fillStyle='#78cff45c';g.beginPath();
    g.arc(screen(m.x),project(m.y),scale*.087*fishBearScale,0,2*Math.PI);g.fill();g.stroke();
   }
   else if(paint&&m.thorn){g.fillStyle='#cee28b';g.beginPath();g.ellipse(screen(m.x),project(m.y),scale*.055,scale*.025,0,0,2*Math.PI);g.fill();}
   continue;
  }
  if(m.baseball){
   const old=m.x;m.x+=m.dir*(m.bubble?1.62*fishBearScale:8)*Math.min(dt,m.life);m.life-=dt;
   const box=posedBodyBounds(actors[opponentId()]);
   const crossed=Math.max(old,m.x)>=box.min.x&&Math.min(old,m.x)<=box.max.x;
   const pressed=drawDodgedProjectile(m,crossed);
   if(crossed&&!m.passed){m.passed=true;if(!pressed){bursts.push({x:THREE.MathUtils.clamp(m.x,box.min.x,box.max.x),y:m.y,age:0,spark:true});registerImpact(null,0,8,'weak');m.life=0;}}
   if(m.life<=0)missiles=missiles.filter(v=>v!==m);else if(paint)drawBall(m);continue;
  }
  if(m.coconut){const old=m.x;m.x+=m.dir*9*Math.min(dt,m.life);m.spin+=18*dt;m.life-=dt;
   const box=posedBodyBounds(actors[opponentId()]);
   const crossed=Math.max(old,m.x)+.14>=box.min.x&&Math.min(old,m.x)-.14<=box.max.x;
   const pressed=drawDodgedProjectile(m,crossed);
   if(crossed&&!m.passed){m.passed=true;if(!pressed){if(opponentId()===1)bursts.push({capyMark:3,dir:m.dir,age:0,spark:true,delay:Math.max(0,13/24-(action?.t??1)),duration:5/24});registerImpact(null,3,8,'weak');m.life=0;}}
   if(m.life<=0)missiles=missiles.filter(v=>v!==m);else if(paint)nut(m);continue;}
  if(!paint)continue;
  g.save();g.translate(screen(m.x),project(m.y,m.z));g.rotate(m.angle||0);g.scale(m.dir,1);
  const l=m.length*scale;g.fillStyle='#777b60';g.beginPath();g.moveTo(-l*.5,-l*.09);g.lineTo(l*.28,-l*.09);g.lineTo(l*.54,0);g.lineTo(l*.28,l*.09);g.lineTo(-l*.5,l*.09);g.fill();
  g.fillStyle='#414b43';g.fillRect(-l*.46,-l*.17,l*.14,l*.34);
  if(m.powered){g.fillStyle='#ffae45';g.beginPath();g.moveTo(-l*.5,-l*.07);g.lineTo(-l*.95,0);g.lineTo(-l*.5,l*.07);g.fill();}g.restore();
 }
 arenaLens.projectile=null;
 g=background;
 for(const b of bursts){

  if(!b.anchor&&b.capyMark!==undefined){
   const box=posedBodyBounds(actors[1]);
   const front=b.dir>0?box.min.x:box.max.x;
   b.x=front+b.dir*(box.max.x-box.min.x)*(b.capyMark===3?.23:.045);
   b.y=box.min.y+(box.max.y-box.min.y)*(b.capyMark===3?.72:.50);b.z=0;
  }
  if(b.landmark){Object.assign(b,batterLandmark(b.landmark));delete b.landmark;}
  if(b.spark){
   b.anchor??=attachSpark(b);
   if(b.anchor){
    const {actor,mesh,index}=b.anchor;
    Object.assign(b,surfacePoint(actor,mesh,index));
   }
  }
  if(b.delay>0){b.delay-=dt;if(b.delay>0)continue;}
  const lifetime=b.duration??(b.strong?.21:b.spark?.14:.20);
  if(!paint){b.age+=dt;continue;}
  const fade=Math.max(0,1-b.age/lifetime);
  const px=screen(b.x),py=project(b.y,b.z);
  b.age+=dt;
  g.fillStyle='rgba(255,154,66,'+fade+')';
  g.beginPath();
  if(b.spark){
   const radius=scale*(b.strong?.145:.08)*(1+b.age*2);
   sparks.save();sparks.globalAlpha=fade;sparks.translate(px,py);
   const rays=b.strong?8:4;
   for(const [size,color] of [[1,'#ff932d'],[.56,'#fff6bd']]){
    sparks.fillStyle=color;sparks.beginPath();
    for(let j=0;j<2*rays;j++){
     const angle=j*Math.PI/rays,length=size*radius*(j%2?.24:1);
     sparks.lineTo(Math.cos(angle)*length,Math.sin(angle)*length);
    }
    sparks.closePath();sparks.fill();
   }
   sparks.restore();
  }else g.arc(px,py,scale*(.10+b.age*1.5),0,7);
  g.fill();
 }
 if(bursts.length)bursts=bursts.filter(b=>b.age<(b.duration??(b.strong?.21:b.spark?.14:.20)));
}
