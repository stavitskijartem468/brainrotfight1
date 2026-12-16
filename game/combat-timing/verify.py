"""Serve game/assets with python -m http.server 8033, then run with Playwright and Chromium."""
from pathlib import Path
import json,shutil,sys
from playwright.sync_api import sync_playwright

root=Path(__file__).parent
def cases(suite):
    for fps in (60,30):
        if suite=='windows':
            for j in range(8):
                for i,k,gap,count in ((4,4,.03,2),(4,7,.03,4),(0,6,2,1),(0,6,0,1)):
                    for interval in range(1,count+1):
                        yield dict(i=i,k=k,j=j,gap=gap,interval=interval,fps=fps)
        if suite=='checks':
            for i in range(8):
                for k in range(8):
                    for mode in ('Original','Rebalance'):
                        yield dict(i=i,k=k,j=3 if not i else 0,mode=mode,gap=2 if (i,k)==(0,6) else .03,fps=fps,probe=True)
        if suite=='chains':
            for i in range(8):
                for k in range(4,8):
                    for chain in range(4,8):
                        for mode in ('Original','Rebalance'):
                            yield dict(i=i,j=3 if not i else 0,k=k,chain=chain,fps=fps,mode=mode,gap=.03)
        if suite=='defense':
            for j in range(8):
                for i,k in ((0,6),(7,6)):
                    if i==j==7:continue
                    yield dict(i=i,j=j,k=k,chain=5,gap=2 if i==0 else .5,fps=fps)
                for defense in ('idle','walk','approach','jump','forward','down','back'):
                    for gap in (0,1,2,3):
                        yield dict(i=0,j=j,k=6,gap=gap,side=-1,fps=fps,defense=defense,offset=0)
                yield dict(i=0,j=j,k=6,gap=2,side=1,wall=True,fps=fps,defense='back',offset=0)
        if suite=='variants':
            for i,k in [(6,5),(7,6)]:
                for scale in [1,.8,.7,.6]:
                    yield dict(i=i,j=0,k=k,scale=scale,fps=fps)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport=dict(width=480,height=270))
    page.goto('http://localhost:8033/index.html')
    page.evaluate('loaded.then(()=>true)')
    page.add_script_tag(url='/timing/engine.js')
    page.evaluate('timingReady')
    for suite in sys.argv[1:] or ['checks','chains','variants','defense','windows']:
        with (root/(suite+'.jsonl')).open('w') as f:
            for o in cases(suite):
                if suite=='windows':
                    result=page.evaluate('o=>timing.scan(o)',o)
                else:
                    result=page.evaluate("""o=>{
                     const log=timing.run(o,o.chain?5.8:3.1);
                     const name=(o.k>=4?skills:normal)[o.i][o.k%4];
                     return {name,log,hp:timing.snapshot().hp};
                    }""",o)
                print(json.dumps({**o,**result},ensure_ascii=False),file=f,flush=True)
    browser.close()
