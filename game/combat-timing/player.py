"""Run each attack from the player side. Find a shared contact setup where possible."""
import json,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport=dict(width=480,height=270))
    page.goto('http://localhost:8033/index.html')
    page.evaluate('loaded.then(()=>true)')
    page.evaluate("""()=>{
     window.requestAnimationFrame=tickDuel=drawWithRecovery=drawRooftop=()=>{};
     window.measure=({i,j,k,gap,fps,mode})=>{
      rebalance=mode==='Rebalance';
      startDuel(i,j);x=-(contactSpacing+gap)/2;enemy=-x;last=1000;
      for(const v of actors){
       v.stepPhase=0;
       if(v.anim)v.anim.time=0;
      }
      frame(last+16);
      launch({skill:k>=4,k:k%4});
      const hits=[];let before=100,n=0,free;
      do{
       frame(last+1000/fps);n++;
       if(hp!==before){
        hits.push([n,+(before-hp).toFixed(3),hitStates[j]?.strength,action?.t]);before=hp;
       }
       if(!action)free??=n;
      }while(n<fps*4&&(action||missiles.length||hitStates.some(Boolean)));
      return {name:(k>=4?skills:normal)[i][k%4],hits,free,n};
     }
    }""")
    with Path(__file__).with_name('player.jsonl').open('w') as f:
        for i in range(8):
            for k in range(8):
                best=-1
                for j in dict.fromkeys([3 if not i else 0,1,7,2,4,3,5,6]):
                    if i==j:continue
                    rows=[]
                    for fps in (60,30):
                        for mode in ('Original','Rebalance'):
                            o=dict(i=i,j=j,k=k,mode=mode,gap=2 if (i,k)==(0,6) else .03,fps=fps)
                            rows.append({**o,**page.evaluate('o=>measure(o)',o)})
                    score=sum(bool(r['hits']) for r in rows)
                    if score>best:chosen,best=rows,score
                    if score==4:break
                for row in chosen:print(json.dumps(row,ensure_ascii=False),file=f,flush=True)
    browser.close()
