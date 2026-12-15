"""Blocked A/B/C microbenchmark in the existing visual upgrade lab."""
from browser import b, f, pw, json, Path

f.evaluate("""()=>{
 const R=renderer3, gl=R.getContext();
 const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');
 const pixel=new Uint8Array(4);
 const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
 const raw=fx.update;
 let cost=0,mode;
 fx.update=(t,c)=>{
  if(mode==='A'||(mode==='B'&&!trailConfig[window.code].pilot)){
   fx.group.visible=false;
   return
  }
  const start=performance.now();
  raw(t,c);
  cost+=performance.now()-start
 };
 window.bench=async(i,k,j,variant)=>{
  window.code=(i+1)+(k>=4?'s':'b')+(k%4+1);
  mode=variant;
  ui('layout').value='one';
  ui('fighter').value=i;ui('target').value=j;
  fx.options.enabled=mode==='C'||(mode==='B'&&trailConfig[code].pilot);
  lab.reset();await lab.show('E');
  ui('attack').value=k;lab.attack();
  const times=[],cpu=[],calls=[],lanes=[],triangles=[];
  const q=timer&&gl.createQuery();
  lab.tick(1/30);sync();cost=0;
  if(timer)gl.beginQuery(timer.TIME_ELAPSED_EXT,q);
  for(let n=0;n<24;n++){
   const start=performance.now();
   lab.tick(1/30);
   cpu.push(performance.now()-start);
   sync();times.push(performance.now()-start);
   calls.push(R.info.render.calls);
   lanes.push(fx.lanes.filter(l=>l.mesh.visible&&fx.group.visible).length);
   triangles.push(R.info.render.triangles);
  }
  let gpu=null;
  if(timer){
   gl.endQuery(timer.TIME_ELAPSED_EXT);gl.flush();
   for(let n=0;n<150;n++){
    await new Promise(resolve=>setTimeout(resolve,10));
    if(gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){
     if(!gl.getParameter(timer.GPU_DISJOINT_EXT))gpu=gl.getQueryParameter(q,gl.QUERY_RESULT)/24e6;
     break
    }
   }
   gl.deleteQuery(q)
  }
  const avg=a=>a.reduce((x,y)=>x+y)/a.length;
  const sorted=times.slice().sort((x,y)=>x-y);
  const bytes=fx.lanes.reduce((sum,l)=>sum+l.pos.array.byteLength+l.fade.array.byteLength+
     l.uv.array.byteLength+l.mesh.geometry.index.array.byteLength,0);
  return {code,mode,avg:avg(times),fps:1000/avg(times),p95:sorted[22],p99:sorted[23],
   cpu:avg(cpu),gpu,trailCpu:cost/24,draws:avg(calls),maxSources:Math.max(...lanes),
   avgSources:avg(lanes),triangles:avg(triangles),arrayBytes:bytes,textureBytes:128**2+256**2,
   rendererMemory:{...R.info.memory},error:gl.getError(),times}
 }
}""")
data=[]
for i,k,j,order in [(7,5,3,'ABC'),(1,5,5,'BCA'),(3,6,7,'CAB')]:
    for mode in order:
        row=f.evaluate('a=>bench(...a)',[i,k,j,mode])
        data.append(row)
        print(row['code'],mode,row['fps'],row['maxSources'],flush=True)
        Path('roster/performance.json').write_text(json.dumps(data,indent=2))
b.close()
pw.stop()
