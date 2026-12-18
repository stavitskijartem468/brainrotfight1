// Sample once per simulation timestamp.
function createAttackTrails(scene,renderer,actors){
 const T=THREE,V=T.Vector3,N=16,clock=[0,25,50,75,100,130],alpha=[.16,.14,.10,.06,.025,0];
 const options={expansion:.32,enabled:true,profile:1,opacity:.24,life:180,width:.75,softness:2,speed:1,fade:1,count:0,color:'#e4e6e5',noise:1,debug:'off'};
 const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
 function opacity(ms,peak=Math.min(.24,options.opacity)){
  const u=ms*130/options.life*options.fade;
  for(let i=1;i<6;i++)if(u<clock[i])return (alpha[i-1]+(alpha[i]-alpha[i-1])*smooth((u-clock[i-1])/(clock[i]-clock[i-1])))*(peak/.16);
  return 0
 }
 function texture(n){
  const buf=new Uint8Array(n*n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const a=x*2*Math.PI/n,b=y*2*Math.PI/n;
   buf[x+y*n]=Math.round(171+34*Math.sin(3*a+2*Math.cos(b))+27*Math.cos(5*b-2*a)+19*Math.sin(9*a+6*b+Math.sin(7*b)))
  }
  const t=new T.DataTexture(buf,n,n,T.RedFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t
 }
 const low=texture(128),full=texture(256),uniforms={mist:{value:full},ink:{value:new T.Color()},grain:{value:1},diagnostic:{value:false},soft:{value:1}};
 // First non-empty fragment wins. Draw newest triangles first; never stack alpha.
 const material=new T.ShaderMaterial({uniforms,transparent:true,side:T.DoubleSide,depthTest:true,depthWrite:false,toneMapped:false,
  stencilWrite:true,stencilRef:0,stencilFunc:T.EqualStencilFunc,stencilZPass:T.IncrementStencilOp,
  vertexShader:`attribute float density; varying vec2 st; varying float strength;
   void main(){st=uv;strength=density;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 st;varying float strength;uniform sampler2D mist;uniform vec3 ink;uniform float grain,soft; uniform bool diagnostic;
   void main(){
    float u=abs(st.y*2.-1.);
    float edge=pow(1.-smoothstep(.0,1.,u),soft);
    float n=texture2D(mist,st*vec2(.65,.48)).r;
    float a;
    if(strength<0.){
     if(diagnostic){gl_FragColor=vec4(1.,.04,.68,1.);return;}
     float radius=u+grain*.14*(n-.67)*u;
     float core=mix(.48,.22,clamp(soft-1.,0.,1.));
     edge=1.-smoothstep(core,1.,radius);
     float textureWeight=smoothstep(.04,.44,u);
     a=(-strength)*edge*(1.-grain*.23*textureWeight*(1.-n));
    }else{
     a=clamp(strength*edge*(1.-grain*.34*(1.-n)),0.,.16);
    }
    if(a<.001)discard;
    gl_FragColor=vec4(ink,a);
    #include <colorspace_fragment>
   }`});
 material.forceSinglePass=true;
 const actorData=[];
 function actorDetails(i){
  if(actorData[i])return actorData[i];
  const v=actors[i];
  const nodes=Object.create(null);let mesh;
  v.root.traverse(m=>{nodes[m.name]=m;if(m.isSkinnedMesh&&!mesh)mesh=m});
  return actorData[i]={nodes,mesh:i===1?v.jaws[0]:i===2?nodes.Body:mesh,body:v.parts.find(p=>p.mesh.name==='Body')};
 }
 const axis=new V(),temp=new V(),pivot=new V(),along=new V(),normal=new V(),cameraZ=new V(),dir=new V();
 function sample(i,name,p){
  const data=actorDetails(i),node=data.nodes[name],m=data.mesh;
  if(name==='Club'||name==='grip'){
   p.copy(tipRest);if(name==='grip')p.lerp(handRest,.4);
   return p.applyMatrix4(data.nodes.Club.matrixWorld)
  }
  if(name==='cupEdge')return p.set(0,.12,.13).applyMatrix4(data.nodes.Cup.matrixWorld);
  if(node)return p.setFromMatrixPosition(node.matrixWorld);
  const j=trailVertex[name];
  if(i===1){
   // Same morph order and arc as crocSurfacePoint, with reusable temporaries.
   m.getVertexPosition(j,p);
   const z=m.geometry.attributes.position.getZ(j),tail=z<=0,s=actors[i].spine.value;
   const yaw=tail?s.z:s.x,pitch=tail?s.w:s.y,len=tail?.37:.30,sign=tail?-1:1,mag=Math.hypot(yaw,pitch);
   if(mag>.0001){
    axis.set(-pitch,yaw,0).divideScalar(mag);pivot.set(0,.115,tail?-.16:.155);along.set(0,0,sign);
    const d=Math.min(len,Math.max(0,(z-pivot.z)*sign)),r=mag*d/len;
    p.sub(pivot).addScaledVector(along,-d).applyAxisAngle(axis,r).add(pivot).addScaledVector(along,len/mag*Math.sin(r)).addScaledVector(temp.crossVectors(axis,along),len/mag*(1-Math.cos(r)))
   }
  }else if(i===2){
   const b=data.body,attr=m.geometry.attributes;p.fromBufferAttribute(attr.position,j);
   const y=p.y,leg=attr._rigpart.getZ(j);
   axis.set(1,0,0);
   turn(p,.33,-2.7*b.kick.value*Math.max(0,leg)+b.stride.value*leg);
   turn(p,.31,b.hip.value*T.MathUtils.smoothstep(y,.22,.37));turn(p,.085,b.ankle.value*T.MathUtils.smoothstep(y,.04,.16));
   const l=Math.min(.135,Math.max(0,y-.055)),u=Math.min(.135,Math.max(0,y-.19));
   p.y+=(l+u)*(Math.cos(b.squat.value)-1);p.z+=(l-u)*Math.sin(b.squat.value)
  }else m.getVertexPosition(j,p);
  return p.applyMatrix4(m.matrixWorld)
 }
 function turn(p,y,a){pivot.set(0,y,-.055);p.sub(pivot).applyAxisAngle(axis,a).add(pivot)}
 const group=new T.Group();scene.add(group);
 const lanes=Array.from({length:4},(_,index)=>{
  const g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(N*6),3),uv=new T.BufferAttribute(new Float32Array(N*4),2),fade=new T.BufferAttribute(new Float32Array(N*2),1);
  g.setAttribute('position',pos.setUsage(T.DynamicDrawUsage));g.setAttribute('uv',uv.setUsage(T.DynamicDrawUsage));g.setAttribute('density',fade.setUsage(T.DynamicDrawUsage));
  const indices=[];for(let j=0;j<2*N-2;j+=2)indices.push(j,j+1,j+2,j+2,j+1,j+3);
  g.setIndex(indices);const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=4+index;group.add(mesh);
  const history=Array.from({length:N},()=>({p:new V(),root:new V(),tip:new V(),inner:new V(),q:new T.Quaternion(),side:new V(),t:0,width:0,speed:0,key:null,power:0,path:0,segment:0}));
  return {mesh,pos,uv,fade,history,index:0,n:0,track:null,cast:null,segment:0}
 });
 function clear(l){l.n=0;l.mesh.visible=false;l.cast=l.track=null;l.segment++}
 function reset(){for(let j=0;j<4;j++)clear(lanes[j]);group.visible=false}
 let lastTime=-1,breaks=0;
 function add(l,i,a,key,b,now){
  const prev=l.history[l.index],idx=(l.index+1)%N,h=l.history[idx],d=(now-prev.t)/1000;
  if(b.source==='Club'&&!actorDetails(i).nodes.Club.visible){l.track=null;return}
  sample(i,b.source,h.tip);h.p.copy(h.tip);
  const o=actorDetails(i).nodes[b.source]||actors[i].root;o.getWorldQuaternion(h.q);
  if(b.inner){
   sample(i,b.inner,h.inner);
   h.p.lerp(h.inner,b.shape==='whip'?.09:b.source==='fin'?.38:.21);
   dir.subVectors(h.tip,h.inner);if(dir.lengthSq()>1e-10)h.q.setFromUnitVectors(axis.set(0,1,0),dir.normalize())
  }else h.inner.copy(h.tip);
  const dist=h.p.distanceTo(prev.p),height=fighterHeight[i],scale=b.source==='Club'?Math.min(1.7,Math.max(.7,o.scale.x**.55)):1;
  h.threshold=b.speed*options.speed;
  h.key=key;h.t=now;h.width=b.size*scale;
  h.root.setFromMatrixPosition(actors[i].root.matrixWorld);
  const fast=b.source==='Club'||b.source==='fin'||b.shape==='turn'||b.shape==='whip';
  const jump=h.root.distanceTo(prev.root)>height*.68||dist>height*(fast?Math.min(1.65,.55+d*34):.38+Math.min(.48,d*12))||(!fast&&Math.abs(h.p.z-prev.p.z)>height*.64);
  if(!l.n||l.track!==b||d<=0||d>.08||jump||l.dir!==a.dir){
   if(l.n&&jump)breaks++;
   l.segment++;h.path=h.speed=h.power=0
  }else{
   h.speed=dist/d;
   const threshold=h.threshold;
   h.power=smooth((h.speed-threshold*.38)/(threshold*1.25))*smooth((b.end-a.t)/.028);
   if(h.speed<threshold*.32)l.segment++;
   h.path=prev.path+dist/Math.max(.08,h.width*.35);
   if(prev.power===0&&prev.segment===l.segment)prev.power=h.power*.77
  }
  h.segment=l.segment;l.track=b;l.index=idx;l.n=Math.min(l.n+1,N);l.dir=a.dir
 }
 function build(l,now,limit){
  let count=0,used=0;
  const list=l.history;
  while(l.n&&now-list[(l.index-l.n+1+N)%N].t>options.life+40)l.n--;
  for(let j=0;j<Math.min(limit,l.n);j++){
   const h=list[(l.index-j+N)%N],older=list[(l.index-j-1+N)%N],newer=list[(l.index-j+1+N)%N],age=now-h.t;
   const before=j>0&&newer.segment===h.segment,after=j+1<l.n&&older.segment===h.segment;
   if(!before&&!after)continue;
   dir.subVectors(before?newer.p:h.p,after?older.p:h.p);
   normal.crossVectors(cameraZ,dir);
   if(normal.lengthSq()<1e-10)normal.set(0,1,0);else normal.normalize();
   if(before&&normal.dot(newer.side)<0)normal.negate();
   h.side.copy(normal);
   const w=.5*options.width*h.width*(1+options.expansion*clamp(age/options.life));
   const fast=smooth((h.speed/h.threshold-.32)/.68);
   const gain=h.speed?fast:Math.min(1,h.power/.77);
   // Negative density selects the approved soft core in the original shader.
   const peak=Math.min(.24,Math.max(0,options.opacity));
   const power=options.debug==='solid'?-1:-opacity(age,peak)*gain;
   const v=2*count;
   for(let k=0;k<2;k++){
    temp.copy(h.p).addScaledVector(normal,k?w:-w);l.pos.setXYZ(v+k,temp.x,temp.y,temp.z);l.uv.setXY(v+k,h.path,k);l.fade.setX(v+k,power)
   }
   if(before&&count&&(power!==0||l.fade.getX(v-1)!==0)){
    const ix=l.mesh.geometry.index.array;
    ix[used++]=v-2;ix[used++]=v-1;ix[used++]=v;ix[used++]=v;ix[used++]=v-1;ix[used++]=v+1
   }
   count++;if(age>=options.life)break
  }
  l.mesh.visible=used>0;
  if(used){l.mesh.geometry.setDrawRange(0,used);l.mesh.geometry.index.needsUpdate=l.pos.needsUpdate=l.uv.needsUpdate=l.fade.needsUpdate=true}
 }
 const limits=[8,12,16],keys=Array.from({length:8},(_,i)=>Array.from({length:8},(_,j)=>(i+1)+(j<4?'b':'s')+(1+j%4)));
 function update(now,camera){
  if(!options.enabled&&now===lastTime&&active){group.visible=false;return}
  if(!options.enabled||!active||renderer.getContext().isContextLost()){reset();return}
  const limit=options.count||limits[options.profile];
  if(now<lastTime||now-lastTime>200)reset();
  cameraZ.set(0,0,1).applyQuaternion(camera.quaternion);
  uniforms.diagnostic.value=options.debug==='solid';uniforms.mist.value=options.profile?full:low;uniforms.grain.value=options.noise*(options.profile?1:.6);uniforms.soft.value=options.softness;uniforms.ink.value.set(options.color);
  group.visible=true;
  for(let side=0;side<2;side++){
   const i=side?duel?.cpu:id,a=side?duel?.attack:action;
   const key=a&&keys[i]?.[a.k+(a.skill?4:0)],config=trailConfig[key];
   if(config?.tracks.length)actors[i].root.updateMatrixWorld(true);
   for(let j=0;j<2;j++){
    const l=lanes[side*2+j];
    if(hitStates[i]?.strength){
     l.track=null;
     build(l,now,limit);
     continue
    }
    if(!config?.tracks.length){clear(l);continue}
    if(l.cast!==a){clear(l);l.cast=a}
    if(now!==lastTime){
     let b=null;
     for(let k=0;k<config.tracks.length;k++){const t=config.tracks[k];if(t.lane===j&&a.t>=t.start&&a.t<t.end){b=t;break}}
     if(b)add(l,i,a,key,b,now);else l.track=null
    }
    build(l,now,!options.count?Math.max(limit,Math.ceil(options.life*.06)+1):limit)
   }
  }
  lastTime=now
 }
 renderer.domElement.addEventListener('webglcontextlost',reset);
 window.addEventListener('pagehide',reset);
 return {options,lanes,group,material,update,reset,opacity,get breaks(){return breaks}}
}
