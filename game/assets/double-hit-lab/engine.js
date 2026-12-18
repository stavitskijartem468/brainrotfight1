const pilot = doubleHitRules.map(row=>row.findIndex(rule=>rule.enabled))
const originalDraw = drawWithRecovery

let probe
const originalImpact = combatHits.capture
combatHits.capture = function(slot,index,...args){
 if(probe && slot===pilot[id])probe.contacts[id]??=probe.step
 return originalImpact.call(this,slot,index,...args)
}
function resetProbe(opts){
 const {a,b,gap,side=1,offset,seat=0,fast=false,mode='pvp',hpA=100,hpB=100}=opts
 resetPresentation()
 online=null
 active=false
 combatHits.enabled=opts.enabled!==false
 combatHits.symmetric=opts.symmetric!==false
 drawWithRecovery=fast?()=>{}:originalDraw
 for(const i of [a,b]){
  const v=actors[i]
  v.anim?.stop();v.name=null;v.stepPhase=0;v.spineClock=0;v.rotors?.setTime(0)
 }
 startDuel(a,b)
 duel.health[a]=hpA
 duel.health[b]=hp=hpB
 x=-side*(contactSpacing+gap)/2
 enemy=-x
 bars()
 const session={phase:'fight',seat,fighter:seat?b:a,tick:0,controls:[{},{}],ws:{readyState:1,send(){}},axis:''}
 prepareQueue(session)
 if(mode==='pvp')online=session
 probe={opts,session,step:0,contacts:{},starts:[Math.max(0,-offset),Math.max(0,offset)],unlocked:[null,null],mode}
 last=0
 if(mode==='local')tickDuel=dt=>{
  if(duel.interrupted[id]){
   action=null
   duel.interrupted[id]=false
  }
  asOpponent(()=>{
   if(duel.interrupted[id]){
    action=null
    duel.interrupted[id]=false
   }
   if(action&&tickMove(action,attackDelta(dt)))action=null
  })
 }
}
function resultProbe(){
 const {a,b}=probe.opts
 const times=[probe.contacts[a]??null,probe.contacts[b]??null]
 const health=[duel.health[a],duel.health[b]]
 const outcome=duel.roundWinner===2?'Double KO':duel.lastTrade?'Double Hit':times[0]!=null&&times[1]!=null?'A+B':times[0]!=null?'A':times[1]!=null?'B':'—'
 return {times,health,outcome,unlocked:probe.unlocked,step:probe.step}
}
function advanceProbe(){
 if(!active)return resultProbe()
 const {opts,starts,session,step}=probe
 const {a,b}=opts
 const inputs=[a,b].map((fighter,i)=>[opts.approach&&step<starts[i]?(i?-1:1)*(opts.side||1):0,0,0,step===starts[i]?4+pilot[fighter]:-1])
 if(online){
  queueTick(session,['tick',step,...inputs],step*1000/30)
  drainTicks(session,step*1000/30)
 }else{
  if(step===starts[0]&&!playerLocked)launch({skill:true,k:pilot[a]})
  if(step===starts[1]&&!hitStates[b]?.locked)asOpponent(()=>launch({skill:true,k:pilot[b]}))
  frame(last+1000/30)
 }
 if(duel.lastTrade)[a,b].forEach((fighter,i)=>{
  if(!hitStates[fighter]?.locked)probe.unlocked[i]??=step
 })
 probe.step++
 return resultProbe()
}
function runProbe(opts){
 resetProbe({...opts,fast:true})
 for(let n=0;n<55&&active;n++)advanceProbe()
 return resultProbe()
}
window.labEngine={pilot,resetProbe,advanceProbe,runProbe,resultProbe,names:arcade.names,skills}
