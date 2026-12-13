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
function fishBearHit(k,point,followUp=false){
 const hit=skillHits[6][k];
 bursts.push({...point,receiver:opponentId(),spark:true,age:0});

 damage(hit.hp,followUp?null:hit.reaction,!followUp,k);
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
 const ease=(start,end)=>THREE.MathUtils.smoothstep(t,start,end);
 if(k===3&&a.tailPush){
  const push=a.tailPush;
  const progress=ease(push.start,push.end);
  enemy=THREE.MathUtils.clamp(enemy+a.dir*push.distance*(progress-push.progress),-8,8);
  push.progress=progress;
  if(progress===1)a.tailPush=null;
 }
 const offset=k===1?.4267*(ease(4/50,12/50)+ease(12/50,23/50)):
  k===2?.8534*ease(11/65,42/65):1.2801*ease(12/50,48/50)-.055*ease(0,7/50)*(1-ease(11/50,15/50));
 x=limitGround(a.origin+a.dir*offset*fishBearScale,a.dir);
 const contacts=k===1?[[12/50,.912,false],[23/50,1.502,false]]:
  k===2?[[26/65,1.0,false],[42/65,1.38,true]]:
  [[24/50,.96,false],[37/50,1.46,false],[45/50,1.55,true]];
 for(const [index,[time,reach,low]] of contacts.entries()){
  if(!active||before>=time||t<time)continue;
  const box=posedBodyBounds(actors[opponentId()]);
  const edge=a.dir>0?box.min.x:box.max.x;
  const distance=(edge-a.origin)*a.dir;
  if(distance<-.08||distance>reach*fishBearScale)continue;
  if(low?receiverAbove('low'):fullPress(victimPose)){
   if(k!==3)showDodge();
   continue;
  }
  const line=arenaGridHeight*arenaLines[low?'low':'middle'];
  fishBearHit(k,{x:edge,y:THREE.MathUtils.clamp(line,box.min.y,box.max.y)},k===3&&index>0);
  if(k===3&&active){
   const next=contacts[index+1];
   const distanceToNext=next?Math.max(0,next[1]*fishBearScale-distance-.04):Infinity;
   const pushDistance=Math.min(distanceToNext,(index===0?.34:.22)*fishBearScale);
   a.tailPush={start:t,end:t+.10,distance:pushDistance,progress:0};
  }
 }
 return t>=durations[k];
}
