from audit import *
import moderngl as gl
ctx=gl.create_standalone_context(backend='egl')
pr=ctx.program(vertex_shader='#version 330\nin vec2 uv;void main(){gl_Position=vec4(uv*2-1,0,1);}',fragment_shader='#version 330\nout float c;void main(){c=1.;}')
ctx.enable(gl.BLEND);ctx.blend_func=gl.ONE,gl.ONE
result=[]
for name in ['shark','patapim']:
 data=(root.parent/'models'/(name+'.glb')).read_bytes();n=struct.unpack_from('<I',data,12)[0];g=json.loads(data[20:20+n]);p=g['meshes'][0]['primitives'][0]
 def buf(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];s=28+n+v.get('byteOffset',0)+a.get('byteOffset',0);return ctx.buffer(data[s:s+v['byteLength']])
 vao=ctx.vertex_array(pr,[(buf(p['attributes']['TEXCOORD_0']),'2f','uv')],buf(p['indices']),index_element_size={5123:2,5125:4}[g['accessors'][p['indices']]['componentType']])
 for size in [1024,2048,4096]:
  t=ctx.texture((size,size),1,dtype='f4');f=ctx.framebuffer([t]);f.use();f.clear();vao.render()
  a=np.frombuffer(t.read(),'f4').reshape(size,size);m=a>0
  b=np.array(Image.open(root/f'{name}-{size}-n.webp'))[m].astype(float)
  ao=np.array(Image.open(root/f'{name}-{size}-ao.webp'))[m,0]
  result.append(dict(name=name,size=size,covered=int(m.sum()),overlaps=int((a>1).sum()),negativeZ=int((b[:,2]<128).sum()),aoMin=int(ao.min()),aoMean=float(ao.mean()),normalLength=float(np.linalg.norm(b/127.5-1,axis=1).mean())))
  t.release();f.release()
(root/'uv.json').write_text(json.dumps(result,indent=2))
