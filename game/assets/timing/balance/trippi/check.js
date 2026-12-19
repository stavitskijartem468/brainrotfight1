function trial({k=6,j=0,gap=.4,slot=0,side=1,pilot=false,wall=0,defense='idle',at=4,chain=false,trace=false,peer=0,phase=0,delay=0,control=null}={}){
 const a=slot?j:6,b=slot?6:j
 if(j===3){resetSharkStand(actors[3]);actors[3].waveTime=phase}
 balanceInit(a,b,gap,pilot,slot?-side:side)
 if(wall){
  const shift=wall*8-(wall>0?Math.max(x,enemy):Math.min(x,enemy))
  x+=shift;enemy+=shift
 }
 online.seat=peer;online.fighter=peer?b:a
 const events=[],steps=[]
 let flight=null,free=null,hpBefore=100,started=false
 for(let n=0;n<(chain?110:52)&&active;n++){
  const horizontal=['back','walk'].includes(defense)?side:['forward','approach'].includes(defense)?-side:0
  const jump=['back','jump','forward'].includes(defense)
  const defender=control?control(n):[jump&&n<at?0:horizontal,+(defense==='down'||defense==='lateDown'&&n>=12),+(jump&&n===at),defense==='counter'&&n===at?0:-1]
  const attack=[0,0,0,n===delay?k:chain&&n===24?7:-1]
  online.inputs=slot?[defender,attack]:[attack,defender]
  online.tick++
  frame(online.tick*1000/30,true)
  const m=slot?duel.attack:action
  if(m?.k===2&&m.t>=11/65)flight??=n
  if(m)started=true
  if(started&&!m)free??=n
  if(duel.health[j]<hpBefore)events.push([n,+(hpBefore-duel.health[j]).toFixed(2)])
  hpBefore=duel.health[j]
  if(trace)steps.push([n,m?.t,closeGap(),(slot?verticalPose:victimPose).heightFraction].map(v=>v==null?null:+v.toFixed(3)))
  if(!chain&&free!==null&&!control)break
 }
 return {flight,events,free,steps,trade:duel.lastTrade??null,final:[duel.health[a],duel.health[b],x,enemy]}
}
const others=[0,1,2,3,4,5,7]
function cases(j){
 const rows=[]
 for(const k of [5,6,7])for(const side of [-1,1])for(const slot of [0,1])for(const pilot of [false,true]){
  for(const gap of [0,.4,.7,k===5?.85:k===6?1:1.2,3.5]){
   for(const defense of ['idle','walk','approach','jump','down','forward','lateDown','counter']){
    const opts={j,k,side,slot,pilot,gap,defense}
    const result=trial(opts)
    rows.push([k,side,slot,+pilot,gap,defense,0,result.events,result.free,result.final[slot],result.trade])
   }
  }
  for(const wall of [-1,1]){
   const result=trial({j,k,side,slot,pilot,wall,chain:k===6})
   rows.push([k,side,slot,+pilot,.4,'wall',wall,result.events,result.free,result.final[slot],result.trade])
  }
 }
 return rows
}
function peers(j){
 let comparisons=0,failed=[],trades=0
 for(const k of [5,6,7])for(const side of [1,-1])for(const slot of [0,1])for(const pilot of [false,true]){
  for(let offset=-12;offset<=12;offset++){
   const control=n=>[0,0,0,n===Math.max(offset,0)?4+doubleHitRules[j].findIndex(x=>x.enabled):-1]
   const opts={j,k,side,slot,pilot,control,delay:Math.max(-offset,0),gap:.02}
   const r=trial(opts),s=trial({...opts,peer:1})
   comparisons++
   if(r.trade)trades++
   if(JSON.stringify(r)!==JSON.stringify(s))failed.push([k,side,slot,+pilot,offset])
  }
 }
 return {comparisons,failed,trades}
}
function evade(j){
 const rows=[]
 for(const gap of [0,.4,.7,1])for(const slot of [0,1])for(const side of [1,-1]){
  for(const ticks of [1,1.5,2,3]){
   swimTuning.escape=ticks/30
   const map=[]
   for(let at=0;at<=20;at++){
    const r=trial({j,side,slot,defense:'back',at,gap})
    map.push(r.events.reduce((s,e)=>s+e[1],0))
   }
   rows.push([gap,slot,side,ticks,map])
  }
 }
 swimTuning.escape=2/30
 return rows
}
function splits(){
 const rows=[]
 for(const share of [.3,.4,.5]){
  swimTuning.flightShare=share
  for(const j of others)rows.push([share,j,trial({j,chain:true}).events])
 }
 swimTuning.flightShare=.4
 return rows
}
function sharkControl(){
 const rows=[]
 for(let i=0;i<32;i++){
  const phase=i*Math.PI/16
  const opts={j:3,k:5,side:-1,slot:1,pilot:true,gap:.02,phase,control:n=>[0,0,0,n===4?4:-1]}
  const a=trial(opts),b=trial({...opts,peer:1})
  rows.push([phase,a.events,a.trade,a.final,JSON.stringify(a)===JSON.stringify(b)])
 }
 return rows
}
function resetChecks(){
 const rows=[]
 for(const k of [6,7])for(const slot of [0,1])for(const gap of [.02,4]){
  balanceInit(slot?0:6,slot?6:0,gap)
  online.seat=1-slot;online.fighter=0
  path='1';deadline=Infinity
  const contacts=[]
  for(let n=0;n<40;n++){
   const prev=duel.health[0]
   stepFight(slot||n?-1:k,!slot||n?-1:k)
   if(duel.health[0]<prev){contacts.push([n,path,!!hitStates[0]?.locked]);path='1';deadline=Infinity}
  }
  rows.push([k,slot,gap,contacts,path])
 }
 return rows
}
function cyclesTrippi(){
 const rows=[]
 for(const j of others)for(const slot of [0,1])for(const wall of [-1,0,1])for(const response of ['idle','down','attack','jump']){
  balanceInit(slot?j:6,slot?6:j,.02,false,slot?-1:1)
  if(wall){
   const add=8*wall-(wall>0?Math.max(x,enemy):Math.min(x,enemy))
   x+=add;enemy+=add
  }
  const events=[],launches=[]
  let lastMove=null
  for(let n=0;n<160&&active;n++){
   const hp0=duel.health[j],atk=[0,0,0,({0:6,24:7,68:6,92:7})[n]??-1]
   const reply=[0,+(response==='down'&&n>=20),+(response==='jump'&&n===20),response==='attack'&&n===20?0:-1]
   online.inputs=slot?[reply,atk]:[atk,reply];online.tick++
   frame(online.tick*1000/30,true)
   const m=slot?duel.attack:action
   if(m&&lastMove!==m)launches.push([n,m.k])
   lastMove=m
   if(hp0>duel.health[j])events.push([n,hp0-duel.health[j]])
  }
  rows.push([j,slot,wall,response,launches,events,100-duel.health[6]])
 }
 return rows
}
// Feed a counter through the same acceptance path and observe actual interruption,
// instead of inferring it from a miss or from a difference in HP.
function counters(){
 const original=onlineStep,rows=[]
 let cut
 onlineStep=function(dt,seat){
  if(id===6&&action&&duel.interrupted[id])cut=online.tick
  return original(dt,seat)
 }
 try{
  for(const j of others)for(const slot of [0,1])for(const k of [5,6,7]){
   for(const counter of [0,4+pilot[j]])for(const t of [0,3,6,9,12]){
    cut=null
    const r=trial({slot,j,k,gap:.02,control:n=>[0,0,0,n===t?counter:-1]})
    rows.push([j,slot,k,counter,t,cut,r.events,100-r.final[slot]])
   }
  }
 }finally{onlineStep=original}
 return rows
}
// Fixed arrival trace. Exercise production packet ordering and drain code with
// a synthetic render cadence. Bypass the wall-clock scheduler in the harness.
function playback(){
 const rows=[]
 function run(j,k,slot,peer,fps,rtt){
  if(j===3){resetSharkStand(actors[3]);actors[3].waveTime=0}
  balanceInit(slot?j:6,slot?6:j,.4,false,slot?-1:1)
  const s=online
  s.seat=peer;s.fighter=peer?duel.cpu:duel.human;s.clock=null
  const traces=[]
  let n=0
  for(let f=0;f<fps*4&&s.tick<80;f++){
   const now=f*1000/fps
   while(n<80&&n*1000/30+rtt/2+(peer&&n%11===2?45:0)<=now){
    const atk=[0,0,0,n===0?k:k===6&&n===24?7:-1]
    const def=[0,0,0,-1]
    queueTick(s,['tick',n,...(slot?[def,atk]:[atk,def])],now)
    n++
   }
   if(s.size)drainTicks(s,now)
   if(s.tick&&s.tick%8===0&&traces.at(-1)?.[0]!==s.tick)traces.push([s.tick,hp,x,enemy])
  }
  return {end:[s.tick,s.gaps,s.duplicates,duel.health[j],duel.health[6],x,enemy],traces,caught:s.caught}
 }
 for(const j of others)for(const k of [5,6,7])for(const slot of [0,1])for(const rtt of [30,60,100,150]){
  const a=run(j,k,slot,0,30,rtt),b=run(j,k,slot,1,60,rtt)
  const shared=a.traces.filter(e=>b.traces.some(v=>v[0]===e[0]))
  const same=JSON.stringify(a.end)===JSON.stringify(b.end)&&shared.every(e=>b.traces.some(v=>JSON.stringify(e)===JSON.stringify(v)))
  rows.push([j,k,slot,rtt,same,shared.length,a.end,b.end,b.caught])
 }
 return rows
}
