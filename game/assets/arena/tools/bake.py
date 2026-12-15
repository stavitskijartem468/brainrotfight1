"""blender -b -Y rooftop-pass6.blend -P bake.py -- output_directory"""
import bpy as b, sys, json, math
from pathlib import Path
out=Path(sys.argv[-1]);out.mkdir(exist_ok=True,parents=True)
s=b.context.scene
cam=s.camera
s.frame_set(60)
audit=[]
deps=b.context.evaluated_depsgraph_get()
for obj in s.objects:
 if obj.type!='MESH':continue
 mesh=obj.evaluated_get(deps).data
 mesh.calc_loop_triangles()
 audit.append(dict(name=obj.name,v=len(mesh.vertices),tri=len(mesh.loop_triangles),uv=list(mesh.uv_layers.keys()),material=obj.active_material.name,animated=bool(obj.animation_data)))
 if obj.name.startswith(('Contact shadow','Distance marker')):obj.hide_render=True
(out/'inventory.json').write_text(json.dumps(dict(objects=audit,images={i.name:list(i.size) for i in b.data.images},sun=list(s.objects['Sun'].rotation_euler),energy=s.objects['Sun'].data.energy)))
s.render.resolution_percentage=100
s.render.film_transparent=True
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGBA'
s.cycles.max_bounces=3
s.cycles.use_denoising=False
def render(name,size,samples):
 s.render.resolution_x=size;s.render.resolution_y=round(size*9/16)
 s.cycles.samples=samples
 s.render.filepath=str(out/(name+'.png'))
 b.ops.render.render(write_still=True)
far=('Ember sky','City panorama','Distant smoke')
for obj in s.objects:
 if obj.type=='MESH' and not obj.hide_render:obj.hide_render=not obj.name.startswith(far)
render('sky',2048,4)
for obj in s.objects:
 if obj.type=='MESH':obj.hide_render=obj.name.startswith((*far,'Contact shadow','Distance marker'))
mat=b.data.materials['Rooftop atlas']
tree=mat.node_tree
nodes=tree.nodes
def shader(kind):
 n=nodes.new('ShaderNode'+kind)
 tree.links.new(n.outputs[0],next(n for n in nodes if n.type=='OUTPUT_MATERIAL').inputs[0])
 return n
em=shader('Emission')
tree.links.new(next(n for n in nodes if n.type=='TEX_IMAGE').outputs[0],em.inputs[0])
render('albedo',2048,4)
s.world.color=(.28,.39,.61)
sun=s.objects['Sun']
sun.rotation_euler=(1.03,-.69,-.32)
sun.data.color=(1,.63,.36);sun.data.energy=4.8;sun.data.angle=.11
white=shader('BsdfDiffuse')
white.inputs[0].default_value=(.48,.48,.48,1)
render('light',4096,5)
