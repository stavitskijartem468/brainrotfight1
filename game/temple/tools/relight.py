"""Run in Blender on the assembled High studio file. Preview five rigs or bake the selected rig."""
import bpy as b, sys, math, random
from pathlib import Path
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
out=Path(args[0]).resolve();out.mkdir(exist_ok=True,parents=True)
s=b.context.scene;cam=s.camera;sun=next(o for o in s.objects if o.type=='LIGHT' and o.data.type=='SUN')
s.render.engine='CYCLES';s.render.film_transparent=True;s.cycles.samples=3
s.cycles.max_bounces=3;s.cycles.use_denoising=False
rigs={
 'A':((.24,.375,.47),(1,.766,.47),4.4,(.58,-.67,-.37),.13,67),
 'B':((.21,.34,.44),(1,.79,.53),5.6,(.72,-.65,.32),.12,78),
 'C':((.35,.49,.5),(.86,1,.92),2.6,(.4,-.23,-.2),.34,88),
 'D':((.21,.24,.31),(1,.48,.21),6.2,(.21,-1.15,.22),.085,135),
 'E':((.16,.31,.39),(1,.76,.48),5.05,(.38,-.86,.19),.105,122)}
# Shadow-only canopy outside the combat frustum.
rng=random.Random(741)
verts=[];faces=[]
for n in range(260):
 x=rng.uniform(-22,13);y=rng.uniform(-13,10);z=rng.uniform(6,9)
 a=rng.random()*6.28;r=rng.uniform(.25,1.25)
 i=len(verts)
 for t in range(8):
  q=t*math.pi/4
  u=r*math.cos(q);v=.34*r*math.sin(q)
  verts.append((x+u*math.cos(a)-v*math.sin(a),y+u*math.sin(a)+v*math.cos(a),z))
 faces.append(list(range(i,i+8)))
mesh=b.data.meshes.new('Dapple');mesh.from_pydata(verts,[],faces)
mask=b.data.objects.new('Canopy shadows',mesh);s.collection.objects.link(mask);mask.visible_camera=False
def setup(k):
 world,color,power,rot,angle,fire=rigs[k]
 s.world.color=world;sun.data.color=color;sun.data.energy=power;sun.rotation_euler=rot;sun.data.angle=angle
 mask.hide_render=k=='A'
 for o in s.objects:
  if o.type=='LIGHT' and o.data.type=='POINT':o.data.energy=fire
def shot(name,w,h,scale,pos,rot):
 s.render.resolution_x=w;s.render.resolution_y=h
 cam.data.ortho_scale=scale;cam.location=pos;cam.rotation_euler=(rot,0,0)
 s.render.filepath=str(out/(name+'.png'));b.ops.render.render(write_still=True)
if len(args)==1:
 for k in rigs:
  setup(k);shot(k,640,300,10,(0,-22,4.91),math.pi*.45)
else:
 setup(args[1])
 for o in s.objects:
  if o.type!='MESH' or not o.data.materials:continue
  if o.name.endswith(('__water','__cloth','__sky','__leaf')):o.hide_render=True
  m=b.data.materials.new('Plaster');m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=1
  m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.51,.51,.51,1);o.data.materials[0]=m
 s.cycles.samples=8
 shot('front',2048,512,32,(0,-22,22*math.tan(math.pi/20)+4/math.cos(math.pi/20)),math.pi*.45)
 shot('top',2048,1024,32,(0,0,25),0)
