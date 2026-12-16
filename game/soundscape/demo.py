"""Render A/H with the browser sound graph and common captured combat stems."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64,subprocess
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page()
 p.goto('http://localhost:3000/assets/audio/')
 p.add_script_tag(url='soundscape.js')
 for mode in 'AH':
  pcm=p.evaluate("""async mode=>{
   const ctx=new OfflineAudioContext(2,24000*18,24000),legacy={}
   const load=async file=>ctx.decodeAudioData(await (await fetch(file)).arrayBuffer())
   for(const k of ['forest','falls','fire'])legacy[k]=await load(k+'.ogg')
   window.scale=90
   const s=createSoundscape(ctx,ctx.destination,load,legacy)
   await s.ready
   s.configure({mode})
   s.start(2,false)
   s.duck(.8)
   for(let i=1;i<90;i++)ctx.suspend(i/5).then(()=>{
    s.update(3*Math.sin(i*.08),i/5)
    if(mode==='H'&&i===28)s.event('bird1')
    if(mode==='H'&&i===46)s.event('branch')
    ctx.resume()
   })
   const a=await ctx.startRendering(),v=new Int16Array(a.length*2)
   for(let i=0;i<2;i++)a.getChannelData(i).forEach((x,j)=>v[2*j+i]=32767*Math.max(-1,Math.min(1,x)))
   let str='',u=new Uint8Array(v.buffer)
   for(let i=0;i<u.length;i+=16000)str+=String.fromCharCode(...u.subarray(i,i+16000))
   return btoa(str)
  }""",mode)
  data=base64.b64decode(pcm)
  Path('/tmp/'+mode+'.raw').write_bytes(data)
  subprocess.run(('ffmpeg -v error -y -ss 5.416667 -i ../announcer/scene.mp4 -ss 5.416667 -i ../announcer/effects.ogg -f s16le -ar 24000 -ac 2 -i - -filter_complex [2:a]volume=0.30[amb];[1:a][amb]amix=inputs=2:normalize=0,alimiter=limit=0.95:level=0[a] -map 0:v -map [a] -t 18 -c:v libx264 -threads 3 -crf 22 -c:a aac -b:a 144k -movflags +faststart '+mode+'.mp4').split(),input=data,check=True)
