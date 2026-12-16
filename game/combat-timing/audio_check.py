"""Use actual damage events, with rendering stubbed after animation and collision checks."""
from playwright.sync_api import sync_playwright
import json,os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader','--no-sandbox'])
 p=b.new_page(viewport=dict(width=720,height=360))
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.add_init_script('window.requestAnimationFrame=()=>0')
 from pathlib import Path
 game=Path(__file__).parent.joinpath('../assets/game.js').read_text().replace('function stick(el,events){','function stick(el,events){if(el===right)window.pad=events;')
 p.route('**/game.js',lambda route:route.fulfill(body=game,content_type='application/javascript'))
 p.goto(os.getenv('GAME','http://localhost:8033/')+'?arena=temple&quality=Low&audioLab=1')
 p.mouse.click(1,1)
 p.evaluate('arenaAudio.unlock()')
 p.evaluate('audioStudio.ready.then(()=>true)')
 p.evaluate("""()=>{
  renderer3.render=()=>{}
  const damageFn=damage
  window.calls=[];window.hits=[];window.profiles={}
  damage=function(...args){
   if(active&&args[0]>0&&hp>0)calls.push([id,last])
   return damageFn(...args)
  }
  arenaAudio.listen=e=>{
   if(e.layer==='Impact')hits.push([+e.code[0]-1,last])
  }
  for(const c of Object.keys(trailConfig)){
   const i=+c[0]-1,k=+c[2]-1
   profiles[c]={name:(c[1]==='s'?skills:normal)[i][k],tracks:trailConfig[c].tracks.filter(o=>!o.lane).map(o=>[o.start,o.end]),config:arenaAudio.pilots[c]||arenaAudio.roster[c]}
  }
 }""")
 rows=[]
 p.evaluate('''()=>{
   window.peak=0;window.timing=[]
   const hit=arenaAudio.hit
   arenaAudio.hit=(...args)=>{hit(...args);timing.push(arenaAudio.dispatchMs);peak=Math.max(peak,arenaAudio.info().sources)}
 }''')
 for code in sorted(p.evaluate('Object.keys(profiles)')):
  row=p.evaluate("""c=>{
    const report=[]
    for(const fps of [30,60])for(const scenario of ['hit','miss','interrupt']){
     calls.length=hits.length=0
     audioStudio.run(c,scenario==='miss',fps===30,false,scenario==='interrupt')
     for(let i=0;i<fps*4;i++){
      frame(last+1000/fps)
      if(audioStudio.done)break
     }
     if(JSON.stringify(calls)!==JSON.stringify(hits))throw Error(JSON.stringify([c,calls,hits]))
     report.push([100-hp,hits.length,arenaAudio.info().sources])
    }
    return report
  }""",code)
  rows.append([code,*row]);print(code,row,flush=True)
 Path(__file__).with_name('audio.json').write_text(json.dumps(rows))
 assert all(a[0]>0 and d[0]>0 and not b[1] and not e[1] for c,a,b,_,d,e,_ in rows)
 print('contacts OK')
