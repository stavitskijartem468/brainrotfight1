"""Identical live combat frames, synchronous readback for desktop regression comparisons."""
import os,json,base64
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-webgl'])
 p=b.new_page(viewport={'width':844,'height':390},has_touch=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 p.add_init_script('window.requestAnimationFrame=()=>0')
 p.goto(os.getenv('GAME','http://127.0.0.1:3000/assets/')+'?arena=temple'+os.getenv('OPTIONS',''))
 p.evaluate('loaded.then(()=>true)')
 p.evaluate('temple.load()')
 p.evaluate('startDuel(3,7);last=10000')
 for n in range(10):
  row=p.evaluate("""n=>{
   const gl=renderer3.getContext(),pixel=new Uint8Array(4),t=performance.now()
   frame(last+1000/60)
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   const ms=performance.now()-t
   if(n===3) window.photo=renderer3.domElement.toDataURL('image/jpeg',.95)
   return [temple.info().key,gl.drawingBufferWidth,gl.drawingBufferHeight,renderer3.info.render.calls,renderer3.info.render.triangles,Math.round(ms)]
  }""",n)
  print(row,flush=True)
  if n==3:Path(os.getenv('SHOT','/tmp/mobile.jpg')).write_bytes(base64.b64decode(p.evaluate('window.photo.split(",")[1]')))
  assert not errors,errors
 p.evaluate('active=false;choose()')
 assert p.evaluate('temple.info().resources===0')
 if os.getenv('OPTIONS')=='&fps=1':
  assert p.evaluate("""()=>{
    last=10000
    const sample=(n,ms)=>{let r;for(let i=0;i<n;i++){last+=ms;r=temple.renderScale(844,390)}return r}
    const result=[sample(61,33),sample(60,33),sample(360,16),sample(360,16)]
    const meter=document.querySelector('output')
    temple.reset()
    return result.join()==='0.75,0.65,0.75,0.85' && meter.textContent.includes('FPS') && !meter.isConnected
  }""")
