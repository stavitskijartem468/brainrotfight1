// Depth, approach time, shake as a fraction of viewport height, freeze frames, return time.
const shotProfiles=[
 [[.15,.10,0,2,.40],[.20,.12,.005,2,.45],[.25,.15,.010,3,.50],[0,.10,.005,2,.40]],
 [[.20,.12,.005,2,.40],[.20,.12,.010,2,.40],[.20,.10,.016,3,.45],[0,.08,.005,1,.40]]
];
shotProfiles.push([[0,.10,.005,1,.4],[.20,.12,.01,2,.4],[.20,.12,.005,2,.45],[0,.08,.005,1,.4]]);
shotProfiles.push(shotProfiles[0],shotProfiles[0],shotProfiles[2],shotProfiles[2],shotProfiles[2]);
const cameraPitch=Math.PI/20;
const maxFightDistance=5;
const maxCameraWidth=11.5;
let view=null;
const cameraRig={
 current:null, transition:null, requests:new Map(), shakes:[], owner:null,
 reset(){
  view=null;
  arenaLens.reset();this.current=this.transition=this.owner=null;
  this.requests.clear();
  this.shakes.length=0;
 },
 request(key,settings){
  if(!this.requests.has(key))this.requests.set(key,settings);
 },
 shake(strength){
  if(cameraMode==="Legacy"&&strength>0)this.shakes.push({strength,age:0});
 },
 resolve(base,dt){
  let winner=base;
  for(const [key,request] of this.requests){
   if((request.endTime!==undefined?request.source.t>=request.endTime:request.duration<=0) || (request.source && request.source!==action && request.source!==duel?.attack) ||
      (request.untilHit && request.source.cameraFinished)){
    this.requests.delete(key);
    continue;
   }
   request.duration-=dt;
   if(request.priority>winner.priority || (request.priority===winner.priority&&key===this.owner)){
    winner=request;
   }
  }
  const target=winner.target??base.target;
  const offset=winner.offset;
  const goal={
   x:target.x+offset.x,y:target.y+offset.y,yaw:offset.yaw,
   width:base.width*winner.fov,foreground:winner.foreground??0
  };
  if(this.owner!==winner.key){
   this.transition=this.current?{from:{...this.current},age:0}:null;
   this.owner=winner.key;
  }
  const blend=this.transition;
  if(blend){
   blend.age+=dt;
   const position=THREE.MathUtils.smoothstep(blend.age,0,.25);
   const zoom=THREE.MathUtils.smoothstep(blend.age,0,.21);
   for(const field of Object.keys(goal)){
    goal[field]=THREE.MathUtils.lerp(blend.from[field],goal[field],field==='width'?zoom:position);
   }
   if(blend.age>=.25)this.transition=null;
  }
  this.current=goal;
  return goal;
 },
 shakeOffset(dt){
  let horizontal=0,vertical=0;
  for(const impulse of this.shakes){
   impulse.age+=dt;
   const amplitude=impulse.strength*Math.max(0,1-impulse.age/.14)**2;
   horizontal+=amplitude*Math.sin(impulse.age*118);
   vertical+=amplitude*Math.sin(impulse.age*151);
  }
  this.shakes=this.shakes.filter(impulse=>impulse.age<.14);
  return {horizontal,vertical};
 }
};
function submitShot(key,priority,duration,fov,options={}){
 if(cameraMode==="Legacy")cameraRig.request(key,{key,priority,duration,fov,target:null,offset:{x:0,y:0,yaw:0},...options});
}
const rangedSkillSlots=[[3],[2,3],[0],[],[2],[0],[0],[3]];
function fullPress(p){return p.clip==='GroundPress' && p.time>=.16-1e-6;}
function showDodge(){
 if(cameraMode==="MK")arenaLens.dodge={start:arenaLens.time,side:id===(duel?.human??id)?1:-1};
 submitShot('dodge-'+id,40,.29,1.09,{
  offset:{x:0,y:0,yaw:.15},foreground:id===(duel?.human??id)?1:-1
 });
 return true;
}
function drawDodgedProjectile(m,crossed){
 if(crossed&&!m.passed && fullPress(victimPose)){m.passed=true;showDodge();}
 return m.passed;
}
const firstStrikeTime=[
 [7/24,.33,.32,.31],[.22,.28,.45,.36],[.31,.38,.30,.32],[7/24,8/24,4.8/24,5/24],
 [.315,9/24,.32,.354],[50/60,.46,.12,.34],[24/50,12/50,26/65,24/50],[24/50,.34,23/50,26/50]
];
function isSharkTripleSpin(fighter, move){return fighter===3&&move?.skill&&move.k===2;}
function approachImpact(a,dt){
 if(!a.skill||a.cameraFinished)return dt;
 const strike=rebalance&&id===0&&a.k===2 ? .25 : firstStrikeTime[id][a.k];
 const approach=Math.min(strike,shotProfiles[id][a.k][1]);
 const start=strike-approach;
 if(a.t+dt<=start||a.t>=strike)return dt;
 if((id===6&&a.k===2)?!a.inRange:closeGap()>duelReach[id][a.k])return dt;
 const ranged=rangedSkillSlots[id].includes(a.k);
 const window=id===4&&a.k===0?.15:ranged?.20:.30;
 const prior=Math.max(0,start-a.t);
 const remaining=strike-Math.max(start,a.t);
 const speed=approach/window;
 const real=Math.min(dt-prior,remaining/speed);
 const advanced=real*speed;
 const zoomOnly=(id===3&&a.k===2)||((id===4||id===6)&&a.k===3)||(id===7&&a.k===0);
 const depth=(zoomOnly||ranged?.05:shotProfiles[id][a.k][0])*.5;
 const focus=zoomOnly?null:{x:(x+enemy)/2,y:fighterHeight[opponentId()]*.55};
 if(!isSharkTripleSpin(id,a))submitShot(a,30,remaining/speed,1-depth,{source:a,untilHit:true,endTime:strike,target:focus,
  offset:{x:zoomOnly?0:(enemy-x)*depth*.5,y:0,yaw:0}});
 if(advanced>=remaining-1e-8)a.cameraFinished=true;
 return dt-real+advanced;
}
function cameraAxis(value){return {value,velocity:0};}
// Critically damped spring, approximately 95% settled at duration.
function cameraFollow(axis,target,duration,dt){
 const omega=4.75/duration, offset=axis.value-target;
 const slope=axis.velocity+omega*offset, decay=Math.exp(-omega*dt);
 axis.value=target+(offset+slope*dt)*decay;
 axis.velocity=(axis.velocity-omega*slope*dt)*decay;
}
function requestMovementShot(move,fighter,position){
 if(!move?.skill)return;
 if(move.comet&&move.t<.48){
  submitShot(move.comet,20,.48-move.t,1,{source:move,endTime:.48,target:{
   x:(position+(move.cometTarget??(fighter===id?enemy:x)))/2,y:fighterHeight[fighter]*.7
  }});
 }
 if(move.roll&&move.t>=.22&&move.t<.46)submitShot(move.roll,10,.46-move.t,.96,{source:move,endTime:.46});
 if(fighter===1&&move.k===1&&move.t<spec_tail_strike.hit){
  submitShot(move.pose,10,spec_tail_strike.hit-move.t,1.05,{source:move,endTime:spec_tail_strike.hit});
 }
}
function updateCamera(w,h,dt){
 const crossing=verticalPose.clip==='JumpOver'&&verticalPose.airborne;
 const midpoint=crossing&&view?view.target:(x+enemy)/2;
 const a=action?.pose||verticalPose, b=duel?.attack?.pose||victimPose;
 const spin=isSharkTripleSpin(id,action)?action:
  isSharkTripleSpin(opponentId(),duel?.attack)?duel.attack:null;
 // Keep the cast close to the framing it had on entry, even when the
 // moving fighters briefly exceed the usual horizontal safe area.
 if(spin&&cameraRig.current)spin.cameraStartScale??=scale;
 const spinMinScale=(spin?.cameraStartScale??0)/1.015;
 function feet(i,p){return (i===1?.32:0)+(p.height||0)+(p.cameraLift??(p.heightFraction||0)*fighterHeight[i]);}
 // Frame the spin at its grounded height. Its animated lift is brief
 // and should not force the safe-area fit to zoom out before impact.
 const ay=feet(id,isSharkTripleSpin(id,action)?verticalPose:a);
 const by=feet(opponentId(),isSharkTripleSpin(opponentId(),duel?.attack)?victimPose:b);
 const top=Math.max(ay+fighterHeight[id],by+fighterHeight[opponentId()]),bottom=Math.min(ay,by);
 const midY=(top+bottom)/2;
 const widths=[capyLength,crocodileLength,batterLength,shark.length,ballerinaLength,elephantLength,fishBearLength,patapimLength];
 const leftEdge=Math.min(x-widths[id]/2,enemy-widths[opponentId()]/2);
 const rightEdge=Math.max(x+widths[id]/2,enemy+widths[opponentId()]/2);
 const near=(contactSpacing+(capyLength+crocodileLength)/2)/.45;
 let span=near+(maxCameraWidth-near)*THREE.MathUtils.clamp(
  (Math.abs(enemy-x)-contactSpacing)/(maxFightDistance-contactSpacing),0,1);
 if(cameraMode!=="Legacy")return arenaLens.frame(w,h,dt,span,leftEdge,rightEdge,bottom,top,spinMinScale);
 requestMovementShot(action,id,x);
 if(duel)requestMovementShot(duel.attack,duel.cpu,enemy);
 if(!view)view={pan:cameraAxis(midpoint),vertical:cameraAxis(midY),width:cameraAxis(span),target:midpoint};
 const emergency=rightEdge-leftEdge>view.width.value;
 if(Math.abs(midpoint-view.target)>.06*view.width.value||emergency)view.target=midpoint;
 const panTime=emergency?.10:.35;
 cameraFollow(view.pan,view.target,panTime,dt);
 cameraFollow(view.vertical,midY,panTime,dt);
 cameraFollow(view.width,span,emergency?.10:.50,dt);
 const rig=cameraRig.resolve({key:'combat',priority:0,target:{x:view.pan.value,y:view.vertical.value},
  width:view.width.value,fov:1,offset:{x:0,y:0,yaw:0}},dt);
 const shake=cameraRig.shakeOffset(dt);
 const y=rig.y;
 rig.width=Math.min(maxCameraWidth,Math.max(rig.width,(rightEdge-leftEdge)/.94));
 rig.x=THREE.MathUtils.clamp(rig.x,rightEdge-rig.width*.47,leftEdge+rig.width*.47);
 scale=Math.max(spinMinScale,Math.min(w/rig.width,h*.45/Math.max(.25,top-y,y-bottom)));
 rig.width=w/scale;
 cx=rig.x-h*shake.horizontal/scale;
 return h*.52+y*Math.cos(cameraPitch)*scale+h*shake.vertical;
}
function applyCameraProjection(w,h,floor){
 const pitch=cameraPitch,cy=(floor-h/2)/(scale*Math.cos(pitch));
 const yaw=cameraRig.current?.yaw??0;
 camera3.position.set(cx+18*Math.cos(pitch)*Math.sin(yaw),cy+18*Math.sin(pitch),18*Math.cos(pitch)*Math.cos(yaw));camera3.lookAt(cx,cy,0);
 Object.assign(camera3,{left:-w/2/scale,right:w/2/scale,top:h/2/scale,bottom:-h/2/scale});camera3.updateProjectionMatrix();
}
