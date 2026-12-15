"""Use the trail lab's existing combat journal without modifying its source."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import csv,os
source=Path('../trails/check.py').read_text()
run='function run('+source.split('function run(')[1].split('window.check=')[0]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=800,height=450))
 p.add_init_script('window.requestAnimationFrame=()=>0')
 p.on('pageerror',lambda e:print(e,flush=True))
 p.goto(os.getenv('LAB','http://127.0.0.1:3000/assets/arena/')+'../?arena=I')
 p.evaluate('loaded.then(()=>true)')
 for f in ['anchors','config','attack-trails']:p.add_script_tag(path='../trails/'+f+'.js')
 p.evaluate('roofPilot.prepare(1)')
 p.evaluate("""()=>{
 const fx=createAttackTrails(scene3,renderer3,actors);
 let enabled,vis,tri,ms,peak,dirty,stamp,span,lanes;
 tickDuel=()=>{};
 renderer3.render=()=>fx.update(last,camera3)
 const paint=roofPilot.background,before=roofPilot.beforeRender
 roofPilot.background=(...args)=>enabled&&paint(...args)
 roofPilot.beforeRender=()=>{if(enabled)before()}
 """+run+"""
 window.compare=(code,fps,tag)=>{
 const a=run(code,fps,tag,false),b=run(code,fps,tag,true)
 return [a.journal.length,+ (JSON.stringify(a.journal)!==JSON.stringify(b.journal)),b.hits,+b.pair,+b.cross]
 }
 }""")
 with open('report/combat.csv','w') as stream:
  w=csv.writer(stream,lineterminator='\n');w.writerow('attack fps scenario frames mismatch damage paired crossed'.split())
  for code in p.evaluate('Object.keys(trailConfig)'):
   for fps in [30,60]:
    for tag in ['near','left' if fps==60 else 'wall']:
     r=p.evaluate('a=>compare(...a)',[code,fps,tag]);w.writerow([code,fps,tag,*r]);stream.flush()
     if r[1]:print(code,fps,tag,r,flush=True)
 p.evaluate('roofPilot.stop()')
 for i in range(5):
  print(p.evaluate('''async()=>{startDuel(3,7);await roofPilot.prepare(1);const during=roofPilot.info();active=false;choose();return [during,roofPilot.info(),renderer3.info.memory]}'''),flush=True)
