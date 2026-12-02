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
const loaded=Promise.all(['capy','croc','batter'].map(async(name,i)=>{
 const file=await loader.loadAsync('models/'+name+'.glb');
 const root=new THREE.Group(),pose=new THREE.Group(),model=file.scene;
 root.add(pose);pose.add(model);scene3.add(root);
 const parts=[];
 const bend={value:0},jaws=[];
 model.traverse(o=>{
  if(!o.isMesh)return;
  o.frustumCulled=false;
  if(o.morphTargetInfluences)jaws.push(o);
  if(i===2)parts.push(shapeBatter(o));
  if(i===1 && o.geometry.getAttribute('position')){
   o.material=o.material.clone();
   o.material.onBeforeCompile=shader=>{
    shader.uniforms.tailBend=bend;
    shader.vertexShader='uniform float tailBend;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     float depth=-position.z;
     if(depth>0.16 && abs(tailBend)>0.0001){
      float a=tailBend*clamp((depth-.16)/.44,0.,1.15);
      transformed.x=.44*(1.-cos(a))/tailBend+position.x*cos(a);
      transformed.z=-(.16+.44*sin(a)/tailBend-position.x*sin(a));
     }`);
   };
  }
 });
 root.scale.setScalar(i===2?batterScale:i?1.95:1.26);
 actors[i]={root,pose,bend,jaws,parts,mixer:new THREE.AnimationMixer(model),clips:file.animations};
}));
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
function posedBodyBounds(actor){
 const box=new THREE.Box3();
 actor.root.updateMatrixWorld(true);
 actor.root.traverse(mesh=>{
  if(!mesh.isMesh||['Club','BatArm','FreeArm'].includes(mesh.name))return;
  const samples=mesh.userData.contactSamples??=contactSamples(mesh);
  for(const i of samples){
   contactPoint.fromBufferAttribute(mesh.geometry.attributes.position,i);
   if(mesh.isSkinnedMesh)mesh.boneTransform(i,contactPoint);
   box.expandByPoint(contactPoint.applyMatrix4(mesh.matrixWorld));
  }
 });
 return box;
}
function resolvePosedContact(){
 const player=actors[id],target=actors[opponentId()];
 const a=posedBodyBounds(player),b=posedBodyBounds(target);
 if(a.min.y>=b.max.y||b.min.y>=a.max.y)return;
 const side=Math.sign(enemy-x)||action?.dir||1;
 const allowance=.08*Math.min(a.max.x-a.min.x,b.max.x-b.min.x);
 const excess=(side>0?a.max.x-b.min.x:b.max.x-a.min.x)-allowance;
 if(excess<=0)return;
 const previous=x;
 x=Math.max(-8,Math.min(8,x-side*excess));
 player.root.position.x+=x-previous;
 const remaining=excess-Math.abs(x-previous);
 if(remaining>0){enemy=Math.max(-8,Math.min(8,enemy+side*remaining));target.root.position.x=enemy;}
}
function drawModels(w,h,floor,dt,playerRise){
 if(actors.filter(Boolean).length!==3)return;
 if(renderer3.domElement.width!==w||renderer3.domElement.height!==h)renderer3.setSize(w,h,false);
 const pitch=cameraPitch,cy=(floor-h/2)/(scale*Math.cos(pitch));
 camera3.position.set(cx,cy+18*Math.sin(pitch),18*Math.cos(pitch));camera3.lookAt(cx,cy,0);
 Object.assign(camera3,{left:-w/2/scale,right:w/2/scale,top:h/2/scale,bottom:-h/2/scale});camera3.updateProjectionMatrix();
 actors.forEach((v,i)=>{
  const player=i===id,a=player?action:null,state=player?(a?.pose||verticalPose):victimPose;
  v.root.visible=player||i===opponentId();
  if(!v.root.visible)return;
  if(i===2){
   const facing=Math.sign(enemy-x)||1;
   const walkClip=move*facing>0?'WalkForward':'WalkBackward';
   const cycle=THREE.AnimationClip.findByName(actors[0].clips,walkClip).duration;
   v.stepPhase=(v.stepPhase||0)+dt*(move?2*Math.PI/cycle:5);
   animateBatter(v,state);
   return;
  }
  const facing=state.facing||a?.dir||(player?(Math.sign(enemy-x)||1):(Math.sign(x-enemy)||-1));
  const clip=state.clip||(i?'Hover':player&&move&&!jump&&!a?(move*facing>0?'WalkForward':'WalkBackward'):'Idle');
  if(v.name!==clip){
   v.anim?.stop();v.hover?.stop();v.anim=v.mixer.clipAction(THREE.AnimationClip.findByName(v.clips,clip));v.anim.play();v.name=clip;
   if(i && ['GroundPress','HalfJump','JumpOver','LowTripStrike','ThrownOver'].includes(clip)){
    const hover=THREE.AnimationClip.findByName(v.clips,'Hover');
    const propellers=new THREE.AnimationClip('Propellers',hover.duration,hover.tracks.filter(track=>/propeller/i.test(track.name)));
    v.propellers??=v.mixer.clipAction(propellers);
    v.hover=v.propellers.play();
   }
  }
  if(state.time!=null){v.anim.paused=true;v.anim.time=Math.min(state.time,v.anim.getClip().duration-1e-6);v.mixer.update(dt);}else {v.anim.paused=false;v.mixer.update(dt);}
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
  v.root.position.set(player?x:enemy,(i?.32:0)+(player?playerRise:0)+(state.height||0)+(state.heightFraction||0)*fighterHeight[i],0);
  v.root.rotation.y=facing*Math.PI/2;
  v.pose.rotation.order='YXZ';v.pose.rotation.set(state.pitch||0,state.yaw||0,state.bank||0);

  v.bend.value=state.bend||0;
  if(i && (state.weights||clip==='Hover'))for(const mesh of v.jaws)
   for(let j=0;j<mesh.morphTargetInfluences.length;j++)mesh.morphTargetInfluences[j]=state.weights?.[j]||0;
 });
 if(active&&!counterRoll?.hit&&!(id===2&&verticalPose.clip==='JumpOver'&&verticalPose.airborne)&&!(action?.roll?.crossed&&victimPose.clip==='ThrownOver'))resolvePosedContact();
 renderer3.render(scene3,camera3);
}
