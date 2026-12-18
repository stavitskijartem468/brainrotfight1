import json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]/'assets'
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--use-angle=d3d11'])
 p=b.new_page(viewport=dict(width=640,height=360))
 p.route('**/*',lambda r:r.fulfill(path=root/r.request.url.split('?')[0].split('offline/')[1]) if r.request.url.startswith('http://offline/') else r.abort())
 p.set_viewport_size(dict(width=1260,height=800))
 p.on('pageerror',lambda e: print('ERROR',e))
 p.goto('http://offline/double-hit-lab/index.html')
 p.locator('#step').wait_for(timeout=60000)
 print(p.locator('#report').inner_text())
 p.click('#scan')
 p.wait_for_function("document.querySelectorAll('#map button').length===25")
 print('map',p.locator('#map .trade').count())
 p.click('#compare')
 p.wait_for_function("document.querySelector('#report').innerText.includes('55')")
 print(p.locator('#report').inner_text())
 b.close()
