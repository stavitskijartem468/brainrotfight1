const elephantScale=shark.height/.582;
const elephantLength=.930498*elephantScale;
const elephantSpecials=['Бросок колючки','Скользящая подсечка','Падение на бок','Цветение кактуса'];
basics.push([
 {name:'Тычок хоботом',clip:'TrunkJab',duration:.22,level:.58},
 {name:'Подбив бивнями',clip:'TuskLift',duration:.25,level:.72},
 {name:'Подсечка сандалией',clip:'SandalSweep',duration:.24,level:.20},
 {name:'Толчок корпусом',clip:'CactusCheck',duration:.26,level:.58}
]);
function elephantHit(k,point){
 const hit=skillHits[5][k];
 bursts.push({...point,receiver:opponentId(),spark:true,age:0});

 registerImpact(k===0?null:action,k,hit.hp,k===1?null:hit.reaction);
}
function tickElephant(a,dt){
 const k=a.k,t=a.t,before=t-dt;
 if(!a.skill){
  const basic=basics[5][k];
  Object.assign(a.pose,{clip:basic.clip,time:t});
  if(before<basic.duration*.48&&t>=basic.duration*.48&&closeGap()<.18)a.damage();
  return t>=basic.duration;
 }
 const duration=[1.65,1.52,1.78,.94][k];
 Object.assign(a.pose,{clip:['ThornPitch','SandalSlide','SideDrop','CactusBloom'][k],time:t});
 if(k===0&&before<50/60&&t>=50/60){
  missiles.push({castSource:action,thorn:true,x:x+a.dir*.516263*elephantScale,y:arenaGridHeight*arenaLines.middle,dir:a.dir,life:1.2});
 }
 if(k===1)return tickSandalSlide(a,dt);
 if(k===2){
  const clamp=u=>Math.max(0,Math.min(1,u));
  const fall=clamp((t-.12)/.34);
  const travel=fall*fall*(3-2*fall);
  x=limitGround(a.origin+a.dir*elephantLength*travel,a.dir);
  const window=t>=.12&&before<.46;
  if(window&&!a.hit&&closeGap()<.24){
   a.hit=true;elephantHit(k,{x:enemy-a.dir*contactSpacing*.45,y:arenaGridHeight*arenaLines.middle});
  }
 }
 if(k===3){
  if(!a.bloom){a.bloom={x:enemy,dodged:victimPose.airborne};if(a.bloom.dodged)showDodge();}
  if(!a.hit&&before<.34&&t>=.34&&!a.bloom.dodged){
   const box=posedBodyBounds(actors[opponentId()]);
   if(a.bloom.x>=box.min.x&&a.bloom.x<=box.max.x){
    a.hit=true;elephantHit(k,{x:a.bloom.x,y:box.min.y+.22});
   }
  }
 }
 return t>=duration;
}
function tickSandalSlide(action,dt){
 const {dir,origin,t,pose}=action;
 const skid=THREE.MathUtils.clamp((t-.46)/.76,0,1);
 const fall=THREE.MathUtils.clamp((t-.12)/.34,0,1);
 const destination=THREE.MathUtils.clamp(origin+dir*1.5*elephantLength,-8,8);
 const position=origin+dir*elephantLength*(.5*fall+skid*(2-skid));
 if(!action.pairedThrow){
  x=limitGround(position,dir);
  if((position-x)*dir>1e-6){
   const bounds=posedBodyBounds(actors[opponentId()]);
   const middle=(bounds.min.x+bounds.max.x)/2;
   const landing=enemy+dir*contactSpacing;
   if(!action.guarded&&t>=.46&&(destination-middle)*dir>=0&&Math.abs(landing)<=8&&!receiverAbove('middle')){
    startPairedThrow(action);
    elephantHit(1,{x:dir>0?bounds.min.x:bounds.max.x,y:arenaGridHeight*arenaLines.low});
   }else if(t>=.46){
    if(receiverAbove('middle'))showDodge();
    action.slideStop??=t;
    pose.time=1.22+t-action.slideStop;
    return pose.time>=1.52;
   }
  }
 }
 if(action.pairedThrow)return tickPairedThrow(action,0);
 return t>=1.52;
}
