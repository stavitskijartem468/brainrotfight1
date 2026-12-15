from playwright.sync_api import sync_playwright
from pathlib import Path
import json,time,os,base64
out=Path('report')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1240,'height':910})
 p.set_default_timeout(120000)
 errors=[]
 def err(e):errors.append(str(e));print(e,flush=True)
 p.on('pageerror',err)
 p.on('console',lambda m:err(m.text) if m.type=='error' else None)
 t=time.perf_counter()
 p.goto(os.getenv('LAB','http://127.0.0.1:3000/assets/arena/'))
 p.wait_for_function("typeof api==='function'&&api()?.state().ready")
 f=p.frames[-1]
 print('loaded',time.perf_counter()-t,f.evaluate('roofPilot.info()'),flush=True)
 p.evaluate("layout.value='one';api().redraw()")
 p.screenshot(path='report/lab.jpg')
 for key in 'ABCDEFGHI':
  data=p.evaluate("""key=>{roofModes.dataset.mode=key;api().redraw();return view.toDataURL('image/png').split(',')[1]}""",key)
  (out/(key+'.png')).write_bytes(base64.b64decode(data))
  print(key,flush=True)
 print(errors)
 stats={'errors':errors,'renderer':f.evaluate("""()=>{
 const gl=renderer3.getContext(),d=gl.getExtension('WEBGL_debug_renderer_info')
 return [d?gl.getParameter(d.UNMASKED_RENDERER_WEBGL):'unknown',!!gl.getExtension('EXT_disjoint_timer_query_webgl2')]
 }""")}
 for key in 'ABCDEFGHI':
  stats[key]=f.evaluate("""key=>{
   const d=parent.document,bar=d.querySelector('#roofModes')
   bar.dataset.mode=key
   const c=d.querySelector('#view').getContext('2d')
   const step=()=>{const t=performance.now();lab.tick(1/60);const cpu=performance.now()-t;c.getImageData(0,0,1,1);return [performance.now()-t,cpu]}
   const warm=step()
   const times=Array.from({length:'AI'.includes(key)?16:5},step)
   const avg=a=>a.reduce((x,y)=>x+y)/a.length
   const ordered=times.map(a=>a[0]).sort((a,b)=>a-b)
   const p=q=>ordered[Math.ceil(q*ordered.length)-1]
   const ms=avg(ordered)
   return {ms,fps:1000/ms,cpu:avg(times.map(a=>a[1])),p50:p(.5),p95:p(.95),p99:p(.99),warm,times,...lab.metrics.E}
  }""",key)
  print(key,stats[key]['ms'],flush=True)
  (out/'perf.json').write_text(json.dumps(stats,indent=1))
 stats['pairs']=[]
 for i,j,k,n in [(1,1,4,11),(1,5,5,15),(3,7,1,9),(4,2,7,14),(2,0,5,16),(0,6,5,12),(6,3,7,17),(7,3,5,9)]:
  row=f.evaluate("""async ([i,j,k,n])=>{
   const ui=s=>parent.document.getElementById(s)
   ui('fighter').value=i;ui('target').value=j;lab.reset();await lab.show('E')
   ui('attack').value=k;lab.attack()
   const render=renderer3.render
   try{renderer3.render=()=>fx.update(last,camera3)
    for(let z=1;z<n;z++)lab.tick(1/30)
   }finally{renderer3.render=render}
   lab.tick(1/30)
   return {i,j,k,n,active:lab.state(),stats:lab.metrics.E,lanes:fx.lanes.filter(l=>l.mesh.visible).length}
  }""",[i,j,k,n])
  stats['pairs'].append(row)
  data=p.evaluate("view.toDataURL('image/jpeg',.92).split(',')[1]")
  (out/f'pair{i}-{j}.jpg').write_bytes(base64.b64decode(data))
  (out/'perf.json').write_text(json.dumps(stats,indent=1))
  print(i,j,row['lanes'],flush=True)
