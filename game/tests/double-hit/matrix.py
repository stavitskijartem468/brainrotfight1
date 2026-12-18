import json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]/'assets'
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--use-angle=d3d11'])
 p=b.new_page(viewport=dict(width=640,height=360))
 p.route('**/*',lambda r:r.fulfill(path=root/r.request.url.split('?')[0].split('offline/')[1]) if r.request.url.startswith('http://offline/') else r.abort())
 p.add_init_script('window.requestAnimationFrame=()=>0')
 p.on('pageerror',lambda e: print(str(e)[:140]))
 p.goto('http://offline/index.html')
 E=p.evaluate
 E('Promise.resolve(loaded).then(()=>true)')
 p.add_script_tag(url='http://offline/double-hit-lab/engine.js')
 p.add_script_tag(url='http://offline/double-hit-lab/network.js')
 q=b.new_page(viewport=dict(width=800,height=450))
 q.route('**/*',lambda r:r.fulfill(path=root/r.request.url.split('?')[0].split('offline/')[1]) if r.request.url.startswith('http://offline/') else r.abort())
 q.add_init_script('window.requestAnimationFrame=()=>0')
 q.goto('http://offline/index.html')
 q.evaluate('Promise.resolve(loaded).then(()=>true)')
 for f in ['engine','network']:q.add_script_tag(url='http://offline/double-hit-lab/'+f+'.js')
 rows=json.loads(Path(__file__).with_name('pairs.json').read_text())
 trades=E('rows=>rows.filter(r=>labEngine.runProbe(r).outcome==="Double Hit")',rows)
 results=[]
 for i,profile in enumerate(E('Object.keys(labEngine.profiles)')):
  for j,pause in enumerate([0,70,150,300]):
   for approach in [False,True]:
    opts=dict(trades[(i*4+j)%len(trades)],approach=approach)
    args=[opts,profile,pause]
    one=E('([o,p,d])=>labEngine.replayLink(o,p,0,30,d)',args)
    two=q.evaluate('([o,p,d])=>labEngine.replayLink(o,p,1,60,d)',args)
    results.append([profile,pause,approach,one['outcome'],one['peak'],two['peak'],one['history']==two['history'],len(one['history']),len(two['history'])])
 print('network',len(results),sum(not r[6] for r in results))
 Path(__file__).with_name('network.json').write_text(json.dumps(results))
 data=E("""rows=>rows.map(r=>{
  const original=labEngine.runProbe({...r,enabled:false})
  const swapped=labEngine.runProbe({...r,a:r.b,b:r.a,offset:-r.offset,side:-r.side})
  const local=labEngine.runProbe({...r,mode:'local'})
  return [original,labEngine.runProbe(r),swapped,local,labEngine.runProbe({...r,symmetric:false})]
 })""",rows)
 print('runs',len(data))
 Path(__file__).with_name('compare.json').write_text(json.dumps(data))
 print('KO',E("r=>[[1,1],[1,100],[100,1]].map(([hpA,hpB])=>labEngine.runProbe({...r,hpA,hpB}))",trades[0]))
 b.close()