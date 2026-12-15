from pathlib import Path
__file__=str(Path(__file__).with_name('probe.py'))
exec(Path(__file__).read_text().split('d=f.evaluate')[0])
r=f.evaluate("""async()=>{
const u=k=>parent.document.getElementById(k);
u('layout').value='one';u('fighter').value=1;u('target').value=1;lab.reset();await lab.show('A');
const gl=renderer3.getContext(),a=actors[1],other=scene3.children.find(o=>o.isGroup&&!actors.some(v=>v.root===o)&&o.visible);
const saved=[],samples={};
const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
for(const [tag,hide] of [['two',0],['single',1],['rotors',2],['twoAgain',0]]){
 if(!other)throw Error('missing proxy');
 for(const root of [a.root,other])root.traverse(o=>{if(o.isMesh&&o.visible&&(hide===1&&root===other||hide===2&&o.geometry.attributes.position.count>10000)){o.visible=false;saved.push(o)}});
 drawWithRecovery();sync();const series=[];
 for(let n=0;n<12;n++){const t=performance.now();drawWithRecovery();sync();series.push(performance.now()-t)}
 samples[tag]={series,...lab.metrics.A};saved.splice(0).forEach(o=>o.visible=true)
}
function cpu(fn){const t=performance.now();for(let i=0;i<500;i++)fn();return (performance.now()-t)/500}
samples.cpu={spine:cpu(()=>updateCrocSpine(a,'Hover',{},null,null,0,1/60)),tip:cpu(()=>crocTip(a,true)),resolve:cpu(()=>resolvePosedContact())};
return samples
}""")
Path('cost.json').write_text(json.dumps(r,indent=2));print('cost done',flush=True)
f.evaluate("""async()=>{const u=k=>parent.document.getElementById(k);u('fighter').value=7;u('target').value=3;lab.reset();await lab.show('A')}""")
p.locator('#ref').set_input_files(str(Path('../../../../brbr.glb').resolve()) if Path('../../../../brbr.glb').exists() else str(Path('../../../../../brbr.glb').resolve()))
p.wait_for_function("document.querySelector('output').innerText.startsWith('F')",timeout=90000)
print(f.evaluate('lab.metrics.F'),flush=True)
b.close();pw.stop()
