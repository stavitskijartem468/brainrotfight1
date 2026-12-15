"""Exercise the UI with a simulated clock at 60 Hz and no rasterization."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1080,height=720))
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script("""if(window!==parent)window.requestAnimationFrame=()=>0;
 else {const wait=window.setTimeout;window.setTimeout=(f,d,...args)=>wait(f,d===480?30:d,...args)}""")
 p.goto(os.getenv('GAME','http://localhost:3000/assets/')+'audio/')
 p.wait_for_selector('#play:enabled')
 f=p.frames[1]
 f.evaluate("""()=>{
  renderer3.render=()=>{}
  const run=audioStudio.run.bind(audioStudio)
  window.runs=[]
  audioStudio.run=(...args)=>{
   run(...args);runs.push(args[0])
   for(let i=0;i<240&&!audioStudio.done;i++)frame(last+1000/60)
  }
 }""")
 for i in range(8):
  p.select_option('#fighter',str(i))
  p.click('#sequence')
  p.wait_for_function("document.querySelector('#status').textContent.startsWith('8 / 8') && document.querySelector('#status').textContent.includes('Акценты')")
  print(i,p.locator('#status').inner_text(),flush=True)
 assert f.evaluate('new Set(runs).size===64')
 p.select_option('#solo','Impact')
 p.click('#repeat')
 p.wait_for_function("document.querySelector('#status').textContent.startsWith('3 / 3') && document.querySelector('#status').textContent.includes('Акценты')")
 assert f.evaluate('runs.length===67')
 assert p.locator('#events').inner_text().endswith('Удар')
 p.check('#interrupt')
 p.click('#play')
 p.wait_for_function("document.querySelector('#status').textContent.endsWith('— 0')")
 p.click('#stop')
 assert not errors,errors
