from pathlib import Path
import os,json,base64,sys
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).parent)
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-webgl'])
p=b.new_page(viewport=dict(width=1200,height=950))
p.on('pageerror',lambda e:print(e,flush=True))
p.on('console',lambda m:print(m.text[:900],flush=True) if m.type=='error' else None)
p.goto('http://127.0.0.1:8765/trails/')
p.wait_for_function("document.getElementById('status')?.innerText.includes('calls')",timeout=60000)
f=p.frames[-1]
print(f.evaluate('renderer3.getContext().getContextAttributes()'),flush=True)
f.evaluate("""()=>{
window.ui=k=>parent.document.getElementById(k);
ui('layout').value='pair';
window.poseAt=async(i,k,n,fps=60,target=0)=>{
 ui('fighter').value=i;ui('target').value=i===target?1:target;lab.reset();await lab.show('E');
 ui('attack').value=k;lab.attack();
 for(let t=0;t<n;t++)lab.tick(1/fps);
 return [lab.state(),lab.metrics.E,fx.lanes.map(l=>l.mesh.visible?l.mesh.geometry.drawRange.count:0)]
}
}""")
def save(name):
 Path(name+'.png').write_bytes(base64.b64decode(p.evaluate("document.getElementById('view').toDataURL().split(',')[1]")))
if __name__=='__main__':
 for i,k,n,name in [(2,5,25,'bat'),(3,1,7,'tail'),(7,5,35,'whip'),(5,0,6,'trunk'),(4,7,28,'spin'),(0,5,24,'roll')]:
  f.evaluate("v=>ui('arena').value=v",{'spin':'dark','whip':'light'}.get(name,'base'))
  print(name,f.evaluate('a=>poseAt(...a)',[i,k,n]),flush=True);save(name)
  if name=='bat':p.screenshot(path='viewer.jpg',quality=84)
 b.close();pw.stop()
