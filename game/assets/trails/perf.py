from browser import *
f.evaluate("""()=>{
 const gl=renderer3.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
 const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
 const raw=fx.update;let cost=0;
 fx.update=(t,c)=>{let s=performance.now();raw(t,c);cost+=performance.now()-s};
 window.bench=async(i,k,j,on)=>{
 ui('layout').value='one';ui('fighter').value=i;ui('target').value=j;
 fx.options.enabled=on;lab.reset();await lab.show('E');ui('attack').value=k;lab.attack();
 let times=[],sub=[],geom=[],calls=[],q=ext&&gl.createQuery();
 lab.tick(1/30);sync();cost=0;
 if(ext)gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
 for(let n=0;n<22;n++){
  const t=performance.now();lab.tick(1/30);sub.push(performance.now()-t);sync();times.push(performance.now()-t);
  const a=fx.lanes.filter(l=>l.mesh.visible&&fx.group.visible);
  calls.push(a.length);geom.push(a.reduce((s,l)=>s+l.mesh.geometry.drawRange.count/3,0))
 }
 let gpu=null;if(ext){gl.endQuery(ext.TIME_ELAPSED_EXT);gl.flush();
 for(let n=0;n<150;n++){await new Promise(r=>setTimeout(r,10));if(gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){
 if(!gl.getParameter(ext.GPU_DISJOINT_EXT))gpu=gl.getQueryParameter(q,gl.QUERY_RESULT)/22e6;break}}
 gl.deleteQuery(q)}
 const avg=a=>a.reduce((x,y)=>x+y)/a.length;
 const sorted=times.slice().sort((x,y)=>x-y);
 return {i,k,j,on,avg:avg(times),fps:1000/avg(times),p95:sorted[20],p99:sorted[21],cpu:avg(sub),gpu,trailCpu:cost/22,draws:avg(calls),maxSources:Math.max(...calls),maxTriangles:Math.max(...geom),error:gl.getError(),times,geom}
 }
}""")
data=[]
for i,k,j in [(7,5,3),(2,5,0),(1,5,5),(4,7,3)]:
 for on in (False,True):
  r=f.evaluate('a=>bench(...a)',[i,k,j,on]);data.append(r);print(i,on,r['avg'],r['trailCpu'],r['maxSources'],flush=True)
  Path('performance.json').write_text(json.dumps(data,indent=1))
f.evaluate("ui('layout').value='pair';ui('arena').value='dark'")
print(f.evaluate('poseAt(4,7,28)'),flush=True);save('spin')
f.evaluate("ui('arena').value='light'")
print(f.evaluate('poseAt(7,5,35)'),flush=True);save('whip')
print(f.evaluate("""()=>{
const arrays=fx.lanes.map(l=>l.pos.array),count=scene3.children.length;
let t=last;const old=renderer3.render;let max=0,steps=0;
renderer3.render=()=>{fx.update(last,camera3);steps++;max=Math.max(max,fx.lanes.filter(a=>a.mesh.visible).length)};
for(let i=0;i<80;i++){
 if(!active)lab.reset();
 launch({k:1,skill:true});
 for(let j=0;j<37;j++)frame(last+1000/30)
}
fx.reset();renderer3.render=old;
return {steps,max,pool:fx.lanes.every((l,j)=>l.pos.array===arrays[j]),extraNodes:scene3.children.length-count,active:fx.lanes.filter(l=>l.mesh.visible).length}
}"""),flush=True)
b.close();pw.stop()
