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
 print(f.evaluate("""async()=>{
  const d=parent.document,$=k=>d.getElementById(k)
  const rows=[]
  $('layout').value='one'
  for(const tier of [0,2,1]){
   $('profile').selectedIndex=tier
   $('probe').checked=true
   await lab.show('E')
   rows.push({tier,arena:roofPilot.info(),gpu:renderer3.info.memory.textures,probe:scene3.environment?.image?.width,error:renderer3.getContext().getError()})
  }
  $('probe').checked=false
  $('empty').checked=true
  $('pan').value=1
  $('elevation').value=.4
  $('orbit').value=3
  lab.redraw()
  rows.push({empty:lab.metrics.E})
  $('empty').checked=false
  for(const id of ['pan','elevation','orbit'])$(id).value=0
  $('layout').value='pair';lab.redraw()
  rows.push({pair:$('view').width})
  $('layout').value='split';lab.redraw();rows.push({split:$('view').width})
  return rows
 }"""),flush=True)
 p.screenshot(path='report/split.jpg')
 print(errors)
