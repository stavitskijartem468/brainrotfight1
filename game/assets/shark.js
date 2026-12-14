const shark=(()=>{
const {startBasic}=basic_attack;
const bodyScale={x:1.90,y:1.86,z:1.90};
const height=.57111037*bodyScale.y;
const moves=[
  {name:'Тычок носом',clip:'SnoutJab',duration:.22,hit:.0946,reach:.12,level:.58},
  {name:'Удар хвостом',clip:'TailSlap',duration:.26,hit:.1118,reach:.13,level:.52},
  {name:'Низкая подсечка',clip:'SneakerSweep',duration:.24,hit:.1032,reach:.11,level:.16},
  {name:'Удар кроссовком',clip:'FrontKick',duration:.25,hit:.1075,reach:.12,level:.36}
];
function startNormal(index) {
  const update=startBasic(moves,index);
  return (dt,gap,bottom,top,onHit)=>update(dt,gap,bottom,top,()=>onHit(3,'weak'));
}
function locomotion(axis,facing) {
  if(!axis) return {clip:'Idle',speed:0};
  return {clip:axis*facing>0?'WalkForward':'WalkBackward',speed:axis*(axis*facing>0?.224:.160)/.72};
}

const leapBite = {
  clip:'LeapBite', duration:.60, hit:.32, distance:.54114, reach:.60, level:.45
};

// Gap is measured between the neutral fighter position and the target before the baked lunge.
function startLeapBite() {
  return startBasic([leapBite],0);
}

const handstandTailStrike = {
  clip:'HandstandTailStrike', duration:.60, hit:.33, distance:.54114, reach:.65, level:.33
};

function startHandstandTailStrike() {
  return startBasic([handstandTailStrike], 0);
}

const tripleSpinRush = {
  clip: 'TripleSpinRush',
  duration: .60,
  stride: .54114,
  hits: [.16, .36, .56]
};

function startTripleSpinRush() {
  let elapsed = 0;
  let nextHit = 0;
  return (dt, onStrike) => {
    elapsed = Math.min(tripleSpinRush.duration, elapsed + Math.max(0, dt));
    while (nextHit < tripleSpinRush.hits.length && tripleSpinRush.hits[nextHit] <= elapsed + 1e-8) {
      const index = nextHit++;
      onStrike({ number: index + 1, time: tripleSpinRush.hits[index], distance: (index + 1) * tripleSpinRush.stride });
    }
    return { clip: tripleSpinRush.clip, time: elapsed, done: elapsed >= tripleSpinRush.duration - 1e-8 };
  };
}

const twistFlipKick = {
  clip: 'TwistFlipKick',
  duration: .60,
  distance: .54114,
  strikes: [
    { time: .135, paws: 'front' },
    { time: .398, paws: 'rear' }
  ]
};

function startTwistFlipKick() {
  let elapsed = 0;
  let nextStrike = 0;
  return (dt, onStrike) => {
    elapsed = Math.min(twistFlipKick.duration, elapsed + Math.max(0, dt));
    while (nextStrike < twistFlipKick.strikes.length &&
           twistFlipKick.strikes[nextStrike].time <= elapsed + 1e-8) {
      onStrike(twistFlipKick.strikes[nextStrike++]);
    }
    return { clip: twistFlipKick.clip, time: elapsed, done: elapsed >= twistFlipKick.duration - 1e-8 };
  };
}

return {height,bodyScale,moves,leapBite,handstandTailStrike,tripleSpinRush,twistFlipKick,startTripleSpinRush,startTwistFlipKick,length:1.0822756588459015*bodyScale.z};})();
basics.push(shark.moves);
function prepareShark(actor,model){
 let mesh;
 model.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});
 actor.sharkMesh=mesh;
 const positions=mesh.geometry.attributes.position;
 const triangles=mesh.geometry.index;
 const lower=new Float32Array(positions.count);
 const landmarks={nose:[],tail:[],front:[],rear:[]};
 for(let i=0;i<triangles.count;i+=3){
  const indices=[triangles.getX(i),triangles.getX(i+1),triangles.getX(i+2)];
  const z=indices.reduce((s,n)=>s+positions.getZ(n),0)/3;
  const y=indices.reduce((s,n)=>s+positions.getY(n),0)/3;
  const seam=.294-.18*(z-.28);
  if(z>.254&&z<.359&&y>.212&&y<seam)for(const n of indices)lower[n]=1;
 }
 for(let i=0;i<positions.count;i+=47){
  const y=positions.getY(i),z=positions.getZ(i);
  if(z>.41)landmarks.nose.push(i);
  if(z<-.55)landmarks.tail.push(i);
  if(y<.08)(z>0?landmarks.front:landmarks.rear).push(i);
 }
 actor.landmarks=landmarks;
 mesh.geometry.setAttribute('lowerJaw',new THREE.BufferAttribute(lower,1));
 actor.jaw={value:0};
 mesh.material=mesh.material.clone();
 mesh.material.onBeforeCompile=shader=>{
  shader.uniforms.jawAngle=actor.jaw;
  shader.fragmentShader='varying float jawSide;uniform float jawAngle;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(jawAngle>.01 && jawSide>.001 && jawSide<.999)discard;');
  shader.vertexShader='varying float jawSide;attribute float lowerJaw;uniform float jawAngle;\n'+shader.vertexShader.replace('#include <morphtarget_vertex>',
   '#include <morphtarget_vertex>\njawSide=lowerJaw;float angle=jawAngle*lowerJaw*smoothstep(.254,.285,position.z);vec2 q=transformed.yz-vec2(.292,.254);transformed.yz=vec2(.292,.254)+mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*q;');
 };
 const head=mesh.skeleton.getBoneByName('Head');
 const mouth=new THREE.Group(),jaw=new THREE.Group();
 head.add(mouth);mouth.position.set(0,.292-.32,.254-.13);mouth.add(jaw);
 actor.mouth=mouth;actor.lowerJaw=jaw;
 const enamel=new THREE.MeshStandardMaterial({color:0xfff0cf});
 const gum=new THREE.MeshStandardMaterial({color:0x732f37});
 for(const row of [mouth,jaw]){
  const bottom=row===jaw;
  const palate=new THREE.Mesh(new THREE.SphereGeometry(1,16,8),gum);
  const length=bottom?.089:.102;
  palate.scale.set(.047,.006,length/2);
  palate.position.set(0,-.006,length*.55);
  palate.rotation.x=.18;
  row.add(palate);
  for(const side of [-1,1])for(let n=0;n<9;n++){
   const u=(n+.5)/9,z=.012+u*(length-.018);
   const lateral=.045*Math.sqrt(Math.max(0,1-Math.pow((z-length*.55)/(length*.5),2)));
   const tooth=new THREE.Mesh(new THREE.ConeGeometry(.0048,.012,4),enamel);
   tooth.position.set(side*lateral,-.18*z+(bottom?.005:-.006),z);
   tooth.rotation.z=bottom?0:Math.PI;row.add(tooth);
   if(!bottom&&side===1&&n===8)actor.upperIncisor=tooth;
  }
 }
 for(const clip of actor.clips.filter(c=>['HandstandTailStrike','TripleSpinRush','TwistFlipKick'].includes(c.name))){
  const track=clip.tracks.find(track=>track.name==='Motion.position');
  if(track)for(let i=2;i<track.values.length;i+=3)track.values[i]=0;
 }
}
// Vertical coverage of a single contact. All four slots still require horizontal reach.
function sharkVerticalContact(slot,pose){
 const pressed=pose.clip==='GroundPress'&&pose.time>=.16-1e-6;
 if(slot===1)return !pressed; // Lower edge is the top of the fully pressed silhouette.
 if(slot===3)return true;
 return !receiverAbove('middle');
}
function poseSharkAttack(actor,a,dt){
 const p=a?.skill&&!a.resting?a.pose:null;
 actor.jaw.value=(p?.jaw||0)*.48;
 actor.mouth.visible=actor.jaw.value>.01;
 actor.lowerJaw.rotation.x=actor.jaw.value;
 const rig=actor.sharkMesh.skeleton,stand=p?.stand;
 const walking=actor.name==='WalkForward'||actor.name==='WalkBackward';
 actor.waveTime=(actor.waveTime||0)+dt*(walking?8:4);
 const facing=Math.sign(Math.sin(actor.root.rotation.y))||1;
 actor.standRest=[];
 for(const bone of rig.bones){
  actor.standRest.push([bone,bone.quaternion.clone(),bone.position.clone()]);
  shapeSharkBone(actor,bone,a,p,stand,walking,facing);
 }
 if(!p||p.frame==null)return;
 if(a.k===0)actor.sharkMesh.morphTargetInfluences[actor.sharkMesh.morphTargetDictionary.BiteJaw]=0;
 if(stand){
  actor.root.updateMatrixWorld(true);
  let floor=Infinity;
  const support=p.frame>=5&&p.frame<16?['front']:['front','rear'];
  for(const key of support)for(const i of actor.landmarks[key]){
   floor=Math.min(floor,surfacePoint(actor,actor.sharkMesh,i).y);
  }
  if(Number.isFinite(floor))actor.root.position.y+=stand.air-floor;
  // Pivot around the centre of the planted front feet along the arena axis.
  if(p.frame>=11){
   const feet=actor.landmarks.front;
   const footX=feet.reduce((sum,index)=>sum+surfacePoint(actor,actor.sharkMesh,index).x,0)/feet.length;
   a.standPivotX??=footX;
   actor.root.position.x=limitGround(actor.root.position.x+a.standPivotX-footX,a.dir);
   a.standLandingX=actor.root.position.x;
  }
 }
 if(p.spin!==undefined){
  const geom=actor.sharkMesh.geometry,positions=geom.attributes.position;
  const rearLaunch=p.frame<2;
  const support=actor.landmarks[rearLaunch?'rear':'front'];
  let floor=Infinity;
  for(const index of support){
   if(!rearLaunch&&((positions.getX(index)>0)!==(p.support==='FrontR')))continue;
   floor=Math.min(floor,surfacePoint(actor,actor.sharkMesh,index).y);
  }
  if(Number.isFinite(floor))actor.root.position.y+=(p.hop-floor)*(1-THREE.MathUtils.smoothstep(p.frame,15,20));
 }
 const k=a.k,d=a.dir;
 const target=posedBodyBounds(actors[opponentId()]);
 const mark=new THREE.Vector3(d>0?target.min.x:target.max.x,target.min.y+(target.max.y-target.min.y)*.60,0);
 if(k===0&&opponentId()===0){
  mark.x+=d*(target.max.x-target.min.x)*.14;
  mark.y=target.min.y+(target.max.y-target.min.y)*.68;
 }
 if(k===3&&a.flipAnchor){
  const {actor:receiver,mesh,index}=a.flipAnchor;
  mark.copy(surfacePoint(receiver,mesh,index));
 }
 if(k===3&&p.crouch>0){
  let floor=Infinity;
  for(const key of ['front','rear'])for(const i of actor.landmarks[key])floor=Math.min(floor,surfacePoint(actor,actor.sharkMesh,i).y);
  actor.root.position.y-=floor*p.crouch;
 }
 if(k===3)actor.root.position.x=THREE.MathUtils.clamp(actor.root.position.x+d*p.advance,-8,8);
 if(k===3){
  actor.root.position.z=.19*Math.sin(Math.PI*Math.min(1,p.flipFrame/24));

 }
 const verticalAction=['HalfJump','JumpOver','GroundPress'].includes(victimPose.clip);
 const kickFront=k===3&&p.flipFrame<9;
 const points=actor.landmarks[k===0?'nose':k===1?'tail':kickFront?'front':'rear'];
 let best=null,dist=Infinity;
 if(k===0)best=actor.upperIncisor.localToWorld(new THREE.Vector3(0,.006,0));
 else for(const i of points){
  if(k===3&&!kickFront&&actor.sharkMesh.geometry.attributes.position.getX(i)<0)continue;
  const v=surfacePoint(actor,actor.sharkMesh,i);
  const delta=verticalAction?Math.abs(v.x-mark.x):Math.hypot(v.x-mark.x,v.y-mark.y);
  if(delta<dist){best=v;dist=delta;}
 }
 if(!best)return;
 if(k===2)mark.y=THREE.MathUtils.clamp(best.y,target.min.y+.05,target.max.y-.05);
 const f=p.frame;
 const rise=k===3?THREE.MathUtils.smoothstep(f,1,2):Math.min(1,f/(k===2?3:k===1?8:4));
 const release=k===2?1:Math.min(1,Math.max(0,([14,16,36,24][k]-f)/(k===0?5:k===3?9:4)));
 const weight=rise*release*(k===2?1-THREE.MathUtils.smoothstep(f,15,19):1);
 const dx=p.stand||k===3?0:THREE.MathUtils.clamp(mark.x-best.x,-.74,.74)*weight;
 const dy=p.stand||k===2||k===3?0:THREE.MathUtils.clamp(mark.y-best.y,-.85,.85)*weight;
 actor.root.position.x=THREE.MathUtils.clamp(actor.root.position.x+dx,-8,8);
 actor.root.position.y+=dy;
 if(p.strikeFrame<0)return;
 (a.checked??=[]).push(p.strikeFrame);

 const distance=verticalAction?Math.abs(mark.x-best.x-dx):Math.hypot(mark.x-best.x-dx,mark.y-best.y-dy);
 if(distance>.19)return;
 if(!sharkVerticalContact(k,victimPose)){
  if(k!==2)showDodge();
  return;
 }
 const spark={x:mark.x,y:mark.y,z:mark.z,age:0,spark:true,strong:k===1,duration:.19};
 if(k===3){a.flipAnchor??=attachSpark(spark);spark.anchor=a.flipAnchor;}
 bursts.push(spark);
 const hit=skillHits[3][k];
 const followUp=k===2&&p.strikeFrame!==0;
 registerImpact(a,k,hit.hp,followUp?null:hit.reaction,!followUp,p.strikeFrame);

 if(k===3)freeze=0;
 if(k===2&&!followUp&&hitStates[opponentId()]?.strength==='weak'){
  freeze=0;
  const start=enemy,time=.16,length=shark.length;
  const hitState=hitStates[opponentId()],update=hitState.update;
  let elapsed=0;
  hitState.update=dt=>{
   elapsed+=dt;const pose=update(dt),u=Math.min(1,elapsed/time);
   pose.dx=start+d*length*u*u*(3-2*u)-enemy;pose.done=pose.done&&u===1;
   return pose;
  };
 }
}

function resetSharkStand(actor){
 if(actor.standRest){
  for(const [bone,rotation,position] of actor.standRest){bone.quaternion.copy(rotation);bone.position.copy(position);}
  actor.standRest=null;
 }
}
// Frame, turn, nose-down pitch, spine twist, front and rear leg flexion, foot clearance.
const sharkStandKeys=[
 [0,0,0,0,0,0,0],[1,.57,-.08,1.8,-.18,.32,0],
 [2,1.02,-.14,2.7,.06,.38,.10],[3,1.49,-.05,3,.04,.29,.18],
 [4,1.94,.10,2.8,-.10,-.10,.21],[5,2.32,.20,2.3,-.20,-.20,.12],
 [6,2.62,.30,1.7,-.30,-.24,0],[8,Math.PI,.045,.18,-.045,.24,0],
 [11,Math.PI,.045,.18,-.045,.24,0],[13,4.42,.25,.7,-.25,.20,0],
 [15,6.07,.05,.18,-.05,.06,0],[16,2*Math.PI,0,0,0,0,0],[21,2*Math.PI+.17,0,0,0,0,0],
 [26,2*Math.PI,0,0,0,0,0]
];
function sharkHandstand(frame){
 const i=sharkStandKeys.findIndex(row=>row[0]>=frame);
 const b=sharkStandKeys[i<0?sharkStandKeys.length-1:i],a=sharkStandKeys[Math.max(0,i<0?sharkStandKeys.length-2:i-1)];
 const u=THREE.MathUtils.clamp((frame-a[0])/(b[0]-a[0]||1),0,1);
 const [,turn,pitch,bend,front,rear,air]=a.map((v,j)=>v+(b[j]-v)*u);
 const followThrough=THREE.MathUtils.smoothstep(frame,16,21)*
  (1-THREE.MathUtils.smoothstep(frame,21,26));
 return {turn,pitch,bend,front,rear,air,followThrough};
}

function shapeSharkBone(actor,bone,a,p,stand,walking,facing){
  const z=bone.position.z;
  // Each sibling joint follows a tangent of the same curved centreline.
  const wave=(walking?.17:.075)*Math.sin(actor.waveTime-4*z);
  const curvature=(stand?.bend??p?.flipBend??(p?.spin?(2.85-1.6*p.extend)*p.spin:0))*facing;
  const angle=curvature*z;
  if(Math.abs(curvature)>.001){
   bone.position.x+=(1-Math.cos(angle))/curvature;
   bone.position.z+=Math.sin(angle)/curvature-z;
  }
  bone.rotateY(wave+angle);
  if(p?.recoveryFlex){
   const front=bone.name.startsWith('Front'),rear=bone.name.startsWith('Rear');
   if(front||rear)bone.rotateX((front?-.16:.20)*p.recoveryFlex);
   else bone.position.y-=.012*p.recoveryFlex;
  }
  if(p?.dorsalBend){
   // Bend through a short arc under the dorsal fin; the outer sections follow its tangents.
   const half=.13,offset=z+.055,along=THREE.MathUtils.clamp(offset,-half,half);
   const k=p.dorsalBend*facing/half,turn=k*along,outer=offset-along;
   bone.position.x+=2*Math.sin(turn/2)**2/k+outer*Math.sin(turn);
   bone.position.z+=Math.sin(turn)/k+outer*Math.cos(turn)-offset;
   bone.rotateY(turn);
  }
  if(a?.k===0&&p&&bone.name.startsWith('Tail')){
   const load=THREE.MathUtils.smoothstep(p.frame,2,7);
   const release=THREE.MathUtils.smoothstep(p.frame,8,13);
   const bend=load*(1-release);
   // Tail joints point back along local -Z. Pitch them down around their bases.
   bone.rotateX(-(bone.name==='TailTip'?.62:.38)*bend);
   bone.position.y-=(bone.name==='TailTip'?.085:.025)*bend;
  }
  if(p?.flipBend!==undefined){
   if(bone.name==='Head')bone.rotateX(-.32*p.flipBend/2.45);
   if(bone.name.startsWith('Tail')){
    const tip=bone.name==='TailTip';
    bone.rotateX(-(tip?.74:.38)*p.curl+(tip?.86:.47)*p.tailLift);
    bone.position.y-=(tip?.065:.018)*p.curl;
    bone.rotateY(a.dir*(tip?.40:.22)*p.tailFollow);
   }
   if(bone.name.startsWith('Front')){
    const kick=THREE.MathUtils.smoothstep(p.flipFrame,0,1)*(1-THREE.MathUtils.smoothstep(p.flipFrame,3,7));
    bone.rotateX(-.82*kick);
    bone.position.x-=a.dir*.065*kick;
   }
   if(bone.name.startsWith('Rear')){
    const tuck=THREE.MathUtils.smoothstep(p.frame,5,15);
    const extension=THREE.MathUtils.smoothstep(p.frame,15,20);
    const recovery=1-THREE.MathUtils.smoothstep(p.frame,21,24);
    bone.rotateX(.95*tuck*(1-.65*extension)*recovery);
   }
   if(/^(Front|Rear)/.test(bone.name)){
    bone.rotateX((bone.name.startsWith('Front')?-.46:.55)*p.crouch);
    bone.position.y+=.045*p.crouch;
   }
  }
  if(p?.spin!==undefined){
   const load=p.spin,side=bone.name.endsWith('R')?1:-1;
   if(bone.name.startsWith('Tail'))bone.rotateX(.62*load);
   if(bone.name.startsWith('Rear')){
    bone.rotateX((.32+1.12*p.extend)*load);bone.rotateZ(side*(.84-.35*p.extend)*load);
   }
   if(bone.name.startsWith('Front')){
    const free=p.rightWeight==null?Number(bone.name!==p.support):
     (side>0?1-p.rightWeight:p.rightWeight);
    bone.rotateX(THREE.MathUtils.lerp(-.32,.88,free)*load-.7*Math.sin(Math.PI*Math.min(1,p.frame/3)));
    bone.rotateZ(side*THREE.MathUtils.lerp(.08,1.25,free)*load);
    if(free)bone.position.y+=.10*load*free;
   }
  }
  if(stand){
   if(bone.name.startsWith('Tail')){
    bone.rotateY(facing*.18*stand.followThrough);
    bone.position.x-=facing*.06*stand.followThrough;
   }
   const front=bone.name.startsWith('Front'),rear=bone.name.startsWith('Rear');
   if(front||rear){
    const rightFlex=bone.name.endsWith('R')?.23*stand.followThrough:0;
    bone.rotateX((front?stand.front:stand.rear)+rightFlex);
    bone.position.y+=rightFlex*.13;
    if(rear)bone.position.y+=.13*Math.sin(Math.PI*Math.min(1,p.frame/15));
   }
  }
}

// Monotone Hermite tangents in authored frame units. Flat spans stay flat.
const standSlopes=sharkStandKeys.map((b,i,keys)=>b.map((_,j)=>{
 const a=keys[i-1],c=keys[i+1];
 if(!a||!c)return 0;
 const left=(b[j]-a[j])/(b[0]-a[0]),right=(c[j]-b[j])/(c[0]-b[0]);
 return left*right>0?2*left*right/(left+right):0;
}));
function visualStand(frame,out){
 const keys=sharkStandKeys;
 let i=1;
 while(i<keys.length-1&&frame>keys[i][0])i++;
 const a=keys[i-1],b=keys[i],h=b[0]-a[0],u=THREE.MathUtils.clamp((frame-a[0])/h,0,1);
 for(let j=1;j<=5;j++){
  out[j]=a[j]+(b[j]-a[j])*u*u*(3-2*u)+
   h*u*(1-u)*((1-u)*standSlopes[i-1][j]-u*standSlopes[i][j]);
 }
 out.turn=out[1];out.pitch=out[2];out.bend=out[3];out.front=out[4];out.rear=out[5];
 return out;
}

// Measure the same sole samples as the controller without re-running its
// target search, combat clamp, impact registration or wave clock.
function sharkSoles(v,s,frontOnly){
 v.root.updateMatrixWorld(true);
 let x=0,y=Infinity;
 for(const i of v.landmarks.front){
  const pt=s.pt.fromBufferAttribute(v.sharkMesh.geometry.attributes.position,i);
  v.sharkMesh.applyBoneTransform(i,pt).applyMatrix4(v.sharkMesh.matrixWorld);
  x+=pt.x;y=Math.min(y,pt.y);
 }
 if(!frontOnly)for(const i of v.landmarks.rear){
  const pt=s.pt.fromBufferAttribute(v.sharkMesh.geometry.attributes.position,i);
  v.sharkMesh.applyBoneTransform(i,pt).applyMatrix4(v.sharkMesh.matrixWorld);
  y=Math.min(y,pt.y);
 }
 s.floor=y;s.center=x/v.landmarks.front.length;
}
function drawSharkContinuity(a){
 const v=actors[3],p=a?.pose;
 if(!a?.skill||a.resting||!v.standRest||p?.frame==null||hitStates[3]?.pose)return;
 const f=p.frame,k=a.k,d=a.dir,S=THREE.MathUtils.smoothstep;
 if((k===1&&!p.stand)||(k===2&&p.spin==null)||(k===3&&p.flipFrame==null))return;
 const s=v.flow??={bones:[v.pose,...v.sharkMesh.skeleton.bones].map(n=>({
  n,q:n.quaternion.clone(),r:n.rotation.clone(),pos:n.position.clone()
 })),stand:{},pt:new THREE.Vector3()};
 for(const b of s.bones){
  b.q.copy(b.n.quaternion);b.r.copy(b.n.rotation);b.pos.copy(b.n.position);
 }
 s.active=true;
 const pose=v.pose;
 if(k===0){
  // Ease the head into the open jaw, let the tail finish after the torso.
  const open=p.jaw*(1-S(f,4,7)),land=S(f,8,10)*(1-S(f,10,14));
  for(const {n} of s.bones){
   if(n.name==='Head')n.rotateX(-.09*open+.06*land);
   if(n.name==='Body')n.rotateX(-.045*open+.035*land);
   if(n.name==='TailTip')n.rotateX(.13*S(f,8,11)*(1-S(f,11,14)));
  }
  return;
 }
 const frontOnly=f>=5&&f<16;
 if(k===1)sharkSoles(v,s,frontOnly);
 const floor=s.floor,center=s.center;
 const visual=s.visual??={};
 visual.frame=f;visual.recoveryFlex=p.recoveryFlex;
 visual.spin=p.spin;visual.extend=p.extend;visual.rightWeight=undefined;
 visual.flipBend=p.flipBend;visual.flipFrame=p.flipFrame;
 visual.dorsalBend=p.dorsalBend;visual.crouch=p.crouch;
 visual.tailLift=p.tailLift;visual.tailFollow=p.tailFollow;visual.curl=p.curl;
 let stand=null;
 if(k===1){
  stand=visualStand(f,s.stand);
  stand.followThrough=p.stand.followThrough;
  pose.rotation.y=d*stand.turn;pose.rotation.x=stand.pitch;
 }else if(k===2){
  // Exchange feet in the air. Both contacts and the middle revolution
  // retain the original orientation and the same full-turn velocity.
  const t=f/24,u=THREE.MathUtils.clamp(t/.2,0,1),r=THREE.MathUtils.clamp((t-.6)/.2,0,1);
  const right=S(t,.24,.36)*(1-S(t,.44,.56));
  visual.rightWeight=right;
  pose.rotation.z=d*(1-2*right)*.38*p.spin;
  // Monotone ramps with derivatives 0 → 1 and 1 → 0 at the joins.
  const entry=.5*u*u+.65*u*u*(1-u)*(1-u);
  const exit=r-.5*r*r-.65*r*r*(1-r)*(1-r);
  const turns=t<.2?entry:t<=.6?.5+(t-.2)/.2:2.5+exit;
  pose.rotation.y=d*2*Math.PI*turns;
 }else{
  // Ramp out of Idle and carry angular velocity through the rear strike.
  visual.flipBend=p.flipBend*S(f,0,5);
  const h=p.flipFrame-16;
  if(h>=-4&&h<=8){
   const u=h<0?1+h/4:h/8;
   pose.rotation.y+=d*.19*h*(h<0?u*u:(1-u)*(1-u));
  }
 }
 const facing=Math.sign(Math.sin(v.root.rotation.y))||1;
 for(const [bone,q,pos] of v.standRest){
  bone.quaternion.copy(q);bone.position.copy(pos);
  shapeSharkBone(v,bone,a,visual,stand,false,facing);
 }
 if(k===1){
  sharkSoles(v,s,frontOnly);
  pose.position.y+=(floor-s.floor)/v.root.scale.y;
  if(f>=11)pose.position.z+=(center-s.center)*facing/v.root.scale.z;
 }
}
function restoreSharkContinuity(){
 const v=actors[3],s=v.flow;
 if(!s?.active)return;
 for(const {n,q,r,pos} of s.bones){
  n.position.copy(pos);n.quaternion.copy(q);
  if(n===v.pose)n.rotation.set(r.x,r.y,r.z,r.order,false);
 }
 v.root.updateMatrixWorld(true);
 s.active=false;
}
