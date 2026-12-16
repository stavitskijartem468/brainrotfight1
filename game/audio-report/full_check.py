"""Use actual damage events, with rendering stubbed after animation and collision checks."""
from playwright.sync_api import sync_playwright
import json,os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=720,height=360))
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.add_init_script('window.requestAnimationFrame=()=>0')
 from pathlib import Path
 game=Path('../assets/game.js').read_text().replace('function stick(el,events){','function stick(el,events){if(el===right)window.pad=events;')
 p.route('**/game.js',lambda route:route.fulfill(body=game,content_type='application/javascript'))
 p.goto(os.getenv('GAME','http://localhost:3000/assets/')+'?arena=temple&quality=Low&audioLab=1')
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
 assert all(a[0]>0 and d[0]>0 and not b[1] and not e[1] for c,a,b,_,d,e,_ in rows)
 print('contacts OK')
 stats=[]
 for fps in [30,60]:
  for i in [0,1,2,3,5,6,7]:
   stats.append(p.evaluate('''([i,fps])=>{
    let total=0,commands=0,frames=0
    for(let k=0;k<4;k++)for(let j=0;j<4;j++)if(k!==j){
      for(let repeat=0;repeat<2;repeat++){
       calls.length=hits.length=0
       audioStudio.run((i+1)+'s'+(k+1))
       let second=false
       for(let n=0;n<fps*6;n++){
        if(action?.k===k&&!queued&&n>=2){
         pad.onZone(-1);for(const z of paths[j])pad.onZone(+z);pad.onLift()
        }
        frame(last+1000/fps);frames++
        if(action?.skill&&action.k===j)second=true
        if(!action&&!missiles.length)break
       }
       if(!second||JSON.stringify(calls)!==JSON.stringify(hits))throw Error(JSON.stringify([i,k,j,second,calls,hits]))
       commands++;total+=hits.length
      }
    }
    return {i,fps,commands,total,frames}
   }''',[i,fps]))
   print(stats[-1],flush=True)
 stress=p.evaluate('''()=>{
  let simultaneous=0,rounds=0,n=0
  calls.length=hits.length=0
  const samples=[]
  while(n<7200){
   audioStudio.run('8s1',false,false,true)
   rounds++
   while(active&&n<7200){
    if(!action&&!playerLocked&&!falls[id]&&!freeze&&!hitStates[id]?.strength)launch({skill:true,k:Math.floor(n/60)%4})
    frame(last+1000/60);n++
    if(action&&duel.attack)simultaneous++
   }
   finishing=null;document.body.classList.remove('finishing')
  }
  if(JSON.stringify(calls)!==JSON.stringify(hits))throw Error('AI contact mismatch')
  timing.sort((a,b)=>a-b)
  return {rounds,n,simultaneous,contacts:hits.length,peak,count:timing.length,median:timing[Math.floor(timing.length*.5)],p99:timing[Math.floor(timing.length*.99)],max:timing.at(-1),bytes:arenaAudio.info().bytes}
 }''')
 print(stress)
 p.evaluate("arenaAudio.scene('menu')")
 p.wait_for_timeout(300)
 assert p.evaluate("arenaAudio.info().sources===0")
 assert not errors,errors
 with open('stress.json','w') as f:json.dump(dict(pairs=stats,stress=stress),f,indent=2);f.write('\n')
 with open('full-checks.json','w') as f:json.dump(rows,f);f.write('\n')
 with open('profiles.json','w') as f:json.dump(p.evaluate('profiles'),f,ensure_ascii=False,indent=2);f.write('\n')
