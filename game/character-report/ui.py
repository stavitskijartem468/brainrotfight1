from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-webgl'])
 p=b.new_page(viewport=dict(width=1080,height=740))
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('console',lambda msg:print(msg.text[:240],flush=True) if msg.type=='error' else None)
 p.goto('http://localhost:3000/assets/audio/characters.html')
 p.wait_for_selector('#idle',timeout=90000)
 p.frames[1].evaluate('renderer3.render=()=>{}')
 p.click('#all')
 for i in range(85):
  p.wait_for_timeout(1000)
  print(p.inner_text('#status'),p.inner_text('#log')[:85],errors,flush=True)
  if p.inner_text("#status")=="Готово": break
 assert p.inner_text('#status')=='Готово'
 p.select_option('#version',index=1);p.click('#jump');p.wait_for_function('document.querySelector("#log").innerText.includes("land")',timeout=20000)
 p.select_option('#version',index=0)
 p.click('#walk');p.wait_for_timeout(800)
 p.click('#stop');p.wait_for_timeout(400)
 print(p.frames[1].evaluate('arenaAudio.info()'))
 assert not errors,errors
