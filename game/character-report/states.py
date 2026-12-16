"""Exercise the same scene switches as the lab with a manual frame clock."""
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=720,height=405))
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto('http://localhost:3000/assets/?audioLab=1&characterLab=1&quality=Low&arena=temple')
 p.mouse.click(1,1)
 p.evaluate('arenaAudio.unlock()')
 p.evaluate('audioStudio.ready.then(()=>true)')
 p.evaluate("""()=>{
 renderer3.render=()=>{}
 window.cues=[]
 arenaAudio.listen=e=>cues.push(e.key)
 window.raf=window.requestAnimationFrame.bind(window)
 }""")
 for i in range(8):
  for key in ['throw','intro','win','lose']:
   events=p.evaluate("""async ([i,key])=>{
    cues.length=0
    await characterStudio.run(i,key,false)
    if(key==='throw'){
     window.requestAnimationFrame=()=>0
     for(let j=0;j<90;j++)frame(last+1000/60)
     window.requestAnimationFrame=raf
    }
    characterStudio.stop()
    return cues
   }""",[i,key])
   print(i,key,events,flush=True)
   assert events.count('@'+str(i)+('impact' if key=='throw' else key))==1
   if key=='throw':assert events.count('@'+str(i)+'rise')==1
   p.wait_for_timeout(100)
 assert not errors,errors
 assert p.evaluate('arenaAudio.info().sources===0')
