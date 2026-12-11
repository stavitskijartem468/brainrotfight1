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
 impactCamera(5,k,point);
 damage(hit.hp,hit.reaction);
 if(k===1&&active)beginReaction(opponentId(),'throw');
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
  missiles.push({thorn:true,x:x+a.dir*.516263*elephantScale,y:arenaGridHeight*arenaLines.middle,dir:a.dir,life:1.2});
 }
 if(k===1||k===2){
  const clamp=u=>Math.max(0,Math.min(1,u));
  const skid=clamp((t-.46)/.76),fall=clamp((t-.12)/.34);
  const travel=k===1?.5*fall+skid*(2-skid):fall*fall*(3-2*fall);
  x=limitGround(a.origin+a.dir*elephantLength*travel,a.dir);
  const window=k===1?t>=.46&&before<1.22:t>=.12&&before<.46;
  if(window&&!a.hit&&closeGap()<.24){
   if(k===1&&receiverAbove('middle')){showDodge();return false;}
   a.hit=true;elephantHit(k,{x:enemy-a.dir*contactSpacing*.45,y:arenaGridHeight*(k===1?arenaLines.low:arenaLines.middle)});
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
