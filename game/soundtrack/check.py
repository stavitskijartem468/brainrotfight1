from playwright.sync_api import sync_playwright
import time
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1050,height=740))
 p.on('pageerror',lambda e: print(e))
 p.on('console',lambda e:print(e.text[:180]) if e.type=='error' else None)
 p.add_init_script('if(parent!==window)window.requestAnimationFrame=()=>0')
 p.goto('http://localhost:3000/assets/music/')
 p.wait_for_selector("#play:enabled")
 for k in 'ABCD':
  t=time.monotonic()
  p.click('[data-key='+k+']')
  p.wait_for_function('k=>window.pilot?.status().key===k',arg=k,timeout=14000)
  print(k,round(time.monotonic()-t,3),p.evaluate('pilot.status()'))
  for hp,state in [(50,1),(20,2),(100,0)]:
   p.fill('#hp',str(hp))
   assert p.evaluate('pilot.status().state')==state
  p.fill('#progress','995')
  p.wait_for_timeout(650)
  assert p.evaluate('pilot.position()')<2
 p.click('#battle')
 w=p.frames[-1]
 print(w.evaluate('renderer3.render=()=>{};for(let i=0;i<60;i++)frame(last+1000/60);[arenaAudio.info(),arenaAudio.soundscape.stats()]'))
 p.wait_for_timeout(400)
 p.click('#play')
 p.wait_for_timeout(400)
 p.click('#play')
 print(p.evaluate('pilot.status()'))
