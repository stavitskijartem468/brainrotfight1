# Build only one mesh per material and spatial group.
counts={}
for (group,kind),(v,f,colors,t,smooth) in data.items():
 mesh=b.data.meshes.new(group+'__'+kind)
 mesh.from_pydata(v,[],f);mesh.update()
 obj=b.data.objects.new(mesh.name,mesh);groups[group].objects.link(obj)
 if kind=='guide':obj.hide_render=True;obj.hide_viewport=True;continue
 groups['BAKE_HIGH' if q==4 else 'BAKE_LOW'].objects.link(obj)
 mesh.polygons.foreach_set('use_smooth',np.asarray(smooth,dtype=bool))
 uv=mesh.uv_layers.new(name='Surface')
 uv.data.foreach_set('uv',np.asarray(t,dtype='f').ravel())
 # Separate orthographic light coordinates. Top projection for the courtyard.
 pos=np.asarray(v,dtype='f')
 idx=np.empty(len(mesh.loops),dtype=np.int32);mesh.loops.foreach_get('vertex_index',idx)
 coord=pos[idx,:2].copy()
 coord[:,0]=np.clip(coord[:,0]/32+.5,.002,.998)
 if kind=='ground' or group=='ARENA_EMBLEM':coord[:,1]=np.clip(coord[:,1]/16+.5,.002,.998)*.5
 else:coord[:,1]=.5+.5*np.clip((pos[idx,2]+pos[idx,1]*.1584)/8,.002,.998)
 mesh.uv_layers.new(name='Light').data.foreach_set('uv',coord.ravel())
 color=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
 rgba=np.ones((len(idx),4),dtype='f')
 rgba[:,:3]=np.repeat(np.array(colors),list(map(len,f)),axis=0)
 color.data.foreach_set('color',rgba.ravel())
 counts[obj.name]=sum(len(p)-2 for p in f)
 obj.select_set(True)
print('GEOMETRY',sum(counts.values()),counts,flush=True)
(out/(level+'.json')).write_text(json.dumps(counts,indent=2))
b.ops.export_scene.gltf(filepath=str(out/(level+'.glb')),export_format='GLB',use_selection=True,export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_yup=True)
if 'bake' in args:exec(Path(__file__).with_name('bake_lighting.py').read_text())
