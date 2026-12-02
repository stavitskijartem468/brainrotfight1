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
const loaded=Promise.all(['capy','croc'].map(async(name,i)=>{
 const file=await loader.loadAsync('models/'+name+'.glb');
 const root=new THREE.Group(),pose=new THREE.Group(),model=file.scene;
 root.add(pose);pose.add(model);scene3.add(root);
 const spine={value:new THREE.Vector4()},jaws=[];
 model.traverse(o=>{
  if(!o.isMesh)return;
  o.frustumCulled=false;
  if(o.morphTargetInfluences)jaws.push(o);
  if(i && o.morphTargetInfluences){
   o.material=o.material.clone();
   installCrocSpine(o.material,spine);
  }
 });
 root.scale.setScalar(i?1.95:1.26);
 actors[i]={root,pose,spine,spineClock:0,jaws,mixer:new THREE.AnimationMixer(model),clips:file.animations};
 if(i){
  const hover=file.animations.find(c=>c.name==='Hover');
  const shaft=t=>/propeller/i.test(t.name);
  const rotorClip=new THREE.AnimationClip('Running propellers',hover.duration,hover.tracks.filter(shaft));
  actors[i].rotors=new THREE.AnimationMixer(model);
  actors[i].rotors.clipAction(rotorClip).play();
  actors[i].clips=file.animations.map(c=>c===hover?new THREE.AnimationClip('Hover',c.duration,c.tracks.filter(t=>!shaft(t))):c);
 }
}));
function drawModels(w,h,floor,dt,playerRise,rotorDt=dt){
 if(actors.filter(Boolean).length!==2)return;
 if(renderer3.domElement.width!==w||renderer3.domElement.height!==h)renderer3.setSize(w,h,false);
 const pitch=.115,cy=(floor-h/2)/scale;
 camera3.position.set(cx,cy+18*Math.sin(pitch),18*Math.cos(pitch));camera3.lookAt(cx,cy,0);
 Object.assign(camera3,{left:-w/2/scale,right:w/2/scale,top:h/2/scale,bottom:-h/2/scale});camera3.updateProjectionMatrix();
 actors.forEach((v,i)=>{
  const player=i===id,a=player?action:null,state=player?(a?.pose||verticalPose):victimPose;
  const facing=state.facing||a?.dir||(player?(Math.sign(enemy-x)||1):(Math.sign(x-enemy)||-1));
  const clip=state.clip||(i?'Hover':player&&move&&!jump&&!a?(move*facing>0?'WalkForward':'WalkBackward'):'Idle');
  if(v.name!==clip){
   v.anim?.stop();v.anim=v.mixer.clipAction(THREE.AnimationClip.findByName(v.clips,clip));v.anim.play();v.name=clip;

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

  if(i){
   v.rotors.update(rotorDt);
   updateCrocSpine(v,clip,state,a,reaction,player&&move&&!a?move*facing:0,reaction?.frozen?0:dt);
  }
  if(i && (state.weights||clip==='Hover'))for(const mesh of v.jaws)
   for(let j=0;j<mesh.morphTargetInfluences.length;j++)mesh.morphTargetInfluences[j]=state.weights?.[j]||0;
 });
 renderer3.render(scene3,camera3);
}
