const fishBearHeight=1.10*1.10*batterScale;
const fishBearScale=fishBearHeight/.976;
const fishBearLength=.8534*fishBearScale;
const fishBearSkills=['Пузырь','Удар правой лапой и хвостом','Плавучий бросок','Прыжок с хвоста'];
basics.push([
 {name:'Хлёст хвостом',clip:'TailSlap',duration:22/50,hit:11/50,level:.58},
 {name:'Таран',clip:'HeadRam',duration:16/50,hit:7/50,level:.85},
 {name:'Удар когтями',clip:'PawStrike',duration:17/50,hit:8/50,level:.58},
 {name:'Толчок брюхом',clip:'BellyShove',duration:20/50,hit:9/50,level:.58}
]);
// Clip clocks are measured in authored seconds. Integrate across boundaries so
// neither the landing recovery nor subsequent kicks inherit the delivery rate.
const swimStart=11/65,swimLand=42/65
const swimTuning={flightShare:.4,escape:2/30}
function trippiStep(a,dt){
 const start=a.k===2?0:.24,end=a.k===2?swimLand:.48
 const speed=a.k===2?1.3:2
 const before=Math.max(0,start-a.t)
 const used=Math.min(Math.max(0,dt-before),Math.max(0,end-Math.max(start,a.t))/speed)
 return dt+used*(speed-1)
}
function trippiReset(){
 const victim=opponentId(),human=duel?.human===victim
 if(online?.controls)online.controls[human?0:1].queue=null
 if(online?online.fighter===victim:human){
  path='';queued=null;deadline=0;progress('');inputStatus.textContent=''
 }
}
function fishBearHit(k,point,followUp=false,contactId=0){
 const hit=skillHits[6][k]
 const total=2*hit.hp,first=Math.round(total*swimTuning.flightShare*10)/10
 const power=k===2?(contactId?total-first:first):hit.hp
 bursts.push({...point,receiver:opponentId(),spark:true,age:0})
 const apply=()=>{
  if(k===2&&contactId===1||k===3&&contactId===0)trippiReset()
  // finishImpact also clears the local attacker's stick. Keep that legacy
  // behaviour for the bubble and paw only.
  if(k===2||k===3){
   if(action)action.cameraFinished=true
   if(!followUp||k===2)cameraRig.shake(shotProfiles[6][k][2])
  }
  damage(power,followUp?null:hit.reaction,k<2&&!followUp,k,k===2&&!contactId)
 }
 if(k&&combatHits.capture(k,contactId,power,apply))return
 apply()
}
// Both fighters have advanced before pursuit. Only the horizontal projection
// of the rival's movement is used, never a button or a network timestamp.
function swimContact(a,dt){
 const t=a.t,d=a.dir
 if(t<=swimStart||a.landed)return
 const elapsed=a.flightSeconds=(a.flightSeconds??0)+Math.min(dt,(t-swimStart)/1.3)
 const flight=Math.min(dt,elapsed)
 const lift=victimPose.heightFraction||0
 // During the pitch change the dive cannot adjust to a newly rising
 // target. Preserve its last ground intercept. A vertical jump remains
 // over that point and the rear wall limits real horizontal clearance.
 if(!a.sampled&&elapsed>=.10-1e-8){
  a.sampled=true
  a.tracking=lift>0
 }
 if(a.sampled&&!a.tracking&&lift>0&&elapsed<=.10+swimTuning.escape+.5*dt){
  a.committed=true
 }
 if(!a.committed||(enemy-a.aim)*d<0)a.aim=enemy
 const target=(a.aim-a.origin)*d-contactSpacing
 const reach=a.inRange?1+3*(swimLand+.18)/1.3:fishBearScale*.8534
 const travel=Math.min(reach,Math.max(0,target))
 const speed=7.6*THREE.MathUtils.smoothstep(elapsed,0,.09)
 const step=Math.min(speed*flight,Math.max(0,travel-(x-a.origin)*d))
 x=limitGround(x+d*step,d)
}
function swimStrike(a){
 if(a.t<.4||a.landed||!active||duel?.roundWinner!=null)return
 const landing=a.t>=swimLand
 if(landing)a.landed=true
 else if(a.airHit||a.t>=.49)return
 const body=posedBodyBounds(actors[6]),target=posedBodyBounds(actors[opponentId()])
 const edge=a.dir>0?target.min.x:target.max.x
 const separation=a.dir>0?edge-body.max.x:body.min.x-edge
 if(separation>.04||body.min.x>target.max.x+.08||target.min.x>body.max.x+.08||
    target.min.y>body.max.y||target.max.y<body.min.y)return
 if(!landing)a.airHit=true
 fishBearHit(2,{x:edge,y:(Math.max(body.min.y,target.min.y)+Math.min(body.max.y,target.max.y))/2},false,+landing)
}
function tickFishBear(a,dt){
 const k=a.k,t=a.t,before=t-dt;
 if(!a.skill){
  const basic=basics[6][k];
  Object.assign(a.pose,{clip:basic.clip,time:t});
  if(before<basic.hit&&t>=basic.hit&&closeGap()<.18)a.damage();
  return t>=basic.duration;
 }
 const clips=['BubbleShot','PawTailSpin','SwimDive','TailSpringKick'];
 const durations=[1.6,.8,68/65,64/50];
 Object.assign(a.pose,{clip:clips[k],time:t});
 if(k===0){
  if(before<24/50&&t>=24/50)missiles.push({castSource:action,bubble:true,x:x+a.dir*.18681545*fishBearScale,
   y:arenaGridHeight*arenaLines.middle,dir:a.dir,life:52/50});
  return t>=durations[k];
 }
 if(k===2)return t>=durations[k];
 const ease=(start,end)=>THREE.MathUtils.smoothstep(t,start,end);
 if(k===3&&a.tailPush){
  const push=a.tailPush;
  const progress=ease(push.start,push.end);
  enemy=THREE.MathUtils.clamp(enemy+a.dir*push.distance*(progress-push.progress),-8,8);
  push.progress=progress;
  if(progress===1)a.tailPush=null;
 }
 const offset=k===1?.4267*(ease(4/50,12/50)+ease(12/50,23/50)):
  (.66*ease(.24,.48)+.6201*ease(.48,.96))-.055*ease(0,7/50)*(1-ease(11/50,15/50));
 x=limitGround(a.origin+a.dir*offset*fishBearScale,a.dir);
 const contacts=k===1?[[12/50,.912,false],[23/50,1.502,true]]:
  [[24/50,.96,false],[37/50,1.46,false],[45/50,1.55,true]];
 for(const [index,[time,reach,low]] of contacts.entries()){
  if(!active||before>=time||t<time)continue;
  const box=posedBodyBounds(actors[opponentId()]);
  const edge=a.dir>0?box.min.x:box.max.x;
  const distance=(edge-a.origin)*a.dir;
  if(distance<-.08||distance>reach*fishBearScale)continue;
  if(k===1 ? (index===0 ? fullPress(victimPose)||receiverAbove('middle')||box.max.y<arenaGridHeight*.40 : receiverAbove('low')) :
     low?receiverAbove('low'):fullPress(victimPose)){
   if(k!==3)showDodge();
   continue;
  }
  const line=arenaGridHeight*arenaLines[low?'low':'middle'];
  fishBearHit(k,{x:edge,y:THREE.MathUtils.clamp(line,box.min.y,box.max.y)},k===3&&index>0,index);
  if(k===3&&active){
   const next=contacts[index+1];
   const distanceToNext=next?Math.max(0,next[1]*fishBearScale-distance-.04):Infinity;
   const pushDistance=Math.min(distanceToNext,(index===0?.34:.22)*fishBearScale);
   a.tailPush={start:t,end:t+.10,distance:pushDistance,progress:0};
  }
 }
 return t>=durations[k];
}

// Render pass only. The mixer and contact solver retain their original pose.
function prepareFishFlow(v){
 const bones={},saved=[];
 v.pose.traverse(n=>{
  if(!n.isBone)return;
  bones[n.name]=n;
  saved.push({n,p:n.position.clone(),q:n.quaternion.clone(),s:n.scale.clone()});
 });
 const channel=(clip,key)=>THREE.AnimationClip.findByName(v.clips,clip)
   .tracks.find(track=>track.name===key).createInterpolant();
 v.fishFlow={bones,saved,active:false,ankle:new THREE.Vector3(),rotation:new THREE.Quaternion(),
  tail:channel('TailSlap','Tail.quaternion'),
  fin:channel('TailSlap','TailFin.quaternion'),
  arm:channel('PawStrike','NearArm.quaternion'),
  paw:channel('PawStrike','NearPaw.quaternion'),
  belly:channel('BellyShove','Belly.position'),
  volume:channel('BellyShove','Belly.scale')};
}
function fishPulse(t,start,peak,end){
 return THREE.MathUtils.smoothstep(t,start,peak)*(1-THREE.MathUtils.smoothstep(t,peak,end));
}
// Unit speed at entry, zero at release. Distal joints follow a little later.
function fishReturn(t,start,end,lag){
 const u=THREE.MathUtils.clamp((t-start)/(end-start),0,1);
 return start+(end-start)*(u+u*u*(1-u)*(1-lag*(1-u)));
}
// Articulate the knee in the hip frame. Inverse rotation on the shin
// and the compensated ankle keep the original planted foot transform.
function fishBrace(s,hip,shin,foot,angle){
 if(!angle)return;
 const ankle=foot.getWorldPosition(s.ankle);
 const rotation=foot.getWorldQuaternion(s.rotation);
 hip.rotateZ(angle);
 shin.rotateZ(-2*angle);
 foot.position.copy(shin.worldToLocal(ankle));
 shin.getWorldQuaternion(foot.quaternion);
 foot.quaternion.invert().multiply(rotation);
}
function drawFishFlow(a){
 const v=actors[6],s=v.fishFlow;
 if(!a?.pose||a.resting||!v.root.visible||v.name!==a.pose.clip||hitStates[6]?.pose)return;
 const t=a.pose.time,k=a.k+(a.skill?4:0),b=s.bones,P=fishPulse;
 if(!Number.isFinite(t)||(k===4&&t>=1.14))return;
 for(const {n,p,q,s:scale} of s.saved){
  p.copy(n.position);q.copy(n.quaternion);scale.copy(n.scale);
 }
 s.active=true;
 switch(k){
 case 0:{
  // Follow the existing body wind-up, keep the full one-frame fin squash.
  const wind=P(t,0,.105,.208);
  b.Tail.rotateY(.09*wind);b.TailFin.rotateY(.14*P(t,.03,.13,.215));
  if(t>.255){
   b.Tail.quaternion.fromArray(s.tail.evaluate(fishReturn(t,.255,.44,.8)));
   b.TailFin.quaternion.fromArray(s.fin.evaluate(fishReturn(t,.255,.44,2.4)));
  }
  b.Dorsal.rotateZ(-.13*P(t,.255,.324,.44));
  break;
 }
 case 1:{
  const load=P(t,0,.065,.138),catchWeight=P(t,.175,.217,.32);
  b.Head.rotateZ(.055*load+.066*catchWeight);
  b.Belly.position.x+=-.013*load+.024*P(t,.115,.194,.32);
  b.Belly.scale.y*=1-.044*catchWeight;
  fishBrace(s,b.NearHip,b.NearShin,b.NearFoot,.115*(load+catchWeight));
  fishBrace(s,b.FarHip,b.FarShin,b.FarFoot,.09*(load+catchWeight));
  break;
 }
 case 2:{
  const load=P(t,0,.067,.152);
  b.NearPaw.rotateZ(-.135*load);
  b.FarArm.rotateZ(.18*load-.15*P(t,.085,.179,.34));
  b.Head.rotateY(-.08*P(t,.05,.17,.34));
  if(t>.195){
   b.NearArm.quaternion.fromArray(s.arm.evaluate(fishReturn(t,.195,.34,.65)));
   b.NearPaw.quaternion.fromArray(s.paw.evaluate(fishReturn(t,.195,.34,2)));
  }
  break;
 }
 case 3:{
  const compress=P(t,0,.077,.175),push=P(t,.085,.185,.365);
  b.Belly.scale.y*=1+.045*compress;
  if(t>.215){
   const u=fishReturn(t,.215,.40,1.65);
   b.Belly.position.fromArray(s.belly.evaluate(u));
   b.Belly.scale.fromArray(s.volume.evaluate(u));
  }
  b.Head.rotateZ(-.105*compress+.094*push);
  b.Tail.rotateZ(.135*compress-.16*P(t,.105,.22,.38));
  b.TailFin.rotateZ(-.15*P(t,.14,.255,.40));
  fishBrace(s,b.NearHip,b.NearShin,b.NearFoot,.14*compress+.08*push);
  fishBrace(s,b.FarHip,b.FarShin,b.FarFoot,.11*compress+.07*push);
  break;
 }
 case 4:{
  const gather=P(t,.065,.26,.45),breath=P(t,.525,.645,.89);
  b.Belly.scale.z*=1+.057*gather;
  b.Belly.position.y-=.012*P(t,.52,.70,.97);
  b.Jaw.rotateZ(-.069*P(t,.29,.407,.47)-.051*breath);
  b.NearGill.rotateY(-.13*breath);b.FarGill.rotateY(.13*breath);
  b.Head.rotateZ(.08*P(t,.52,.615,.805));
  b.Body.rotateZ(-.032*P(t,.56,.675,.79));
  b.Dorsal.rotateZ(.16*P(t,.59,.78,1.02));
  b.Tail.rotateY(-.15*P(t,.56,.755,1.045));
  b.TailFin.rotateY(-.21*P(t,.66,.85,1.14));
  break;
 }
 case 5:{
  // Carry the paw's momentum across the zero of both translation slopes.
  const pass=P(t,.17,.30,.445);
  // Carry the shoulders down towards a shorter opponent. Rotate in the
  // armature frame so the turn does not invert the direction of the sweep.
  const short=THREE.MathUtils.clamp((1.45-fighterHeight[id===6?opponentId():id])/.48,0,1);
  const reach=P(t,.12,.25,.365)*short,sweep=P(t,.32,.475,.62);
  b.Body.position.y-=.088*reach;
  b.Body.quaternion.premultiply(s.rotation.setFromAxisAngle(s.ankle.set(0,0,1),-.27*reach-.17*sweep));
  b.Tail.quaternion.premultiply(s.rotation.setFromAxisAngle(s.ankle.set(0,0,1)
    .applyQuaternion(s.rotation.copy(b.Body.quaternion).invert()),-.57*sweep));
  b.Head.rotateY(-.095*pass);
  b.FarArm.rotateZ(.23*pass);
  b.NearPaw.rotateZ(-.13*P(t,.28,.37,.45));
  b.TailFin.position.multiplyScalar(1+.085*sweep);
  b.Tail.rotateY(-.09*P(t,.20,.305,.435));
  b.TailFin.rotateY(-.15*P(t,.245,.35,.45)+.11*P(t,.50,.61,.785));
  b.Dorsal.rotateZ(.12*P(t,.485,.585,.76));
  b.Belly.position.y-=.017*P(t,.53,.645,.8);
  break;
 }
 case 6:{
  // Preserve the clip's swimming frequency. Continue only the last stroke.
  const land=42/65,swim=P(t,.17,.395,land);
  b.Body.position.y-=.073*P(t,.29,.42,.55);
  b.Head.rotateZ(.076*swim-.062*P(t,land,.739,.90));
  b.Belly.position.y-=.018*P(t,.24,.46,.63);
  b.Dorsal.rotateZ(-.105*swim+.145*P(t,.58,.725,.935));
  b.Tail.rotateY(-.145*P(t,.665,.733,.855));
  b.TailFin.rotateY(-.235*P(t,.69,.78,.92));
  b.Belly.scale.y*=1+.042*P(t,.71,.82,.98);
  break;
 }
 case 7:{
  const load=P(t,.015,.085,.14),release=P(t,.225,.32,.455);
  b.Body.position.x+=.073*P(t,.60,.74,.83)+.133*P(t,.815,.91,1.04);
  // Keep the low last kick extended through the contact tick at 30 Hz.
  const lowKick=P(t,.83,.904,1.005);
  b.FarHip.quaternion.premultiply(s.rotation.setFromAxisAngle(s.ankle.set(0,0,1)
    .applyQuaternion(s.rotation.copy(b.Body.quaternion).invert()),.85*lowKick));
  b.Tail.rotateZ(-.082*load+.105*release);
  b.TailFin.rotateZ(-.12*load+.16*P(t,.255,.355,.47));
  const beat=P(t,.34,.48,.635)-P(t,.635,.74,.825)+P(t,.825,.90,1.02);
  b.NearArm.rotateZ(-.135*beat);b.FarArm.rotateZ(.135*beat);
  b.Head.rotateZ(.047*beat);b.Dorsal.rotateZ(-.11*beat);
  b.Belly.position.x-=.012*beat;
  // The straight striking leg is untouched. Fold the opposite knee.
  b.FarShin.rotateZ(-.135*P(t,.39,.49,.616));
  b.NearShin.rotateZ(-.13*P(t,.647,.74,.815)-.09*P(t,.83,.90,.96));
  const land=P(t,.97,1.056,1.24);
  b.Belly.scale.y*=1-.072*land;
  b.Belly.scale.z*=1+.045*land;
  b.Head.rotateZ(-.078*P(t,.985,1.075,1.25));
  b.TailFin.rotateZ(.16*P(t,1.01,1.13,1.28));
  break;
 }
 }
}
function restoreFishFlow(){
 const v=actors[6],s=v.fishFlow;
 if(!s.active)return;
 for(const {n,p,q,s:scale} of s.saved){
  n.position.copy(p);n.quaternion.copy(q);n.scale.copy(scale);
 }
 v.root.updateMatrixWorld(true);
 s.active=false;
}
