from playwright.sync_api import sync_playwright
from pathlib import Path
import json,time,os,base64
out=Path('polish')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-webgl'])
 p=b.new_page(viewport={'width':1240,'height':910})
 p.set_default_timeout(360000)
 errors=[]
 def err(e):errors.append(str(e));print(e,flush=True)
 p.on('pageerror',err)
 p.on('console',lambda m:err(m.text) if m.type=='error' else None)
 t=time.perf_counter()
 p.goto(os.getenv('LAB','http://127.0.0.1:3000/assets/temple/'))
 p.wait_for_function("typeof api==='function'&&api()?.state().ready")
 f=p.frames[-1]
 print('loaded',time.perf_counter()-t,f.evaluate('temple.info()'),flush=True)
 def save(name):
  data=p.evaluate("view.toDataURL('image/jpeg',.95).split(',')[1]")
  (out/(name+'.jpg')).write_bytes(base64.b64decode(data))
  print(name,p.evaluate("status=document.getElementById('status').textContent"),flush=True)
 def switch(name):
  p.evaluate("k=>document.querySelector('[data-preset='+k+']').click()",name)
 def trial(key,steps=4):
  record=f.evaluate("""n=>{
  const ctx=parent.document.getElementById('view').getContext('2d')
  const sync=()=>ctx.getImageData(0,0,1,1)
  sync()
  const a=[],cpu=[]
  for(let i=0;i<n;i++){
   const t=performance.now()
   lab.tick(1/30)
   cpu.push(performance.now()-t)
   sync();a.push(performance.now()-t)
  }
  a.sort((a,b)=>a-b)
  const avg=arr=>arr.reduce((s,v)=>s+v,0)/n
  const p=q=>a[Math.ceil(n*q)-1]
  return {ms:avg(a),submit:avg(cpu),fps:1000/avg(a),p50:p(.5),p95:p(.95),p99:p(.99),frames:n,...lab.metrics.E,load:temple.info().loadedAt}
  }""",steps)
  rows[key]=record
  print(key,record['ms'],flush=True)
  (out/'timing.json').write_text(json.dumps(rows,indent=2))
 rows={}
 save('after')
 switch('Original');save('before')
 trial('Original',8)
 switch('Mobile');trial('Mobile',8)
 p.evaluate("api().reset();api().redraw()")
 for k in ['B','C','D','E']:
  p.evaluate("k=>{rig.value=k;rig.dispatchEvent(new Event('input',{bubbles:true}))}",k)
  save('rig'+k)
 for tone in [4,6,0]:
  p.evaluate("k=>{grade.value=k;grade.dispatchEvent(new Event('input',{bubbles:true}))}",tone)
  save('tone'+str(tone))
 for i in [2,3,4,1]:
  p.evaluate("k=>{reflectionMode.value=k;reflectionMode.dispatchEvent(new Event('input',{bubbles:true}))}",i)
  save('reflection'+str(i));trial('reflection'+str(i))
 for flag in p.evaluate("Array.from(polishLayers.querySelectorAll('input[type=checkbox]'),e=>e.id)"):
  p.evaluate("k=>document.getElementById(k).click()",flag)
  trial('off-'+flag)
  p.evaluate("k=>document.getElementById(k).click()",flag)
 for i in range(8):
  p.evaluate("""async i=>{fighter.value=i;target.value=(i+3)%8;api().reset();await api().show('E')}""",i)
  save('pair'+str(i))
 for tier in [0,2,1]:
  p.evaluate("async i=>{profile.selectedIndex=i;await api().show('E')}",tier)
  trial('profile'+str(tier))
 assert not errors,errors
