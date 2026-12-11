const patapimScale=fishBearHeight/.96318;
const patapimLength=.61213*patapimScale;
const patapimSkills=['Тройной топот','Лиственные хлысты','Удар с лианы','Корневые путы'];
basics.push([
 {name:'Тычок веткой',clip:'BranchJab',hit:7/50,duration:16/50,level:.58},
 {name:'Удар снизу',clip:'RootUppercut',hit:9/50,duration:19/50,level:.85},
 {name:'Низкая подсечка',clip:'LowSweep',hit:10/50,duration:20/50,level:.20},
 {name:'Толчок стопой',clip:'SolePush',hit:11/50,duration:22/50,level:.31}
]);
function patapimHit(k,x,y){
 const point={x,y};
 const hit=skillHits[7][k];
 bursts.push({...point,receiver:opponentId(),spark:true,age:0});
 impactCamera(7,k,point);
 damage(hit.hp,hit.reaction);
}
function tickPatapim(a,dt){
 const k=a.k,t=a.t,before=t-dt;
 const crossed=frame=>before<frame/50&&t>=frame/50;
 if(!a.skill){
  const basic=basics[7][k];
  Object.assign(a.pose,{clip:basic.clip,time:t});
  if(crossed(basic.hit*50)&&closeGap()<.18)a.damage();
  return t>=basic.duration;
 }
 const clips=['RootStomp','VineWhip','VineSwing','RootBind'];
 Object.assign(a.pose,{clip:clips[k],time:t});
 const low=arenaGridHeight*arenaLines.low,middle=arenaGridHeight*arenaLines.middle;
 const high=arenaGridHeight*arenaLines.high;
 const box=posedBodyBounds(actors[opponentId()]);
 const overlaps=(left,right)=>box.min.x<=Math.max(left,right)&&box.max.x>=Math.min(left,right);
 const point=position=>THREE.MathUtils.clamp(position,box.min.x,box.max.x);
 const at=distance=>a.origin+a.dir*distance*patapimScale;
 const down=victimPose.clip==='GroundPress'&&victimPose.time>=.16;
 if(k===0){
  [24,41,58].forEach((frame,index)=>{
   const left=.54+.465249*index,right=left+.465249;
   if(active&&crossed(frame)&&overlaps(at(left),at(right))){if(receiverAbove('low'))showDodge();else patapimHit(k,point(at((left+right)/2)),low);}
  });
 }
 if(k===1&&!a.hit&&t>=22/50&&before<25/50&&overlaps(at(0),at(2.08))){
  const line=victimPose.airborne&&box.min.y>middle?high:middle;
  if(box.min.y>line||box.max.y<line)showDodge();
  if(box.min.y<=line&&box.max.y>=line){
   a.hit=true;patapimHit(k,point(x+a.dir*patapimLength),line);
  }
 }
 if(k===2){
  x=limitGround(at(1.92696*THREE.MathUtils.smoothstep(t,12/50,48/50)),a.dir);
  if(!a.hit&&t>=23/50&&before<44/50&&down&&overlaps(x,x+a.dir*patapimScale*.8))showDodge();
  if(!a.hit&&t>=23/50&&before<44/50&&!down&&overlaps(x,x+a.dir*patapimScale*.8)&&box.min.y<=high&&box.max.y>=middle){
   a.hit=true;patapimHit(k,point(x+a.dir*.6),Math.max(box.min.y,middle));
  }
 }
 if(k===3&&t>=14/50){
  a.rootTarget??={x:enemy};
  const radius=.225*patapimScale;
  if(!a.hit&&before<47/50&&victimPose.airborne&&overlaps(a.rootTarget.x-radius,a.rootTarget.x+radius))showDodge();
  if(!a.hit&&before<47/50&&!victimPose.airborne&&!receiverAbove('low')&&overlaps(a.rootTarget.x-radius,a.rootTarget.x+radius)){
   a.hit=true;patapimHit(k,point(a.rootTarget.x),low);
  }
 }
 return t>=[76,44,62,62][k]/50;
}
