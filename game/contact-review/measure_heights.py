import base64, functools, http.server, threading, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root/'contact-review'
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=root/'assets'))
threading.Thread(target=server.serve_forever,daemon=True).start()

with sync_playwright() as pw:
 browser=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
 page=browser.new_page(viewport={'width':960,'height':540})
 page.on('pageerror',lambda error:print(error,flush=True))
 page.add_init_script('window.requestAnimationFrame=()=>0')
 page.goto(f'http://127.0.0.1:{server.server_port}')
 page.locator('#menu [data-id="3"]').wait_for(timeout=90000)
 errors=[]
 page.on('pageerror',lambda e: errors.append(str(e)))
 page.locator('#menu [data-id="4"]').click()
 page.evaluate("()=>renderer3.render=()=>{}")
 import json,sys
 rows=page.evaluate("""()=>{
  const rows=[];
  for(let i=0;i<5;i++){
   start(i);frame(last+1000/24);
   function measure(state,n){
    const actor=actors[i],box=new THREE.Box3();
    actor.root.updateMatrixWorld(true);
    actor.root.traverseVisible(mesh=>{
     if(!mesh.isMesh||mesh.name==='Club')return;
     const g=mesh.geometry,ids=mesh.userData.unique??=g.index?[...new Set(g.index.array)]:Array.from({length:g.attributes.position.count},(_,i)=>i);
     for(const j of ids){
      let v;
      if(i===1&&mesh===actor.jaws[0]||i===2&&mesh.name==='Body')v=surfacePoint(actor,mesh,j);
      else {
       v=new THREE.Vector3().fromBufferAttribute(g.attributes.position,j);
       const base=v.clone();
       for(const [k,attr] of (g.morphAttributes.position||[]).entries()){
        const w=mesh.morphTargetInfluences[k];if(!w)continue;
        const delta=new THREE.Vector3().fromBufferAttribute(attr,j);
        if(!g.morphTargetsRelative)delta.sub(base);
        v.addScaledVector(delta,w);
       }
       if(mesh.isSkinnedMesh)mesh.applyBoneTransform(j,v);
       mesh.localToWorld(v);
      }
      box.expandByPoint(v);
     }
    });
    rows.push({id:i,name:names[i],state,n,left:box.min.x-x,right:box.max.x-x,bottom:box.min.y,top:box.max.y});
   }
   measure('idle',0);zone=Zone.down;
   for(let j=0;j<5;j++)frame(last+1000/24);measure('press',0);
   start(i);jumpRequested=true;
   for(let j=1;j<=15;j++){frame(last+1000/24);measure('jump',j);}
  }return rows;
 }""")
 Path(sys.argv[1]).write_text(json.dumps(rows,ensure_ascii=False),encoding='utf8')
server.shutdown()

