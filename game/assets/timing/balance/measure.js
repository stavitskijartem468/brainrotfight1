// Isolated timing page. Feed the same accepted input tuple as drainTicks.
function balanceInit(a,b,gap,enabled=false,side=1){
 resetProbe({a,b,gap,offset:0,side,enabled,fast:true})
 online.paint=false; online.budgetEnd=Infinity
}
function stepFight(k=-1,l=-1,x1=0,x2=0,down=0,jump=0,downA=0){
 const s=online
 s.inputs[0]=[x1,downA,0,k];s.inputs[1]=[x2,down,jump,l];s.tick++
 frame(s.tick*1000/30,true)
}
function balanceLocked(i){return !!(hitStates[i]?.locked||falls[i]||hitStates[i]?.strength==='throw')}
function exchange(a,b,k,l,gap,offset,on){
 balanceInit(a,b,gap,on)
 let first=-1,second=-1,trade=false
 for(let n=0;n<115&&active;n++){
  stepFight(n===Math.max(0,-offset)?k:-1,n===Math.max(0,offset)?l:-1)
  if(duel.health[b]<100&&first<0)first=n
  if(duel.health[a]<100&&second<0)second=n
  if(duel.lastTrade)trade=true
  if(n>Math.abs(offset)&&!action&&!duel.attack&&!missiles.length&&!duel.shots.length)break
 }
 return [100-duel.health[b],100-duel.health[a],first,second,+trade]
}
function clashes(){
 let rows=[]
 for(let a=0;a<8;a++)for(let b=a+1;b<8;b++){
  for(let k=0;k<8;k++)for(let l=0;l<8;l++)for(const g of [.02,.65])for(const offset of [0,-3,3]){
   const base=exchange(a,b,k,l,g,offset,false)
   const dh=k===4+pilot[a]&&l===4+pilot[b]?exchange(a,b,k,l,g,offset,true):null
   rows.push([a*8+k,b*8+l,g,offset,...base,dh])
  }
  console.log('done',a,b)
 }
 return rows
}
function sample(){return exchange(0,1,4,4,.02,0,true)}
function trace(i,j,k,g,def=-1,t=-1,follow=-1){
 balanceInit(i,j,g)
 let hits=[],free=null,lock=0,fall=0,release=null,advance=0,hp0=100,second=null,prev,windows=[],issued=0
 const start=x
 for(let n=0;n<150&&active;n++){
  let cmd=n===0?k:-1
  if(follow>=0&&n>=24&&second===null&&n%3===0){cmd=follow;issued++}
  stepFight(cmd,def===2&&n===t?0:-1,0,0,+(def===0&&n>=t),+(def===1&&n===t))
  if(action&&prev!==action&&n>0&&second===null)second=n
  if(!action&&free==null)free=n+1
  prev=action
  advance=Math.max(advance,x-start)
  const health=duel.health[j]
  if(health<hp0){hits.push([n,hp0-health]);hp0=health;release=null}
  if(balanceLocked(j)){lock++;if(falls[j]||hitStates[j]?.strength==='strong')fall++}
  else if(hits.length){release??=n; if(!wakeTime[j])windows.push(n)}
  if((follow<0||second!==null)&&!balanceLocked(j)&&!action&&!duel.attack&&!missiles.length&&!duel.shots.length&&n>3)break
 }
 return {g,hits,damage:100-hp0,free,lock,fall,release,advance:+advance.toFixed(3),second,issued,reply:100-duel.health[i],windows,end:online.tick,gap:+(Math.abs(enemy-x)-contactSpacing).toFixed(3)}
}
function passports(){
 const rows=[]
 for(let a=0;a<8;a++)for(let k=0;k<8;k++){
  const tests=[]
  for(let b=0;b<8;b++)if(a!==b)for(const g of [.02,.4,1,2,3.5,5,8,12]){
   const r=trace(a,b,k,g); tests.push({...r,b})
  }
  const hit=tests.find(r=>r.damage)||tests[0], miss=tests.find(r=>!r.damage&&r.b===hit.b)
  const time=hit.hits[0]?.[0]??0,defenses=[]
  if(hit.damage)for(let t=Math.max(0,time-12);t<=time+1;t++){
   defenses.push([t,...[0,1,2].map(d=>{const r=trace(a,hit.b,k,hit.g,d,t);return [r.damage,r.reply]})])
  }
  const chains=[]
  for(let l=0;l<8;l++)chains.push(trace(a,hit.b,k,hit.g,-1,-1,l))
  rows.push({a,k,name:k<4?normal[a][k]:skills[a][k-4],events:k<4?[(basics[a][k].hit??basics[a][k].duration*.48)*1000]:balanceMoves[a*4+k-4].events,pilot:k===4+pilot[a],tests,hit,miss,defenses,chains})
  console.log('done',a,k,hit.damage)
 }
 return rows
}
function bout(a,b,styleA,styleB,seed,gap,side,enabled=false,paired=false){
 balanceInit(a,b,gap,enabled,side)
 let state=seed
 const streams=[a,b].map(f=>seed^(f+1)*7919)
 function rand(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 const next=[0,0],turn=[0,0],command=[0,0]
 for(let n=0;n<1800&&active;n++){
  let h=[0,0],keys=[-1,-1],down=[0,0]
  for(let m=0;m<2;m++){
   if(paired)state=streams[m]
   const f=m?b:a,style=m?styleB:styleA,other=m?action:duel.attack
   const gapNow=Math.abs(enemy-x)-contactSpacing,dir=(m?-1:1)*Math.sign(enemy-x)
   if(balanceLocked(f))continue
   const target=style===3?1.35:style===1?.48:.12
   h[m]=dir*(gapNow>target?1:style===3&&gapNow<.75?-1:0)
   if(style===1&&other&&other.t<.26&&n%4!==0){down[m]=1;h[m]=0;continue}
   if(n<next[m]||n<(online.controls[m].ready||0)-1)continue
   if(command[m]){keys[m]=command[m]-1;command[m]=0;continue}
   if(gapNow>2.8||(style===4||style===1)&&other&&other.t<.28)continue
   const list=style===2?[[6,5],[5,4],[5,7],[4,5],[4,7],[5,6],[5,7],[6,5]][f]:
    style===3?[[7,6],[6,7],[4,5],[4,6],[6,4],[4,7],[4,6],[5,6]][f]:null
   let k=list?list[turn[m]++%2]:Math.floor(rand()*8)
   if(style===5&&rand()<.13){next[m]=n+7;streams[m]=state;continue}
   command[m]=1+k
   next[m]=n+(style===5?5+Math.floor(rand()*5):1)+(k>=4?3:1)
   streams[m]=state
  }
  stepFight(keys[0],keys[1],h[0],h[1],down[1],0,down[0])
 }
 return [duel.health[a],duel.health[b],online.tick,duel.roundWinner]
}
function benchBots(){return Array.from({length:6},(_,i)=>bout(i,i+1,i,i,i+1,.3,1))}
function block(r,paired=false){
 let result=[]
 for(let a=0;a<8;a++)for(let b=a+1;b<8;b++){
  if(paired&&a!==6&&b!==6)continue
  const seed=100000*(8*a+b)+(r>>1)+1,flip=r%2
  const sa=(r>>1)%6,sb=(Math.floor(r/12)+sa)%6
  const g=[.1,.85,2.4][(Math.floor(r/2)+Math.floor(r/72))%3],dir=(Math.floor(r/2)+Math.floor(r/216))%2?-1:1
  let v;try{ v=flip?bout(b,a,sb,sa,seed,g,dir,false,paired):bout(a,b,sa,sb,seed,g,dir,false,paired)
  }catch(e){
   if(e.message!=='Invalid throw placement')throw e
   v=[duel.health[duel.human],duel.health[duel.cpu],online.tick,null,e.message,x,enemy]
  }
  result.push([a,b,r,sa,sb,g,dir,seed,...v])
 }
 return result
}
// Fixed defender policies, two cycles. Accepted-command layer at 30 Hz.
function cycles(){
 const rows=[]
 for(let a=0;a<8;a++)for(let b=0;b<8;b++)if(a!==b)
 for(let k=4;k<8;k++)for(let l=4;l<8;l++)if(k!==l)
 for(let mode=0;mode<4;mode++){
  balanceInit(a,b,.02)
  let started=[],hits=[],lastHP=100,lastA=null,ready=0,streak=0,longest=0,firstReply=null,replyTick=0
  for(let n=0;n<360&&active;n++){
   const attempt=n>=ready&&started.length<4&&!online.controls[0].queue&&!balanceLocked(a)
   const respond=hits.length>0&&n>=replyTick&&!balanceLocked(b)
   if(respond){
    firstReply??=n
    if(mode===2||mode===3)replyTick=n+24
   }
   stepFight(attempt?(started.length%2?l:k):-1,respond&&mode===3?0:-1,0,0,+(respond&&mode===1),+(respond&&mode===2))
   if(attempt)ready=n+24
   if(action&&action!==lastA)started.push([n,action.k+4])
   lastA=action
   if(duel.health[b]<lastHP){hits.push([n,lastHP-duel.health[b]]);lastHP=duel.health[b]}
   streak=balanceLocked(b)?streak+1:0;longest=Math.max(streak,longest)
   if(started.length===4&&!action&&!missiles.length&&!duel.attack&&!balanceLocked(b))break
  }
  rows.push([a,b,k,l,mode,started,hits,online.tick,firstReply,longest,100-duel.health[a],+(Math.abs(x-enemy)-contactSpacing).toFixed(2)])
 }
 return rows
}
function responseGrid(){
 const rows=[]
 for(let a=0;a<8;a++)for(let k=0;k<8;k++){
  const out=[]
  for(let b=0;b<8;b++)if(a!==b){
   const base=trace(a,b,k,.02)
   if(!base.hits.length)continue
   const first=base.hits[0][0]
   for(const d of [0,1]){
    for(let n=Math.max(0,first-16);n<=first;n++){
     const v=trace(a,b,k,.02,d,n)
     out.push([b,d,n,base.damage,v.damage,v.free,first])
    }
   }
  }
  rows.push(out)
 }
 return rows
}
async function localTiming(){
 const script=document.createElement('script')
 script.src='timing/engine.js'
 await new Promise((ok,fail)=>{script.onload=ok;script.onerror=fail;document.head.append(script)})
 await window.timingReady
 const result=[]
 for(let i=0;i<8;i++)for(let k=0;k<8;k++){
  const tests=[]
  for(const fps of [30,60])for(let j=0;j<8;j++)if(i!==j)
   tests.push({fps,j,events:timing.run({i,k,j,fps,gap:.02,mode:'Rebalance'},3.5)})
  result.push(tests)
 }
 return result
}
function escapes(){
 const results=[]
 for(const i of [6,22,30,47,59])for(let b=0;b<8;b++)if(b!==(i>>3))
 for(const g of [.02,.6,1.5,2.4,4])for(const direction of [-1,1])for(const jumpAt of [-1,0,4,8,12]){
  const a=i>>3
  balanceInit(a,b,g)
  let free=null,near=Infinity,low=null
  for(let n=0;n<115&&active;n++){
   stepFight(n?-1:i%8,-1,0,direction,0,+(n===jumpAt))
   if(i===59&&n<9){
    near=Math.min(near,closeGap())
    if(n===6)low=closeGap()
   }
   if(!action)free??=n+1
   if(!action&&!missiles.length)break
  }
  results.push([i,b,g,direction,jumpAt,100-duel.health[b],free,low,Number.isFinite(near)?near:null])
 }
 return results
}
function interrupts(){
 let rows=[]
 const old=onlineStep
 let cut=false
 onlineStep=function(dt,seat){
  if(seat===0&&duel.interrupted[id]&&action)cut=true
  return old(dt,seat)
 }
 try{
  for(let i=0;i<64;i++)for(let b=0;b<8;b++)if(b!==(i>>3))
  for(const t of [0,3,6,9])for(const counter of [0,4+pilot[b]]){
   const a=i>>3
   balanceInit(a,b,.02)
   cut=false
   for(let n=0;n<115&&active;n++){
    stepFight(n===0?i%8:-1,n===t?counter:-1)
    if(n>=t&&!action&&!duel.attack&&!missiles.length&&!duel.shots.length)break
   }
   rows.push([i,b,t,100-duel.health[b],100-duel.health[a],+cut,counter])
  }
 }finally{onlineStep=old}
 return rows
}
function movingFoot(){
 const result=[]
 for(let b=0;b<7;b++)for(const g of [.02,.6])for(const jumpAt of [-1,0]){
  balanceInit(7,b,g)
  let hit=null,f=null,unlock=null,block=0
  for(let n=0;n<70&&active;n++){
   stepFight(n===0?3:-1,-1,0,-1,0,+(n===jumpAt))
   if(duel.health[b]<100)hit??=n
   if(!action)f??=n+1
   if(balanceLocked(b))block++
   else if(hit!=null)unlock??=n
   if(f!=null&&!balanceLocked(b))break
  }
  result.push({b,g,jumpAt,hit,damage:100-duel.health[b],f,unlock,block})
 }
 return result
}
