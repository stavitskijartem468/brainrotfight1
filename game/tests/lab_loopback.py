"""One real pair on loopback. Run from game/ with ports 18713 and 18714 free."""
from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory
import subprocess as sp,os,sys
with TemporaryDirectory() as state, sync_playwright() as pw:
 server=sp.Popen([sys.executable,'pvp/server.py'],env=dict(os.environ,STATE_DIRECTORY=state))
 http=sp.Popen([sys.executable,'-m','http.server','18714','--bind','127.0.0.1','--directory','assets'],stderr=sp.DEVNULL)
 try:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
  p=b.new_page(viewport=dict(width=1080,height=700))
  errors=[]
  p.on('response',lambda r:print('HTTP',r.status,r.url,flush=True) if r.status>=400 else None)
  p.on('pageerror',lambda e: errors.append(e.stack))
  p.on('console',lambda m:print(m.text[:180],flush=True) if m.type=='error' else None)
  assert server.poll() is None and http.poll() is None
  p.goto('http://127.0.0.1:18714/pvp-movement-lab/')
  p.locator('button').first.click()
  for i in range(60):
   p.wait_for_timeout(2000)
   assert not errors,errors[:2]
   count=p.evaluate('run.compared')
   print(count,p.evaluate('run.clients.map(c=>c.phase)'),flush=True)
   if count>=120 or p.evaluate("run.clients.some(c=>c.phase.includes('Потеря'))"):break
  print(p.evaluate('run.clients.map(c=>[c.rtt,c.latency,c.hz,c.queue,c.events.length])'))
  assert count>=120 and p.evaluate('run.errors===0')
 finally:
  for child in (server,http):
   child.terminate();child.wait()
