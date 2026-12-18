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
 rows=json.loads(Path(__file__).with_name('pairs.json').read_text())
 scan="""rows=>{
 const normal=combatHits.resolve, out=[]
 try{
 for(const r of rows){
 let first=null,second=null
 combatHits.resolve=function(){
 this.collecting=false
 for(const h of this.pending.values()){
 if(!first)first={id:h.fighter,n:probe.step}
 else if(second===null&&h.fighter!==first.id)second=probe.step
 }
 this.pending.clear()
 }
 labEngine.resetProbe({...r,fast:true})
 for(let i=0;i<55&&(!first||i<=first.n+3);i++)labEngine.advanceProbe()
 out.push([first?.n??null,second])
 }
 }finally{combatHits.resolve=normal}
 return out
 }"""
 results=E(scan,rows)
 repeat=E(scan,rows)
 print([(r['a'],r['b'],a,b) for r,a,b in zip(rows,results,repeat) if a!=b])
 Path(__file__).with_name('repeat.json').write_text(json.dumps(repeat))
 Path(__file__).with_name('windows.json').write_text(json.dumps(results))
 for k in range(4):
  delays=[min(k,b-a) if b!=None else k for a,b in results if a!=None]
  print(k,sum(b!=None and b-a<=k for a,b in results),sum(delays),round(sum(delays)*1000/30/len(delays),2))
