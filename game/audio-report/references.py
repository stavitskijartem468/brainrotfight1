"""Compare emitted pilot layers against the approved player, under the same animation clock."""
import subprocess,os
from playwright.sync_api import sync_playwright
base=subprocess.check_output(['git','show','4920b597da0c1dbbfa0461a3e4ca10b74b11df61:game/assets/audio/engine.js'])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
 def run(old):
  p=b.new_page(viewport=dict(width=720,height=360))
  if old:p.route('**/audio/engine.js',lambda route:route.fulfill(body=base,content_type='application/javascript'))
  p.add_init_script('window.requestAnimationFrame=()=>0')
  p.goto(os.getenv('GAME','http://localhost:3000/assets/')+'?arena=temple&quality=Low&audioLab=1')
  p.mouse.click(1,1)
  p.evaluate('arenaAudio.unlock()')
  p.evaluate('audioStudio.ready.then(()=>true)')
  p.evaluate("""()=>{
    renderer3.render=()=>{}
    window.log=[]
    arenaAudio.cast??=()=>{}
    arenaAudio.listen=e=>{if(e.code)log.push([last,e.code,e.channel,e.layer,e.key,e.offset,e.length,e.level,e.speed,e.pan])}
  }""")
  for c in p.evaluate('Object.keys(arenaAudio.pilots)'):
   p.evaluate("""c=>{
    audioStudio.run(c);last=10000
    for(let n=0;n<150;n++)frame(last+1000/60)
   }""",c)
   p.wait_for_timeout(150)
  logs=p.evaluate('log')
  p.close()
  return logs
 first=run(True)
 second=run(False)
 print(len(first),len(second))
 for a,b in zip(first,second):
  if a!=b:print(a,b)
 assert first==second
