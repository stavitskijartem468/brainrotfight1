// Display only. Never advance mixers, input history, collision caches or the camera rig here.
const walkTick=1000/30
function freeWalk(){
 return active&&duel&&!duel.roundPause&&actors[id]&&actors[duel.cpu]&&!freeze&&!counterRoll&&!action&&!duel.attack&&!playerLocked&&
  !verticalPose.clip&&!victimPose.clip&&!hitStates[id]&&!hitStates[duel.cpu]&&
  !falls[id]&&!falls[duel.cpu]&&!missiles.length&&!bursts.length&&!duel.shots.length&&!duel.sparks.length
}
function approachWalk(from,to,step){
 return from+Math.max(-step,Math.min(step,to-from))
}
class WalkDisplay{
 constructor(s){
  this.session=s
  this.mode=s.mode||'fixed'
  this.correction=s.correction||2*walkTick
  this.buffer=s.interpolation||2*walkTick
  this.axis=0
  this.inputTime=-Infinity
  this.tickTime=-Infinity
  this.shown=[0,0]
  this.confirmed=[0,0]
  this.from=[0,0]
 }
 input(axis,blocked){
  if(this.axis!==axis||this.blocked!==blocked){
   this.axis=axis
   this.blocked=blocked
   this.inputTime=performance.now()
   this.session.trace?.('stick',this.inputTime,axis)
  }
 }
 sample(w,h,floor){
  const s=this.session,now=performance.now()
  this.tickTime=now
  this.w=w;this.h=h;this.floor=floor
  const allowed=freeWalk()&&this.mode!=='original'
  if(!this.allowed||!allowed||Math.sign(enemy-x)!==Math.sign(this.confirmed[1]-this.confirmed[0])){
   this.shown[0]=x;this.shown[1]=enemy
   this.camera=cx
   this.last=now
  }
  this.allowed=allowed
  this.from[0]=this.shown[0];this.from[1]=this.shown[1]
  this.confirmed[0]=x;this.confirmed[1]=enemy
  s.trace?.('simulation',now,s.tick,x,enemy,duel.health[id],duel.health[duel.cpu],action?.t,duel.attack?.t,verticalPose.clip,victimPose.clip,hitStates[id]?.strength,hitStates[duel.cpu]?.strength)
 }
 update(now){
  const s=this.session,local=s.seat,remote=1-local
  const dt=Math.max(0,Math.min(walkTick,now-this.last))
  this.last=now
  const p=this.shown,c=this.confirmed
  const target=c[local],held=s.inputs[local][0]
  if(this.mode==='interpolation'||this.blocked){
   p[local]=target
  }else if(this.axis){
   // Integrate the display cursor only. An echoed input never adds a second step.
   const advance=this.axis*.003*Math.min(dt,Math.max(0,now-this.inputTime))
   const proposed=p[local]+advance
   const gap=target-proposed
   const catchup=gap*this.axis>0?gap*Math.min(1,dt/this.correction):0
   p[local]=target+THREE.MathUtils.clamp(proposed+THREE.MathUtils.clamp(catchup,-dt*.0015,dt*.0015)-target,-.30,.30)
  }else if(!held||now-this.inputTime>160){
   p[local]=approachWalk(p[local],target,dt*.003*2*walkTick/this.correction)
  }else{
   p[local]=target+THREE.MathUtils.clamp(p[local]-target,-.30,.30)
  }
  const elapsed=Math.max(0,now-this.tickTime)
  // Include the current paint interval on a tick so 30 Hz displays progress too.
  const blend=Math.min(1,(elapsed+dt)/this.buffer)
  const next=this.from[remote]+(c[remote]-this.from[remote])*blend
  p[remote]=this.mode==='prediction'?c[remote]:c[remote]+THREE.MathUtils.clamp(
   approachWalk(p[remote],next,dt*.0045)-c[remote],-.20,.20)
  // Never reduce the confirmed clearance at contact or walk past a wall.
  const side=Math.sign(c[1]-c[0])||1
  const gap=(c[1]-c[0])*side
  const distance=(p[1]-p[0])*side
  const excess=distance-THREE.MathUtils.clamp(distance,Math.min(gap,contactSpacing),Math.max(gap,maxFightDistance))
  if(excess){
   const push=excess*side
   const part=THREE.MathUtils.clamp(c[0]-p[0],Math.min(0,push),Math.max(0,push))
   p[0]+=part;p[1]-=push-part
  }
  p[0]=THREE.MathUtils.clamp(p[0],-8,8)
  p[1]=THREE.MathUtils.clamp(p[1],-8,8)
  this.camera=this.mode==='camera'?0:this.mode==='noFollow'?(p[0]+p[1])/2:
   approachWalk(this.camera,cx,Math.max(.001,dt*.003))
 }
 paint(render=()=>temple.live?temple.draw((scene,camera)=>renderer3.render(scene,camera)):renderer3.render(scene3,camera3)){
  const now=performance.now(),s=this.session
  if(!this.allowed||!freeWalk()){
   if(this.mode!=='original')drawRooftop(this.w,this.h,this.floor)
   s.trace?.('camera',performance.now(),cx,scale)
   s.trace?.('render',performance.now(),x,enemy,cx)
   return render()
  }
  this.update(now)
  const a=actors[id].root,b=actors[duel.cpu].root
  const ax=a.position.x,bx=b.position.x,cam=camera3.position.x
  try{
   a.position.x+=this.shown[0]-x;b.position.x+=this.shown[1]-enemy
   camera3.position.x+=this.camera-cx
   s.trace?.('camera',performance.now(),this.camera,scale)
   drawRooftop(this.w,this.h,this.floor,this.camera)
   render()
   s.trace?.('render',performance.now(),...this.shown,this.camera)
  }finally{
   a.position.x=ax;b.position.x=bx;camera3.position.x=cam
   a.updateMatrixWorld(true);b.updateMatrixWorld(true);camera3.updateMatrixWorld(true)
  }
 }
 between(){
  if(!this.allowed||!freeWalk()||performance.now()-this.tickTime>150)return
  if(this.axis||Math.abs(this.shown[0]-x)+Math.abs(this.shown[1]-enemy)+Math.abs(this.camera-cx)>1e-6)drawWithRecovery()
 }
}
