from pathlib import Path
import json,time,sys,os
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parent)
root=Path.cwd().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=["--enable-unsafe-swiftshader",'--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-webgl'])
 p=b.new_page()
 import http.server,threading,functools
 class Handler(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*args):pass
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 address='http://127.0.0.1:%s/'%server.server_port
 baseline='trippi' in sys.argv and os.getenv('BASELINE')=='1'
 def local(r):
  if not r.request.url.startswith(address):return r.abort()
  name=r.request.url[len(address):]
  if baseline and name in ('fish-bear.js','game.js','balance.js','camera.js','moves.js','double-hit.js','models.js'):
   import subprocess
   return r.fulfill(body=subprocess.check_output(['git','show','123f6ded4f1dfebf92e9dbf54c200d8b0830c1f4:game/assets/'+name]),content_type='application/javascript')
  return r.continue_()
 p.route('**/*',local)
 p.add_init_script('window.requestAnimationFrame=()=>0')
 p.on('pageerror',lambda e:print(e,flush=True))
 p.on('console',lambda m:print(m.text[:100],flush=True) if m.text.startswith('done') else None)
 p.goto(address+'index.html')
 E=p.evaluate
 print('index',E('typeof loaded'),flush=True)
 E('Promise.resolve(loaded).then(()=>true)')
 p.add_script_tag(url=address+'double-hit-lab/engine.js')
 p.add_script_tag(path='measure.js')
 print('loaded',flush=True)
 for name in sys.argv[1:]:
  if name in ("tournament","trippi"):
   default=("trippi/before.ndjson" if baseline else "trippi/after.ndjson") if name=="trippi" else "rounds.ndjson"
   out=Path(os.getenv("DEST",default))
   start=int(os.getenv('START','0'))+ (len(out.read_text().splitlines()) if out.exists() else 0)
   for r in range(start,int(os.getenv("ROUNDS","1000"))):
    t=time.time(); data=E("r=>block(r,true)" if name=="trippi" else "block",r)
    with out.open("a") as file:file.write(json.dumps(data,separators=(",",":"))+"\n")
    print(r,time.time()-t,flush=True)
   continue
  t=time.time()
  data=E(name+'()')
  print(name,time.time()-t,str(data)[:320],flush=True)
  Path(name+'.json').write_text(json.dumps(data,allow_nan=False,ensure_ascii=False,separators=(',',':')))
 b.close()
