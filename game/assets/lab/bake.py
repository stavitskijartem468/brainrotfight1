"""Blender 4.3 --background --factory-startup --python bake.py -- patapim brbr.glb 2048"""
import bpy as b, numpy as np,sys,json,struct
from pathlib import Path
name,src,size=sys.argv[sys.argv.index('--')+1:]
size=int(size);out=Path(__file__).resolve().parent
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.render.engine='CYCLES';s.cycles.samples=4;s.cycles.use_denoising=False
def load(path,high):
 data=Path(path).read_bytes();n=struct.unpack_from('<I',data,12)[0];g=json.loads(data[20:20+n]);p=g['meshes'][0]['primitives'][0]
 def arr(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];assert 'byteStride' not in v
  return np.frombuffer(data,dtype={5126:'f',5123:'H',5125:'I'}[a['componentType']],count=a['count']*dict(SCALAR=1,VEC3=3,VEC2=2)[a['type']],offset=28+n+v.get('byteOffset',0)+a.get('byteOffset',0))
 pos=arr(p['attributes']['POSITION']).reshape(-1,3).copy();idx=arr(p['indices']).astype('i');norm=arr(p['attributes']['NORMAL']).reshape(-1,3).copy()
 if name=='shark' and high and pos[:,0].max()>.3:
  for a in [pos,norm]:a[:]=a@np.loadtxt(out/'shark-fit.txt')[:3]
 if name=='patapim' and high:
  for a in [pos,norm]:a[:]=a[:,[2,1,0]]*[1,1,-1]
 print('bounds',pos.min(0),pos.max(0),flush=True)
 m=b.data.meshes.new('copy');m.vertices.add(len(pos));m.vertices.foreach_set('co',pos.ravel());m.loops.add(len(idx));m.loops.foreach_set('vertex_index',idx);m.polygons.add(len(idx)//3);m.polygons.foreach_set('loop_start',np.arange(0,len(idx),3,dtype='i'));m.update()
 m.polygons.foreach_set('use_smooth',np.ones(len(idx)//3,dtype=bool))
 if not high:
  uv=arr(p['attributes']['TEXCOORD_0']).reshape(-1,2)[idx];uv[:,1]=1-uv[:,1];m.uv_layers.new().data.foreach_set('uv',uv.ravel());m.normals_split_custom_set_from_vertices(norm.tolist())
 o=b.data.objects.new('source' if high else 'target',m);s.collection.objects.link(o);o.select_set(True);return o
hi=load(src,True);lo=load(out.parent/'models'/(name+'.glb'),False);b.context.view_layer.objects.active=lo
mat=b.data.materials.new('target');lo.data.materials.append(mat);mat.use_nodes=True;nodes=mat.node_tree.nodes;tex=nodes.new('ShaderNodeTexImage');nodes.active=tex
for kind in ['NORMAL','AO']:
 img=b.data.images.new(kind,size,size,alpha=False);img.colorspace_settings.name='Non-Color';tex.image=img
 b.ops.object.bake(type=kind,use_selected_to_active=True,cage_extrusion=.009 if name=='patapim' else .004,max_ray_distance=.022 if name=='patapim' else .01,normal_space='TANGENT',normal_g='POS_Y',margin=max(3,size//256),margin_type='EXTEND')
 img.filepath_raw=str(Path(__import__('os').getenv('BAKE_DIR',out))/f'{name}-{size}-{kind}.png');img.file_format='PNG';img.save()
