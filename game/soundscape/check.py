"""Run alongside python3 -m http.server 3000 from game/game."""
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
 p=b.new_page(viewport=dict(width=640,height=360))
 p.on('pageerror',lambda e: print(e,flush=True))
 p.add_init_script('window.requestAnimationFrame=()=>0')
 p.goto('http://localhost:3000/assets/?arena=temple&quality=Low&audioLab=1&soundLab=1')
 print(p.evaluate("""async()=>{let t=performance.now();await arenaAudio.unlock();window.a=arenaAudio;window.s=a.soundscape;return [performance.now()-t,a.info(),s.stats()]}"""),flush=True)
 p.evaluate('audioStudio.ready.then(()=>true)')
 p.evaluate('renderer3.render=()=>{};audioStudio.explore(0)')
 for mode in 'ABCDEFGHI':
  p.evaluate('mode=>s.configure({mode,quality:2})',mode)
  p.wait_for_timeout(360)
  print(mode,p.evaluate('s.stats()'),flush=True)
 p.evaluate("""()=>{for(let i=0;i<10;i++){a.scene('menu');temple.state.chosen=false;a.scene('battle');if(s.stats().active)throw Error('roof');temple.state.chosen=true;a.scene('intro');a.scene('battle')}a.scene('menu')}""")
 p.wait_for_timeout(600)
 print('menu',p.evaluate('s.stats()'),flush=True)
 p.evaluate("s.configure({mode:'H',quality:0});audioStudio.run('3s1',false,false,true);window.rounds=1")
 for i in range(120):
  p.evaluate("""()=>{for(let j=0;j<600;j++){
   if(!active||finishing){audioStudio.run('3s1',false,false,true);rounds++}
   frame(last+1000/60)
  }}""")
  if i%20==19:print(i+1,p.evaluate('[rounds,s.stats(),a.info()]'),flush=True)
