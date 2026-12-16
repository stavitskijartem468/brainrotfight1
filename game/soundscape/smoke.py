from playwright.sync_api import sync_playwright
import time
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1024,height=700))
 p.on('pageerror',lambda e: print(e,flush=True))
 p.on('console',lambda e: print(e.text[:140]) if e.type=='error' else None)
 p.add_init_script("if(window!==parent)window.requestAnimationFrame=()=>0")
 p.goto('http://localhost:3000/assets/audio/soundscape.html')
 p.click('#start')
 p.wait_for_selector('#marker')
 for level in ['0','30']:
  p.locator('#arena').fill(level)
  p.wait_for_timeout(450)
  print(p.evaluate('s.stats()'))
 for key in p.evaluate('s.files'):
  p.select_option('#solo',key)
  p.wait_for_timeout(200)
  assert p.evaluate('s.stats().voices')>0,key
 p.click('#reset')
 p.click('#fight')
 print(p.evaluate('[s.stats(),studio.duelMode,a.info()]'))
 p.click('#start')
 print(p.evaluate('[s.stats(),studio.duelMode,a.info()]'))
