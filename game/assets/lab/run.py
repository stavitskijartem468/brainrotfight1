from playwright.sync_api import sync_playwright
from pathlib import Path
import base64,os,sys,json
os.chdir(Path(__file__).resolve().parent)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-webgl'])
 p=b.new_page(viewport=dict(width=1100,height=900))
 p.on('console',lambda msg:print(msg.text[:1100],flush=True) if msg.type=='error' else None);p.on('pageerror',lambda e:print(e,flush=True))
 p.goto('http://localhost:8765/lab/');p.wait_for_function("document.querySelector('output').innerText.includes('calls')",timeout=120000)
 f=p.frames[-1];print(f.evaluate('THREE.REVISION'),flush=True)
 p.screenshot(path='lab.jpg',quality=90)
 def save(name):
  Path(name+'.png').write_bytes(base64.b64decode(p.evaluate("document.getElementById('view').toDataURL().split(',')[1]")))
 f.evaluate("""()=>{window.ctrl=k=>parent.document.getElementById(k);ctrl('layout').value='one';
 const gl=renderer3.getContext();window.syncLab=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))}""")
 result=[]
 for i,j,profiles in [(3,7,[1,0,2]),(1,5,[1]),(1,1,[1]),(7,3,[1])]:
  for profile in profiles:
   for m in ('ABCDE' if i==3 else 'AE'):
    stats=f.evaluate('''async ([i,j,q,k])=>{
    ctrl('fighter').value=i;ctrl('target').value=j;ctrl('profile').selectedIndex=q;
    lab.reset();let t=performance.now();await lab.show(k);syncLab();let setup=performance.now()-t;
    launch({k:i===3?2:0,skill:true});
    let samples=[],cpu=[];for(let n=0;n<16;n++){
     let t=performance.now();lab.tick(1/30);cpu.push(performance.now()-t);syncLab();samples.push(performance.now()-t)
    }
    const first=samples.shift();cpu.shift();samples.sort((a,b)=>a-b);
    const avg=a=>a.reduce((x,y)=>x+y)/a.length;
    return {i,j,q,k,...lab.metrics[k],setup,first,ms:avg(samples),fps:1000/avg(samples),submit:avg(cpu),p50:samples[7],p95:samples[14],p99:samples[14],max:samples.at(-1),samples}
    }''',[i,j,profile,m])
    print(i,j,profile,m,stats['fps'],flush=True);result.append(stats);Path('timing.json').write_text(json.dumps(result,indent=1))
    if profile==1 and i==3:save('fight-'+m)
   if profile==1:
    f.evaluate("async()=>{ctrl('layout').value='pair';await lab.show('E')}");save('pair'+str(i)+str(j));f.evaluate("ctrl('layout').value='one'")
