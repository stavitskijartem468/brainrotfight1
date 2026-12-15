# Execute after assembly. Master retains editable geometry, camera and the lighting rig.
def place(name,asset,loc):
 o=b.data.objects.new(name,asset);groups['LIGHTING'].objects.link(o);o.location=loc
 return o
def lamp(kind,loc,color,power):
 a=b.data.lights.new(kind,kind);a.energy=power;a.color=color
 return place(kind,a,loc)
s.world=b.data.worlds.new('Cool canopy');s.world.color=(.24,.375,.47)
sun=lamp('SUN',(-4,-2,7),(1,.766,.47),4.4)
sun.rotation_euler=(.58,-.67,-.37);sun.data.angle=.13
for xx in [-9.2,-5.7,-1.69,1.69,5.7,9.2]:
 fire=lamp('POINT',(xx,2.37,1.08),(1,.292,.041),67)
 fire.data.shadow_soft_size=.41
cam=place('Fight projection',b.data.cameras.new('Ortho'),(0,-22,4.2))
cam.data.type='ORTHO';cam.data.ortho_scale=11.5;cam.rotation_euler=(pi*.45,0,0)
s.camera=cam;s.render.engine='CYCLES';s.cycles.samples=4;s.cycles.max_bounces=3;s.cycles.use_denoising=False
s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.view_settings.view_transform='Standard'
s.render.film_transparent=True
for obj in list(s.objects):
 if obj.type!='MESH':continue
 if obj.name.endswith(('__water','__cloth','__sky','__leaf')):obj.hide_render=True
 m=b.data.materials.new(obj.name);m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.51,.51,.51,1);m.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=1
 obj.data.materials.append(m)
b.ops.wm.save_as_mainfile(filepath=str(out/'JungleTemple.blend'))
def shot(name,z,rot,height):
 cam.location=(0,-22 if rot else 0,z);cam.rotation_euler=(rot,0,0);cam.data.ortho_scale=32
 s.render.resolution_x=4096;s.render.resolution_y=height
 s.render.filepath=str(out/(name+'.png'));b.ops.render.render(write_still=True)
if 'studio' not in args:shot('front',22*math.tan(pi/20)+4/math.cos(pi/20),pi*.45,1024)
if 'studio' not in args:shot('top',25,0,2048)
