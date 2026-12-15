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
 save('match')
 p.screenshot(path='report/lab.jpg',full_page=True)
 p.evaluate("empty.checked=true;zoom.value=.58;elevation.value=.95;api().redraw()")
 save('temple')
 p.evaluate("empty.checked=false;zoom.value=1;elevation.value=0")
 for i in [3,0,1,2,4,5,6,7]:
  p.evaluate("""async i=>{fighter.value=i;target.value=(i+3)%8;api().reset();await api().show('E')}""",i)
  save('pair'+str(i))
 for k,positions in [('left',[-7.95,-6.15]),('right',[6.15,7.95]),('far',[-8,8])]:
  f.evaluate("""([a,b])=>{cameraRig.reset();x=a;enemy=b;lab.tick(1/30)}""",positions)
  save(k)
 p.evaluate("fighter.value=3;target.value=7;api().reset();attack.selectedIndex=0;api().attack()")
 f.evaluate("""()=>{const render=renderer3.render;try{renderer3.render=()=>fx.update(last,camera3);for(let n=0;n<6;n++)frame(last+1000/30)}finally{renderer3.render=render};lab.tick(1/30)}""")
 save('attack')
 p.evaluate("api().reset();empty.checked=true;zoom.value=.6;elevation.value=1")
 for k in "ICD":
  p.evaluate("async k=>{jungle.dataset.mode=k;await api().show('E')}",k)
  save('stage-'+k)
 assert not errors,errors
