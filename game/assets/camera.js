// Depth, approach time, shake as a fraction of viewport height, freeze frames, return time.
const shotProfiles=[
 [[.15,.10,0,2,.40],[.20,.12,.005,2,.45],[.25,.15,.010,3,.50],[0,.10,.005,2,.40]],
 [[.20,.12,.005,2,.40],[.20,.12,.010,2,.40],[.20,.10,.016,3,.45],[0,.08,.005,1,.40]]
];
shotProfiles.push([[0,.10,.005,1,.4],[.20,.12,.01,2,.4],[.20,.12,.005,2,.45],[0,.08,.005,1,.4]]);
shotProfiles.push(shotProfiles[0],shotProfiles[0],shotProfiles[2],shotProfiles[2],shotProfiles[2]);
const cameraPitch=Math.PI/20;
let view=null,hitShot=null,dodgeShot=null;
function fullPress(p){return p.clip==='GroundPress' && p.time>=.16-1e-6;}
function showDodge(){
 if(!dodgeShot || dodgeShot.attacker!==id)dodgeShot={attacker:id,age:0,weight:0};
 return true;
}
function drawDodgedProjectile(m,crossed){
 if(crossed&&!m.passed && fullPress(victimPose)){m.passed=true;showDodge();}
 return m.passed;
}
function impactCamera(fighter,skill,point){
 const [depth,approach,shake,frames,release]=shotProfiles[fighter][skill];
 hitShot={depth,approach,shake,release,point,age:0};

}
function cameraAxis(value){return {value,velocity:0};}
// Critically damped spring, approximately 95% settled at duration.
function cameraFollow(axis,target,duration,dt){
 const omega=4.75/duration, offset=axis.value-target;
 const slope=axis.velocity+omega*offset, decay=Math.exp(-omega*dt);
 axis.value=target+(offset+slope*dt)*decay;
 axis.velocity=(axis.velocity-omega*slope*dt)*decay;
}
function updateCamera(w,h,dt){
 const crossing=verticalPose.clip==='JumpOver'&&verticalPose.airborne;
 const midpoint=crossing&&view?view.target:(x+enemy)/2;
 const a=action?.pose||verticalPose, b=victimPose;
 function feet(i,p){return (i===1?.32:0)+(p.height||0)+(p.cameraLift??(p.heightFraction||0)*fighterHeight[i]);}
 const ay=feet(id,a),by=feet(opponentId(),b);
 const top=Math.max(ay+fighterHeight[id],by+fighterHeight[opponentId()]),bottom=Math.min(ay,by);
 const midY=(top+bottom)/2;
 const widths=[capyLength,crocodileLength,batterLength,shark.length,ballerinaLength,elephantLength,fishBearLength,patapimLength];
 const leftEdge=Math.min(x-widths[id]/2,enemy-widths[opponentId()]/2);
 const rightEdge=Math.max(x+widths[id]/2,enemy+widths[opponentId()]/2);
 const near=(contactSpacing+(capyLength+crocodileLength)/2)/.45;
 const far=(16+(capyLength+crocodileLength)/2)/.70;
 let span=near+(far-near)*Math.max(0,Math.min(1,(Math.abs(enemy-x)-contactSpacing)/(16-contactSpacing)));
 if(action?.roll&&action.t>=.22&&action.t<=.46)span*=.96;
 if(id===1&&action?.skill&&action.k===1&&action.t<spec_tail_strike.hit)
  span*=1+.05*Math.min(1,action.t/.1);
 if(!view)view={pan:cameraAxis(midpoint),vertical:cameraAxis(midY),width:cameraAxis(span),target:midpoint};
 const emergency=rightEdge-leftEdge>view.width.value;
 if(Math.abs(midpoint-view.target)>.06*view.width.value||emergency)view.target=midpoint;
 const fast=id===0&&action?.skill&&action.k===2&&action.pose.flight>0&&action.pose.flight<1;
 const panTime=emergency?.10:fast?.15:.35;
 cameraFollow(view.pan,view.target,panTime,dt);
 cameraFollow(view.vertical,midY,panTime,dt);
 cameraFollow(view.width,span,emergency?.10:.50,dt);
 let focus=view.pan.value, y=view.vertical.value, width=view.width.value,shakeX=0,shakeY=0;
 if(dodgeShot){
  dodgeShot.age+=dt;
  const t=dodgeShot.age;
  dodgeShot.weight=THREE.MathUtils.smoothstep(t,0,.07)*(1-THREE.MathUtils.smoothstep(t,.23,.49));
  width*=1+.09*dodgeShot.weight;
  if(t>=.49)dodgeShot=null;
 }
 if(hitShot){
  const shot=hitShot,t=shot.age;
  const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
  const weight=smooth(t/shot.approach)*(1-smooth((t-shot.approach-.07)/shot.release));
  const accent=shot.depth*weight;
  width*=1-accent;
  focus+=(shot.point.x-focus)*accent;
  y+=(shot.point.y-y)*accent;
  const amplitude=h*shot.shake*Math.max(0,1-t/.24);
  shakeX=amplitude*Math.sin(t*118);shakeY=amplitude*Math.sin(t*151);
  shot.age+=dt;
  if(shot.age>=shot.approach+.07+shot.release)hitShot=null;
 }
 // Reserve headroom and both outside silhouettes, even during impact zoom.
 width=Math.max(width,2*Math.max(rightEdge-focus,focus-leftEdge)/.94);
 scale=Math.min(w/width,h*.45/Math.max(.25,top-y,y-bottom));
 cx=focus-shakeX/scale;
 return h*.52+y*Math.cos(cameraPitch)*scale+shakeY;
}
