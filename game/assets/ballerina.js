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
 // In a split the defender can lie between the two pointe shoes.
 // Test the horizontal span as well as the end caps.
 let prior;
 for(const name of joints){
  const tip=v.root.getObjectByName(name).getWorldPosition(new THREE.Vector3());
  const point=box.clampPoint(tip,new THREE.Vector3());
  const span=rebalance&&a.k===0&&prior!==undefined&&
   Math.min(prior,tip.x)<=box.max.x&&Math.max(prior,tip.x)>=box.min.x;
  prior=tip.x;
  const radius=rebalance&&a.k===3 ? .27 : .16;
  if(!span&&Math.abs(point.x-tip.x)>radius)continue;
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

// Every joint in this GLB is a sibling under Motion. Rotate distal joints
// around the proximal pivot too, without modifying the mixer's tracks.
function prepareBallet(v){
 const nodes={},saved=[];
 v.pose.traverse(n=>{
  if(!n.isBone&&n.name!=='Motion')return;
  nodes[n.name]=n;
  saved.push({n,p:n.position.clone(),q:n.quaternion.clone()});
 });
 const landing=[];
 const clip=THREE.AnimationClip.findByName(v.clips,'TripleJete');
 for(const track of clip.tracks){
  const [name,field]=track.name.split('.');
  if(name==='Motion'||!nodes[name])continue;
  const target=nodes[name][field],sample=track.createInterpolant();
  const at=t=>target.clone().fromArray(sample.evaluate(t));
  // The two joins skip from the end of one plié into another in 20 ms.
  // Cache the arrival, deepest flexion and next takeoff for each join.
  for(let i=0;i<2;i++){
   const base=i*.60;
   (landing[i]??=[]).push({target,start:at(base+.50),low:at(base+.55),end:at(base+.71)});
  }
 }
 v.ballet={nodes,saved,landing,axis:new THREE.Vector3(1,0,0),q:new THREE.Quaternion(),active:false};
}
function balletArc(n,pivot,q){
 n.position.sub(pivot).applyQuaternion(q).add(pivot);
 n.quaternion.premultiply(q);
}
function balletArm(s,side,lift,elbow,wrist){
 const b=s.nodes,upper=b[side+'UpperArm'],fore=b[side+'Forearm'],hand=b[side+'Hand'];
 const q=s.q.setFromAxisAngle(s.axis,-lift);
 upper.quaternion.premultiply(q);
 balletArc(fore,upper.position,q);
 balletArc(hand,upper.position,q);
 q.setFromAxisAngle(s.axis,-elbow);
 fore.quaternion.premultiply(q);
 balletArc(hand,fore.position,q);
 hand.rotateX(-wrist);
}
function balletLean(s,lean,nod){
 const b=s.nodes,q=s.q.setFromAxisAngle(s.axis,lean);
 b.Torso.quaternion.premultiply(q);
 balletArc(b.Cup,b.Torso.position,q);
 b.Cup.rotateX(nod);
 for(const side of ['L','R']){
  balletArc(b[side+'UpperArm'],b.Torso.position,q);
  balletArc(b[side+'Forearm'],b.Torso.position,q);
  balletArc(b[side+'Hand'],b.Torso.position,q);
 }
}
function balletPulse(t,start,peak,end){
 return THREE.MathUtils.smoothstep(t,start,peak)*(1-THREE.MathUtils.smoothstep(t,peak,end));
}
function drawBallet(a){
 const v=actors[4],s=v.ballet;
 if(!a?.pose||a.resting||hitStates[4]?.pose||!v.root.visible)return;
 const spec=(a.skill?ballerinaSpecials:ballerinaBasics)[a.k];
 if(v.name!==spec.clip)return;
 const t=a.t,b=s.nodes,P=balletPulse,S=THREE.MathUtils.smoothstep;
 for(const {n,p,q} of s.saved){p.copy(n.position);q.copy(n.quaternion);}
 s.active=true;
 switch(a.k+(a.skill?4:0)){
 case 0:{
  const open=P(t,.19,.41,.59),follow=P(t,.24,.46,.60);
  b.Torso.rotateY(-.095*open);
  b.Cup.rotateY(.16*P(t,.14,.29,.45)-.085*follow);
  balletArm(s,'L',.21*open,.13*follow,.16*follow);
  balletArm(s,'R',-.16*follow,-.12*open,-.12*follow);
  break;
 }
 case 1:{
  const split=P(t,.09,.26,.45),land=P(t,.45,.535,.60);
  balletLean(s,-.075*split+.082*land,.045*split-.04*P(t,.49,.56,.60));
  balletArm(s,'L',-.27*split,.14*land,.13*land);
  balletArm(s,'R',.18*split,.11*land,.15*land);
  // Release the trailing hip before the pointe reaches the contact window.
  const q=s.q.setFromAxisAngle(s.axis,.10*P(t,.11,.235,.355));
  b.LThigh.quaternion.premultiply(q);
  balletArc(b.LShin,b.LThigh.position,q);
  balletArc(b.LPointe,b.LThigh.position,q);
  break;
 }
 case 2:{
  const sweep=P(t,.12,.35,.50),recover=P(t,.39,.513,.60);
  b.Torso.rotateY(-.115*sweep);b.Cup.rotateY(-.075*P(t,.15,.39,.53));
  balletArm(s,'L',.24*sweep,-.13*recover,-.17*recover);
  balletArm(s,'R',-.21*sweep,.17*recover,.12*recover);
  const q=s.q.setFromAxisAngle(s.axis,-.11*P(t,.22,.38,.485));
  b.RThigh.quaternion.premultiply(q);
  balletArc(b.RShin,b.RThigh.position,q);
  balletArc(b.RPointe,b.RThigh.position,q);
  b.RPointe.rotateX(.12*P(t,.505,.552,.60));
  break;
 }
 case 3:{
  const bow=P(t,.045,.30,.45),release=P(t,.46,.545,.60);
  balletLean(s,.19*bow,.086*P(t,.10,.34,.45));
  balletArm(s,'L',.17*bow,-.16*release,-.18*release);
  balletArm(s,'R',.14*bow,-.12*release,-.12*P(t,.49,.56,.60));
  break;
 }
 case 4:{
  const i=t<.8?0:1,u=t-i*.52;
  if(u>=.50&&u<=.63){
   const down=u<.55,w=down?S(u,.50,.55):S(u,.55,.63);
   for(const {target,start,low,end} of s.landing[i]){
    target.copy(down?start:low);
    if(target.isQuaternion)target.slerp(down?low:end,w);
    else target.lerp(down?low:end,w);
   }
  }
  const phase=t-Math.min(2,Math.floor(t/.52))*.52;
  const flight=P(phase,.095,.30,.50);
  balletArm(s,'L',.19*flight,.09*flight,.18*flight);
  balletArm(s,'R',-.18*flight,-.07*flight,-.16*flight);
  break;
 }
 case 5:{
  const reach=P(t,.10,.25,.355),settle=P(t,.48,.635,.756);
  balletLean(s,-.062*reach+.07*settle,.05*P(t,.525,.68,.756));
  balletArm(s,'L',.24*reach,-.17*settle,-.14*settle);
  balletArm(s,'R',-.16*reach,.12*settle,.16*settle);
  b.LPointe.rotateX(.105*settle);
  break;
 }
 case 6:{
  // Keep the entire release sample unchanged even at 30 Hz.
  const gather=P(t,.04,.205,.31),open=P(t,.36,.48,.67),trail=P(t,.40,.545,.70);
  balletArm(s,'L',.18*gather+.24*open,-.26*gather+.19*trail,.35*gather-.38*trail);
  balletArm(s,'R',-.14*gather-.18*open,.17*gather-.13*trail,-.25*gather+.31*trail);
  break;
 }
 case 7:{
  // The baked rotation is already constant between 120 and 1420 ms.
  // Round just the two velocity corners. No per-revolution time reset.
  const entry=t<.18,edge=entry?.12:1.42,h=entry?.06:.02;
  const u=t-edge;
  if(Math.abs(u)<h){
   const delta=(h-Math.abs(u))**2/(4*h);
   b.Motion.rotateY((entry?1:-1)*delta*2*Math.PI/.26);
  }
  const turn=2*Math.PI*(t-.184)/.26;
  const weight=S(t,.09,.24)*(1-S(t,1.39,1.56));
  const sway=Math.sin(turn)*weight,lag=Math.sin(turn-.65)*weight;
  const finish=P(t,1.43,1.51,1.60);
  b.Torso.rotateY(.048*sway);
  b.Cup.rotateY(.095*lag);
  balletArm(s,'L',.13*sway+.17*finish,.09*lag,.16*lag);
  balletArm(s,'R',-.13*sway-.15*finish,-.09*lag,-.16*lag);
  break;
 }
 }
}
function restoreBallet(){
 const v=actors[4],s=v.ballet;
 if(!s.active)return;
 for(const {n,p,q} of s.saved){n.position.copy(p);n.quaternion.copy(q);}
 v.root.updateMatrixWorld(true);
 s.active=false;
}
