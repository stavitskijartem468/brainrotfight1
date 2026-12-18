const patapimScale=fishBearHeight/.96318;
const patapimLength=.61213*patapimScale;
const patapimSkills=['Тройной топот','Лиственные хлысты','Удар с лианы','Корневые путы'];
basics.push([
 {name:'Тычок веткой',clip:'BranchJab',hit:7/50,duration:16/50,level:.58},
 {name:'Удар снизу',clip:'RootUppercut',hit:9/50,duration:19/50,level:.85},
 {name:'Низкая подсечка',clip:'LowSweep',hit:10/50,duration:20/50,level:.20},
 {name:'Толчок стопой',clip:'SolePush',hit:11/50,duration:22/50,level:.31}
]);
function patapimHit(k,x,y,followUp=false,contactId=0){
 const point={x,y};
 const hit=skillHits[7][k];
 bursts.push({...point,receiver:opponentId(),spark:true,age:0});

 if(rebalance&&k===2)return registerImpact(action,k,hit.hp,hit.reaction);
 damage(hit.hp,followUp?null:hit.reaction,!followUp,k);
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
   if(active&&crossed(frame)&&overlaps(at(left),at(right))&&!receiverAbove('low')){
    patapimHit(k,point(at((left+right)/2)),low,index>0);
   }
  });
 }
 if(k===2){
  const smooth=THREE.MathUtils.smoothstep;
  if(!a.vinePass){
   x=limitGround(at(1.92696*smooth(t,12/50,48/50)),a.dir);
   if(!a.hit&&t>=23/50&&before<44/50&&overlaps(x,x+a.dir*patapimScale*.8)){
    if(down){
     showDodge();
     const landing=THREE.MathUtils.clamp(enemy+a.dir*contactSpacing,-8,8);
     a.vinePass={start:x,landing,time:t};
    }else if(box.min.y<=high&&box.max.y>=middle){
     a.hit=true;
     patapimHit(k,point(x+a.dir*.6),Math.max(box.min.y,middle));
    }
   }
  }
  if(a.vinePass){
   const {start,landing,time}=a.vinePass;
   const flight=smooth(t,time,55/50);
   x=THREE.MathUtils.lerp(start,landing,flight);
   a.pose.foregroundOffset=.85*smooth(flight,0,.25)*(1-smooth(flight,.75,1));
  }
 }
 if(k===3&&t>=14/50){
  a.rootTarget??={x:enemy};
  const radius=.225*patapimScale;
  if(crossed(26)&&overlaps(a.rootTarget.x-radius,a.rootTarget.x+radius)){
   if(victimPose.airborne||receiverAbove('low'))showDodge();
   else{
    a.hit=true;patapimHit(k,point(a.rootTarget.x),low);
   }
  }
 }
 return t>=[76,44,62,62][k]/50;
}
function poseVineWhip(a){
 if(a.hit)return;
 const actor=actors[7],receiver=opponentId();
 const hands=['NearHand','FarHand'].map(name=>actor.root.getObjectByName(name).getWorldPosition(new THREE.Vector3()));
 const reach=Math.max(...hands.map(hand=>(hand.x-a.origin)*a.dir));
 const previous=a.whipReach??0;
 a.whipReach=reach;
 if(a.t<.30||a.t>.54||reach<=previous)return;
 const box=posedBodyBounds(actors[receiver]);
 const edge=a.dir>0?box.min.x:box.max.x;
 if((edge-a.origin)*a.dir>reach+.08||((a.dir>0?box.max.x:box.min.x)-a.origin)*a.dir<0)return;
 const line=arenaGridHeight*arenaLines[victimPose.airborne&&box.min.y>arenaGridHeight*arenaLines.middle?'high':'middle'];
 if(box.min.y>line||box.max.y<line){showDodge();return;}
 a.hit=true;
 const apply=()=>applyWhipContact(a,receiver,edge,line);
 if(!combatHits.capture(1,0,skillHits[7][1].hp,apply))apply();
}
function applyWhipContact(a,receiver,edge,line){
 patapimHit(1,edge,line);
 const reaction=hitStates[receiver];
 if(!reaction)return;
 const update=reaction.update;
 let elapsed=0;
 reaction.pushThroughPose=true;
 reaction.update=dt=>{
  const pose=update(dt);
  const previousTime=elapsed;
  elapsed=Math.min(.14,elapsed+dt);
  const push=1-(1-elapsed/.14)**2;
  const previousPush=1-(1-previousTime/.14)**2;
  return {...pose,dx:a.dir*fighterHeight[receiver]*.38*(push-previousPush)};
 };
}
