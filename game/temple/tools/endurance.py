"""Simulate two minutes with native AI and special inputs. Skip rasterization only."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=800,height=450))
 p.add_init_script('window.requestAnimationFrame=()=>0')
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto(os.getenv('LAB','http://127.0.0.1:3000/assets/temple/')+'../?arena=temple&quality=Low')
 p.evaluate('loaded.then(()=>true)')
 rows=[]
 for fps in [30,60]:
  row=p.evaluate("""async fps=>{
   const counts={fps,frames:0,specials:0,rounds:0,peakResources:0}
   const gpu=renderer3.render
   try{
    while(counts.frames<60*fps){
     await temple.load()
     startDuel(5,0);last=10000;counts.rounds++
     counts.peakResources=Math.max(counts.peakResources,temple.info().resources)
     renderer3.render=()=>{}
     while(active&&counts.frames<60*fps){
      if(!action&&!playerLocked&&!falls[id]&&!freeze&&!hitStates[id]?.strength){
       launch({k:counts.specials%4,skill:true});counts.specials++
      }
      frame(last+1000/fps);counts.frames++
      if(!Number.isFinite(x+enemy+hp))throw Error('Non-finite fight state')
     }
     renderer3.render=gpu
     active=false;finishing=null;choose()
     if(temple.info().resources)throw Error('Resources retained')
    }
   }finally{renderer3.render=gpu}
   return counts
  }""",fps)
  rows.append(row);print(row,flush=True)
 assert not errors,errors
 Path('polish/endurance.json').write_text(json.dumps(rows,indent=2))
