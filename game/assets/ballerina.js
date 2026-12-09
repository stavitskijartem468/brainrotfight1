// Heights in the first rendered idle pose at unit scale.
const ballerinaScale=1.10*batterScale*1.09431/1.194989;
const ballerinaLength=(.262966+.151507)*ballerinaScale;
const ballerinaBasics = [
 {name:'Пируэт',clip:'Pirouette',joint:'Shin',hit:2/24,level:.43,reach:.25},
 {name:'Гран жете',clip:'GrandJete',joint:'Pointe',hit:9/24,level:.68,reach:.56},
 {name:'Фуэте',clip:'Fouette',joint:'Shin',hit:12/24,level:.43,reach:.29},
 {name:'Реверанс',clip:'Reverence',joint:'Cup',hit:11/24,level:.70,reach:.25}
].map(move=>({...move,duration:.60,damage:3}));
basics.push(ballerinaBasics);
const ballerinaSpecials=[
 {name:'Три гран жете',clip:'TripleJete',duration:1.80,beats:[.315,.915,1.515],damage:3},
 {name:'Прыжок с ударом чашкой',clip:'CupSideLeap',duration:.756,beats:[9/24],damage:10},
 {name:'Танец бабочек',clip:'ButterflySwarm',duration:.70,beats:[.32],damage:3},
 {name:'Пять оборотов с ударом прямой ногой',clip:'FiveTurnKick',duration:1.60,beats:[.354,.614,.874,1.134,1.394],damage:3}
];
function tickBallerinaSpecial(a,dt){
 const move=ballerinaSpecials[a.k], t=a.t, p=a.pose;
 p.clip=move.clip;p.time=t;
 if(a.k===0){
  const step=Math.min(2,Math.floor(t/.60)),phase=t-step*.60;
  if(a.step!==step){a.step=step;a.startX=x;a.dir=Math.sign(enemy-x)||a.dir;}
  x=THREE.MathUtils.clamp(a.startX+a.dir*fighterHeight[4]*THREE.MathUtils.smoothstep(phase,.13,.50),-8,8);
  if(phase>=.50){
   const side=Math.sign(x-enemy)||a.dir;
   if(Math.abs(x-enemy)<contactSpacing)x=THREE.MathUtils.clamp(enemy+side*contactSpacing,-8,8);
   p.facing=Math.sign(enemy-x)||-a.dir;
  }else p.facing=a.dir;
 }else if(a.k===1||a.k===3){
  x=limitGround(a.origin+a.dir*.4*THREE.MathUtils.smoothstep(t,0,.32),a.dir);
 }
 if(move.beats.some(hit=>t-dt<hit&&t>=hit)){
  if(a.k===2)missiles.push({butterfly:true,x:x+a.dir*.3336*ballerinaScale,y:.7735*ballerinaScale,dir:a.dir,age:0,life:.95});
  else a.pending=true;
 }
 return t>=move.duration;
}
function strikeBallerina(a){
 if(!a.pending)return;
 a.pending=false;
 if(a.k===3?receiverAbove('middle'):receiverBelow((a.k===1?.88:.76)*fighterHeight[opponentId()]))return;
 const v=actors[4],box=posedBodyBounds(actors[opponentId()]);
 const joints=a.k===1?['Cup']:['LPointe','RPointe'];
 for(const name of joints){
  const tip=v.root.getObjectByName(name).getWorldPosition(new THREE.Vector3());
  const point=box.clampPoint(tip,new THREE.Vector3());
  if(Math.abs(point.x-tip.x)>(a.k===1?.22:.16))continue;
  a.mark={x:point.x,y:point.y,z:point.z};a.hit=false;a.damage();break;
 }
}
// Align the animated striking joint with the marked surface of the receiver.
function poseBallerinaContact(a){
 const move=(a.skill?ballerinaSpecials:ballerinaBasics)[a.k];
 if(a.skill){strikeBallerina(a);return;}
 const hit=move.hit;
 const target=actors[opponentId()],actor=actors[4],dir=a.dir;
 if(a.inReach===undefined)a.inReach=Math.abs(enemy-a.origin)<=contactSpacing+move.reach+.08;
 if(!a.inReach)return;
 const box=posedBodyBounds(target);
 const fraction=a.skill?[.43,.68,.43,.70][a.k]:move.level;
 const joint=move.joint;
 const points=(joint==='Cup'?['Cup']:['L'+joint,'R'+joint]).map(name=>{
  const bone=actor.root.getObjectByName(name);
  return bone.localToWorld(new THREE.Vector3(0,joint==='Cup'?.12:0,joint==='Cup'?.13:joint==='Pointe'?.04:0));
 });
 const tip=points.reduce((best,p)=>p.x*dir>best.x*dir?p:best);
 const desiredY=box.min.y+fraction*(box.max.y-box.min.y);
 const aim={x:dir>0?box.min.x:box.max.x,y:opponentId()===2?desiredY:THREE.MathUtils.clamp(Math.max(desiredY,tip.y),box.min.y,box.max.y),z:.06};
 const anchor=a.markAnchor??attachSpark(aim);
 if(!anchor)return;
 if(a.t>=hit-1e-6)a.markAnchor=anchor;
 const mark=surfacePoint(target,anchor.mesh,anchor.index);
 const blend=THREE.MathUtils.smoothstep(a.t,0,hit)*(1-THREE.MathUtils.smoothstep(a.t,hit+.035,move.duration));
 const dx=THREE.MathUtils.clamp(mark.x-tip.x,-.75,.75)*blend;
 const dy=THREE.MathUtils.clamp(mark.y-tip.y,-.35,.45)*blend;
 const oldX=actor.root.position.x;
 actor.root.position.x=THREE.MathUtils.clamp(oldX+dx,-8,8);
 actor.root.position.y=Math.max(0,actor.root.position.y+dy);
 const body=posedBodyBounds(actor);
 const gap=Math.max(0,body.min.x-box.max.x,box.min.x-body.max.x);
 const closeToMark=Math.hypot(tip.x+actor.root.position.x-oldX-mark.x,tip.y+actor.root.position.y-mark.y)<.13;
 const reached=opponentId()===2?closeToMark:gap<=move.reach&&body.min.y<=mark.y&&body.max.y>=mark.y;
 if(!a.hit&&a.t>=hit-1e-6&&a.t<=hit+.065&&reached){
  a.mark={x:mark.x,y:mark.y,z:mark.z,anchor};a.damage();
 }
}
