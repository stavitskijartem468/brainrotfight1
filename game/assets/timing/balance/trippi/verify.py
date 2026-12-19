"""Offline probes against the lab base and the current checkout."""
from pathlib import Path
import json,sys,subprocess,http.server,threading,functools,os
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parent)
root=Path.cwd().parents[2]
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
def save(name,data):
 Path(name+'.json').write_text(json.dumps(data,separators=(',',':'),allow_nan=False))
 print(name,flush=True)
def route(r):
 name=r.request.url.removeprefix(url)
 if not r.request.url.startswith(url):return r.abort()
 if old and name in ('fish-bear.js','game.js','balance.js','camera.js','moves.js','double-hit.js','models.js'):
  return r.fulfill(body=subprocess.check_output(['git','show','123f6ded4f1dfebf92e9dbf54c200d8b0830c1f4:game/assets/'+name]),content_type='application/javascript')
 return r.continue_()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
 for old in [False,True]:
  if old and 'only' in sys.argv:break
  tag='old' if old else 'new'
  p=b.new_page(viewport={'width':800,'height':450})
  p.route('**/*',route)
  p.add_init_script('window.requestAnimationFrame=()=>0')
  p.on('pageerror',lambda e: print(e,flush=True))
  p.goto(url+'index.html')
  E=p.evaluate
  E('Promise.resolve(loaded).then(()=>true)')
  for file in ['double-hit-lab/engine.js','timing/balance/measure.js','timing/balance/trippi/check.js']:
   p.add_script_tag(url=url+file)
  if "queue" in sys.argv:
   save("playback",E("playback()"))
   break
  if not old and 'local' not in sys.argv and 'extra' not in sys.argv:
   E("""()=>{balanceInit(6,0,.4);window.packets=[];online.seat=1;online.fighter=0;online.ws.send=t=>packets.push(JSON.parse(t))}""")
   box=p.locator('#left').bounding_box()
   p.mouse.move(box['x']+.79*box['width'],box['y']+.22*box['height'])
   p.mouse.down();p.mouse.up()
   packets=E('packets')
   print('stick',packets,flush=True)
   if packets and packets[0][:3]==[1,0,1]:
    save('joystick',E("""()=>[30,60,100,150].map(rtt=>{
      const ticks=Math.ceil(rtt*.015)
      return [rtt,ticks,Array.from({length:12},(_,i)=>trial({peer:1,control:n=>n===i+ticks?packets[0]:[0,0,0,-1]}).events)]
    })"""))
   save("sharkControl",E("sharkControl()"))
   save("resetChecks",E("resetChecks()"))
   save("cycles",E("cyclesTrippi()"))
   for k,n in [(5,8),(5,15),(6,13),(6,19),(7,10),(7,18),(7,23)]:
    E("""([k,n])=>{balanceInit(6,0,.4);for(let t=0;t<=n;t++){
     if(t===n){online.paint=true;drawWithRecovery=originalDraw}
     stepFight(t?-1:k,-1,0,0,+(k===5&&n===15))
    }}""",[k,n])
    p.screenshot(path=f'{k}-{n}.jpg',quality=84,timeout=60000)
  if not old and 'local' not in sys.argv and 'extra' not in sys.argv:
   save('splits',E('splits()'))
   for fn in ['evade','peers']:
    save(fn,{j:E(fn,j) for j in [0,1,2,3,4,5,7]})
  save(tag+'Counters',E('counters()'))
  if not old:
   E('''()=>{balanceInit(6,0,.4);window.outgoing=[];
    online.ws.send=t=>outgoing.push([performance.now(),JSON.parse(t)])}''')
   box=p.locator('#right').bounding_box()
   for seq in ['201','320']:
    for i,zone in enumerate(seq):
     dx,dy=[(-1,0),(0,-1),(0,1),(1,0)][int(zone)]
     p.mouse.move(box['x']+(.5+.32*dx)*box['width'],box['y']+(.5+.32*dy)*box['height'])
     if not i:p.mouse.down()
     p.wait_for_timeout(40)
    p.mouse.up()
    p.wait_for_timeout(850)
   if 'extra' in sys.argv:
    E('''()=>{balanceInit(6,0,.4);for(let n=0;n<=23;n++){
      if(n===23){online.paint=true;drawWithRecovery=originalDraw}
      stepFight(n?-1:7)
    }}''')
    p.screenshot(path='7-23.jpg',quality=84,timeout=60000)
   save('gesture',E('''()=>{const moves=outgoing.filter(x=>x[1][3]>=0)
    if(moves.length!==2)throw Error('Missing joystick attack')
    const delay=Math.ceil((moves[1][0]-moves[0][0])*.03)
    balanceInit(6,0,.4)
    const log=[]
    for(let n=0;n<100;n++){
     const hp=duel.health[0]
     stepFight(n===0?moves[0][1][3]:n===delay?moves[1][1][3]:-1)
     if(hp!==duel.health[0])log.push([n,hp-duel.health[0]])
    }
    return [moves.map(m=>m[1][3]),delay,log]
   }'''))
  if 'extra' in sys.argv:
   p.close()
   continue
  if 'local' not in sys.argv:save(tag,{j:E('cases',j) for j in [0,1,2,3,4,5,7]})
  E('online=null;combatHits.enabled=false;resetPresentation()')
  p.add_script_tag(url=url+'timing/engine.js')
  E('timingReady')
  save(tag+'Local',E("""()=>others.flatMap(j=>[30,60].flatMap(fps=>[5,6,7].flatMap(k=>[-1,1].map(side=>{
   const events=timing.run({i:6,j,k,fps,side,gap:.02,probe:true})
   return [j,fps,k,side,events.filter(e=>['Contact','Attacker Free','Combo Reset'].includes(e.type)).map(e=>[e.type,e.ms,e.detail])]
  }))))"""))
  p.close()
 b.close()
