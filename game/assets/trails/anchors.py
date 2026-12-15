"""Resolve surface landmarks offline against the unchanged gameplay GLBs."""
import json,struct,numpy as np
from pathlib import Path
out=Path(__file__).resolve().parent
result={}
for file in ['croc','batter','elephant','shark','fish-bear','capy','ballerina','patapim']:
 data=(out.parent/'models'/(file+'.glb')).read_bytes();n=struct.unpack_from('<I',data,12)[0];g=json.loads(data[20:20+n])
 def arr(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];t=np.dtype({5126:'f',5125:'I',5123:'H',5121:'B'}[a['componentType']]);d=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4)[a['type']]
  return np.ndarray((a['count'],d),t,data,28+n+v.get('byteOffset',0)+a.get('byteOffset',0),(v.get('byteStride',d*t.itemsize),t.itemsize))
 q=g['meshes'][0]['primitives'][0];a=q['attributes'];p=arr(a['POSITION']);x,y,z=p.T;valid=np.zeros(len(x),bool);valid[arr(q['indices'])]=True
 def take(name,score,mask=True):
  j=int(np.argmax(np.where(valid&mask,score,-np.inf)));assert (valid&mask)[j];result[name]=j;print(name,j,p[j].round(3))
 if file=='croc':
  take('snout',z);take('rudder',-z);take('wing',x);take('neck',-abs(z-.41)-abs(x)-abs(y-.12));take('aft',-abs(z+.39)-abs(x)-abs(y-.12))
 elif file=='batter':
  take('woodTop',y+.08*z);take('woodToe',z,(y<.1)&(arr(a['_RIGPART'])[:,2]>.99));take('woodCore',-abs(y-.32)-abs(x)+z*.15)
 else:
  j,w=arr(a['JOINTS_0']),arr(a['WEIGHTS_0']);bones=[g['nodes'][i]['name']for i in g['skins'][0]['joints']]
  for key,bone,score in {'elephant':[('shoulderRim','Shoulders',x+.6*y+.55*z),('cactusRim','Cactus',y-.35*x),('trunk','TrunkCurl',x),('sandal','FrontSandal',x),('tusk','ElephantHead',x-y*.45)],'shark':[('rightShoe','FrontR',z-y*.5),('rightBack','RearR',-y+.1*z),('fin','TailTip',-z),('shoe','FrontL',z-y*.5),('back','RearL',-y+.1*z),('nose','Head',z+.15*y)],'fish-bear':[('forehead','Head',x+.8*y+.18*z),('fan','TailFin',-x),('claw','NearPaw',-y),('belly','Belly',x)],'capy':[('muzzle','Head',z),('shellRim','Shell',y-.35*z)],'ballerina':[('left','LPointe',z-y*.3),('right','RPointe',z-y*.3)],'patapim':[('heel','NearToes',x),('push','FarToes',x)]}[file]:
   take(key,score,j[np.arange(len(j)),w.argmax(1)]==bones.index(bone))
(out/'anchors.js').write_text('const trailVertex='+json.dumps(result,indent=2)+';\n')
