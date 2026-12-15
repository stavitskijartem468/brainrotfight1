"""Convert the neutral Cycles bake file into a portable editable material study."""
import bpy as b
from pathlib import Path
import sys
textures=Path(__file__).resolve().parents[2]/'assets/temple'
images={}
def image(name):
 if name not in images:
  tex=b.data.images.load(str(textures/name))
  if name in ['normal.png','orm.png']:tex.colorspace_settings.name='Non-Color'
  tex.pack()
  images[name]=tex
 return images[name]
for o in b.context.scene.objects:
 if o.type!='MESH' or not o.data.materials:continue
 o.hide_render=False
 kind=o.name.split('__')[-1]
 if kind=='water':o.location.y-=.51
 mat=o.data.materials[0]
 tree=mat.node_tree
 nodes=tree.nodes
 bs=nodes.get('Principled BSDF')
 def add(key,x,y):
  n=nodes.new('ShaderNode'+key);n.location=(x,y);return n
 v=add('VertexColor',-680,290);v.layer_name='Color'
 color=v.outputs[0]
 uv=add('UVMap',-1060,-70);uv.uv_map='Surface'
 def sample(name,y):
  n=add('TexImage',-840,y);n.image=image(name)
  tree.links.new(uv.outputs[0],n.inputs[0]);return n.outputs[0]
 if kind in ['ground','stone','idol','far']:
  mix=add('MixRGB',-300,230);mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
  tree.links.new(color,mix.inputs[1]);tree.links.new(sample('stone.webp',80),mix.inputs[2])
  color=mix.outputs[0]
  normal=add('NormalMap',-310,-520);normal.uv_map='Surface'
  normal.inputs[0].default_value=.55
  tree.links.new(sample('normal.png',-580),normal.inputs['Color'])
  tree.links.new(normal.outputs[0],bs.inputs['Normal'])
  split=add('SeparateColor',-330,-190)
  tree.links.new(sample('orm.png',-250),split.inputs[0])
  tree.links.new(split.outputs[1],bs.inputs['Roughness'])
 elif kind=='cloth':color=sample('banner.webp',50)
 elif kind=='metal':bs.inputs['Metallic'].default_value=.74;bs.inputs['Roughness'].default_value=.35
 tree.links.new(color,bs.inputs['Base Color'])
s=b.context.scene
s.render.film_transparent=False;s.render.resolution_x=1440;s.render.resolution_y=720
s.camera.data.ortho_scale=12
s.camera.location.z=4.62
s.cycles.samples=16
s.render.filepath='//courtyard.png'
b.ops.wm.save_as_mainfile(filepath=str(Path(sys.argv[-1]).resolve()),compress=True)
