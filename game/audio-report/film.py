"""Capture live training frames. Reconstruct stereo from dispatched events on the frame clock."""
import base64,json,os,subprocess as sp
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from playwright.sync_api import sync_playwright
d=Path(os.getenv('FRAMES','/tmp/arena-capture'));d.mkdir(exist_ok=True)
fps=24
if not (d/'events.json').exists():
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-webgl'])
  p=b.new_page(viewport=dict(width=720,height=400))
  p.on('pageerror',lambda e: print(e))
  p.add_init_script('window.requestAnimationFrame=()=>0')
  p.goto(os.getenv('GAME','http://localhost:3000/assets/')+'?arena=temple&quality=Low&audioLab=1')
  p.mouse.click(1,1);p.evaluate('arenaAudio.unlock()');p.evaluate('audioStudio.ready.then(()=>temple.load()).then(()=>true)')
  p.evaluate('window.journal=[];arenaAudio.listen=e=>journal.push({...e,frame:window.n});true')
  n=0
  for c in ['3s2','6s3','8s2','1s3','4b2','2s3','7s3','5s4']:
   p.evaluate('([c,n])=>{window.n=n;audioStudio.run(c);if(!n)arenaAudio.play("fight","Announcer",.56,0,1,"announcer",0);last=10000}',[c,n])
   for j in range(54):
    img=p.evaluate("""([n,c])=>{
      window.n=n;frame(last+1000/24)
      const out=window.out??=document.createElement('canvas');out.width=720;out.height=400
      const g=out.getContext('2d');g.drawImage(renderer3.domElement,0,0,720,400);g.drawImage(sparkCanvas,0,0)
      g.fillStyle='#061521d9';g.fillRect(0,0,720,34);g.fillStyle='#deff56';g.font='italic 900 16px sans-serif'
      g.fillText('BRAINROT ARENA    /    '+arenaAudio.pilots[c][0].toUpperCase(),14,23)
      g.fillStyle='white';g.fillText('0'+(1+Math.floor(n/54))+'   /   08',623,23)
      return out.toDataURL('image/jpeg',.95).split(',')[1]
    }""",[n,c])
    (d/f'{n:04}.jpg').write_bytes(base64.b64decode(img));n+=1
   print(c,n,p.evaluate('100-hp'),flush=True)
  (d/'events.json').write_text(json.dumps(p.evaluate('journal')))
sr,bank=wavfile.read('../assets/audio/bank.wav')
out=np.zeros((sr*18,2))
for e in json.loads((d/'events.json').read_text()):
 if e.get('frame') is None:continue
 if e['key']=='fight' and e['frame']:continue
 a=round(e['offset']*sr);l=round(e['length']*sr)
 y=np.interp(np.arange(0,l,e['speed']),np.arange(l),bank[a:a+l])/32768
 i=round(e['frame']*sr/fps);pan=e['pan']
 out[i:i+len(y)]+=y[:len(out)-i,None]*np.sqrt([(1-pan)/2,(1+pan)/2])*e['level']*dict(announcer=.9,voice=.75).get(e['channel'],1)
for k,v in zip(['pulse','drums','forest','falls','fire'],[.15,.13,.11,.08*.6,.07]):
 a=np.frombuffer(sp.check_output(['ffmpeg','-loglevel','error','-i','../assets/audio/'+k+'.ogg','-f','f32le','-']),'<f4')
 out+=np.resize(a,len(out))[:,None]*v
out[-9600:]*=np.linspace(1,0,9600)[:,None]
wavfile.write(d/'mix.wav',sr,(np.tanh(out*1.35)*28800).astype('<i2'))
sp.run(['ffmpeg','-loglevel','error','-y','-framerate','24','-i',str(d/'%04d.jpg'),'-i',str(d/'mix.wav'),'-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','144k','-movflags','+faststart','pilot.mp4'],check=True)
