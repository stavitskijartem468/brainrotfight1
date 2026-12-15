from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1220,height=810))
 errors=[]
 p.on('pageerror',lambda e: (errors.append(str(e)),print(e)))
 p.on('console',lambda m:print(m.text[:300]) if m.type=='error' else None)
 p.set_default_timeout(120000)
 p.goto(os.getenv('GAME','http://localhost:3000/assets/')+'audio/')
 p.wait_for_selector('#play:enabled')
 p.click('#play')
 f=p.frames[1]
 p.wait_for_timeout(4500)
 print(p.locator("#attack").input_value(),p.locator("#events").inner_text(),f.evaluate("[arenaAudio.info(),active,action?.t,hp,arenaAudio.dispatchMs,window.audioStudio!=null]"))
 p.screenshot(path="/tmp/audioUI.jpg")
 p.wait_for_function('document.querySelector("#events").textContent.includes("Удар")')
 print(p.locator('#events').inner_text(),f.evaluate('arenaAudio.info()'))
 p.screenshot(path='/tmp/soundlab.jpg')
 p.select_option('#mode',index=1);p.click('#play')
 p.wait_for_timeout(500)
 assert not p.locator('#events').inner_text()
 p.select_option('#mode',index=0);p.click('#stop')
 p.click('#fight');f.wait_for_function('active && duel.attackDelay>=0 && arenaAudio.info().sources>=6')
 print(f.evaluate('arenaAudio.info()'))
 p.click('#stop');p.wait_for_timeout(400)
 print(f.evaluate('arenaAudio.info()'))
 assert not errors
