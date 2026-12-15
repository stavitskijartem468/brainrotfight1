"""Frame accurate capture of the live Three.js combat canvas with native timing."""
import os,subprocess,tempfile,base64
from pathlib import Path
from playwright.sync_api import sync_playwright
with tempfile.TemporaryDirectory() as folder,sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-webgl'])
 p=b.new_page(viewport={'width':768,'height':432})
 errors=[]
 def err(e):errors.append(str(e));print(e,flush=True)
 p.on('pageerror',err)
 p.on('console',lambda m:err(m.text) if m.type=='error' else None)
 p.add_init_script('window.requestAnimationFrame=()=>0')
 p.goto(os.getenv('LAB','http://127.0.0.1:3000/assets/temple/')+'../?arena=temple&quality=High')
 p.evaluate('loaded.then(()=>true)')
 p.evaluate('temple.load()')
 idx=0
 for a,c in [(3,7),(5,2)]:
  p.evaluate("""([a,c])=>{startDuel(a,c);x=-(contactSpacing+.58)*.5;enemy=-x;last=10000}""",[a,c])
  for n in range(72):
   data=p.evaluate("""n=>{
    if(n>=7&&!action&&!playerLocked&&!falls[id]&&!freeze&&!hitStates[id]?.strength&&active)launch({k:n<33?0:1,skill:true})
    frame(last+1000/24)
    const output=window.captureCanvas??=document.createElement('canvas');output.width=innerWidth;output.height=innerHeight;const ctx=output.getContext('2d');ctx.drawImage(renderer3.domElement,0,0);ctx.drawImage(sparkCanvas,0,0);return output.toDataURL('image/jpeg',.965).split(',')[1]
   }""",n)
   (Path(folder)/f'{idx:04d}.jpg').write_bytes(base64.b64decode(data))
   if n in [0,21,49]: (Path('polish')/f'film-{a}-{n}.jpg').write_bytes(base64.b64decode(data))
   if idx%12==0:print(idx,p.evaluate('[id,hp,active,action?.t]'),flush=True)
   idx+=1
  p.evaluate('active=false;choose()')
  if a==3:p.evaluate('temple.load()')
 b.close()
 assert not errors,errors
 subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','24','-i',folder+'/%04d.jpg','-pix_fmt','yuv420p','-c:v','libx264','-crf','16','-movflags','+faststart','polish/fight.mp4'],check=True)
