"""Verify all comparison frames, slider, video decoding and lab destination."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'))
 p=b.new_page(viewport={'width':844,'height':390})
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
 lab=os.getenv('LAB','http://127.0.0.1:3000/assets/temple/')
 p.goto(urljoin(lab,'../../temple/polish/'))
 assert p.locator('header a').evaluate('e=>e.href')==lab
 p.locator('input').fill('85')
 assert '15%' in p.locator('#compare').evaluate('e=>e.style.clipPath')
 for opt in p.locator('option').all():
  p.select_option('#style',value=opt.get_attribute('value'))
  p.evaluate("document.getElementById('photo').decode()")
 for btn in p.locator('#pairs button').all():
  btn.click()
  p.evaluate("document.getElementById('photo').decode()")
 p.click('#play')
 p.wait_for_function('document.querySelector("video").currentTime>.08')
 print(p.evaluate('''()=>{const v=document.querySelector("video");return [v.duration,v.videoWidth,v.videoHeight]}'''))
 p.click('#still')
 assert p.locator('#compare').is_visible()
 assert not errors,errors
