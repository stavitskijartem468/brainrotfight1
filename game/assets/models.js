const scene3=new THREE.Scene();
const camera3=new THREE.OrthographicCamera(-1,1,1,-1,.1,80);
const renderer3=new THREE.WebGLRenderer({alpha:true,antialias:true});
renderer3.setClearColor(0,0);
renderer3.outputEncoding=THREE.sRGBEncoding;
renderer3.domElement.id='models';
document.body.insertBefore(renderer3.domElement,document.querySelector('header'));
scene3.add(new THREE.HemisphereLight(0xfff3db,0xaabbd0,1.8));
const sun=new THREE.DirectionalLight(0xffe6c1,1.6);sun.position.set(3,6,5);scene3.add(sun);
const actors=[], loader=new THREE.GLTFLoader();
const fighterFiles=['capy','croc','batter','shark','ballerina','elephant','fish-bear','patapim'];
const modelJobs=new Map();
function loadFighter(i){
 if(!modelJobs.has(i))modelJobs.set(i,buildFighter(fighterFiles[i],i).catch(error=>{
  modelJobs.delete(i);
  throw error;
 }));
 return modelJobs.get(i);
}
const loaded={then(...args){return Promise.all(fighterFiles.map((_,i)=>loadFighter(i))).then(...args);}};
async function buildFighter(name,i){
 const file=await loader.loadAsync('models/'+name+'.glb');
 const root=new THREE.Group(),pose=new THREE.Group(),model=file.scene;
 root.add(pose);pose.add(model);scene3.add(root);
 const parts=[];
 const spine={value:new THREE.Vector4()},jaws=[];
 model.traverse(o=>{
  if(!o.isMesh)return;
  o.frustumCulled=false;
  if(i===6&&o.isSkinnedMesh&&o.material.map&&o.geometry.getAttribute('uv2')){
   o.geometry.setAttribute('uv1',o.geometry.getAttribute('uv2'));
   o.material.map.channel=1;
   o.material.map.colorSpace=THREE.SRGBColorSpace;
   o.material.map.needsUpdate=true;
  }
  if(o.morphTargetInfluences)jaws.push(o);
  if(i===2)parts.push(shapeBatter(o));
  if(i===1 && o.morphTargetInfluences){
   o.material=o.material.clone();
   installCrocSpine(o.material,spine);
  }
 });
 if(i===3){
  const {x,y,z}=shark.bodyScale;
  root.scale.set(x,y,z);
 }else if(i===7)root.scale.setScalar(patapimScale);
 else if(i===6)root.scale.setScalar(fishBearScale);
 else if(i===5)root.scale.setScalar(elephantScale);
 else root.scale.setScalar(i===4?ballerinaScale:i===2?batterScale:i===1?1.95:1.26);
 actors[i]={root,pose,spine,spineClock:0,jaws,parts,mixer:new THREE.AnimationMixer(model),clips:file.animations};
 preparePolish(actors[i],i);
 if(i===5)prepareElephantFlow(actors[i]);
 if(i===0)prepareCapyFlow(actors[i]);
 if(i===3)prepareShark(actors[i],model);
 if(i===2)prepareBatFlow(actors[i]);
 if(i===4)prepareBallet(actors[i]);
 if(i===6)prepareFishFlow(actors[i]);
 if(i===1){
  const hover=file.animations.find(c=>c.name==='Hover');
  const shaft=t=>/propeller/i.test(t.name);
  actors[i].rotors=new THREE.AnimationMixer(model);
  actors[i].rotors.clipAction(new THREE.AnimationClip('Rotors',hover.duration,hover.tracks.filter(shaft))).play();
  actors[i].clips=file.animations.map(c=>new THREE.AnimationClip(c.name,c.duration,c.tracks.filter(t=>!shaft(t))));
  prepareCrocFlow(actors[i]);
 }
}
// Cache silhouette vertices so animated contact can be evaluated on the phone.
function contactSamples(mesh){
 const pos=mesh.geometry.attributes.position, indices=mesh.geometry.index;
 const ids=indices?new Set(indices.array):Array.from({length:pos.count},(_,i)=>i);
 const extremes=new Set();
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){
  if(!a&&!b&&!c)continue;
  let best=-Infinity,selected;
  for(const i of ids){
   const dot=pos.getX(i)*a+pos.getY(i)*b+pos.getZ(i)*c;
   if(dot>best){best=dot;selected=i;}
  }
  extremes.add(selected);
 }
 return [...extremes];
}
const contactPoint=new THREE.Vector3();
// Fixed GLB hierarchy. The sampled positions, skin weights and bind data are
// immutable in these rigs. Keep returned bounds independent for projecting callers.
function prepareContacts(actor){
 const entries=[];
 actor.root.traverse(mesh=>{
  if(!mesh.isMesh||((actor===actors[6]||actor===actors[7])&&!mesh.isSkinnedMesh)||(actor===actors[5]&&mesh.name!=='CactusElephant')||['Club','BatArm','FreeArm'].includes(mesh.name))return;
  const samples=mesh.userData.contactSamples??=contactSamples(mesh);
  const matrices=[mesh.matrixWorld];
  if(mesh.isSkinnedMesh){
   matrices.push(mesh.bindMatrix,mesh.bindMatrixInverse);
   for(const bone of mesh.skeleton.bones)matrices.push(bone.matrixWorld);
   matrices.push(...mesh.skeleton.boneInverses);
  }
  entries.push({mesh,samples,matrices,previous:matrices.map(()=>new THREE.Matrix4()),
   box:new THREE.Box3(),valid:false});
 });
 return actor.contacts=entries;
}
function posedBodyBounds(actor){
 const d=online?.perf,t=d?performance.now():0;
 const box=new THREE.Box3();
 actor.root.updateMatrixWorld(true);
 for(const entry of actor.contacts??prepareContacts(actor)){
  const {mesh,samples,matrices,previous}=entry;
  const attrs=mesh.geometry.attributes;
  let same=entry.valid&&entry.position===attrs.position.version&&
   entry.indices===attrs.skinIndex?.version&&entry.weights===attrs.skinWeight?.version;
  for(let j=0;j<matrices.length;j++){
   if(!previous[j].equals(matrices[j])){
    same=false;
    previous[j].copy(matrices[j]);
   }
  }
  if(!same){
   entry.box.makeEmpty();
   for(const i of samples){
    contactPoint.fromBufferAttribute(attrs.position,i);
    if(mesh.isSkinnedMesh)mesh.applyBoneTransform(i,contactPoint);
    entry.box.expandByPoint(contactPoint.applyMatrix4(mesh.matrixWorld));
   }
   entry.valid=true;entry.position=attrs.position.version;
   entry.indices=attrs.skinIndex?.version;entry.weights=attrs.skinWeight?.version;
   if(d)d.vertices+=samples.length;
  }else if(d)d.hits++;
  box.union(entry.box);
 }
 if(d){d.tickBounds++;d.bounds++;d.collision+=performance.now()-t}
 return box;
}
function resolvePosedContact(){
 if(action?.roll?.pass||duel?.attack?.roll?.pass)return;
 if(action?.pairedThrow||duel?.attack?.pairedThrow||counterRoll?.update)return;
 if(action?.pose?.clip==='VineWhip'||duel?.attack?.pose?.clip==='VineWhip')return;
 const player=actors[id],target=actors[opponentId()];
 const a=posedBodyBounds(player),b=posedBodyBounds(target);
 if(a.min.y>=b.max.y||b.min.y>=a.max.y)return;
 const side=Math.sign(enemy-x)||action?.dir||1;
 const allowance=.08*Math.min(a.max.x-a.min.x,b.max.x-b.min.x);
 const excess=(side>0?a.max.x-b.min.x:b.max.x-a.min.x)-allowance;
 if(excess<=0)return;
 if(combatHits.symmetric&&combatHits.paired()){
  const shift=Math.min(excess/2,8+side*x);
  const push=Math.min(excess-shift,8-side*enemy);
  const back=Math.min(excess-push,8+side*x);
  x-=side*back;enemy+=side*push;
  player.root.position.x-=side*back;
  target.root.position.x+=side*push;
  return;
 }
 const previous=x;
 x=Math.max(-8,Math.min(8,x-side*excess));
 player.root.position.x+=x-previous;
 const remaining=excess-Math.abs(x-previous);
 if(remaining>0){enemy=Math.max(-8,Math.min(8,enemy+side*remaining));target.root.position.x=enemy;}
}
// Evaluate the same neck/tail arc as the vertex shader at the striking end.
function crocTip(actor,tail){
 const mesh=actor.jaws[0],geometry=mesh.geometry,positions=geometry.attributes.position;
 const key=tail?'tailTip':'noseTip';
 if(mesh.userData[key]===undefined){
  let index=0;
  for(let i=1;i<positions.count;i++)if((positions.getZ(i)-positions.getZ(index))*(tail?-1:1)>0)index=i;
  mesh.userData[key]=index;
 }
 return crocSurfacePoint(actor,mesh.userData[key]);
}
function crocSurfacePoint(actor,index){
 const mesh=actor.jaws[0],geometry=mesh.geometry;
 const base=new THREE.Vector3().fromBufferAttribute(geometry.attributes.position,index),point=base.clone(),tail=base.z<=0;
 for(const [j,attr] of (geometry.morphAttributes.position||[]).entries()){
  const delta=new THREE.Vector3().fromBufferAttribute(attr,index);
  if(!geometry.morphTargetsRelative)delta.sub(base);
  point.addScaledVector(delta,mesh.morphTargetInfluences[j]);
 }
 const s=actor.spine.value,yaw=tail?s.z:s.x,pitch=tail?s.w:s.y;
 const magnitude=Math.hypot(yaw,pitch),length=tail?.37:.30,sign=tail?-1:1;
 if(magnitude>.0001){
  const axis=new THREE.Vector3(-pitch,yaw,0).divideScalar(magnitude);
  const pivot=new THREE.Vector3(0,.115,tail?-.16:.155),tangent=new THREE.Vector3(0,0,sign);
  const along=Math.min(length,Math.max(0,(base.z-pivot.z)*sign)),angle=magnitude*along/length;
  point.sub(pivot).addScaledVector(tangent,-along).applyAxisAngle(axis,angle).add(pivot)
   .addScaledVector(tangent,length/magnitude*Math.sin(angle))
   .addScaledVector(axis.clone().cross(tangent),length/magnitude*(1-Math.cos(angle)));
 }
 return mesh.localToWorld(point);
}
// Two fighters use skeletal skinning, the others animate their vertices in shaders.
function surfacePoint(actor,mesh,index){
 if(actor===actors[1])return crocSurfacePoint(actor,index);
 const p=new THREE.Vector3().fromBufferAttribute(mesh.geometry.attributes.position,index);
 if(mesh.isSkinnedMesh)mesh.applyBoneTransform(index,p);
 if(actor===actors[2]){
  const body=actor.parts.find(part=>part.mesh===mesh);
  const y=p.y,leg=mesh.geometry.attributes._rigpart.getZ(index);
  const axis=new THREE.Vector3(1,0,0);
  function pivot(height,angle){
   const origin=new THREE.Vector3(0,height,-.055);
   p.sub(origin).applyAxisAngle(axis,angle).add(origin);
  }
  pivot(.33,-2.7*body.kick.value*Math.max(0,leg)+body.stride.value*leg);
  pivot(.31,body.hip.value*THREE.MathUtils.smoothstep(y,.22,.37));
  pivot(.085,body.ankle.value*THREE.MathUtils.smoothstep(y,.04,.16));
  const lower=THREE.MathUtils.clamp(y-.055,0,.135),upper=THREE.MathUtils.clamp(y-.19,0,.135);
  p.y+=(lower+upper)*(Math.cos(body.squat.value)-1);
  p.z+=(lower-upper)*Math.sin(body.squat.value);
 }
 return mesh.localToWorld(p);
}
function attachSpark(b){
 const actor=actors[b.receiver??opponentId()];
 const point=new THREE.Vector3(b.x,b.y,b.z||0);
 let best=Infinity,anchor;
 actor.root.traverse(mesh=>{
  if(!mesh.isMesh||!(mesh.isSkinnedMesh||mesh===actor.jaws[0]||mesh.name==='Body'))return;
  const g=mesh.geometry,ids=g.index, count=ids?ids.count:g.attributes.position.count;
  const stride=Math.max(1,Math.floor(count/512));
  for(let n=0;n<count;n+=stride){
   const index=ids?ids.getX(n):n;
   const distance=surfacePoint(actor,mesh,index).distanceToSquared(point);
   if(distance<best){best=distance;anchor={actor,mesh,index};}
  }
 });
 return anchor;
}
const arenaGridHeight=1.444508;
const jumpSoles24=[[0.00024, 0.00024, 0.08879, 0.48358, 0.79031, 0.98405, 1.06599, 1.03494, 0.88201, 0.61667, 0.23865, 0.00024, 0.00024, 0.00024, 0.00024], [0.1666, 0.18743, 0.33192, 0.48142, 0.61493, 0.7227, 0.78508, 0.79314, 0.73617, 0.62054, 0.44315, 0.27391, 0.15882, 0.26554, 0.32679], [0.00019, 0.00019, 0.03634, 0.29805, 0.48902, 0.60926, 0.65877, 0.63755, 0.5456, 0.38292, 0.14951, 0.00019, 0.00019, 0.00019, 0.00019], [0.0, -0.00303, -0.11354, 0.2469, 0.57048, 0.81009, 0.95786, 1.00517, 0.94045, 0.68821, 0.26929, 0.0, 0.0, 0.0, 0.0], [-0.0001, -0.00012, 0.07734, 0.64111, 1.05265, 1.31195, 1.4183, 1.37241, 1.17429, 0.82394, 0.32134, -0.0, -0.00015, -5e-05, -1e-05]];
function alignArenaPose(v,i,state){
 const reaction=hitStates[i];
 if(state.clip==='ThrownOver'||reaction?.strength==='strong'&&reaction.pose){
  const lift=state.clip==='ThrownOver'?(state.height||0):0;
  v.root.position.y+=lift-posedBodyBounds(v).min.y;
  return;
 }
 if(i>=5)return;
 if(state.clip==='HalfJump'){
  const time=state.time,frame=Math.max(0,Math.min(14,time*24-1));
  const index=Math.floor(frame),samples=jumpSoles24[i];
  const raw=THREE.MathUtils.lerp(samples[index],samples[Math.min(index+1,14)],frame-index);
  const u=THREE.MathUtils.clamp((time-.12)/.36,0,1);
  const base=i===1?.42:0;
  const target=base+(arenaGridHeight*.58-base)/.86*4*u*(1-u);
  v.root.position.y+=target-raw;
 }
 if(i===1&&state.clip!=='HalfJump')v.root.position.y+=.10*(1-(state.clip==='GroundPress'?THREE.MathUtils.smoothstep(state.time,0,.16):0));
 if(state.clip==='GroundPress'&&i!==1){
  const box=posedBodyBounds(v);
  v.root.position.y-=box.min.y;
 }
}
function drawModels(w,h,floor,dt,playerRise,rotorDt=dt){
 if(!actors[id]||!actors[opponentId()])return;
 const diagnostic=online?.perf;
 const poseStart=diagnostic?performance.now():0;
 const collisionBefore=diagnostic?.collision;
 const ratio=temple.renderScale(w,h),rw=Math.max(1,Math.round(w*ratio)),rh=Math.max(1,Math.round(h*ratio));
 if(renderer3.domElement.width!==rw||renderer3.domElement.height!==rh)renderer3.setSize(rw,rh,false);
 applyCameraProjection(w,h,floor);
 actors.forEach((v,i)=>{
  if(i===3)resetSharkStand(v);
  const player=i===id,a=player?action:duel?.attack,state=(hitStates[i]?.strength==='throw'?hitStates[i].pose:null)||a?.pose||(player?verticalPose:victimPose);
  v.root.visible=player||i===opponentId();
  if(!v.root.visible)return;
  if(i===2){
   const facing=Math.sign(enemy-x)||1;
   const cycle=Math.fround(1.16666675);
   v.stepPhase=(v.stepPhase||0)+dt*(move?2*Math.PI/cycle:5);
   if(duel&&!player)asOpponent(()=>animateBatter(v,state));else animateBatter(v,state);
   return;
  }
  const facing=state.facing||a?.dir||(player?(Math.sign(enemy-x)||1):(Math.sign(x-enemy)||-1));
  const clip=state.clip||(i===1?'Hover':(player?move:i===duel?.cpu?duel.intent:0)&&!jump&&!a?((player?move:duel.intent)*facing>0?'WalkForward':'WalkBackward'):'Idle');
  if(v.name!==clip){
   v.anim?.stop();v.hover?.stop();v.anim=v.mixer.clipAction(THREE.AnimationClip.findByName(v.clips,clip));v.anim.play();v.name=clip;

  }
  if(state.time!=null){v.anim.paused=true;v.anim.time=Math.min(state.time,v.anim.getClip().duration-1e-6);v.mixer.update(dt);}else {v.anim.paused=false;v.mixer.update(dt);}
  if(i===7){
   const roots=v.root.getObjectByName('BindingRoots');
   roots.visible=clip==='RootBind'&&!!a?.rootTarget;
   if(roots.visible){
    roots.geometry.boundingBox??=new THREE.Box3().setFromBufferAttribute(roots.geometry.attributes.position);
    const bounds=roots.geometry.boundingBox;
    const centerX=(bounds.min.x+bounds.max.x)/2;
    roots.position.x=(a.rootTarget.x-(player?x:enemy))*facing/patapimScale-centerX;
   }
  }
  if(i===6){
   v.root.getObjectByName('BubbleProjectile').visible=false;
   // These clips already translate Body. The controller owns horizontal travel.
   v.pose.position.x=clip==='SwimDive'||clip==='TailSpringKick'||clip==='PawTailSpin'?-v.fishFlow.bones.Body.position.x:0;
  }
  if(i===5){
   const flowerOffset=a?.bloom ? (a.bloom.x-(player?x:enemy))*facing/elephantScale-.77 : 0;
   const shift=clip==='CactusBloom';
   const previous=v.flowerOffset||0;
   if(shift||previous){
    v.pose.traverse(node=>{
     if(/^RisingCactus[0-2]$/.test(node.name)){
      node.position.x+=shift?flowerOffset-previous:-previous;
     }
    });
   }
   v.flowerOffset=shift?flowerOffset:0;
   const thorn=v.root.getObjectByName('ThrownThorn');
   if(thorn)thorn.visible=clip==='ThornPitch'&&state.time<50/60;
  }
  const reaction=state.clip==='ThrownOver'?null:hitStates[i]?.pose;
  if(v.reactionName!==reaction?.clip){
   v.reaction?.stop();
   v.reactionName=reaction?.clip;
   v.reaction=reaction?v.mixer.clipAction(THREE.AnimationClip.findByName(v.clips,reaction.clip)):null;
   if(v.reaction){v.reaction.play();v.reaction.paused=true;}
  }
  if(v.reaction){
   v.reaction.time=Math.min(reaction.time,v.reaction.getClip().duration-1e-6);
   v.mixer.update(0);
  }
  v.root.position.set(player?x:enemy,(i===1?.32:0)+(player?playerRise:0)+(state.height||0)+(state.heightFraction||0)*fighterHeight[i],state.foregroundOffset||0);
  v.root.rotation.set(0,i>=5?(facing>0?0:Math.PI):facing*Math.PI/2,0);
  v.pose.rotation.order='YXZ';v.pose.rotation.set(state.pitch||0,state.yaw||0,state.bank||0);

  if(i===1){
   v.rotors.update(rotorDt);
   updateCrocSpine(v,clip,state,a,reaction,player&&move&&!a?move*facing:0,reaction?.frozen?0:dt);
  }
  if(i===1 && (state.weights||clip==='Hover'))for(const mesh of v.jaws)
   for(let j=0;j<mesh.morphTargetInfluences.length;j++)mesh.morphTargetInfluences[j]=state.weights?.[j]||0;
 });
 for(const i of [id,opponentId()])alignArenaPose(actors[i],i,i===id?(action?.pose||verticalPose):victimPose);
 if(active&&!(rebalance&&duel?.cpu===4&&duel.attack?.skill&&duel.attack.k===0)&&!(id===4&&action?.skill&&action.k===0)&&!action?.pose?.stand&&!counterRoll?.hit&&!(verticalPose.clip==='JumpOver'&&verticalPose.airborne)&&!(action?.roll?.crossed&&victimPose.clip==='ThrownOver')){
  if(duel?.cpu===6&&duel.attack?.skill&&duel.attack.k>0)asOpponent(resolvePosedContact);
  else resolvePosedContact();
 }
 const reversePoses=combatHits.paired()&&id>duel.cpu;
 if(!reversePoses)applyAttackPose(dt);
 if(duel&&active)asOpponent(()=>applyAttackPose(dt));
 if(reversePoses)applyAttackPose(dt);
 combatHits.resolve();
 if(active&&duel)online?.walk?.sample(w,h,floor);
 if(diagnostic)diagnostic.animation+=performance.now()-poseStart-(diagnostic.collision-collisionBefore);
 if(active&&online&&!online.paint){
  if(performance.now()<online.budgetEnd)return;
  online.paint=true;
  const roofStart=diagnostic?performance.now():0;
  if(!online.walk||online.walk.mode==="original")drawRooftop(w,h,floor);
  if(diagnostic)diagnostic.render+=performance.now()-roofStart;
 }
 const renderStart=diagnostic?performance.now():0;
 const weight=cameraRig.current?.foreground??0;
 const foreground=weight?actors[weight>0?id:opponentId()].root:null;
 const depth=foreground?.position.z;
 if(foreground)foreground.position.z+=.52*Math.abs(weight);
 const falling=knockout&&actors[knockout.fallen]?.root;
 const poseBeforeFall=falling?.rotation.clone();
 if(falling)falling.rotateOnWorldAxis(new THREE.Vector3(0,0,1),-knockout.tilt);
 try{
  if(!online||online.paint){
   diagnostic?.gpuStart();
   try{drawWithRecovery();}finally{diagnostic?.gpuEnd();}
   if(online?.metrics)online.metrics.frames++;
   if(diagnostic){
    diagnostic.render+=performance.now()-renderStart;
    diagnostic.painted=true;
    diagnostic.draws=renderer3.info.render.calls;
    diagnostic.triangles=renderer3.info.render.triangles;
   }
  }
 }finally{
  if(falling)falling.rotation.copy(poseBeforeFall);
 }
 if(foreground){foreground.position.z=depth;foreground.updateMatrixWorld(true);}
}
function applyAttackPose(dt){
 if(id===6&&action?.skill&&action.k===2)swimStrike(action);
 if(active&&id===7&&action?.pose?.clip==='VineWhip')poseVineWhip(action);
 if(active&&id===0&&opponentId()===1&&!action?.pairedThrow&&!action?.comet&&action?.contactTime!==undefined&&
    [1,2].includes(action.k)&&action.t<=17/24&&!action.roll?.crossed){
  const shell=posedBodyBounds(actors[0]),target=posedBodyBounds(actors[1]);
  const gap=action.dir>0?target.min.x-shell.max.x:shell.min.x-target.max.x;
  actors[0].root.position.x+=action.dir*Math.min(.65,Math.max(0,gap)+.025);
 }
 if(active&&id===1&&action?.strike){
  const a=action,m=a.strike,v=actors[1],tip=crocTip(v,a.k===1);
  const tailInRange=a.k===1&&Math.abs(enemy-a.origin)<=contactSpacing+.82;
  const reach=tailInRange?1.15:.8;
  const blend=tailInRange&&m.ready?1:m.pulse;
  const dx=Math.max(-reach,Math.min(reach,m.x-tip.x))*blend;
  const dy=Math.max(-.45,Math.min(.45,m.y-tip.y))*blend;
  v.root.position.x=Math.max(-8,Math.min(8,v.root.position.x+dx));
  v.root.position.y+=dy;
  const contact=crocTip(v,a.k===1);
  const verticalPoseActive=['GroundPress','HalfJump','JumpOver'].includes(victimPose.clip);
  const distance=verticalPoseActive?Math.abs(contact.x-m.x):Math.hypot(contact.x-m.x,contact.y-m.y);
  if(m.ready&&!a.hit&&!a.meleeChecked&&distance<.12){
   a.meleeChecked=true;
   if(!crocMeleeDodged(a.k,victimPose,fighterHeight[opponentId()])){
   bursts.push({x:contact.x,y:contact.y,z:contact.z,age:0,spark:true,strong:true,duration:5/24});
   a.damage();
   }
  }
 }
 if(active&&id===4&&action){
  if(action.skill&&(action.k===0||action.k===3))actors[4].root.position.z=.32;
  poseBallerinaContact(action);
 }
 if(id===2&&action?.skill&&action.k>=1)checkSpinningClub(action);
 if(actors[3]?.root.visible&&(!duel||id===3)&&!['strong','throw'].includes(hitStates[3]?.strength))poseSharkAttack(actors[3],id===3?action:null,dt);

}

// Render-only offsets. Controllers, contact queries and camera use the original pose.
function drawWithRecovery(){
 const undo=[];
 const smooth=THREE.MathUtils.smoothstep;
 const pulse=(t,a,b,c)=>smooth(t,a,b)*(1-smooth(t,b,c));
 function save(node){
  const p=node.position.clone(),q=node.quaternion.clone(),s=node.scale.clone(),visible=node.visible;
  undo.push(()=>{node.position.copy(p);node.quaternion.copy(q);node.scale.copy(s);node.visible=visible;});
 }
 function apply(i,a){
  if(!a?.skill||!a.pose||hitStates[i]?.pose)return;
  const v=actors[i],p=a.pose;
  const t=a.pairTime;
  function offset(name,dy,angle,axis='x'){
   const node=v.pose.getObjectByName(name);
   if(!node)return;
   save(node);
   node.position.y+=dy;
   node.rotation[axis]+=angle;
  }
  if(i===0&&p.clip==='RollStand'){
   const roll=a.k===1&&a.sweep&&t>.62;
   const comet=a.k===2&&a.connected&&p.flight===1;
   if(!roll&&!comet)return;
   // Use landing progress, including the first contact sample before afterHit.
   const u=roll?(t-.62)/.42:p.time/.12;
   const load=roll ? pulse(u,0,.22,.61):1-smooth(u,.10,.72);
   const release=pulse(u,.28,.64,1);
   const nod=(roll ? pulse(u,.06,.33,.72):pulse(u,0,.25,.77))-.42*pulse(u,.48,.76,1);
   const drop=(roll ? .026 : .035)*load-.011*release;
   offset('Shell',-drop,.043*load-.018*release);
   offset('Head',-drop-.022*nod,.135*nod);
   offset('Jaw',-drop-.022*nod,.135*nod);
   for(const side of ['L','R']){
    offset('Fore'+side,0,-.105*load+.035*release);
    offset('Hind'+side,0,.075*pulse(u,.06,.32,.83));
   }
  }else if(i===5&&a.k===1&&p.clip==='SandalSlide'){
   drawGroundSlide(v,a,null,save);
  }else if(i===5&&a.k===1&&a.pairedThrow&&p.clip==='LowTripStrike'){
   const phase=hitStates[i===id?opponentId():id]?.pose?.time;
   if(phase==null)return;
   drawGroundSlide(v,a,phase,save);
   if(phase<=.61)return;
   const lean=pulse(phase,.61,.74,.95)-.24*pulse(phase,.82,.94,1.04);
   const nod=pulse(phase,.65,.79,.98)-.32*pulse(phase,.86,.97,1.04);
   const curl=pulse(phase,.69,.84,1.01)-.38*pulse(phase,.87,.98,1.04);
   offset('Cactus',-.012*lean,-.03*lean,'z');
   offset('Shoulders',-.019*lean,-.048*lean,'z');
   offset('ElephantHead',-.018*lean-.012*nod,-.105*nod,'z');
   offset('TrunkCurl',0,.29*curl,'z');
  }else if(i===2&&a.k===2&&a.sweep?.batter&&t>0&&t<1.04){
   const wrap=pulse(t,0,.105,.49), open=pulse(t,.40,.63,.83);
   const brace=pulse(t,.59,.775,1.04);
   const body=v.parts.find(part=>part.mesh.name==='Body');
   for(const key of ['hip','ankle','squat','stride','kick']){
    const uniform=body[key],old=uniform.value;
    undo.push(()=>{uniform.value=old;});
   }
   for(const part of v.parts)save(part.mesh);
   // Match incoming angular velocity at the handoff and ease back to
   // the authored three turns before the body starts to rise.
   save(v.pose);
   const u=Math.min(1,t/.56);
   v.pose.rotateY(-a.dir*6*Math.PI/.44*t*(1-u)**5);
   poseLimbs(v,{hip:.055*wrap+.19*brace-.048*pulse(t,.81,.94,1.04),
    squat:.23*wrap+.52*brace,stride:.15*open,
    swing:.43*wrap+.59*open,grasp:.022*wrap+.012*open},0);
  }
 }
 try{
  if(actors[0])drawCapyFlow(id===0?action:duel?.cpu===0?duel.attack:null);
  apply(id,action);
  if(duel)apply(duel.cpu,duel.attack);
  if(actors[6])drawFishFlow(id===6?action:duel?.cpu===6?duel.attack:null);
  if(actors[4])drawBallet(id===4?action:duel?.cpu===4?duel.attack:null);
  if(actors[3])drawSharkContinuity(id===3?action:duel?.cpu===3?duel.attack:null);
  if(actors[1])drawCrocFlow(id===1?action:duel?.cpu===1?duel.attack:null);
  if(actors[5])drawElephantFlow(id===5?action:duel?.cpu===5?duel.attack:null);
  if(actors[7])drawPatFoliage(id===7?action:duel?.cpu===7?duel.attack:null);
  applyPolish(id,action);
  if(duel)applyPolish(duel.cpu,duel.attack);
  if(actors[2])drawBatFlow(id===2?action:duel?.cpu===2?duel.attack:null);
  if(!temple.live)roofPilot.beforeRender();
  combatTrails.draw();
  if(active&&duel&&online?.walk)online.walk.paint();
  else if(temple.live)temple.draw((scene,camera)=>renderer3.render(scene,camera));
  else renderer3.render(scene3,camera3);
 }finally{
  if(actors[2])restoreBatFlow();
  restorePolish(actors[id]);
  if(duel)restorePolish(actors[duel.cpu]);
  if(actors[7])restorePatFoliage();
  if(actors[5])restoreElephantFlow();
  if(actors[1])restoreCrocFlow();
  if(actors[3])restoreSharkContinuity();
  if(actors[4])restoreBallet();
  if(actors[6])restoreFishFlow();
  for(let j=undo.length-1;j>=0;j--)undo[j]();
  if(actors[0])restoreCapyFlow();
  if(undo.length){
   actors[id].root.updateMatrixWorld(true);
   actors[opponentId()].root.updateMatrixWorld(true);
  }
 }
}

// Keep the paired controller for hit tests. Draw the grounded part of the
// authored slide through the exchange instead of restarting a sandal kick.
function drawGroundSlide(v,a,phase,save){
 const smooth=THREE.MathUtils.smoothstep;
 const paired=phase!=null;
 const time=paired ? Math.min(1.52,.46+phase*1.55) : a.pose.time;
 if(!v.slideSamples){
  const clip=v.clips.find(c=>c.name==='SandalSlide');
  v.slideSamples=clip.tracks.map(track=>{
   const [name,key]=track.name.split('.');
   return {node:v.pose.getObjectByName(name),key,sample:track.createInterpolant(),dust:name.startsWith('BrakeDust')};
  });
 }
 // Blend directly between two planted poses. The intervening jump
 // keys lift the leading sandal and would read as a separate kick.
 const entering=time<.46;
 const weight=smooth(time,.055,.41);
 const saved=new Set();
 for(const {node,key,sample,dust} of v.slideSamples){
  if(!paired&&dust)continue;
  if(!saved.has(node)){save(node);saved.add(node);}
  if(entering){
   node[key].fromArray(sample.evaluate(0));
   const target=node[key].clone().fromArray(sample.evaluate(.46));
   if(key==='quaternion')node[key].slerp(target,weight);
   else node[key].lerp(target,weight);
  }else node[key].fromArray(sample.evaluate(time));
 }
 const behind=paired ? 1-smooth(phase,.45,.72) : smooth(time,.12,.44)*(1-smooth(time,1.22,1.52));
 save(v.pose);
 v.pose.position.z-=a.dir*.76*behind/elephantScale;
 if(paired){
  const motion=v.pose.getObjectByName('Motion');
  save(motion);
  motion.quaternion.identity();
  motion.position.set(0,0,0);
  v.pose.position.y-=a.pose.height/elephantScale;
  v.pose.rotation.y=Math.PI*smooth(phase,.265,.763);
 }
}

// Capybara render pass. The seven bones are siblings, including the jaw.
// Sample the GLB directly so the combat mixer and its clock stay untouched.
function prepareCapyFlow(v){
 const names=['Shell','Head','Jaw','ForeL','ForeR','HindL','HindR'];
 const nodes=names.map(name=>v.pose.getObjectByName(name));
 const clips={};
 for(const c of v.clips){
  if(!['RollHop','RollCycle','RollStand'].includes(c.name))continue;
  const tracks=[];
  for(const track of c.tracks){
   const [name,key]=track.name.split('.');
   const n=nodes[names.indexOf(name)];
   if(n)tracks.push({value:n[key],sample:track.createInterpolant()});
  }
  clips[c.name]={tracks,duration:c.duration};
 }
 v.capyFlow={nodes,clips,motion:v.pose.getObjectByName('Basic_attack_motion'),active:false,
  saved:[...nodes,v.pose].map(n=>({n,p:n.position.clone(),q:n.quaternion.clone(),r:n.rotation.clone(),s:n.scale.clone()}))};
}
function drawCapyFlow(a){
 const v=actors[0],s=v.capyFlow,p=a?.pose;
 if(!p||hitStates[0]?.pose||!v.root.visible)return;
 const passed=a.resting&&a.roll?.pass&&v.name==='Idle';
 if(!passed&&v.name!==p.clip)return;
 const t=p.time,P=polishPulse,S=THREE.MathUtils.smoothstep;
 const [shell,head,jaw,fl,fr,hl,hr]=s.nodes;
 if(!passed&&!s.clips[p.clip]&&!['NoseJab','PawTap','PawSweep','ShellCheck','CoconutThrow'].includes(p.clip))return;
 for(const b of s.saved){
  b.p.copy(b.n.position);b.q.copy(b.n.quaternion);b.r.copy(b.n.rotation);b.s.copy(b.n.scale);
 }
 s.active=true;
 // An evaded roll has already turned during RollStand. Keep that facing
 // through the recovery hold instead of flipping twice before control returns.
 if(passed){
  v.pose.rotation.y=a.dir*Math.PI;
  return;
 }
 let drop=0,nod=0,tilt=0,lag=0;
 if(s.clips[p.clip]){
  const clip=s.clips[p.clip];
  let phase;
  if(p.clip==='RollHop'){
   phase=t/.22;
   // Ease the takeoff without moving the transition into the ground roll.
   phase*=.70+.30*S(phase,0,.42);
  }else if(p.clip==='RollStand'){
   phase=t/.12;
  }else if(a.k===2){
   // Two turns. Start while tucked and brake before RollStand, instead of
   // accelerating until the last airborne sample.
   const u=THREE.MathUtils.clamp((a.t-.20)/.28,0,1);
   phase=2*u*u*(3-2*u);
  }else{
   phase=t/.31;
   const r=a.roll;
   if(r&&!a.pairedThrow){
    if(r.pass){
     const start=(r.pass.from-a.origin)*a.dir/1.76;
     const u=S(a.t-.22,r.pass.progress,.31);
     phase=start+(Math.round(start)+2-start)*u;
    }else if(r.blocked||!r.crossed){
     // A partial turn held against a wall used to snap upright on exit.
     const turns=r.travel/1.76;
     const u=THREE.MathUtils.clamp((a.t-.22)/(r.blocked?.34:.24),0,1);
     phase=Math.max(1,Math.round(turns))*u*u*(3-2*u);
    }
   }
  }
  const time=clip.duration*(p.clip==='RollCycle'?phase%1:THREE.MathUtils.clamp(phase,0,1));
  for(const track of clip.tracks)track.value.fromArray(track.sample.evaluate(time));
  // Existing RollStand recovery is applied once, after this base sample.
  return;
 }
 if(p.clip==='NoseJab'||p.clip==='PawTap'||p.clip==='PawSweep'){
  // Cancel the embedded advance only for planted feet, leaving the striking
  // paw and the fighter's world displacement untouched.
  const advance=s.motion.position.z;
  const planted=THREE.MathUtils.clamp(advance+(v.root.position.x-a.origin)*a.dir/v.root.scale.x,0,advance);
  hl.position.z-=planted;hr.position.z-=planted;
  if(p.clip!=='PawSweep')fl.position.z-=planted;
  if(p.clip!=='PawTap')fr.position.z-=planted;
  if(p.clip==='NoseJab'){
   const load=P(t,0,.035,.073),follow=P(t,.084,.118,.18);
   drop=.013*load+.008*follow;tilt=.045*load-.026*follow;
   lag=-.012*load+.014*follow;nod=.045*follow;
  }else{
   const sweep=p.clip==='PawSweep';
   const weight=sweep?P(t,0,.095,.24):P(t,0,.08,.22);
   drop=(sweep?.026:.014)*weight;
   shell.rotation.z+=(sweep?-.054:.048)*weight;
   shell.position.x+=(sweep?.012:-.012)*weight;
   nod=(sweep?-.054:.035)*weight;
  }
 }else if(p.clip==='ShellCheck'){
  const push=P(t,0,.038,.102),land=P(t,.174,.226,.27);
  drop=.024*push+.019*land;tilt=.07*push-.048*land;
  nod=.065*land;lag=-.018*push+.015*land;
  fl.rotation.x-=.11*push;fr.rotation.x-=.11*push;
  hl.rotation.x+=.10*land;hr.rotation.x+=.10*land;
 }else{
  const load=P(t,.01,.16,.34),settle=P(t,.45,.51,.60);
  drop=.019*load+.015*settle;tilt=-.042*load+.038*settle;
  nod=-.065*load+.08*settle;lag=.012*settle;
  fl.rotation.x-=.077*settle;fr.rotation.x-=.077*settle;
  hl.rotation.x+=.065*load;hr.rotation.x+=.065*load;
 }
 shell.position.y-=drop;shell.rotation.x+=tilt;
 head.position.y-=drop;head.position.z+=lag;head.rotation.x+=nod;
 // Preserve the animated mouth opening about the head pivot.
 const dy=jaw.position.y-drop-head.position.y,dz=jaw.position.z+lag-head.position.z;
 jaw.position.y=head.position.y+dy*Math.cos(nod)-dz*Math.sin(nod);
 jaw.position.z=head.position.z+dy*Math.sin(nod)+dz*Math.cos(nod);
 jaw.rotation.x+=nod;
}
function restoreCapyFlow(){
 const v=actors[0],s=v.capyFlow;
 if(!s.active)return;
 for(const {n,p,q,r,s:scale} of s.saved){
  n.position.copy(p);n.scale.copy(scale);
  n.rotation.copy(r);n.quaternion.copy(q);
 }
 v.root.updateMatrixWorld(true);
 s.active=false;
}

// Render only. Keep the mixer pose for collision sampling, including the
// shader angles that crocSurfacePoint uses for the two melee contacts.
const crocSalvoRelease=new WeakMap();
function prepareCrocFlow(v){
 const find=name=>v.pose.getObjectByName(name);
 const hover=v.clips.find(c=>c.name==='Hover');
 const body=find('Basic_attack_motion'),pitch=find('Pitch_pivot'),lift=find('Hover');
 v.crocFlow={body,pitch,lift,active:false,clock:0,hoverTime:0,
  period:hover.duration,
  bob:hover.tracks.find(t=>t.name==='Hover.position').createInterpolant(),
  rock:hover.tracks.find(t=>t.name==='Pitch_pivot.quaternion').createInterpolant(),
  wave:new THREE.Vector4(),spine:new THREE.Vector4(),q:new THREE.Quaternion(),
  saved:[body,pitch,lift].map(n=>({n,p:n.position.clone(),q:n.quaternion.clone()})),
  jaws:v.jaws.map(m=>({values:m.morphTargetInfluences,copy:m.morphTargetInfluences.slice()}))};
}
function drawCrocFlow(a){
 const v=actors[1],s=v.crocFlow;
 if(!v.root.visible)return;
 // Hover remains live during specials. Carry its most recent sample into
 // a basic attack with the existing rotor clock, without seeking either mixer.
 if(v.name==='Hover'){
  s.clock=v.rotors.time;s.hoverTime=v.anim.time;
 }
 if(!a?.pose||hitStates[1]?.pose||a.pairedThrow)return;
 const t=a.t,k=a.k,P=polishPulse,S=THREE.MathUtils.smoothstep;
 if(a.skill?v.name!=='Hover':v.name!==basics[1][k].clip)return;
 const spine=v.spine.value;
 s.active=true;
 for(const b of s.saved){b.p.copy(b.n.position);b.q.copy(b.n.quaternion);}
 for(const b of s.jaws)for(let i=0;i<b.values.length;i++)b.copy[i]=b.values[i];
 s.spine.copy(spine);
 const phase=v.spineClock;
 let finish=0;
 if(!a.skill){
  const move=basics[1][k],end=move.duration;
  const entry=1-S(t,0,move.hit-.012);
  if(entry>0){
   const time=(s.hoverTime+v.rotors.time-s.clock)%s.period;
   s.lift.position.fromArray(s.bob.evaluate(time)).multiplyScalar(entry);
   s.pitch.quaternion.slerp(s.q.fromArray(s.rock.evaluate(time)),entry);
  }
  // The control windows end before the final GLB keys. Close the residual
  // translation and rotation on the return stroke only.
  finish=S(t,move.hit+.04,end);
  const close=S(t,end-.045,end);
  s.body.position.multiplyScalar(1-close);
  s.body.quaternion.slerp(s.q.identity(),close);
  if(k===0){
   const load=P(t,0,.03,.066),settle=P(t,.11,.14,end);
   s.pitch.rotateX(.046*load-.032*settle);
   spine.y+=.07*P(t,.012,.046,.073)-.043*settle;
  }else if(k===1){
   const open=P(t,.008,.063,move.hit),settle=P(t,.14,.176,end);
   s.pitch.rotateX(-.048*open+.032*settle);
   spine.y+=.06*open-.066*settle;
   for(const b of s.jaws){
    const jaw=b.values;
    jaw[0]=(jaw[0]+.13*open)*(1-S(t,.081,move.hit));
    jaw[2]=jaw[0]*jaw[1];
   }
  }else if(k===2){
   const wind=P(t,0,.056,.113),follow=P(t,.17,.212,end);
   s.body.rotateZ(-.073*wind+.047*follow);
   spine.x+=.094*wind;spine.z-=.125*P(t,.172,.229,end);
  }else{
   const wind=P(t,0,.048,.095),settle=P(t,.15,.197,end);
   s.pitch.rotateX(.036*wind-.032*settle);
   spine.w+=.09*P(t,.15,.21,end);
  }
 }else if(k===0){
  const brace=P(t,.018,.071,.149),recover=P(t,.22,.306,.523);
  s.pitch.rotateX(-.083*brace+.053*recover);
  spine.y-=.107*P(t,.04,.097,.153);
  spine.w+=.114*P(t,.215,.35,.535);
  finish=S(t,.369,spec_bite.recoverEnd);
 }else if(k===1){
  const bank=P(t,.025,.104,.211),unwind=P(t,.303,.366,.533);
  s.pitch.rotateZ(-.069*bank+.043*unwind);
  spine.y+=.086*bank-.065*unwind;
  spine.z-=.135*P(t,.076,.155,.233);
  spine.w+=.14*P(t,.319,.433,.565);
  finish=S(t,.418,spec_tail_strike.recoverEnd);
 }else if(k===2){
  // The existing Pitch_pivot release impulse is applied later by applyPolish.
  spine.y-=.072*P(t,.085,.185,.282);
  spine.w+=.089*P(t,.365,.442,.565);
 }else{
  const shot=crocSalvoRelease.get(a);
  if(shot!==undefined){
   const age=t-spec_rocket_ability.shots[shot].launch;
   const pulse=P(age,0,.031,.094);
   s.pitch.rotateX(-.042*pulse);
   s.pitch.rotateZ((shot%2?-1:1)*.021*pulse);
   spine.w+=.055*P(age,.012,.05,.098);
  }
 }
 if(finish>0){
  // Remove only the attack contribution, keeping the live flight wave.
  spine.lerp(s.wave.set(.13*Math.sin(phase),.07*Math.cos(phase),
   -.234*Math.sin(phase-.9),-.13*Math.cos(phase-.8)),finish);
 }
}
function restoreCrocFlow(){
 const v=actors[1],s=v.crocFlow;
 if(!s.active)return;
 for(const b of s.saved){b.n.position.copy(b.p);b.n.quaternion.copy(b.q);}
 for(const b of s.jaws)for(let i=0;i<b.values.length;i++)b.values[i]=b.copy[i];
 v.spine.value.copy(s.spine);
 v.root.updateMatrixWorld(true);
 s.active=false;
}

// Additive presentation only. Motion, sole placement, projectiles and the
// three target-anchored cactus roots stay under the original controllers.
function prepareElephantFlow(v){
 const parts={},saved=[];
 for(const name of ['Shoulders','ElephantHead','TrunkCurl','FrontUpper','RearUpper',
  'FrontLegs','RearLeg','CactusFlower0','CactusFlower1','CactusFlower2','CactusFlower3','CactusFlower4']){
  const n=parts[name]=v.pose.getObjectByName(name);
  saved.push({n,q:n.quaternion.clone(),p:n.position.clone()});
 }
 v.elephantFlow={parts,saved,active:false};
}
function drawElephantFlow(a){
 const v=actors[5],s=v.elephantFlow;
 if(!a?.pose?.clip||a.resting||hitStates[5]?.pose||!v.root.visible)return;
 const t=a.t,k=a.k+(a.skill?4:0),P=polishPulse,S=THREE.MathUtils.smoothstep;
 const b=s.parts;
 s.active=true;
 for(const entry of s.saved){
  entry.p.copy(entry.n.position);entry.q.copy(entry.n.quaternion);
 }
 let load=0,head=0,curl=0,bend=0;
 if(k===0){
  // Head leads the tip. Leave a clean interval around the actual jab.
  load=P(t,0,.037,.094);
  head=.058*load-.043*P(t,.14,.167,.216);
  curl=-.14*P(t,.019,.066,.103)+.17*P(t,.143,.184,.22);
 }else if(k===1){
  const wind=P(t,0,.049,.112),settle=P(t,.155,.196,.25);
  load=wind+.58*settle;bend=.054*wind;
  head=-.075*wind+.048*settle;
  curl=.17*P(t,.022,.073,.118)-.16*P(t,.16,.212,.25);
 }else if(k===2){
  // RearSandal is already planted. Flex above it and keep the original
  // shoulder follow-through from applyPolish.
  load=P(t,0,.046,.108);
  b.RearUpper.rotateZ(.069*load);
  b.RearLeg.rotateZ(-.038*load);
  curl=.115*P(t,.153,.197,.24);
 }else if(k===3){
  const brace=P(t,0,.054,.118),release=P(t,.164,.203,.26);
  load=brace+.72*release;bend=.078*brace-.05*release;
  head=-.048*brace+.056*release;
  curl=.12*P(t,.024,.083,.12)-.15*P(t,.164,.221,.26);
 }else if(k===4){
  // Finish preparation before pickup and clear the whole release interval.
  load=P(t,.012,.175,.365);
  head=-.058*P(t,.028,.194,.36)+.047*P(t,.89,.989,1.173);
  curl=.119*P(t,.062,.236,.368)-.17*P(t,.937,1.058,1.226);
 }else if(k===5){
  const phase=a.pairedThrow?hitStates[id===5?opponentId():id]?.pose?.time:null;
  // slideStop seeks the clip to 1.22 even on early contact. Use the actual
  // elapsed skid until that sample, then dissipate its load during the rise.
  const approach=a.slideStop??t;
  const age=phase??(t-approach);
  const skid=approach+age;
  const out=phase==null&&a.slideStop==null?S(t,1.22,1.52):S(age,0,phase==null?.30:.58);
  const brace=P(t,.018,.104,.255);
  const coast=1-out;
  load=brace+.86*S(skid,.235,.465)*coast;
  bend=.064*brace;
  head=.044*brace-.094*S(skid,.27,.54)*coast;
  curl=(.18*P(skid,.09,.31,.52)-.21*S(skid,.35,.64))*coast;
 }else if(k===6){
  // The drop already has a ballistic path. Follow the sideways roll in
  // local axes, with one impulse at ground contact and a delayed uncurl.
  const brace=P(t,0,.052,.118),fall=P(t,.154,.301,.453);
  const land=P(t,.461,.529,.69),tuck=P(t,.562,.825,1.127);
  const stand=P(t,1.034,1.271,1.514);
  load=.84*brace+.68*stand;
  bend=.075*brace-.084*tuck+.068*stand;
  b.Shoulders.rotateX(-.055*fall+.061*land);
  b.ElephantHead.rotateX(-.105*fall+.113*land-.066*stand);
  b.FrontLegs.rotateZ(-.074*tuck+.048*stand);
  b.RearLeg.rotateZ(.072*tuck-.047*stand);
  head=.058*brace-.083*land+.072*stand;
  curl=.13*fall-.25*P(t,.47,.583,.817)+.19*P(t,1.118,1.384,1.691);
 }else if(k===7){
  load=P(t,.015,.153,.31)+.45*P(t,.666,.766,.939);
  head=-.063*P(t,.026,.186,.33)+.052*P(t,.381,.535,.793);
  curl=.115*P(t,.071,.232,.336)-.142*P(t,.409,.61,.931);
  for(let i=0;i<5;i++){
   const flower=b['CactusFlower'+i];
   flower.rotateZ((i%2?-1:1)*.105*P(t,.19+i*.019,.32+i*.023,.73));
  }
 }
 b.Shoulders.position.y-=.009*load;
 b.Shoulders.rotateZ(-.041*load);
 b.ElephantHead.position.y-=.007*load;
 b.ElephantHead.rotateZ(head);
 b.TrunkCurl.rotateZ(curl);
 b.FrontUpper.rotateZ(-bend);b.RearUpper.rotateZ(.83*bend);
}
function restoreElephantFlow(){
 const v=actors[5],s=v.elephantFlow;
 if(!s.active)return;
 for(const {n,p,q} of s.saved){n.position.copy(p);n.quaternion.copy(q);}
 v.root.updateMatrixWorld(true);
 s.active=false;
}

// Render-only offsets in clip seconds. Neither ground separation nor the
// whip's swept hand test may see these temporary local transforms.
let patFoliage;
function patPulse(t,start,length){
 const u=(t-start)/length;
 return u<=0||u>=1?0:16*u*u*(1-u)*(1-u);
}
function drawPatFoliage(a){
 const actor=actors[7], clip=a?.pose?.clip, t=a?.pose?.time;
 if(!clip||clip!==actor.name||!Number.isFinite(t))return;
 let crown=0,head=0,wrist=0,sprigs=false;
 switch(clip){
  case 'BranchJab':
   wrist=.082*patPulse(t,.15,.145);
   crown=.033*patPulse(t,.165,.15);
   break;
  case 'RootStomp': {
   // Carry the compression past the lowest pelvis key by one and two frames.
   const phase=t<.82?.48:t<1.16?.82:1.16;
   head=-.038*patPulse(t,phase,.12);
   crown=-.067*patPulse(t,phase+.01,.14)+.026*patPulse(t,phase+.15,.15);
   break;
  }
  case 'VineWhip':
   sprigs=t>.54&&t<.84;
   break;
  case 'VineSwing':
   crown=-.058*patPulse(t,.96,.16)+.022*patPulse(t,1.12,.12);
   break;
 }
 if(!(crown||head||wrist||sprigs))return;
 if(!patFoliage){
  const parts=[];
  actor.pose.traverse(node=>{
   const match=/^(Near|Far)Sprig(\d+)$/.exec(node.name);
   if(match)parts.push({node,q:new THREE.Quaternion(),delay:Number(match[2])*.004});
  });
  const part=name=>({node:actor.pose.getObjectByName(name),q:new THREE.Quaternion()});
  patFoliage={parts,head:part('Head'),crown:part('Canopy'),hand:part('NearHand'),saved:[]};
 }
 const f=patFoliage;
 patRotate(f.head,head);
 patRotate(f.crown,crown);
 patRotate(f.hand,wrist);
 if(sprigs)for(const p of f.parts){
  const u=t-p.delay;
  patRotate(p,.11*patPulse(u,.54,.14)-.045*patPulse(u,.68,.08));
 }
}
function patRotate(p,angle){
 if(!angle)return;
 p.q.copy(p.node.quaternion);
 patFoliage.saved.push(p);
 p.node.rotateZ(angle);
}
function restorePatFoliage(){
 if(!patFoliage?.saved.length)return;
 const saved=patFoliage.saved;
 while(saved.length){
  const p=saved.pop();
  p.node.quaternion.copy(p.q);
 }
 actors[7].root.updateMatrixWorld(true);
}
