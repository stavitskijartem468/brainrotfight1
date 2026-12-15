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
 p.set_viewport_size(dict(width=800,height=450))
 p.add_init_script('window.requestAnimationFrame=()=>0')
 p.goto(os.getenv('LAB','http://127.0.0.1:3000/assets/arena/')+'../?arena=I')
 p.evaluate('loaded.then(()=>true)')
 data=p.evaluate("""async()=>{
  const results={}
  canvas.width=800;canvas.height=450
  startDuel(3,7);scale=128;cx=0
  applyCameraProjection(800,450,297);camera3.updateMatrixWorld()
  actors[3].root.position.x=-1;actors[7].root.position.x=1
  for(let tier=0;tier<3;tier++){
   roofPilot.release()
   const t=performance.now()
   await roofPilot.prepare(tier)
   const row=results[tier]={load:performance.now()-t,...roofPilot.info()}
   roofPilot.background(800,450,297)
   for(const mode of ['A','D','F','H','I']){
    const times=[]
    for(let i=0;i<36;i++){
     last=i*16.667
     const t=performance.now()
     if(!roofPilot.paint(g,800,450,mode)){
       const z=scale/55
       g.drawImage(roofPlate,400-720*z,297-615*z,1440*z,810*z)
     }
     roofPilot.contacts(g,800,450,mode)
     g.getImageData(0,0,1,1)
     if(i>3)times.push(performance.now()-t)
    }
    times.sort((a,b)=>a-b)
    row[mode]={mean:times.reduce((a,b)=>a+b)/times.length,p50:times[15],p95:times[30],p99:times[31]}
   }
  }
  roofPilot.stop()
  return results
 }""")
 print(data,errors)
 (out/'layers.json').write_text(json.dumps(data,indent=2))
