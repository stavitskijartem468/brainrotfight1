exec(open(__file__.replace('probe.py','run.py')).read().split(' p.goto')[0].replace('with sync_playwright() as pw:', 'pw=sync_playwright().start()\nif True:'))
p.add_init_script('''window.formats={};window.links=0;window.linkTime=0;
const proto=WebGL2RenderingContext.prototype,st=proto.texStorage2D,L=proto.linkProgram;
proto.texStorage2D=function(...a){const key=a.slice(1).join('/');formats[key]=(formats[key]||0)+1;return st.apply(this,a)};
proto.linkProgram=function(...a){let t=performance.now();L.apply(this,a);links++;linkTime+=performance.now()-t};''')
p.goto('http://localhost:8765/lab/');p.wait_for_function("document.querySelector('output').innerText.includes('calls')",timeout=120000)
f=p.frames[-1]
d=f.evaluate('''()=>{
window.ui=k=>parent.document.getElementById(k);ui('layout').value='one';
const gl=renderer3.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info');
const bench=(n,fn)=>{fn();let t=performance.now();for(let i=0;i<n;i++)fn();return (performance.now()-t)/n};
const rows=actors.map((a,i)=>{
 a.root.updateMatrixWorld(true);const sets=[];posedBodyBounds(a);
 a.root.traverse(m=>{if(m.userData.contactSamples)sets.push([m.name,m.userData.contactSamples])});
 const copy=a.root.visible;a.root.visible=true;
 const mix=new THREE.AnimationMixer(a.pose.children[0]);const act=mix.clipAction(a.clips[0]);act.play();
 const mixer=bench(200,()=>mix.update(.016));mix.stopAllAction();
 const bounds=bench(100,()=>posedBodyBounds(a));a.root.visible=copy;
 return {name:names[i],bounds,mixer,sets}
});
return {rows,formats,links,linkTime,extensions:gl.getSupportedExtensions(),renderer:info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL),load:performance.now(),lost:gl.isContextLost()}
}''')
Path('device.json').write_text(json.dumps(d,ensure_ascii=False,indent=1))
for i,j in [(3,7),(7,3),(1,5)]:
 r=f.evaluate('''async ([i,j])=>{
 ui('fighter').value=i;ui('target').value=j;lab.reset();await lab.show('E');
 const gl=renderer3.getContext(),results=[];
 for(let n=0;n<8;n++){
 lab.reset();launch({k:n%4,skill:n>=4});let shots=[];
 for(let t=0;t<45&&action;t++){
 if(t%6===0){lab.tick(1/24);shots.push([t,lab.metrics.E.triangles,gl.getError()])}
 else{const tmp=renderer3.render;renderer3.render=()=>{};try{frame(last+1000/24)}finally{renderer3.render=tmp}}
 }
 results.push(shots)
 }
 lab.reset();for(const q of [-1,1]){move=q;lab.tick(.04);lab.reverse()}
 move=0;for(let n=0;n<4;n++){ui('shade').selectedIndex=n;ui('tone').selectedIndex=n%3;lab.tick(.04)}
 ui('shade').selectedIndex=0;ui('tone').selectedIndex=0;
 return {results,errors:gl.getError(),lost:gl.isContextLost(),formats,links,linkTime}
}''',[i,j]);print(i,r['errors'],flush=True);Path(f'check{i}.json').write_text(json.dumps(r))
b.close();pw.stop()
