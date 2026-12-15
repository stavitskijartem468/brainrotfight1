"""Exercise the actual battle entry point, including both fighters and the CPU."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-webgl'])
    page = browser.new_page(viewport={'width':800,'height':450})
    page.add_init_script('window.requestAnimationFrame=()=>0')
    page.on('pageerror',lambda error:print(error,flush=True))
    results=[]
    for on in [0,1]:
        page.goto('http://127.0.0.1:8765/index.html?trails='+str(on))
        page.evaluate('loaded.then(()=>true)')
        result=page.evaluate("""on=>{
          let seed=441;
          Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
          const R=renderer3,draw=R.render.bind(R),gl=R.getContext();
          const log=[], snapshots=[];
          let nodeCount,arrays,pool;
          function tick(){frame(last+1000/30)}
          startDuel(7);duel.cpu=3;start(7);
          x=-.82;enemy=.82;last=1000;
          launch({skill:true,k:1});
          asOpponent(()=>launch({skill:true,k:1}));
          for(let n=0;n<16;n++){
            tick();
            const p=combatTrails.pool;
            if(on&&!p)throw Error('Missing combat trails');
            snapshots.push([R.info.render.calls,p?.lanes.filter(l=>l.mesh.visible).length||0,gl.getError()]);
            log.push([x,enemy,hp,duel.health.slice(),action?.t,duel.attack?.t])
          }
          pool=combatTrails.pool;
          nodeCount=scene3.children.length;
          arrays=pool?.lanes.map(l=>l.pos.array);
          end(true);
          if(pool?.group.visible)throw Error('Visible during result');
          // Keep the real game loop and AI, suppress rasterization for soak runs.
          R.render=()=>{};
          for(let round=0;round<16;round++){
            const i=round%8;
            startDuel(i);last=10000;
            for(let n=0;n<300&&active;n++){
              if(!action&&!playerLocked&&!hitStates[id]&&!falls[id])launch({skill:true,k:(n+round)%4});
              tick();
              log.push([x,enemy,hp,duel.health.slice(),action?.k,action?.t,duel.attack?.k,duel.attack?.t,duel.intent,freeze,playerLocked]);
            }
            end(false);
          }
          R.render=draw;
          combatTrails.setEnabled(false);
          return {log,snapshots,nodes:scene3.children.length-nodeCount,
            stable:pool?.lanes.every((l,j)=>l.pos.array===arrays[j]),remaining:pool?.lanes.filter(l=>l.n||l.mesh.visible).length}
        }""",on)
        results.append(result)
    a,b=results
    logs=[s.pop('log') for s in results]
    report={'firstDifference':next((j for j,(u,v) in enumerate(zip(*logs)) if u!=v),None),'equal':logs[0]==logs[1],'frames':list(map(len,logs)),'original':a,'enabled':b}
    print(report,flush=True)
    (root/'roster/combat.json').write_text(json.dumps(report,indent=2))
    browser.close()
