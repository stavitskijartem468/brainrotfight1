from pathlib import Path
__file__=str(Path(__file__).with_name("probe.py"))
exec(Path(__file__).with_name('probe.py').read_text().split('d=f.evaluate')[0])
f.evaluate("""()=>{
window.ui=k=>parent.document.getElementById(k);ui('layout').value='one';
const gl=renderer3.getContext(),e=gl.getExtension('EXT_disjoint_timer_query_webgl2');
window.testGpu=async k=>{
 await lab.show(k);if(!e)return null;
 const q=gl.createQuery();gl.beginQuery(e.TIME_ELAPSED_EXT,q);
 for(let i=0;i<5;i++)drawWithRecovery();
 gl.endQuery(e.TIME_ELAPSED_EXT);gl.flush();
 for(let i=0;i<500;i++){
 await new Promise(r=>setTimeout(r,10));
 if(gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){
 let value=gl.getParameter(e.GPU_DISJOINT_EXT)?null:gl.getQueryParameter(q,gl.QUERY_RESULT)/5e6;
 gl.deleteQuery(q);return value}
 }return null
}
}""")
d={}
for i,j in [(3,7),(1,1)]:
 f.evaluate("([i,j])=>{ui('fighter').value=i;ui('target').value=j;lab.reset()}",[i,j])
 for mode in ('ABCDE' if i==3 else 'AE'):
  d[str(i)+mode]=f.evaluate("k=>testGpu(k)",mode);print(d,flush=True)
 for q in ([0,1,2] if i==3 else []):
  f.evaluate("async q=>{ui('profile').selectedIndex=q;await lab.show('C')}",q)
  Path('bake'+str(q)+'.png').write_bytes(base64.b64decode(p.evaluate("document.getElementById('view').toDataURL().split(',')[1]")))
 f.evaluate("ui('profile').selectedIndex=1")
 for key,cmd in [('noIBL',"ui('ibl').checked=false"),('noRim',"ui('rim').checked=false;ui('ibl').checked=true"),('oval',"ui('rim').checked=true;ui('shade').selectedIndex=2"),('dynamic',"ui('shade').selectedIndex=3"),('both',"ui('shade').selectedIndex=4")]:
  f.evaluate(cmd);d[str(i)+key]=f.evaluate("testGpu('E')")
 f.evaluate("ui('shade').selectedIndex=0;ui('profile').selectedIndex=1")
 Path('gpu.json').write_text(json.dumps(d,indent=2))
b.close();pw.stop()
