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
 samples=int(os.getenv("SAMPLES",12))
 results=[]
 def save(name):
  (out/(name+".jpg")).write_bytes(base64.b64decode(p.evaluate("view.toDataURL('image/jpeg',.96).split(',')[1]")))
 save("match")
 p.evaluate("empty.checked=true;zoom.value=.7;api().redraw()")
 save("temple")
 p.evaluate("empty.checked=false;zoom.value=1;api().redraw()")
 for tier,mode,size,shadow in [(1,'R',0,0),(1,'G',2048,0),(1,'I',2048,0),(0,'I',1024,0),(2,'I',4096,0),(1,'I',1024,0),(1,'I',4096,0),(1,'I',2048,3)]:
  r=f.evaluate("""async ([tier,mode,size,shade,n])=>{
  const el=k=>parent.document.getElementById(k)
  el('jungle').dataset.mode=mode;el('lm').value=size;el('shade').selectedIndex=shade;el('profile').selectedIndex=tier
  const flush=()=>el('view').getContext('2d').getImageData(0,0,1,1)
  lab.reset()
  const t=performance.now()
  await lab.show('E');flush()
  const setup=performance.now()-t
  const submit=[],frames=[]
  for(let i=0;i<n;i++){
   const start=performance.now()
   lab.tick(1/(i%2?60:30));submit.push(performance.now()-start)
   flush();frames.push(performance.now()-start)
  }
  frames.sort((a,b)=>a-b)
  const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
  const q=p=>frames[Math.ceil(p*n)-1]
  return {tier,mode,size,shade,n,setup,submit:mean(submit),mean:mean(frames),fps:1000/mean(frames),p50:q(.5),p95:q(.95),p99:q(.99),...lab.metrics.E,arena:temple.info()}
  }""",[tier,mode,size,shadow,samples])
  results.append(r);print(r,flush=True)
  (out/'benchmark.json').write_text(json.dumps(results,indent=2))
 assert not errors,errors
