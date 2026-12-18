const batterScale=1.2;
const batterLength=.48*batterScale;
const batterBasics=[
 {name:'Боковой удар',clip:'BatSide',duration:.22,hit:.10,reach:.17,level:.58},
 {name:'Удар сверху',clip:'BatOverhead',duration:.26,hit:.14,reach:.17,level:.72},
 {name:'Удар головой',clip:'Headbutt',duration:.22,hit:.11,reach:.14,level:.75},
 {name:'Удар ногой',clip:'Kick',duration:.24,hit:.12,reach:.16,level:.25}
];
basics.push(batterBasics);
function shapeBatter(mesh){
 const vertex=new THREE.Vector3(),top=new THREE.Vector3(0,-Infinity,0);
 const points=mesh.geometry.attributes.position,indices=mesh.geometry.index.array;
 let ymax=-Infinity;
 for(const i of indices)ymax=Math.max(ymax,points.getY(i));
 for(const i of indices){
  vertex.fromBufferAttribute(points,i);
  if(vertex.y>ymax-.025 && (top.y===-Infinity||vertex.z>top.z))top.copy(vertex);
 }
 if(mesh.name==='Body'){
  mesh.material=mesh.material.clone();
  const kick={value:0}, ankle={value:0},hip={value:0},stride={value:0},squat={value:0};
  const toes=[];const rig=mesh.geometry.attributes._rigpart;
  for(const i of new Set(indices))if(rig.getZ(i)>.99&&points.getY(i)<.10)toes.push(vertex.fromBufferAttribute(points,i).clone());
  mesh.material.onBeforeCompile=shader=>{
   shader.uniforms.kick=kick;shader.uniforms.ankle=ankle;shader.uniforms.hip=hip;shader.uniforms.stride=stride;shader.uniforms.squat=squat;
   shader.vertexShader='attribute vec3 _rigpart; uniform float kick; uniform float ankle; uniform float hip;uniform float stride;uniform float squat;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float a=-2.7*kick*max(0.,_rigpart.z)+stride*_rigpart.z;vec2 q=position.yz-vec2(.33,-.055);
    transformed.yz=vec2(.33,-.055)+mat2(cos(a),sin(a),-sin(a),cos(a))*q;
    float fold=hip*smoothstep(.22,.37,position.y);
    vec2 torso=transformed.yz-vec2(.31,-.055);
    transformed.yz=vec2(.31,-.055)+mat2(cos(fold),sin(fold),-sin(fold),cos(fold))*torso;
    float lean=ankle*smoothstep(.04,.16,position.y);
    vec2 leg=transformed.yz-vec2(.085,-.055);
    transformed.yz=vec2(.085,-.055)+mat2(cos(lean),sin(lean),-sin(lean),cos(lean))*leg;
    // Rotate the shin forward and the thigh back by the same angle.
    float lower=clamp(position.y-.055,0.,.135);
    float upper=clamp(position.y-.19,0.,.135);
    transformed.y+=(lower+upper)*(cos(squat)-1.);
    transformed.z+=(lower-upper)*sin(squat);`);
  };
  return {mesh,top,kick,ankle,hip,stride,squat,toes};
 }
 if(mesh.name==='Club'){
  mesh.material=mesh.material.clone();mesh.material.depthTest=false;mesh.material.depthWrite=false;mesh.renderOrder=10;
 }
 return {mesh};
}
const vec=(x,y,z)=>new THREE.Vector3(x,y,z);
const handRest=vec(-.084,.378,.015),tipRest=vec(-.22,.025,.225);
function rotatePart(mesh,pivot,rest,point,goal,size=1){
 mesh.quaternion.setFromUnitVectors(rest.clone().sub(pivot).normalize(),goal.clone().sub(point).normalize());
 mesh.scale.setScalar(size);
 mesh.position.copy(point).sub(pivot.clone().multiplyScalar(size).applyQuaternion(mesh.quaternion));
}
function poseLimbs(v,state,wave){
 const body=v.parts.find(part=>part.mesh.name==='Body');
 body.hip.value=state.hip||0;
 body.ankle.value=state.ankle||0;
 body.squat.value=state.squat||0;
 body.stride.value=state.stride||0;
 body.kick.value=state.kick||0;
 const shoulder=vec(-.083,.655,-.055),other=vec(.125,.655,-.049);
 const rest=handRest.clone().sub(shoulder), t=action?.t||0;
 const thrust=state.reach||0;
 const lift=Math.min(1,Math.abs(state.swing||0)*.46+thrust);
 const arm=rest.clone().lerp(vec(.035,.025,.285),lift).normalize().multiplyScalar(rest.length());
 const grip=shoulder.clone().add(arm);
 let direction=tipRest.clone().sub(handRest).normalize();
 direction.applyEuler(new THREE.Euler(state.swing||0,state.sweep||0,0,'YXZ'));
 if(state.sideArc!==undefined){
  const angle=state.sideArc;
  direction.set(-Math.sin(angle)*(action.dir||1),.05,Math.cos(angle)).normalize();
 }
 const vault=state.clip==='JumpOver'?state.vault:null;
 if(vault){
  const palm=v.pose.worldToLocal(vec(enemy-vault.direction*.14,vault.top,.095));
  grip.lerp(palm,vault.plant);
  direction.copy(vec(0,1,0).applyQuaternion(v.pose.getWorldQuaternion(new THREE.Quaternion()).invert()));
 }
 if(state.overhead){
  const {raise,angle}=state.overhead;
  grip.copy(handRest).lerp(shoulder.clone().add(vec(0,.27,.055)),raise);
  direction.set(0,Math.sin(angle),Math.cos(angle));
 }
 if(state.beatAngle!==undefined){
  const length=tipRest.distanceTo(handRest);
  const target=body.top.clone();
  // Place the wrist on the bat-length sphere around the forehead.
  const strikeGrip=target.clone().add(grip.clone().sub(target).normalize().multiplyScalar(length));
  grip.lerp(strikeGrip,thrust);
  direction.copy(target).sub(grip).normalize().lerp(vec(0,0,1),state.beatAngle).normalize();
 }
 for(const {mesh} of v.parts){
  if(mesh.name==='Club'){
   rotatePart(mesh,handRest,tipRest,grip,grip.clone().add(direction),state.growth??1);
   mesh.visible=(state.hide||0)<.95;
  }else if(mesh.name==='BatArm'||mesh.name==='FreeArm'){
   const main=mesh.name==='BatArm',origin=main?shoulder:other;
   const wrist=main?handRest:vec(.121,.395,.013);
   const goal=main?grip:wrist.clone().lerp(grip.clone().addScaledVector(direction,.065),Math.min(1,(state.grasp||0)*11+lift*.28));
   if(vault&&!main)goal.lerp(v.pose.worldToLocal(vec(enemy-vault.direction*.14,vault.top,-.095)),vault.plant);
   rotatePart(mesh,origin,wrist,origin,goal);
   // Rigid upper arm, with a small shoulder slide to keep the palm on the grip.
   if(main||vault)mesh.position.add(goal.clone().sub(wrist.clone().applyQuaternion(mesh.quaternion).add(mesh.position)));
  }
  if(mesh.name!=='Body'&&state.hip){
   const tilt=new THREE.Quaternion().setFromAxisAngle(vec(1,0,0),state.hip), pivot=vec(0,.31,-.055);
   mesh.position.sub(pivot).applyQuaternion(tilt).add(pivot);mesh.quaternion.premultiply(tilt);
  }
  if(mesh.name!=='Body'&&state.squat)mesh.position.y+=.27*(Math.cos(state.squat)-1);
  if(mesh.name!=='Body'&&state.ankle){
   const tilt=new THREE.Quaternion().setFromAxisAngle(vec(1,0,0),state.ankle), pivot=vec(0,.085,-.055);
   mesh.position.sub(pivot).applyQuaternion(tilt).add(pivot);mesh.quaternion.premultiply(tilt);
  }
 }
}
function animateBatter(v,state){
 const facing=state.facing||action?.dir||Math.sign(enemy-x)||1;
 const walking=active&&!action&&!state.clip&&!playerLocked;
 const phase=(v.stepPhase||0);
 const wave=walking?Math.sin(phase)*move*facing:0;
 state={...state};
 if(!action&&!state.clip){
  const breath=Math.sin(phase*.27);
  state.stride=.48*wave;
  state.hip=.035*breath+.07*move*facing;
  state.swing=.35*wave+.07*breath;
 }else if(state.clip==='GroundPress'||state.clip==='HalfJump'){
  const crouch=state.clip==='GroundPress'?state.time/.16:Math.max(0,1-Math.abs(state.time-.10)/.10,1-Math.abs(state.time-.49)/.10);
  const tuck=state.clip==='HalfJump'?2*state.heightFraction:0;
  if(state.clip==='GroundPress'){
   state.squat=.92*crouch;
   state.hip=.53*crouch;
  }else{
   state.ankle=.55*crouch;
   state.hip=-.44*crouch+(.22+.31*jumpDirection*facing)*tuck;
  }
  state.kick=.18*tuck;state.swing=-.8*tuck-.5*crouch;
 }else if(state.clip==='LowTripStrike'){
  const sweep=Math.sin(Math.PI*Math.min(1,state.time/.18));
  state.kick=.45*sweep;state.hip=.3*sweep;state.swing=-.6*sweep;
 }
 const reaction=hitStates[2];
 if(reaction?.pose&&!['throw','strong'].includes(reaction.strength)){
  const spec=reactions[reaction.strength],t=reaction.pose.time;
  const weight=Math.min(1,t/spec.impact)*Math.max(0,1-Math.max(0,t-spec.impact-spec.hold)/spec.recovery);
  state.hip=(state.hip||0)-{weak:.10,medium:.32,strong:.60}[reaction.strength]*weight;
  state.yaw=(state.yaw||0)+.16*weight;
 }
 v.root.position.set(x,(state.height||0)+(state.heightFraction||0)*fighterHeight[2]+Math.abs(wave)*.018,state.foregroundOffset||0);
 v.root.rotation.set(0,(state.facing||action?.dir||Math.sign(enemy-x)||1)*Math.PI/2,0);
 v.pose.rotation.order='YXZ';
 v.pose.rotation.set(state.pitch||0,state.yaw||0,state.bank||0);
 v.pose.position.set(0,0,0);
 if(state.logTilt!==undefined){
  const facing=state.facing||action.dir;
  v.root.rotation.y=facing*Math.PI/2*(1-state.logTilt)+(state.recoveryTurn||0)*facing;
  v.pose.rotation.order='XYZ';
  v.pose.rotation.set(state.logTilt*Math.PI/2,state.logSpin,0);
  // Pivot around the middle of the trunk; translate the tilted cylinder onto the floor.
  const middle=new THREE.Vector3(0,.55,0).applyQuaternion(v.pose.quaternion);
  v.pose.position.set(-middle.x,.55*Math.cos(state.logTilt*Math.PI/2)+.18*Math.sin(state.logTilt*Math.PI/2)-middle.y,-middle.z);
 }
 if(state.clip==='JumpOver'){
  const ease=value=>{const u=Math.max(0,Math.min(1,value));return u*u*(3-2*u);};
  const t=state.time;
  const direction=state.travelDirection;
  const dive=ease((t-.05)/.21)*(1-ease((t-.30)/.20));
  const spin=ease((t-.29)/.22);
  v.root.rotation.y=direction*Math.PI*(.5+spin);
  v.pose.rotation.x=1.94*dive;
  const hip=vec(0,.35,0);
  v.pose.position.copy(hip).sub(hip.clone().applyQuaternion(v.pose.quaternion));

 }
 if(['GroundPress','ThrownOver'].includes(state.clip)||reaction?.strength==='strong'&&reaction.pose){
  const clip=reaction?.strength==='strong'?'HitStrong':state.clip;
  const time=reaction?.strength==='strong'?(reaction.pose?.time??0):state.time;
  poseLimbs(v,{},0);
  if(v.pressAnim?.getClip().name!==clip){v.pressAnim?.stop();v.pressAnim=v.mixer.clipAction(THREE.AnimationClip.findByName(v.clips,clip));}
  v.pressAnim.play();v.pressAnim.paused=true;v.pressAnim.time=Math.min(time,v.pressAnim.getClip().duration-1e-6);v.mixer.update(0);
 }else{
  v.pressAnim?.stop();
  poseLimbs(v,state,wave);
 }
 if(state.groundRoll)v.root.position.y-=posedBodyBounds(v).min.y;
}
function tickBatter(a,dt){
 const p=a.pose,k=a.k,t=a.t,d=a.dir;
 if(!a.skill){
  Object.assign(p,a.basic(dt,closeGap(),0,1,a.damage));
  const f=t/batterBasics[k].duration, pulse=Math.sin(Math.PI*Math.min(1,f));
  if(k===0){p.swing=-1.75*pulse;
   const u=Math.min(1,t/.10);
   p.sideArc=2.45*(1-u)-.52*Math.sin(Math.PI*Math.min(1,Math.max(0,(t-.1)/.12)));
   if(t<.035||t>.18)delete p.sideArc;}
  if(k===1){
   const rise=Math.min(1,t/.045);
   const swing=Math.min(1,Math.max(0,(t-.045)/.095));
   const recovery=Math.min(1,Math.max(0,(t-.155)/.105));
   p.overhead={
    raise:(rise-.70*swing)*(1-recovery),
    angle:t<.045?-1.03+3.75*rise:2.72-2.38*swing-1.37*recovery
   };
   // Sweep over the shoulder and finish forward at head height.
   p.hip=.13*swing*(1-recovery);
  }
  if(k===2){
   p.pitch=0;p.height=0;
   p.ankle=.28*pulse;p.hip=.48*pulse;
  }
  if(k===3){p.kick=.48*pulse;p.pitch=-.22*pulse;}
  return p.done;
 }
 const clamp=v=>Math.max(0,Math.min(1,v));
 if(k===0){
  p.yaw=d*(-.90*Math.sin(Math.PI*clamp(t/.28))+.70*Math.sin(Math.PI*clamp((t-.23)/.25)));
  const u=clamp(t/.31);
  p.ball=t<.31?{x:a.origin+d*(.26+.1*u),y:.48+.55*Math.sin(Math.PI*u)+.18*u}:null;
  p.swing=-1.35*Math.sin(Math.PI*clamp(t/.52));p.sweep=2.7*Math.sin(Math.PI*clamp((t-.18)/.30));
  if(t>=.31&&!a.served){a.served=true;missiles.push({castSource:action,baseball:true,x:a.origin+d*.36,y:arenaGridHeight*arenaLines.middle,dir:d,life:2});}
 }else if(k===1){
  const brace=Math.sin(Math.PI*clamp((t-.255)/.235));
  p.ankle=.72*brace;p.hip=-1.05*brace;
  p.grasp=.09*Math.sin(Math.PI*clamp(t/.57));p.extend=.18*p.grasp/.09;
  p.growth=1+1.9*clamp((t-.08)/.17);p.swing=-2.95*clamp(t/.16)+1.55*clamp((t-.26)/.13);
  p.slam=t>=.38&&t-dt<.38;
  if(t>=.42){p.hide=1-clamp((t-.50)/.08);p.growth=1;p.swing*=1-clamp((t-.43)/.10);}
 }else if(k===2){
  const roll=clamp((t-.16)/.44);
  const rise=THREE.MathUtils.smoothstep(t,.60,.82);
  p.logTilt=THREE.MathUtils.smoothstep(t,0,.16)*(1-rise);
  p.logSpin=-d*roll*Math.PI*6;
  p.groundRoll=true;
  const previous=x;
  const intended=THREE.MathUtils.clamp(a.origin+d*3*capyLength*roll,-8,8);
  x=limitGround(intended,d);
  p.rollSweep=t>=.16&&t-dt<.60?{previous,current:x,intended}:null;
  return t>=.82;
 }else{
  const wind=THREE.MathUtils.smoothstep(t,0,.18);
  const turns=5*clamp((t-.18)/1.50);
  const recover=THREE.MathUtils.smoothstep(t,1.68,1.82);
  const step=turns-(a.turns||0);
  x=limitGround(x+d*.20*fighterHeight[2]*step,d);
  a.turns=turns;
  p.stride=-.55*wind*(1-clamp(turns));
  p.squat=.38*wind*(1-recover);
  p.reach=.85*wind*(1-recover);
  p.sideArc=1.5*wind*(1-clamp(turns*3));
  p.yaw=d*2*Math.PI*turns;
  p.growth=1+(turns/5)*(1-recover);
  if(recover>=1)delete p.sideArc;
  return t>=1.82;
 }
 return t>=.60;
}

function batterLandmark(kind){
 const body=actors[2].parts.find(p=>p.mesh.name==='Body');
 const axis=vec(1,0,0);
 function pivot(point,y,angle){
  const origin=vec(0,y,-.055);
  return point.sub(origin).applyAxisAngle(axis,angle).add(origin);
 }
 if(kind==='toe'){
  let best=null;
  for(const toe of body.toes){
   const point=pivot(toe.clone(),.33,-2.7*body.kick.value);
   if(!best||point.y>best.y)best=point;
  }
  return body.mesh.localToWorld(best);
 }
 if(kind==='head'){
  const point=pivot(body.top.clone(),.31,body.hip.value);
  return body.mesh.localToWorld(pivot(point,.085,body.ankle.value));
 }
 const club=actors[2].parts.find(p=>p.mesh.name==='Club').mesh;
 return club.localToWorld(tipRest.clone());
}

function checkSpinningClub(a){
 if(a.resting)return;
 const targetBox=posedBodyBounds(actors[opponentId()]);
 const clubMesh=actors[2].parts.find(p=>p.mesh.name==='Club').mesh;
 const from=clubMesh.localToWorld(handRest.clone()),to=clubMesh.localToWorld(tipRest.clone());
 if(a.k===1){
  const reach=from.distanceTo(to)+.035*batterScale*a.pose.growth;
  const gap=a.dir>0?targetBox.min.x-from.x:from.x-targetBox.max.x;
  if(a.pose.slam&&gap<=reach&&(enemy-x)*a.dir>=0)a.damage();
  return;
 }
 if(a.k===2){
  const sweep=a.pose.rollSweep;
  if(!sweep||a.hit)return;
  const body=posedBodyBounds(actors[2]);
  const offset=sweep.previous-sweep.current;
  // Test the authored travel before the standing separation constraint.
  const advance=sweep.intended-x;
  const left=body.min.x+Math.min(0,offset,advance);
  const right=body.max.x+Math.max(0,offset,advance);
  if(right>=targetBox.min.x-.06&&left<=targetBox.max.x+.06){
   if(receiverAbove('low')){showDodge();return;}
   a.hit=true;
   const contact=a.dir>0?targetBox.min.x:targetBox.max.x;
   const y=arenaGridHeight*arenaLines.low;
   bursts.push({x:contact,y,receiver:opponentId(),age:0,spark:true});
   const hit=skillHits[2][2];

   // A blocked roll still hits, but cannot swap through the arena edge.
   if((enemy-a.origin)*a.dir+contactSpacing<=Math.min(3*capyLength,8-a.origin*a.dir))
    startPairedThrow(a);
   registerImpact(a,2,hit.hp,null);
   if(active&&a.pairedThrow)tickPairedThrow(a,0);
  }
  return;
 }
 if(!(a.turns>0)||a.t>1.68)return;
 const turn=Math.min(4,Math.floor(a.turns));
 const club=actors[2].parts.find(p=>p.mesh.name==='Club').mesh;
 const grip=club.localToWorld(handRest.clone()),tip=club.localToWorld(tipRest.clone());
 const previous=a.lastClub||{grip,tip};
 a.lastClub={grip,tip};
 if(a.hitTurn===turn)return;
 if(receiverAbove('middle')){
  if(Math.max(tip.x,grip.x,previous.tip.x)>=targetBox.min.x&&Math.min(tip.x,grip.x,previous.tip.x)<=targetBox.max.x)showDodge();
  return;
 }
 const target=actors[opponentId()],line=new THREE.Line3(),nearest=new THREE.Vector3();
 const radius=.035*batterScale*a.pose.growth;
 target.root.updateMatrixWorld(true);
 let contact;
 target.root.traverse(mesh=>{
  if(!mesh.isMesh||contact)return;
  const pos=mesh.geometry.attributes.position;
  for(let i=0;i<pos.count&&!contact;i+=Math.max(1,Math.floor(pos.count/1800))){
   const point=surfacePoint(target,mesh,i);
   for(let j=0;j<=6;j++){
    line.start.lerpVectors(previous.grip,grip,j/6);
    line.end.lerpVectors(previous.tip,tip,j/6);
    if(line.closestPointToPoint(point,true,nearest).distanceToSquared(point)<=radius*radius){
     contact={point,anchor:{actor:target,mesh,index:i}};break;
    }
   }
  }
 });
 if(contact){
  a.hitTurn=turn;
  bursts.push({...contact.point,anchor:contact.anchor,spark:true,age:0});
  registerImpact(a,3,2,'weak',true,turn);
 }
}

// Render-only treatment of the four rigid meshes. The hit solver has
// already sampled the original segment, previous segment and body pose.
function prepareBatFlow(v){
 const parts={};
 for(const part of v.parts)parts[part.mesh.name]=part;
 const {Body:body,Club,BatArm,FreeArm}=parts;
 v.batFlow={
  club:Club.mesh,arm:BatArm.mesh,free:FreeArm.mesh,active:false,
  saved:[v.pose,Club.mesh,BatArm.mesh,FreeArm.mesh].map(n=>({
   n,p:n.position.clone(),q:n.quaternion.clone(),r:n.rotation.clone(),s:n.scale.clone()
  })),
  uniforms:['hip','ankle','squat','stride','kick'].map(key=>({u:body[key]})),
  axis:vec(0,0,0),grip:vec(0,0,0),target:vec(0,0,0),up:vec(0,1,0),
  origin:vec(0,0,0),palm:vec(0,0,0),span:vec(0,0,0),shoulder:vec(.125,.655,-.049),wrist:vec(.121,.395,.013),
  delta:new THREE.Quaternion(),turn:new THREE.Quaternion(),rest:tipRest.clone().sub(handRest).normalize()
 };
}
function batArc(s,target,w){
 if(w<=0)return;
 target.normalize();
 s.axis.applyQuaternion(s.delta.identity().slerp(s.turn.setFromUnitVectors(s.axis,target),w)).normalize();
}
function batSecondHand(s,hold){
 if(hold<=0)return;
 const m=s.free,origin=s.origin.copy(s.shoulder).applyQuaternion(m.quaternion).add(m.position);
 const palm=s.palm.copy(s.wrist).applyQuaternion(m.quaternion).add(m.position);
 // Two different stations on the handle. Hand spacing is independent of
 // barrel scale. Extend only along the forearm, never scale the palm width.
 palm.lerp(s.target.copy(s.grip).addScaledVector(s.axis,.065),hold);
 const d=palm.distanceTo(origin),rest=s.span.copy(s.wrist).sub(s.shoulder);
 const length=Math.sqrt(Math.max(0,d*d-rest.x*rest.x-rest.z*rest.z));
 const stretch=THREE.MathUtils.clamp(length/Math.abs(rest.y),.8,1.52);
 rest.y*=stretch;
 m.scale.y=stretch;
 m.quaternion.setFromUnitVectors(rest.normalize(),s.target.copy(palm).sub(origin).normalize());
 m.position.copy(palm).sub(rest.copy(s.wrist).multiply(m.scale).applyQuaternion(m.quaternion));
}
function drawBatFlow(a){
 const v=actors[2],s=v.batFlow,p=a?.pose;
 if(!p||a.resting||hitStates[2]?.pose||!v.root.visible)return;
 const k=a.k+(a.skill?4:0),t=a.t,d=a.dir;
 const S=THREE.MathUtils.smoothstep,P=polishPulse;
 for(const b of s.saved){
  b.p.copy(b.n.position);b.q.copy(b.n.quaternion);b.r.copy(b.n.rotation);
  b.s.copy(b.n.scale);b.visible=b.n.visible;
 }
 for(const b of s.uniforms)b.value=b.u.value;
 s.active=true;
 let hold=0,aim=false;
 const club=s.club;
 if(k===0){
  const wind=P(t,0,.048,.095),settle=P(t,.136,.172,.22);
  poseLimbs(v,{swing:p.swing,hip:-.065*wind+.055*settle},0);
 }else if(k===1&&t<.14){
  // Round the overhead reversal while retaining the authored impact angle.
  const u=Math.min(1,t/.068),fall=S(t,.068,.14),lift=u+u*u*(1-u);
  const raise=lift-.70*fall;
  poseLimbs(v,{hip:p.hip,overhead:{raise,angle:-1.03+3.75*lift-2.38*fall}},0);
 }else if(k===2){
  const weight=P(t,0,.067,.109),release=P(t,.145,.176,.22);
  poseLimbs(v,{ankle:p.ankle+.048*weight,hip:p.hip-.075*weight+.048*release,
   swing:-.65*P(t,0,.11,.22)-.10*release,grasp:.014*release},0);
 }else if(k===3){
  const load=P(t,0,.066,.117),land=P(t,.155,.196,.24);
  poseLimbs(v,{kick:p.kick,squat:.21*load+.24*land,
   hip:-.075*load+.05*land,swing:-.42*P(t,0,.126,.24)},0);
 }else if(k===4){
  const wind=P(t,.025,.17,.292),settle=P(t,.35,.45,.60);
  const sweep=t<.18?0:t<.29?p.sweep*S(t,.18,.26):
   t<=.35?p.sweep:p.sweep*(1-S(t,.39,.48));
  poseLimbs(v,{hip:-.09*wind+.085*settle,squat:.16*wind+.17*settle,
   swing:p.swing*(1-S(t,.435,.52)),sweep,grasp:.018*wind},0);
 }else if(k===5){
  const release=S(t,.42,.565);
  hold=S(t,.005,.08)*(1-S(t,.465,.57));
  // Preserve the full reach and the exact attacking pose through the slam.
  if(t>=.42){
   poseLimbs(v,{ankle:p.ankle,hip:p.hip,swing:-1.4*(1-release),
    growth:1+1.9*(1-S(t,.42,.532)),grasp:p.grasp},0);
  }
 }else if(k===6){
  if(!a.pairedThrow){
   const rise=P(t,.60,.717,.82);
   poseLimbs(v,{hip:.13*rise,squat:.40*rise,swing:.32*rise},0);
   // Three turns, with matching velocities at the ends of the rolling span.
   const u=THREE.MathUtils.clamp((t-.16)/.44,0,1);
   const edge=u<.5?u:1-u;
   const correction=edge*(1-S(edge,0,.18));
   v.pose.rotateY(d*6*Math.PI*(u<.5?correction:-correction));
  }
 }else if(k===7){
  // Keep the entire swept interval exact. Build momentum before it and
  // let the torso follow through after the fifth revolution.
  const speed=d*2*Math.PI/.30;
  if(t<.18){
   const u=t/.18;
   v.pose.rotation.y+=speed*.18*u*u*(u-1);
  }else if(t>1.68){
   const u=Math.min(1,(t-1.68)/.14);
   v.pose.rotation.y+=speed*.14*u*(1-u)*(1-u);
  }
  hold=.65*S(t,.02,.17)*(1-S(t,1.68,1.815));
 }
 s.grip.copy(handRest).multiply(club.scale).applyQuaternion(club.quaternion).add(club.position);
 s.axis.copy(s.rest).applyQuaternion(club.quaternion).normalize();
 if(k===0){
  const angle=2.45*(1-Math.min(1,t/.10))-.52*Math.sin(Math.PI*THREE.MathUtils.clamp((t-.10)/.12,0,1));
  batArc(s,s.target.set(-Math.sin(angle)*d,.05,Math.cos(angle)),S(t,.007,.08)*(1-S(t,.14,.22)));
  aim=true;
 }else if(k===1){
  batArc(s,s.target.copy(s.rest),1-S(t,0,.012)+S(t,.187,.26));
  aim=true;
 }else if(k===6||k===2){
  // Fold alongside the trunk, including the paired pilot's own arm pose.
  const tilt=p.logTilt||0;
  batArc(s,s.target.set(0,-1,0),S(tilt,0,.94));
  s.up.set(0,1,0).applyQuaternion(v.pose.getWorldQuaternion(s.delta).invert());
  const y=v.pose.localToWorld(s.target.copy(s.grip)).y;
  const min=THREE.MathUtils.clamp((.015-y)/(batterScale*handRest.distanceTo(tipRest)),-1,.95);
  const dot=s.axis.dot(s.up);
  if(dot<min){
   s.axis.addScaledVector(s.up,-dot).normalize().multiplyScalar(Math.sqrt(1-min*min)).addScaledVector(s.up,min);
  }
  aim=true;
 }else if(k===7&&(t<.18||t>1.68)){
  batArc(s,s.target.copy(s.rest),t<.18?1-S(t,0,.15):S(t,1.68,1.82));
  aim=true;
 }
 if(aim)rotatePart(club,handRest,tipRest,s.grip,s.target.copy(s.grip).add(s.axis),club.scale.x);
 batSecondHand(s,hold);
}
function restoreBatFlow(){
 const v=actors[2],s=v.batFlow;
 if(!s.active)return;
 for(const b of s.saved){
  const n=b.n;
  n.position.copy(b.p);n.quaternion.copy(b.q);n.scale.copy(b.s);n.visible=b.visible;
  if(n===v.pose)n.rotation.set(b.r.x,b.r.y,b.r.z,b.r.order,false);
 }
 for(const b of s.uniforms)b.u.value=b.value;
 v.root.updateMatrixWorld(true);
 s.active=false;
}
