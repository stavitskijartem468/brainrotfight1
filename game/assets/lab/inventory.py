from sources import root,download
import json,sys,struct,io
from PIL import Image
links={840450084:'patapim',836486718:'fish-bear',826514290:'ballerina',827892472:'elephant',823294844:'shark',819466767:'capy',819081826:'croc'}
rows=[]
for r in json.loads((root/'sources.json').read_text()):
 for a in r['assets']:
  if not a['name'].endswith('.glb'):continue
  p=download(a)
  with open(p,'rb') as f:
   f.seek(12);size=struct.unpack('<I',f.read(4))[0];f.read(4);g=json.loads(f.read(size))
   images=[]
   for im in g['images']:
    v=g['bufferViews'][im['bufferView']];f.seek(size+28+v.get('byteOffset',0));x=Image.open(io.BytesIO(f.read(v['byteLength'])));images.append([*x.size,x.format])
   ps=[p for m in g['meshes']for p in m['primitives']]
   name=links.get(a['id']);rows.append(dict(model='../models/'+name+'.glb' if name else None,release=r['release'],url=a['url'],file=a['name'],images=images,materials=g.get('materials'),skins=len(g.get('skins',[])),morphs=sum(len(p.get('targets',[]))for p in ps),attributes=list(ps[0]['attributes']),triangles=sum(g['accessors'][p['indices']]['count']//3 for p in ps)))
  print(a['id'],flush=True)
(root/'originals.json').write_text(json.dumps(rows,indent=2))
