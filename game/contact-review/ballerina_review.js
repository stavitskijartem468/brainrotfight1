// Heights are fractions of standing target height. GroundPress is fully held at .16 s.
const ballerinaDodge = {
 jete: {contact: .34, period: .60, landing: .50, line: .76},
 cup: {contact: 9/24, line: .88},
 spin: {contacts: [.354,.614,.874,1.134,1.394], line: .43},
 swarm: {release: .32, lifetime: .95, origin: .3336, speed: 2.1, height: .7735, radius: .11}
};
function ballerinaDodged(slot,pose){
 if(slot===3)return receiverAbove('middle');
 return pose.clip==='GroundPress'&&pose.time>=.16-1e-6;
}
function reviewSwarm(a,previous,time,pose,scale){
 const spec=ballerinaDodge.swarm;
 if(a.swarmHit||time<spec.release||previous>=spec.release+spec.lifetime)return;
 const at=t=>a.origin+a.dir*scale*(spec.origin+spec.speed*Math.min(spec.lifetime,Math.max(0,t-spec.release)));
 const start=at(previous),end=at(time),r=spec.radius*scale;
 const box=posedBodyBounds(actors[opponentId()]);
 const y=arenaGridHeight*arenaLines.middle;
 if(ballerinaDodged(2,pose)||Math.max(start,end)+r<box.min.x||Math.min(start,end)-r>box.max.x||
    y+r<box.min.y||y-r>box.max.y)return;
 const anchor=attachSpark({x:THREE.MathUtils.clamp(end,box.min.x,box.max.x),y,z:0});
 if(anchor){a.swarmHit=true;bursts.push({anchor,x:end,y,z:0,age:0,spark:true});damage(3,'weak');}
}
// Review controls run after the mixer has evaluated the current pose.
function reviewJete(a, previous, time, onHit){
 const ease=THREE.MathUtils.smoothstep;
 const stride=1.150996*ballerinaScale;
 const step=Math.min(2,Math.floor(time/.60)),phase=time-step*.60;
 a.legs??=[];
 const leg=a.legs[step]??={start:x,dir:Math.sign(enemy-x)||1};
 const progress=ease(phase,.13,.50);
 x=leg.start+leg.dir*stride*progress;
 const landed=phase>=.50-1e-6;
 const crossed=(leg.start+leg.dir*stride-enemy)*leg.dir>=0;
 const landingSide=crossed?leg.dir:-leg.dir;
 // Ease into clearance before foot plant; remeasure against the posed mesh on landing.
 if(progress>.5&&Math.abs(enemy-x)<contactSpacing)
  x=THREE.MathUtils.lerp(x,enemy+landingSide*contactSpacing,ease(phase,.39,.50));
 const facing=leg.dir>0?0:Math.PI;
 if(landed&&leg.next===undefined)leg.next=Math.sign(enemy-x)||-leg.dir;
 const nextYaw=(leg.next??leg.dir)>0?0:Math.PI;
 const yaw=THREE.MathUtils.lerp(facing,nextYaw,ease(phase,.495,.565));
 if(previous<step*.6+ballerinaDodge.jete.contact&&time>=step*.6+ballerinaDodge.jete.contact)a.striking=true;
 a.step=step;a.phase=phase;a.landed=landed;
 return {clip:'TripleJete',time,yaw};
}

function reviewContact(v,a){
 const k=a.k,t=a.t;
 if(k===0||k===3){
  const target=actors[2],body=posedBodyBounds(v),other=posedBodyBounds(target);
  const smooth=THREE.MathUtils.smoothstep;
  const weight=smooth(t,0,.12)*(1-smooth(t,k===0?1.69:1.43,k===0?1.80:1.60));
  v.root.position.z+=Math.max(0,other.max.z-body.min.z+.035)*weight;
  if(k===0){
   const leg=a.legs[a.step];
   if(a.landed){
    const fromRight=(leg.next??1)<0;
    const shift=fromRight?other.max.x-body.min.x:other.min.x-body.max.x;
    if(Math.abs(shift)<1.25){x+=shift;v.root.position.x=x;}
   }
   if(a.phase>.34&&a.phase<.57){
    const look=a.landed?leg.next:Math.sign(enemy-(leg.start+leg.dir*1.150996*ballerinaScale));
    const turn=(look<0?Math.PI:0)-a.pose.yaw;
    v.root.getObjectByName('Cup').rotateY(turn*smooth(a.phase,.34,.49));
   }
   if(a.striking){
    a.striking=false;
    if(ballerinaDodged(0,victimPose))return;
    const anchor=attachSpark({x:enemy,y:other.min.y+ballerinaDodge.jete.line*(other.max.y-other.min.y),z:other.max.z});
    if(anchor&&body.max.x>=other.min.x&&body.min.x<=other.max.x){
     const mark=surfacePoint(target,anchor.mesh,anchor.index);
     bursts.push({anchor,x:mark.x,y:mark.y,z:mark.z,spark:true,age:0,duration:5/24});damage(3,'weak');
    }
   }
   return;
  }
 }
 if(k!==1&&k!==3)return;
 if(k===3){
  const u=THREE.MathUtils.smoothstep(t,0,1.56);
  for(const [side,sign] of [['L',-1],['R',1]]){
   const bones=['UpperArm','Forearm','Hand'].map(n=>v.root.getObjectByName(side+n));
   const original=bones.map(b=>b.position.clone());
   const direction=new THREE.Vector3(sign*Math.cos(u*1.50),Math.sin(u*1.50),.06).normalize();
   let origin=original[0].clone();
   for(let i=0;i<2;i++){
    const segment=original[i+1].clone().sub(original[i]);
    const goal=segment.clone().normalize().lerp(direction,THREE.MathUtils.smoothstep(t,0,.32)).normalize();
    const rot=new THREE.Quaternion().setFromUnitVectors(segment.clone().normalize(),goal);
    bones[i].position.copy(origin);bones[i].quaternion.premultiply(rot);
    origin=origin.clone().addScaledVector(goal,segment.length());
    if(i===1){bones[2].position.copy(origin);bones[2].quaternion.premultiply(rot);}
   }
  }
 }
 const target=actors[2],box=posedBodyBounds(target);
 const anchor=attachSpark({x:box.min.x+.12*(box.max.x-box.min.x),y:box.min.y+(k===1?.88:.43)*(box.max.y-box.min.y),z:.08});
 if(!anchor)return;
 const mark=surfacePoint(target,anchor.mesh,anchor.index);
 const mesh=v.root.getObjectByName('Ballerina'),p=mesh.geometry.attributes.position;
 v.root.updateMatrixWorld(true);
 let tip,best=-Infinity;
 for(let i=0;i<p.count;i+=19){
  if(k===1?(p.getY(i)<.79||p.getY(i)>1.04):p.getY(i)>.09)continue;
  const q=surfacePoint(v,mesh,i);
  const score=q.x-.2*Math.abs(q.y-mark.y);
  if(score>best){best=score;tip=q;}
 }
 if(!tip)return;
 const smooth=THREE.MathUtils.smoothstep;
 const blend=k===1?smooth(t,0,.25)*(1-smooth(t,.54,.75)):smooth(t,0,.28)*(1-smooth(t,1.42,1.60));
 const dx=(mark.x-tip.x)*blend;
 v.root.position.x+=dx;
 v.root.position.y+=(mark.y-tip.y)*blend;
 if(k===1){
  const bounds=posedBodyBounds(v);
  const stop=box.min.x+.08*Math.min(box.max.x-box.min.x,bounds.max.x-bounds.min.x);
  const excess=Math.max(0,bounds.max.x-stop);
  v.root.position.x-=excess;
  tip.x-=excess;
 }
 const pending=a.pending;a.pending=false;
 if(pending&&!ballerinaDodged(k,victimPose)&&Math.abs(tip.x+dx-mark.x)<.16){
  bursts.push({anchor,x:mark.x,y:mark.y,z:mark.z,spark:true,age:0,duration:.15});
  damage(3,'weak');a.pending=false;
 }
}
