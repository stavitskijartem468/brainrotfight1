"""Replay equal command streams at controlled render times. No production networking."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'assets'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=640,height=360))
 p.route('**/*',lambda r:r.fulfill(path=root/r.request.url.split('offline/')[-1]) if r.request.url.startswith('http://offline/') else r.abort())
 p.add_init_script('window.requestAnimationFrame=()=>0;window.WebSocket=class{constructor(){throw Error("offline")}}')
 p.goto('http://offline/index.html')
 p.add_script_tag(path=root/'pvp-movement-lab/scenarios.js')
 p.evaluate('loaded.then(()=>true)')
 p.evaluate("""()=>{
 let t=0
 performance.now=()=>t
 drawRooftop=()=>{}
 window.testWalk=(pair,seat,fps,mode,scenario,ms)=>{
 t=0
 const log=[],s=online={phase:'fight',seat,tick:0,controls:[{},{}],ws:{readyState:1,send(){}},axis:'',rated:true,mode,
 correction:ms,interpolation:ms,trace:(type,now,...data)=>{if(type==='simulation')log.push(data)}}
 prepareQueue(s)
 for(const i of pair){const v=actors[i];v.anim?.stop();v.name=null;v.stepPhase=0}
 startDuel(...pair)
 let n=0,max=0,error=0,painted=0,lastX=-2,jerks=0
 renderer3.render=()=>{
  const pos=actors[id].root.position.x,other=actors[duel.cpu].root.position.x
  const delta=Math.abs(pos-lastX)
  if(delta>4.5/fps+1e-6)jerks++
  max=Math.max(max,delta);lastX=pos;painted++
  error=Math.max(error,Math.abs(pos-x),Math.abs(other-enemy))
  if(freeWalk()&&((other-pos)*(enemy-x)<0||Math.max(Math.abs(pos),Math.abs(other))>8.00001))throw Error('bounds')
 }
 const input=(ms,i)=>ms<100?[0,0,0,-1]:command(scenario,ms-100,i,1).map(Number)
 for(let f=0;f<=fps*2&&active;f++){
  t=f*1000/fps
  sendControl(...input(t,seat))
  if(t<600||t>=770)while(n<=Math.floor(f*30/fps)){
   const at=n*1000/30-100
   queueTick(s,['tick',n,input(at,0),input(at,1)],t);n++
  }
  frame(t)
 }
 if(s.size||s.tick!==61||s.duplicates||s.gaps)throw Error('queue')
 online=null;active=false;duel=null
 return {log:JSON.stringify(log),max,error,painted,jerks}
 }
 }""")
 for pair in [[6,7],[0,1],[2,3],[4,5]]:
  print(pair,p.evaluate("""pair=>{
   let count=0
   const stats={}
   for(const fps of [30,60])for(const scenario of [1,3,4,5,6,7,10,11,12,13]){
    const ref=testWalk(pair,0,fps,'original',scenario,33)
    for(const seat of [0,1]){
     const result=testWalk(pair,seat,fps,'fixed',scenario,2000/30)
     if(result.log!==ref.log)throw Error(JSON.stringify({pair,fps,scenario,seat}))
     count++
     if(scenario===1&&fps===60)stats[seat]=[ref.max,result.max,ref.jerks,result.jerks,result.error]
    }
   }
   return {count,stats}
  }""",pair),flush=True)
 print('A/B/C',p.evaluate("""()=>[1000/30,2000/30,100].map(ms=>[0,1].map(seat=>{
 const {log,...rest}=testWalk([6,7],seat,60,'fixed',1,ms);return rest
 }))"""))
 # Longer isolated traces. Timed input to the ordered receiver, no socket or GPU.
 print(p.evaluate("""()=>{
 const summary=[]
 for(let m=1;m<=20;m++){
  const profile=Object.keys(profiles)[(m-1)%6]
  const pair=m===16?[6,0]:[6,7]
  const duration=m===20?300000:m<=2?10000:4000
  const frames=[]
  let lastAttack=[-1,-1],held=[0,0]
  for(let n=0;n<duration*.03;n++){
   const tick=['tick',n]
   for(let seat=0;seat<2;seat++){
    const a=command(m,n*1000/30,seat,5).map(Number)
    const attack=a[3],up=a[2]
    if(lastAttack[seat]===attack)a[3]=-1
    if(held[seat])a[2]=0
    lastAttack[seat]=attack;held[seat]=up
    tick.push(a)
   }
   frames.push(tick)
  }
  let baseline=[],peaks=[],ended=0
  for(const seat of [0,1]){
   let now=0,index=0,steps=0
   performance.now=()=>now
   renderer3.render=()=>{}
   const s=online={phase:'fight',seat,tick:0,controls:[{},{}],ws:{readyState:1,send(){}},axis:'',rated:true,mode:'fixed',
    trace:(kind,t,n,...data)=>{
     if(kind!=='simulation')return
     const value=JSON.stringify(data)
     if(!seat)baseline.push(value)
     else if(baseline[n-1]!==value)throw Error('state '+m+' '+n)
     steps++
    }}
   for(const i of pair){const v=actors[i];v.anim?.stop();v.name=null;v.stepPhase=0}
   prepareQueue(s);startDuel(...pair)
   const delay=link(profile,[1,3,5][m%3],[70,100,170,300,1000][m%5],seat+42)
   const due=frames.map((_,n)=>delay(n*1000/30,n*1000/30))
   for(let f=0;active&&s.tick<frames.length&&now<duration+3000;f++){
    now=f*1000/(seat?30:60)
    sendControl(...command(m,now,seat,5))
    while(index<frames.length&&due[index]<=now)queueTick(s,frames[index++],now)
    frame(now)
   }
   if(s.gaps||s.duplicates||steps!==baseline.length||active&&steps!==frames.length)throw Error('queue '+m+' '+steps)
   if(!active)ended++
   peaks.push(s.peak)
   online=null;active=false;duel=null
  }
  summary.push([m,profile,baseline.length,ended,...peaks])
 }
 return summary
 }"""),flush=True)
