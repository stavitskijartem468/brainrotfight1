// Simulated transport delivers ordered inputs to the production receive queue.
const profiles = {LAN:[5,0],Excellent:[30,5],Good:[60,10],Real:[100,20],Weak:[150,40],Stress:[200,80],Asymmetric:[50,10,130]}
function replayLink(opts,profile,seat,fps,pause){
 const [rtt,jitter,other]=profiles[profile]
 resetProbe({...opts,mode:'pvp',seat,fast:true})
 const {session,starts}=probe
 const history=[]
 let previous=0,next=0,peak=0
 const packets=Array.from({length:55},(_,n)=>{
  let arrival=n*1000/30+(seat&&other?other:rtt)/2+jitter*Math.sin(n*2.7+seat)
  if(arrival>=400&&arrival<400+pause)arrival=400+pause
  previous=Math.max(previous,arrival)
  const controls=[opts.a,opts.b].map((fighter,i)=>[
   opts.approach&&n<starts[i]?(i?-1:1)*(opts.side||1):0,0,0,n===starts[i]?pilot[fighter]+4:-1])
  return {arrival:previous,packet:['tick',n,...controls]}
 })
 const simulate=frame
 frame=(now,network)=>{
  probe.step=session.tick-1
  simulate(now,network)
  history.push([duel.health[opts.a],duel.health[opts.b],!!duel.lastTrade,
   !!hitStates[opts.a]?.locked,!!hitStates[opts.b]?.locked,x,enemy])
 }
 try{
  for(let t=0;t<5000&&active&&session.tick<packets.length;t+=1000/fps){
   while(next<packets.length&&packets[next].arrival<=t){
    const p=packets[next++]
    queueTick(session,p.packet,p.arrival)
   }
   peak=Math.max(peak,session.size)
   drainTicks(session,t)
  }
  return {history,peak,received:session.received,outcome:resultProbe().outcome}
 }finally{frame=simulate}
}
Object.assign(window.labEngine,{profiles,replayLink})
