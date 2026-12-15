"""Generate an original high-resolution modular stone relief and transfer it with Cycles."""
import bpy as b, sys, math, numpy as np
from pathlib import Path
out=Path(sys.argv[-1]).resolve();out.mkdir(exist_ok=True,parents=True)
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.render.engine='CYCLES';s.cycles.samples=4
s.render.bake.use_selected_to_active=True
s.render.bake.cage_extrusion=.09
s.render.bake.max_ray_distance=.2
s.render.bake.margin=4
s.render.bake.normal_space='TANGENT'
n=512
y,x=np.mgrid[0:n+1,0:n+1]/n
a=np.zeros_like(x)
rng=np.random.default_rng(42)
for f in [3,6,12,24,48,96,192]:
 v=rng.standard_normal((f,f))
 i,j=(x*f).astype(int),(y*f).astype(int)
 u=x*f-i;w=y*f-j
 u=u*u*(3-2*u);w=w*w*(3-2*w)
 a+=sum(v[(i+di)%f,(j+dj)%f]*(u if di else 1-u)*(w if dj else 1-w) for di in (0,1) for dj in (0,1))*.012/f**.82
dist=np.abs(np.sin(2*np.pi*(x*2+y+.1*np.sin(y*12.566)+a*8)))
a-=.004*np.exp(-(dist/.044)**2)
def obj(name,verts,faces):
 m=b.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
 o=b.data.objects.new(name,m);s.collection.objects.link(o);o.select_set(True);return o
high=obj('BAKE_HIGH',np.stack([x,y,a],axis=2).reshape(-1,3).tolist(),[(k,k+1,k+n+2,k+n+1) for j in range(n) for k in range(j*(n+1),j*(n+1)+n)])
low=obj('BAKE_LOW',[(0,0,0),(1,0,0),(1,1,0),(0,1,0)],[(0,1,2,3)])
uv=low.data.uv_layers.new()
for i,p in enumerate(low.data.vertices):uv.data[i].uv=p.co[:2]
mat=b.data.materials.new('Transfer');mat.use_nodes=True;low.data.materials.append(mat)
nodes=mat.node_tree.nodes
node=nodes.new('ShaderNodeTexImage');nodes.active=node
b.context.view_layer.objects.active=low
for kind in ['NORMAL','AO']:
 im=b.data.images.new(kind,512,512,alpha=False);im.colorspace_settings.name='Non-Color';node.image=im
 b.ops.object.bake(type=kind)
 im.filepath_raw=str(out/(kind.lower()+'.png'));im.file_format='PNG';im.save()
