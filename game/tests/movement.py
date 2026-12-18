"""Offline sampling at the draw boundary. No GPU or network timings."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'assets'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=640,height=360))
 p.route('**/*',lambda r:r.fulfill(path=root/r.request.url.split('offline/')[-1]) if r.request.url.startswith('http://offline/') else r.abort())
 p.add_init_script('window.requestAnimationFrame=()=>0;window.WebSocket=class{constructor(){throw Error("offline")}}')
 p.goto('http://offline/index.html')
 p.evaluate('Promise.all([loadFighter(6),loadFighter(7)]) .then(()=>true)')
 print(p.evaluate("""()=>{
 let out=[]
 for(const mode of ['original','fixed','camera']){
 let t=0,painted=0,lastX=-2,first=null,max=0,camera=0,changes=0,clip
 const s=online={phase:'fight',seat:0,tick:0,controls:[{},{}],ws:{readyState:1,send(){}},axis:'',rated:true,mode}
 prepareQueue(s);startDuel(6,7)
 performance.now=()=>t
 renderer3.render=()=>{
  const v=actors[6],pos=v.root.position.x
  if(v.name!==clip){clip=v.name;changes++}
  if(pos!==lastX&&first===null)first=t-100
  max=Math.max(max,Math.abs(pos-lastX));lastX=pos;painted++
  camera=Math.max(camera,Math.abs(camera3.position.x))
 }
 let n=0
 for(let f=0;f<=60;f++){
  t=f*1000/60
  if(f===6)sendControl(1,false,false)
  if(f===36)sendControl(0,false,false)
  if(f<20||f>=28)while(n<=Math.floor(f/2)){
   queueTick(s,['tick',n,[+(n>=6&&n<21),0,0,-1],[0,0,0,-1]],t);n++
  }
  frame(t)
  if(s.tick&&Math.abs(actors[6].root.position.x-x)>1e-6)throw Error('pose leaked')
 }
 out.push({mode,first,painted,max,camera,changes,x,ticks:s.tick})
 }
 return out
 }"""))
 # Drag without a server echo. A stale simulation zone used to inject neutral packets.
 p.evaluate("""()=>{
  window.inputs=[]
  online.ws.send=s=>inputs.push(JSON.parse(s))
  zone=Zone.neutral
  online.axis=''
 }""")
 box=p.locator('#left').bounding_box()
 cx=box['x']+box['width']/2;cy=box['y']+box['height']/2
 p.mouse.move(cx+28,cy)
 p.mouse.down()
 for dx in [29,30,31,32,-30,-32,-33]:p.mouse.move(cx+dx,cy)
 p.mouse.up()
 result=p.evaluate('inputs')
 print('drag',result)
 assert [cmd[0] for cmd in result]==[1,-1,0],result
