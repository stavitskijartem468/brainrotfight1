// Loaded exclusively inside the isolated lab frame, after game.js.
loaded.then(async()=>{
 const $=key=>parent.document.getElementById(key),val=k=>$(k).value,idx=k=>$(k).selectedIndex;
 const jungle=temple.lab,arenaLab=roofPilot.lab, cameraSnapshot=new THREE.Matrix4();
 const trails=typeof trailHost!=='undefined'?await trailHost.ready:null;
 const T=THREE,R=renderer3,S=scene3,C=camera3,render=R.render.bind(R),out=$('view'),ctx=out.getContext('2d');
 const h=S.children.find(o=>o.isHemisphereLight),edge=new T.DirectionalLight(0x9beaff,1.9);
 edge.position.set(-2,2,-4);S.add(edge);
 const plane=new T.Mesh(new T.PlaneGeometry(24,16),new T.ShadowMaterial({opacity:.32}));
 plane.rotation.x=-Math.PI/2;plane.receiveShadow=true;S.add(plane);
 sun.shadow.mapSize.set(512,512);sun.shadow.normalBias=.012;
 const cache=new Map(),orig=new Map(),scaled=new Map(),maps=new Map(),views=[0,1].map(()=>document.createElement('canvas'));
 let surfaces=[];
 let mode='E',mirror,reference,env,profile=-1,ready=false,serial=0;
 const metrics={};
 const label=i=>['capy','croc','batter','shark','ballerina','elephant','fish-bear','patapim'][i];
 const actorList=()=>[actors[id],mirror||actors[opponentId()]];
 const percent=()=>[.8,.95,1][idx('profile')];
 const setSize=R.setSize.bind(R);
 R.setSize=(w,H,css)=>{if(w===800&&H===450){w=Math.round(w*percent());H=Math.round(H*percent())}
  if(R.domElement.width!==w||R.domElement.height!==H)setSize(w,H,css)
 };
 function environment(){
  if(env)return env;
  const room=new T.Scene();room.background=new T.Color(0x535e71);
  for(const [x,y,z,p] of [[-3,4,2,3],[3,1,-2,1.7],[0,-4,0,.12]]){
   const card=new T.Mesh(new T.PlaneGeometry(4,3),new T.MeshBasicMaterial({color:new T.Color(p,p,p)}));
   card.position.set(x,y,z);card.lookAt(0,0,0);room.add(card)
  }
  const gen=new T.PMREMGenerator(R),hook=R.render;try{R.render=render;env=gen.fromScene(room).texture}finally{R.render=hook;gen.dispose()}
  for(const m of room.children){m.geometry.dispose();m.material.dispose()}return env
 }
 function reset(){
  const i=+val('fighter'),j=+val('target');
  if(i===j&&i!==1){$('target').value=i===7?'3':'7'}
  if(mirror){S.remove(mirror.root);mirror=null}
  startDuel(i);duel.cpu=+val('target')===i?5:+val('target');start(i);tickDuel=()=>{};
  contactSpacing=bodySpacing(i,duel.cpu);x=-(contactSpacing+.35)/2;enemy=-x;last=1000;
  if(i===1&&+val('target')===1){
   // Static opponent proxy for the render workload, no change to the roster.
   mirror={root:actors[1].root.clone(true)};S.add(mirror.root)
  }
  $('attack').replaceChildren(...[...normal[i],...skills[i]].map((t,k)=>new Option(t,k)));
  for(const v of actorList())v.root.traverse(m=>{if(m.isMesh&&!orig.has(m))orig.set(m,m.material)});
  surfaces=[...new Set([...orig].filter(([m])=>actors[i].root.getObjectById(m.id)).map(([,mat])=>mat))];
  $('surface').replaceChildren(new Option('Все материалы',''),...surfaces.map((m,n)=>new Option(m.name||'Материал '+(n+1),n)));
  $('clip').replaceChildren(...actors[i].clips.map((a,n)=>new Option(a.name,n)));
  if(trails){trails.reset();trailHost.place()}
  ready=false;frame(last+16);ready=true;
 }
 function clearVariants(){
  for(const a of cache.values())for(const m of a.values())m.dispose();
  cache.clear();for(const t of scaled.values())t.dispose();scaled.clear();
  for(const t of maps.values())t.dispose();maps.clear()
 }
 function resize(t){
  if(!t||t.image.width<=1024*2**profile)return t;
  if(!scaled.has(t)){
   const canvas=document.createElement('canvas');canvas.width=1024*2**profile;canvas.height=canvas.width*t.image.height/t.image.width;
   canvas.getContext('2d').drawImage(t.image,0,0,canvas.width,canvas.height);
   const v=t.clone();v.source=new T.Source(canvas);v.needsUpdate=true;scaled.set(t,v)
  }
  return scaled.get(t)
 }
 function material(m,i,k){
  const base=orig.get(m),ch=val('channel');
  if(!base||(!ch&&['A','B','F'].includes(k)))return base||m.material;
  const key=i+k+ch;
  if(!cache.has(key))cache.set(key,new Map());
  const variants=cache.get(key);if(variants.has(base))return variants.get(base);
  const a=base.clone();a.onBeforeCompile=base.onBeforeCompile;
  const polished=k==='D'||k==='E',bake=k==='C'||(k==='E'&&i===7);
  if(a.map&&a.isMeshStandardMaterial){
   if(polished){
    for(const slot of ['map','normalMap','metalnessMap','roughnessMap'])a[slot]=resize(a[slot]);
    a.envMapIntensity=[.25,.45,.55][profile];
    const cfg=style[i];
    if(cfg){
     a.roughness=cfg.roughness;a.metalness=cfg.metal;a.normalScale.setScalar(cfg.normal);
     // Keep the jaw and spine shader hooks, then classify in linear albedo space.
     a.onBeforeCompile=shader=>{
      base.onBeforeCompile(shader);
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+cfg.mask+'\n');
     };
     a.customProgramCacheKey=()=>base.customProgramCacheKey()+'lab'+i
    }
   }
   if(bake&&maps.has(i+'n')&&m.isSkinnedMesh){
    a.normalMap=maps.get(i+'n');a.normalScale.setScalar(i===7?.32:.38);
    a.aoMap=maps.get(i+'ao');a.aoMap.channel=0;a.aoMapIntensity=.65
   }
  }
  if(ch){const t=a[ch];a.dispose();const u=new T.MeshBasicMaterial({map:t||null,color:t?0xffffff:0x454954,side:base.side});variants.set(base,u);return u}
  variants.set(base,a);return a
 }
 const style={
  3:{roughness:1,metal:.04,normal:.88,mask:`
   float shoe= smoothstep(.08,.27,diffuseColor.b-diffuseColor.r);
   float white=smoothstep(.42,.85,min(diffuseColor.r,diffuseColor.g));
   roughnessFactor=mix(clamp(roughnessFactor*.74,.32,.6),.74,shoe);
   roughnessFactor=mix(roughnessFactor,.63,white);`},
  7:{roughness:.82,metal:0,normal:1,mask:`
   float leaves=smoothstep(.005,.07,diffuseColor.g-diffuseColor.r);
   float skin=smoothstep(.08,.29,diffuseColor.r-diffuseColor.g);
   roughnessFactor=mix(mix(.91,.67,skin),.74,leaves);`},
  1:{roughness:.91,metal:.65,normal:.85,mask:`
   roughnessFactor=clamp(roughnessFactor,.34,.92);`}
 };
 function light(k,useTemple){
  const on=k==='B'||k==='E',shadow=on&&idx('shade')>=3;
  h.color.setHex(on?0xfffaff:0xfff3db);h.groundColor.setHex(on?0xb7c5ed:0xaabbd0);h.intensity=on?1.32:1.8;
  sun.color.setHex(on?0xfff6df:0xffe6c1);sun.position.set(+val('angle'),on?5:6,5);sun.intensity=on?1.64:1.6;
  edge.visible=on&&$('rim').checked;edge.intensity=profile===0?1.25:2.2;
  S.environment=!useTemple&&on&&$('ibl').checked?environment():null;
  R.toneMapping=on?[T.NoToneMapping,T.ACESFilmicToneMapping,T.ReinhardToneMapping][idx('tone')]:T.NoToneMapping;
  R.toneMappingExposure=on?+val('ev'):1;
  R.shadowMap.enabled=plane.visible=sun.castShadow=shadow;
  return on
 }
 function compose(){
  const pair=val('layout')==='pair',single=val('layout')==='one',w=views[1].width,H=views[1].height;
  if(out.width!==w*(pair?2:1)||out.height!==H){out.width=w*(pair?2:1);out.height=H}
  ctx.clearRect(0,0,out.width,H);
  if(!single)ctx.drawImage(views[0],0,0);
  const cut=pair?w:single?0:Math.round(w*val('divider')/100);
  ctx.save();ctx.beginPath();ctx.rect(cut,0,out.width-cut,H);ctx.clip();ctx.drawImage(views[1],pair?w:0,0);ctx.restore();
  if(!single){ctx.fillStyle='#bcff79';ctx.fillRect(cut,0,1,H)}
 }
 function pass(k,slot){
  const variant=arenaLab&&slot?arenaLab.dataset.mode:'A';
  const useTemple=jungle&&slot===1&&jungle.dataset.mode!=='R';
  const bits=roofPilot.mask(variant);
  const on=light(k,useTemple),list=actorList(),v=views[slot],c=v.getContext('2d'),w=R.domElement.width,H=R.domElement.height;
  if(useTemple)edge.visible=false;
  if(v.width!==w||v.height!==H){v.width=w;v.height=H}
  const savedCamera=arenaLab||jungle?cameraSnapshot:null;
  if(arenaLab||jungle){
   C.updateMatrixWorld();savedCamera.copy(C.matrixWorld)
   C.translateX(+val('pan'));C.translateY(+val('elevation'));C.rotateY(+val('orbit')*.01745329)
  }
  C.zoom=+val('zoom');C.updateProjectionMatrix();C.updateMatrixWorld(true);
  c.clearRect(0,0,w,H);
  if(arenaLab){
   edge.color.setHex(0x9beaff);edge.position.set(-2,2,-4);
   roofPilot.light(variant,edge)
   if(bits&32&&$('ibl').checked&&$('probe').checked)S.environment=roofPilot.environment(render)
  }
  if(!useTemple&&!idx('bg')&&!(arenaLab&&roofPilot.paint(c,w,H,variant)))c.drawImage(canvas,0,0,w,H);
  if(trails){
   const tone=val('arena');
   if(tone!=='base'){c.fillStyle=tone==='light'?'rgba(246,242,230,.52)':'rgba(6,13,26,.66)';c.fillRect(0,0,w,H)}
   trails.group.visible=(arenaLab||jungle||slot===1)&&trails.options.enabled&&(!(arenaLab||jungle)||!$('empty').checked)&&k!=='F';
  }
  if(mirror){actors[duel.cpu].root.visible=false;mirror.root.visible=true;mirror.root.position.copy(actors[id].root.position);mirror.root.position.x=enemy;mirror.root.quaternion.copy(actors[id].root.quaternion);mirror.root.rotateY(Math.PI)}
  const hidden=[];
  if((arenaLab||jungle)&&$('empty').checked)for(const a of list)if(a.root.visible){hidden.push(a.root);a.root.visible=false}
  if(arenaLab&&!$('empty').checked)roofPilot.contacts(c,w,H,variant,mirror)
  if(val('surface')!=='')list[0].root.traverse(m=>{
   if(m.isMesh&&m.visible&&orig.get(m)!==surfaces[+val('surface')]){hidden.push(m);m.visible=false}
  });
  const saved=list.map(({root},j)=>{
   // Combat sets yaw only. A quaternion round trip at PI can leave X and Z at PI.
   const q=trails?root.rotation.clone():root.quaternion.clone();
   root.rotateY(+val('yaw')*Math.PI/180);
   root.traverse(m=>{if(m.isMesh){m.material=material(m,j&&!mirror?duel.cpu:id,k);m.castShadow=plane.visible}});
   if(!useTemple&&on&&root.visible&&!(bits&4)&&[0,2,4].includes(idx('shade'))){
    const p=new T.Vector3(root.position.x,0,0).project(C),height=Math.max(0,root.position.y)+((j?duel.cpu:id)===1?.32:0);
    c.save();c.translate((1+p.x)*w/2,(1-p.y)*H/2);c.scale(scale*C.zoom*w/800,scale*C.zoom*H/450*.15);
    const grad=c.createRadialGradient(0,0,0,0,0,.85);grad.addColorStop(0,'rgba(12,9,20,.48)');grad.addColorStop(1,'rgba(12,9,20,0)');
    c.globalAlpha=1/(1+height*2);c.fillStyle=idx('shade')===2?'rgba(0,0,0,.22)':grad;c.beginPath();c.arc(0,0,.85,0,7);c.fill();c.restore()
   }
   return q
  });
  const ref=k==='F'&&reference;
  if(ref){list[0].root.visible=false;ref.visible=true;ref.position.copy(list[0].root.position);ref.quaternion.copy(list[0].root.quaternion);ref.scale.copy(list[0].root.scale)}
  try{
   if(useTemple)temple.draw(render,true,$('empty').checked,mirror);else render(S,C);
   c.drawImage(R.domElement,0,0);
   if(trails&&slot===1)trailHost.debug(c,w,H);
   const textures=new Set();
   for(const v of list)v.root.traverseVisible(m=>{if(m.isMesh)for(const t of Object.values(m.material))if(t?.isTexture&&t.image?.width)textures.add(t)});
   metrics[k]={maps:textures.size,MiB:[...textures].reduce((sum,t)=>sum+t.image.width*t.image.height*4*(t.generateMipmaps?4/3:1)/1048576,0),...R.info.render,textures:R.info.memory.textures,materials:new Set(list.flatMap(v=>{const a=[];v.root.traverseVisible(m=>{if(m.isMesh)a.push(m.material)});return a})).size}
  }finally{
   for(const m of hidden)m.visible=true;
   if(ref){ref.visible=false;list[0].root.visible=true}
   list.forEach(({root},j)=>{
    if(trails)root.rotation.copy(saved[j]);
    else root.quaternion.copy(saved[j]);
    root.traverse(m=>{if(orig.has(m))m.material=orig.get(m)})
   });
   if(savedCamera){savedCamera.decompose(C.position,C.quaternion,C.scale);C.updateMatrixWorld()}
   C.zoom=1;C.updateProjectionMatrix()
  }
 }
 R.render=()=>{
  if(!ready)return;
  R.setSize(800,450,false);
  if(trails){trails.options.profile=profile;trails.update(last,C)}
  if(val('layout')!=='one')pass(trails?mode:'A',0);pass(mode,1);
 };
 function finish(){
  if(!(arenaLab||jungle)||!$('empty').checked)for(const v of views)if(v.width)v.getContext('2d').drawImage(sparkCanvas,0,0,v.width,v.height);
  compose();const r=metrics[mode];$('status').textContent=(jungle?jungle.dataset.mode:mode)+' · '+r.triangles.toLocaleString()+' △ · '+r.calls+' calls · '+views[1].width+'×'+views[1].height
 }
 function tick(dt){if(!ready)return;frame(last+dt*1000);if(trails&&!active)trails.reset();finish()}
 async function show(k){
  const seq=++serial;ready=false;
  if(profile!==idx('profile')){clearVariants();profile=idx('profile')}
  if(arenaLab)await roofPilot.prepare(profile);
  if(jungle){
   if(jungle.dataset.mode==='R')temple.release()
   else await temple.load(jungle.dataset.mode,profile,render,+val('lm'))
  }
  const size=1024*2**profile;
  for(const i of [id,duel.cpu])if([3,7].includes(i))for(const suffix of ['n','ao']){
   if(!maps.has(i+suffix)){
    const t=await new T.TextureLoader().loadAsync('lab/'+label(i)+'-'+size+'-'+suffix+'.webp');
    if(seq!==serial){t.dispose();return}
    t.flipY=false;maps.set(i+suffix,t)
   }
  }
  if(seq!==serial)return;mode=k;ready=true;drawWithRecovery();finish()
 }
 window.lab={interrupt(){
   if(trails&&action)beginReaction(id,'medium')
  },show,compose,tick,reset,metrics,redraw(){if(ready){drawWithRecovery();finish()}},state(){return {t:action?.t,damage:100-hp,active:!!action,ready}},inspect(){
   if(trails)trails.reset();
   const a=actors[id],clip=a.clips[+val('clip')];
   a.mixer.stopAllAction();a.name=clip.name;a.anim=a.mixer.clipAction(clip);a.anim.play();a.anim.paused=true;
   a.anim.time=Math.max(0,clip.duration-1e-5)*Number(val('seek'))/100;a.mixer.update(0);
   drawWithRecovery();finish()
  },attack(){launch({k:+val('attack')%4,skill:+val('attack')>=4})},reverse(){x=-x;enemy=-enemy;tick(.016)},
 async reference(file){
  if(reference){
    S.remove(reference);reference.traverse(m=>{if(m.isMesh){m.geometry.dispose();for(const t of Object.values(m.material))if(t?.isTexture)t.dispose();m.material.dispose()}})
   }
  const model=(await loader.parseAsync(new Uint8Array(await file.arrayBuffer()).slice().buffer,'')).scene;
  reference=new T.Group();reference.add(model);model.rotation.y=id===7?Math.PI/2:id===3?29*Math.PI/180:Math.PI;
  reference.visible=false;S.add(reference)
 }};
 reset();await show('E')
}).catch(e=>{parent.document.getElementById('status').textContent=e.message;console.error(e)});
