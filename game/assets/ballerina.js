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
 {name:'Три гран жете',clip:'TripleJete',duration:1.64,beats:[.315,.835,1.355],damage:3},
 {name:'Прыжок с ударом чашкой',clip:'CupSideLeap',duration:.756,beats:[9/24],damage:10},
 {name:'Танец бабочек',clip:'ButterflySwarm',duration:.70,beats:[.32],damage:3},
 {name:'Пять оборотов с ударом прямой ногой',clip:'FiveTurnKick',duration:1.60,beats:[.354,.614,.874,1.134,1.394],damage:3}
];
function tickBallerinaSpecial(a,dt){
 const move=ballerinaSpecials[a.k], t=a.t, p=a.pose;
 p.clip=move.clip;p.time=t;
 if(a.k===0){
  const step=Math.min(2,Math.floor(t/.52)),phase=t-step*.52;
  const clipPhase=step<2&&phase>.50?.50+(phase-.50)*5:phase;
  p.time=step*.60+clipPhase;
  if(a.step!==step){a.step=step;a.startX=x;a.dir=Math.sign(enemy-x)||a.dir;}
  x=THREE.MathUtils.clamp(a.startX+a.dir*fighterHeight[4]*THREE.MathUtils.smoothstep(phase,.13,.50),-8,8);
  if(phase>=.50){
   const side=Math.sign(x-enemy)||a.dir;
   if(Math.abs(x-enemy)<contactSpacing)x=THREE.MathUtils.clamp(enemy+side*contactSpacing,-8,8);
   p.facing=Math.sign(enemy-x)||-a.dir;
  }else p.facing=a.dir;
 }else if(a.k===1){
  x=limitGround(a.origin+a.dir*.4*THREE.MathUtils.smoothstep(t,0,.32),a.dir);
 }else if(a.k===3){
  const turnDuration=move.beats[1]-move.beats[0];
  const firstTakeoff=move.beats[0]-.17;
  const turnTime=t-firstTakeoff;
  if(turnTime>=0&&turnTime<move.beats.length*turnDuration){
   const phase=(turnTime%turnDuration)/turnDuration;
   const lift=Math.sin(Math.PI*phase);
   p.height=.075*fighterHeight[4]*lift;
   a.dir=Math.sign(enemy-x)||a.dir;
   const advance=Math.min(closeGap(),3.4*lift*dt);
   x=limitGround(x+a.dir*advance,a.dir);
  }else p.height=0;
 }
 const beat=move.beats.findIndex(hit=>t-dt<hit&&t>=hit);
 if(beat>=0){
  if(a.k===2)missiles.push({castSource:action,butterfly:true,x:x+a.dir*.3336*ballerinaScale,y:.7735*ballerinaScale,dir:a.dir,age:0,life:.95});
  else a.pending=beat;
 }
 return t>=move.duration;
}
function strikeBallerina(a){
 if(a.pending===undefined)return;
 const followUp=a.k===3&&a.pending>0;
 a.pending=undefined;

 const v=actors[4],box=posedBodyBounds(actors[opponentId()]);
 const joints=['LPointe','RPointe'];
 for(const name of joints){
  const tip=v.root.getObjectByName(name).getWorldPosition(new THREE.Vector3());
  const point=box.clampPoint(tip,new THREE.Vector3());
  if(Math.abs(point.x-tip.x)>.16)continue;
  if(a.k===3?receiverAbove('middle'):fullPress(victimPose)){
   if(a.k!==3)showDodge();
   return;
  }
  a.mark={x:point.x,y:point.y,z:point.z};a.hit=false;a.damage(followUp);break;
 }
}
function poseCupSideLeap(a){
 const actor=actors[4],receiver=actors[opponentId()];
 const target=posedBodyBounds(receiver);
 const cup=actor.root.getObjectByName('Cup');
 const tip=cup.localToWorld(new THREE.Vector3(0,.12,.13));
 const hit=ballerinaSpecials[1].beats[0];
 const blend=THREE.MathUtils.smoothstep(a.t,.09,hit)*
  (1-THREE.MathUtils.smoothstep(a.t,hit+.04,.68));
 const edge=a.dir>0?target.min.x:target.max.x;
 const gap=(edge-tip.x)*a.dir;
 const reach=.55;
 const aimX=edge+a.dir*.12*(target.max.x-target.min.x);
 const aimY=THREE.MathUtils.lerp(target.min.y,target.max.y,.74);
 const depth=Math.max(0,target.max.z-posedBodyBounds(actor).min.z+.05);
 actor.root.position.z+=depth*blend;
 if(gap<=reach&&gap>=-.25){
  actor.root.position.x+=THREE.MathUtils.clamp(aimX-tip.x,-reach,reach)*blend;
  actor.root.position.y+=THREE.MathUtils.clamp(aimY-tip.y,-.35,.35)*blend;
 }
 if(a.pending===undefined)return;
 a.pending=undefined;
 if(gap>reach||gap<-.25)return;
 if(fullPress(victimPose)){showDodge();return;}
 actor.root.updateMatrixWorld(true);
 const contact=cup.localToWorld(new THREE.Vector3(0,.12,.13));
 if(Math.abs(contact.x-aimX)>.18||Math.abs(contact.y-aimY)>.26)return;
 a.mark={x:aimX,y:aimY,z:target.max.z};
 a.damage();
}
// Align the animated striking joint with the marked surface of the receiver.
function poseBallerinaContact(a){
 const move=(a.skill?ballerinaSpecials:ballerinaBasics)[a.k];
 if(a.skill&&a.k===1){poseCupSideLeap(a);return;}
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
