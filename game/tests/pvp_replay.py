"""Offline deterministic input replay. All requests fulfilled from Git / working tree."""
from pathlib import Path
import subprocess as sp,sys,json,hashlib
from playwright.sync_api import sync_playwright
base='1ebce51035c0a7e78e2cbdef04e58ad4c8c3f67b'
root=Path(__file__).resolve().parents[1]/'assets'
old='old' in sys.argv
def get(route):
    name=route.request.url.removeprefix('http://offline/')
    if not (root/name).is_file():return route.abort()
    if old and name.endswith(('.html','.js')) and '/' not in name:
        return route.fulfill(body=sp.check_output(['git','show',base+':game/assets/'+name]),content_type='text/html' if name.endswith('.html') else 'application/javascript')
    route.fulfill(path=root/name)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=640,height=360))
 p.route('**/*',get)
 # A constant RNG aliases Three.js clip UUIDs, leaving every sampled pose in Idle.
 p.add_init_script('window.requestAnimationFrame=()=>0;window.WebSocket=class{constructor(){throw Error("offline")}};let replaySeed=51;Math.random=()=>((replaySeed=Math.imul(1664525,replaySeed)+1013904223>>>0)/4294967296)')
 p.on('pageerror',lambda e: print(e,file=sys.stderr))
 p.goto('http://offline/index.html')
 p.evaluate('loaded.then(()=>true)')
 if 'profile' in sys.argv:
  print(p.evaluate("""()=>{
    let output=[]
    renderer3.render=()=>{}
    let calls=0,bones=0,poses=0,roof=0,draws=0,cameras=0
    const wrap=(fn,inc)=>function(...a){inc();return fn.apply(this,a)}
    posedBodyBounds=wrap(posedBodyBounds,()=>calls++)
    THREE.SkinnedMesh.prototype.applyBoneTransform=wrap(THREE.SkinnedMesh.prototype.applyBoneTransform,()=>bones++)
    THREE.AnimationMixer.prototype.update=wrap(THREE.AnimationMixer.prototype.update,()=>poses++)
    drawRooftop=wrap(drawRooftop,()=>roof++)
    drawWithRecovery=wrap(drawWithRecovery,()=>draws++)
    updateCamera=wrap(updateCamera,()=>cameras++)
    for(const [a,b] of [[0,1],[2,4],[3,7],[5,6]]){
     const s=online={seat:0,tick:0,controls:[{},{}],ws:{readyState:3},rated:true}
     startDuel(a,b)
     const modern=typeof queueTick==='function'
     if(modern)prepareQueue(s)
     calls=bones=poses=roof=draws=cameras=0
     for(let i=0;i<115;i++){
      const cmd=['tick',i,[0,0,0,i===5?4:-1],[0,0,0,-1]]
      if(modern)queueTick(s,cmd,performance.now())
      else{s.inputs=cmd.slice(2);s.tick++;s.paint=i===0;frame(i*1000/30,true)}
     }
     if(modern)while(s.size)drainTicks(s,performance.now())
     const materials=new Set(),textures=new Set(),skeletons=new Set()
     scene3.traverseVisible(o=>{if(o.skeleton)skeletons.add(o.skeleton);if(o.material){materials.add(o.material);for(const v of Object.values(o.material))if(v?.isTexture)textures.add(v)}})
     output.push({a,b,calls,bones,poses,roof,draws,cameras,materials:materials.size,textures:textures.size,skeletons:skeletons.size,joints:[...skeletons].reduce((a,s)=>a+s.bones.length,0)})
    }
    return output
  }"""))
  sys.exit()
 if 'bursts' in sys.argv:
  p.evaluate("""async()=>{
   diagnosticsEnabled=true
   window.WebSocket=class{readyState=1;send(){}close(){this.readyState=3}}
   await joinOnline(2)
   window.emit=packet=>online.ws.onmessage({data:JSON.stringify(packet)})
   emit(['start',0,2,4])
   window.renders=0
   const render=renderer3.render.bind(renderer3)
   renderer3.render=(...args)=>{if(!renders++)render(...args)}
   window.pump=()=>runFrame(performance.now())
   emit(['tick',0,[0,0,0,-1],[0,0,0,-1]])
   pump()
  }""")
  p.wait_for_timeout(150)
  print(p.evaluate("""()=>{
    const report=[]
    for(const n of [3,6,15,29,60,115]){
     const before=renders,start=online.tick
     for(let i=0;i<n;i++)emit(['tick',start+i,[0,0,0,i===0?1:-1],[0,0,0,-1]])
     if(renders!==before||online.tick!==start)throw Error('inline')
     let pumps=0
     while(online.size){
       const tick=online.tick,d=renders
       pump();pumps++
       if(online.tick-tick>6||renders-d>1||pumps>n)throw Error('budget')
     }
     if(online.tick!==start+n)throw Error('lost')
     report.push({n,pumps,draws:renders-before})
    }
    const s=online
    emit(['tick',s.tick,[0,0,0,-1],[0,0,0,-1]])
    emit(['end','finished']);pump()
    if(online||s.ws.onmessage||s.queue.length)throw Error('cleanup')
    return [report,pvpReport.last,pvpReport.stalls.length]
  }"""),flush=True)
  print(p.evaluate("""async()=>{
   for(const issue of ['duplicate','gap','overflow','close']){
    await joinOnline(2);emit(['start',0,2,4])
    const s=online
    const tick=n=>emit(['tick',n,[0,0,0,-1],[0,0,0,-1]])
    if(issue==='close')s.ws.onclose()
    if(issue==='duplicate'){tick(0);tick(0)}
    if(issue==='gap')tick(1)
    if(issue==='overflow')for(let i=0;i<=256;i++)tick(i)
    if(online||s.ws.onmessage||s.queue.length)throw Error(issue)
   }
   return 'cleanup OK'
  }"""))
  sys.exit()
 if 'timing' in sys.argv or 'windows' in sys.argv or 'rounds' in sys.argv:
  src=sp.check_output(['git','show','5a28782a0ee8dd58060ece149274f11813dcca09:game/assets/timing/engine.js']).decode()
  p.add_script_tag(content=src.replace("rebalance=cfg.mode!=='Original';preparationScale=cfg.scale??.7;", ''))
  p.evaluate('timingReady')
  if 'rounds' in sys.argv:
   print(json.dumps(p.evaluate((Path(__file__).parent/'round_checks.js').read_text())))
   sys.exit()
  if 'windows' in sys.argv:
   for fps in [30,60]:
    for i,k,gap in [(0,6,0),(0,6,2),(4,4,.03),(4,7,.03)]:
     for j in [2,5,6,1,7,3,0]:
      if i==j:continue
      cfg=dict(i=i,j=j,k=k,gap=gap,fps=fps,interval=1)
      result=p.evaluate('o=>timing.scan(o)',cfg)
      print(json.dumps([cfg,result]),flush=True)
      if 'map' in result:break
   sys.exit()
  for fps in [30,60]:
   for i in range(8):
    for k in range(8):
     for side in [-1,1]:
      cfg=dict(i=i,j=0 if i else 3,k=k,side=side,fps=fps,gap=2 if i==0 and k==6 else .03,probe=True)
      print(json.dumps([cfg,p.evaluate("o=>timing.run(o,3.1)",cfg)]),flush=True)
   for i,k,gap in [(0,6,0),(0,6,2),(4,4,.03),(4,7,.03)]:
    cfg=dict(i=i,j=3 if not i else 0,k=k,gap=gap,fps=fps,interval=1)
    print(json.dumps([cfg,p.evaluate("o=>timing.scan(o)",cfg)]),flush=True)
  sys.exit()
 p.evaluate("""()=>{
 renderer3.render=()=>{};drawRooftop=()=>{}
 window.sample=(i,k,seat,mode,fps)=>{
 const j=i?0:3
 const pair=seat?[j,i]:[i,j]
 const s=online={seat,tick:0,controls:[{},{}],ws:{readyState:3},rated:true}
 for(const a of pair){const v=actors[a];v.anim?.stop();v.name=null;v.stepPhase=0}
 startDuel(...pair)
 enemy=(contactSpacing+(mode===1?4:mode===3?2:.03))/2;x=-enemy
 const log=[]
 for(let n=0;n<100&&active;n++){
 const a=[0,0,0,n===0||n===42?k:-1]
 const d=[0,0,0,-1]
 if(mode===2)d[3]=n===4?0:-1
 if(mode===3){d[0]=seat?-1:1;d[2]=+(n===5||n===52)}
 if(mode===4)d[1]=+(n>=4&&n<45)
 const packet=['tick',n,...(seat?[d,a]:[a,d])]
 if(typeof queueTick==='function'){
 if(!s.queue)prepareQueue(s)
 queueTick(s,packet,performance.now())
 if(n%3===2||n===99)while(s.size&&active)drainTicks(s,performance.now())
 }else{
 s.inputs=packet.slice(2);s.tick++;s.paint=n%3===2||n===99
 frame(n*1000/30,true)
 }
 }
 online=null;active=false;duel=null
 return log
 }
 }""".replace('const log=[]','const log=[];window.historyLog=log'))
 p.evaluate("""()=>{
 const step=effects
 effects=function(...args){
 const result=step.apply(this,args)
 if(id===duel.cpu||!active)historyLog.push([online.tick,x,enemy,hp,...duel.health,action?.t,duel.attack?.t,verticalPose.clip,victimPose.clip,missiles.length,bursts.length,falls.map(Boolean)])
 return result
 }
 }""")
 for i in range(8):
  for k in range(8):
   for seat in range(2):
    for mode in range(5):
     data=p.evaluate('v=>sample(...v)',[i,k,seat,mode,30])
     print(i,k,seat,mode,len(data),hashlib.sha256(json.dumps(data).encode()).hexdigest(),flush=True)
