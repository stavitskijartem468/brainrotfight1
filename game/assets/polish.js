// Only the seven approved local accents. Mode 0 retains all four existing pilots.
let polishMode=3;
const polishLabels=['Выкл','Polish','Strong','Подбор'];
const polishRelease=new WeakSet();
const polishWeight={ '3s2':1,'6s1':1.5,'2s2':1,'2s3':1.5,'3b2':1,'4s1':1,'6b3':1 };
const polishSets={
 1:['Pitch_pivot'],2:['Body','BatArm','FreeArm','Club'],
 3:['Body','Head','TailTip'],5:['ElephantHead','TrunkCurl','Shoulders']
};
function preparePolish(v,i){
 const names=polishSets[i];
 if(!names)return;
 const nodes=names.map(name=>v.pose.getObjectByName(name));
 if(nodes.some(n=>!n))throw Error('Missing polish node '+i);
 const body=i===2?v.parts.find(p=>p.hip):null;
 const uniforms=body?[body.hip,body.squat,body.ankle,body.kick,body.stride]:[];
 v.polish={nodes,uniforms,snapshot:new Float64Array(nodes.length*11+uniforms.length),
   overhead:{raise:0,angle:0},arms:{},heavy:{},saved:false,cast:null,rest:0};
}
function savePolish(s){
 let j=0;
 for(const n of s.nodes){
  n.position.toArray(s.snapshot,j);n.quaternion.toArray(s.snapshot,j+3);
  n.scale.toArray(s.snapshot,j+7);s.snapshot[j+10]=+n.visible;j+=11;
 }
 for(const u of s.uniforms)s.snapshot[j++]=u.value;
 s.saved=true;
}
function restorePolish(v){
 const s=v.polish;
 if(!s?.saved)return;
 let j=0;
 for(const n of s.nodes){
  n.position.fromArray(s.snapshot,j);n.quaternion.fromArray(s.snapshot,j+3);
  n.scale.fromArray(s.snapshot,j+7);n.visible=!!s.snapshot[j+10];j+=11;
 }
 for(const u of s.uniforms)u.value=s.snapshot[j++];
 s.saved=false;
 v.pose.updateMatrixWorld(true);
}
function polishPulse(t,a,b,c){
 return THREE.MathUtils.smoothstep(t,a,b)*(1-THREE.MathUtils.smoothstep(t,b,c));
}
function applyPolish(i,a){
 const v=actors[i],s=v.polish;
 if(!polishMode||!s||!a?.pose||a.pairedThrow||hitStates[i]?.pose)return;
 const key=i===1&&a.skill?(a.k===1?'2s2':a.k===2?'2s3':null):
  i===2&&a.k===1?(a.skill?'3s2':'3b2'):
  i===3&&a.skill&&a.k===0?'4s1':
  i===5?(a.skill&&a.k===0?'6s1':!a.skill&&a.k===2?'6b3':null):null;
 if(!key)return;
 const gain=polishMode===3?polishWeight[key]:polishMode===2?1.5:1;
 const pulse=polishPulse,p=a.pose,t=a.t,n=s.nodes;
 let w;
 if(key==='3s2'||key==='4s1'){
  if(!a.resting)return;
  if(s.cast!==a){s.cast=a;s.rest=a.resting;}
  const u=1-a.resting/s.rest;
  savePolish(s);
  if(key==='3s2'){
   const load=gain*pulse(u,0,.32,1),lag=gain*pulse(u,.055,.48,1);
   const h=s.heavy;
   h.hip=.12*load;h.squat=.22*gain*pulse(u,0,.38,.96);
   h.swing=-.24*load-.07*lag;h.grasp=.018*lag;
   poseLimbs(v,h,0);
  }else{
   w=.055*gain*pulse(u,0,.33,.92);
   n[0].rotateX(w);n[1].rotateX(w*.65);
   n[2].rotateX(-.08*gain*pulse(u,.08,.48,1));
  }
 }else if(key==='3b2'){
  if(!p.overhead||t<.17)return;
  savePolish(s);
  w=gain*pulse(t,.17,.205,.26);
  s.overhead.raise=p.overhead.raise+.032*w;
  s.overhead.angle=p.overhead.angle-.09*w;
  s.arms.overhead=s.overhead;s.arms.hip=p.hip;
  poseLimbs(v,s.arms,0);
 }else if(key==='6s1'){
  if(p.clip!=='ThornPitch'||p.time<1.24)return;
  savePolish(s);
  n[0].rotateZ(-.04*gain*pulse(p.time,1.24,1.35,1.52));
  n[1].rotateZ(.18*gain*pulse(p.time,1.29,1.445,1.65));
 }else if(key==='6b3'){
  w=-.06*gain*pulse(t,.15,.187,.24);
  if(!w)return;
  savePolish(s);n[2].rotateZ(w);n[0].rotateZ(.72*w);
 }else{
  if(key==='2s3'&&!polishRelease.has(a))return;
  const launch=spec_heavy_rocket.shots[0].launch;
  w=key==='2s2'?-.055*pulse(t,.335,.425,.57):
    -.045*pulse(t,launch,launch+.03,launch+.088);
  if(!w)return;
  savePolish(s);n[0].rotateX(gain*w);
 }
}
