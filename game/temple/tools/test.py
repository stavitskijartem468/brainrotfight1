from playwright.sync_api import sync_playwright
from pathlib import Path
import json,time,os,base64
out=Path('report')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-webgl'])
 p=b.new_page(viewport={'width':1240,'height':910})
 p.set_default_timeout(360000)
 errors=[]
 def err(e):errors.append(str(e));print(e,flush=True)
 p.on('pageerror',err)
 p.on('console',lambda m:err(m.text) if m.type=='error' else None)
 t=time.perf_counter()
 p.goto(os.getenv('LAB','http://127.0.0.1:8889/assets/temple/'))
 p.wait_for_function("typeof api==='function'&&api()?.state().ready")
 f=p.frames[-1]
 print('loaded',time.perf_counter()-t,f.evaluate('temple.info()'),flush=True)
 def save(name):
  data=p.evaluate("view.toDataURL('image/jpeg',.95).split(',')[1]")
  (out/(name+'.jpg')).write_bytes(base64.b64decode(data))
  print(name,p.evaluate("status=document.getElementById('status').textContent"),flush=True)
 save('duel')
 p.screenshot(path='report/lab.jpg')
 p.evaluate("empty.checked=true;zoom.value=.7;api().redraw()")
 save('wide')
 for k in "ABCDEFGHI":
  p.evaluate("async k=>{jungle.dataset.mode=k;await api().show('E')}",k)
  save(k)
 for i in range(8):
  p.evaluate("""async i=>{empty.checked=false;zoom.value=1;pan.value=i===1?-6:i===2?6:0;fighter.value=i;target.value=(i+3)%8;api().reset();await api().show('E')}""",i)
  save('pair'+str(i))
 assert not errors,errors
