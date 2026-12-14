from pathlib import Path
__file__=str(Path(__file__).with_name('probe.py'))
exec(Path(__file__).read_text().split('d=f.evaluate')[0])
d={}
for i,j in [(7,3),(3,7),(1,5)]:
 d[i]=f.evaluate("""async ([i,j])=>{
 const u=k=>parent.document.getElementById(k);
 u('layout').value='one';u('fighter').value=i;u('target').value=j;lab.reset();await lab.show('E');
 const gl=renderer3.getContext(),stats={};
 for(const [k,c] of actors[i].clips.entries()){
  u('clip').value=k;stats[c.name]=[];
  for(const n of [20,55,90]){
   u('seek').value=n;lab.inspect();stats[c.name].push([lab.metrics.E.triangles,gl.getError()])
  }
 }
 for(const channel of ['normalMap','map','roughnessMap','aoMap','']){
  u('channel').value=channel;await lab.show('D')
 }
 u('surface').value='0';await lab.show('E');u('surface').value='';
 return {stats,lost:gl.isContextLost(),error:gl.getError()}
}""",[i,j])
 Path('clips.json').write_text(json.dumps(d,indent=1));print(i,flush=True)
b.close();pw.stop()
