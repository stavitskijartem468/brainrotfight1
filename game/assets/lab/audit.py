import json,struct,io,sys,hashlib,subprocess
from pathlib import Path
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parent
def audit(path):
 data=path.read_bytes();n=struct.unpack_from('<I',data,12)[0];g=json.loads(data[20:20+n])
 def raw(i):
  v=g['bufferViews'][i];s=n+28+v.get('byteOffset',0);return data[s:s+v['byteLength']]
 def arr(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];t=np.dtype({5126:'f',5125:'I',5123:'H',5121:'B'}[a['componentType']]);d=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4)[a['type']]
  return np.ndarray((a['count'],d),t,raw(a['bufferView']),a.get('byteOffset',0),(v.get('byteStride',d*t.itemsize),t.itemsize))
 images=[]
 for im in g.get('images',[]):
  x=Image.open(io.BytesIO(raw(im['bufferView'])));images.append([*x.size,x.format])
 rows=[]
 for m in g['meshes']:
  for p in m['primitives']:
   a=p['attributes'];pos=arr(a['POSITION']);ids=arr(p['indices']).ravel() if 'indices'in p else np.arange(len(pos))
   def unique(x):
    u=np.ascontiguousarray(x);return len(np.unique(u.view('V'+str(u.strides[0]))))
   row=dict(name=m.get('name'),triangles=len(ids)//3,vertices=len(pos),positions=unique(pos),split=unique(np.column_stack([arr(a[k]) for k in sorted(a) if k.startswith(('POSITION','NORMAL','TEXCOORD'))])),attributes=a,morphs=len(p.get('targets',[])),material=p.get('material'),weights=int((arr(a['WEIGHTS_0'])>0).sum(1).max()) if 'WEIGHTS_0'in a else 0)
   if 'TEXCOORD_0'in a:
    uv=arr(a['TEXCOORD_0'])[ids.reshape(-1,3)];u,v=(uv[:,1:]-uv[:,:1]).transpose(1,0,2);area=np.abs(u[:,0]*v[:,1]-u[:,1]*v[:,0]);row.update(uvArea=float(area.sum()/2),degenerate=int((area<1e-12).sum()))
   if path.name=='croc.glb' and len(pos)>10000:
    c=pos[ids.reshape(-1,3)].mean(1);row['zones']=dict(zip(['center','wings','snout'],np.bincount(np.where(c[:,2]>.29,2,np.abs(c[:,0])>.19)).tolist()))
   rows.append(row)
 return dict(file=path.name,bytes=len(data),sha256=hashlib.sha256(data).hexdigest(),images=images,rgbaMipMiB=sum(w*h*16/3/2**20 for w,h,_ in images),bones=[len(s['joints'])for s in g.get('skins',[])],clips=[x['name']for x in g.get('animations',[])],meshes=len(g['meshes']),materials=g.get('materials'),primitives=rows,**{k:sum(r[k]for r in rows) for k in ['vertices','triangles','positions','split']})
if __name__=='__main__':
 json.dump([audit(p) for p in sorted((root.parent/'models').glob('*.glb'))],open(root/'audit.json','w'),indent=1)
