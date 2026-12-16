"""Use actual damage events, with rendering stubbed after animation and collision checks."""
from playwright.sync_api import sync_playwright
import json,os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=720,height=360))
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.add_init_script('window.requestAnimationFrame=()=>0')
 from pathlib import Path
 p.goto(os.getenv('GAME','http://localhost:3000/assets/')+'?arena=temple&quality=Low&audioLab=1')
 p.mouse.click(1,1)
 p.evaluate('arenaAudio.unlock()')
 p.evaluate('audioStudio.ready.then(()=>true)')
 p.evaluate("""()=>{
 renderer3.render=()=>{}
 tickDuel=()=>{}
 window.eventList=[]
 arenaAudio.listen=e=>eventList.push({key:e.key,t:e.time,air:verticalPose.airborne||false,speed:e.speed,off:e.offset})
 }""")
 rows=[]
 for fps in [30,60]:
  for i in range(8):
   row=p.evaluate("""([i,fps])=>{
    eventList.length=0
    startDuel(i,i===2?3:2)
    x=-3;enemy=3
    function step(seconds){for(let j=0;j<Math.round(fps*seconds);j++)frame(last+1000/fps)}
    move=1;step(1.3);let split=eventList.length
    move=-1;step(1.3);move=0;step(.2)
    jumpRequested=true;step(.95)
    beginReaction(i,'weak');step(.8)
    beginReaction(i,'strong');step(1.1)
    arenaAudio.characters.damage(i,x,'strong',true)
    const keys=eventList.map(e=>e.key),count=k=>keys.filter(v=>v==='@'+i+k).length
    const steps=eventList.filter(e=>e.key.endsWith('step'))
    return {i,fps,keys,forward:keys.slice(0,split).filter(v=>v.endsWith('step')).length,
     back:keys.slice(split).filter(v=>v.endsWith('step')).length,
     repeated:steps.some((e,j)=>j&&e.off===steps[j-1].off),
     land:eventList.filter(e=>e.key.endsWith('land')),motor:keys.filter(v=>v==='@motor').length,
     impact:count('impact'),rise:count('rise'),ko:count('ko'),light:count('light'),heavy:count('heavy')}
   }""",[i,fps])
   rows.append(row);print(row,flush=True)
   p.wait_for_timeout(240)
 p.evaluate("arenaAudio.scene('menu')")
 p.wait_for_timeout(350)
 assert not errors,errors
 assert p.evaluate("arenaAudio.info().sources===0")
 Path('sync.json').write_text(json.dumps(rows,indent=2)+'\n')
 for r in rows:
  assert not r['repeated'] and all(r[k]==1 for k in ['impact','ko','light','heavy','rise']),r
  if r['i']==1:assert r['motor']==1 and not r['forward'] and not r['back'],r
  else:assert r['forward'] and r['back'] and len(r['land'])==1 and not r['land'][0]['air'],r
