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
 p.add_script_tag(url='http://offline/timing/engine.js')
 E('timingReady')
 results=E("""()=>{let rows=[]
 for(let i=0;i<8;i++)for(let k=0;k<8;k++){
 const name=k<4?normal[i][k]:skills[i][k-4],spec=k<4?null:balanceMoves[i*4+k-4]
 const runs=[30,60].map(fps=>timing.run({i,k,j:i===6?2:6,gap:.03,fps},3).filter(e=>['Active','Contact','Attacker Free','Input Lock','Defender Free','Knockdown'].includes(e.type)))
 rows.push({i,k,name,events:spec?.events??[Math.round(1000*(basics[i][k].hit??basics[i][k].duration*.48))],mode:spec?.mode??'basic',runs})
 }return rows}""")
 Path(sys.argv[1]).write_text(json.dumps(results,ensure_ascii=False),encoding='utf8')
 print(len(results))
