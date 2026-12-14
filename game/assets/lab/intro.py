from playwright.sync_api import sync_playwright
from pathlib import Path
import base64,os
os.chdir(Path(__file__).resolve().parent)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-webgl'])
 p=b.new_page(viewport=dict(width=800,height=450));p.add_init_script('window.requestAnimationFrame=()=>0')
 p.goto('http://localhost:8765/index.html');p.evaluate('loaded.then(()=>true)')
 for k,data in p.evaluate('''()=>{
 startDuel(3);duel.cpu=7;start(3);tickDuel=()=>{};last=1;frame(17);
 const h=scene3.children.find(o=>o.isHemisphereLight),rim=new THREE.DirectionalLight(0x90eeff,3);
 rim.position.set(-2,2,-4);scene3.add(rim);
 return ['base','fill','key','rim','introLights','resolution'].map(k=>{
 const all=k==='introLights',f=all||k==='fill',d=all||k==='key';
 h.color.setHex(f?0xfffaff:0xfff3db);h.groundColor.setHex(f?0xb7c5ed:0xaabbd0);h.intensity=f?1.52:1.8;
 sun.color.setHex(d?0xfff6df:0xffe6c1);sun.intensity=d?1.64:1.6;sun.position.y=d?5:6;
 rim.visible=all||k==='rim';if(k==='resolution')renderer3.setSize(1600,900,false);
 drawWithRecovery();return [k,renderer3.domElement.toDataURL().split(',')[1]]
 })}'''):Path(k+'.png').write_bytes(base64.b64decode(data))
