from pathlib import Path
__file__=str(Path(__file__).with_name('probe.py'))
exec(Path(__file__).read_text().split('d=f.evaluate')[0].replace('p.goto(','''p.route('**/lab/engine.js',lambda route:route.fulfill(body=Path('engine.js').read_text().replace("[.8,.95,1][idx('profile')]","1"),content_type='application/javascript'))
p.goto('''))
from PIL import Image
import io,numpy as np
frames={}
for q,k in [(1,'A'),(0,'C'),(1,'C'),(2,'C'),(1,'E')]:
 data=f.evaluate("""async ([q,k])=>{
 const u=x=>parent.document.getElementById(x);
 u('layout').value='one';u('profile').selectedIndex=q;await lab.show(k);
 return u('view').toDataURL().split(',')[1]}""",[q,k])
 pic=Image.open(io.BytesIO(base64.b64decode(data))).convert('RGB');print(pic.size,flush=True)
 assert pic.size==(800,450)
 frames[k+str(q)]=np.asarray(pic,dtype=float)
sheet=Image.new('RGB',(800,5*190))
for n,(k,a) in enumerate(frames.items()):
 sheet.paste(Image.fromarray(a.astype('uint8')).crop((0,100,800,290)),(0,n*190))
sheet.save('detail.png')
d={}
for l,r in [('A1','C1'),('C0','C1'),('C1','C2'),('A1','E1')]:
 diff=abs(frames[l]-frames[r])[100:290];d[l+'-'+r]=[float(diff[:,:400].mean()),float(diff[:,400:].mean()),float(np.percentile(diff,99))]
Path('detail.json').write_text(json.dumps(d,indent=2))
b.close();pw.stop()
