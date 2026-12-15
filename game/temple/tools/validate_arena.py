"""Check exported mesh contracts before running the browser tests."""
import json,struct
from pathlib import Path
from PIL import Image,ImageStat
root=Path(__file__).resolve().parents[2]/'assets/temple'
totals=[]
for name in ['block','low','high','ultra','reference']:
    raw=(root/(name+'.glb')).read_bytes()
    signature,version,size,n,kind=struct.unpack_from('<4sIII4s',raw)
    assert (signature,version,size,kind)==(b'glTF',2,len(raw),b'JSON')
    model=json.loads(raw[20:20+n])
    counts=json.loads((root/(name+'.json')).read_text())
    assert len(model['meshes'])==len(counts)
    for mesh in model['meshes']:
        p,=mesh['primitives']
        acc=model['accessors']
        assert {'NORMAL','COLOR_0','TEXCOORD_0','TEXCOORD_1'}<=p['attributes'].keys()
        assert acc[p['indices']]['count']==3*counts[mesh['name']]
        if mesh['name'].startswith('ARENA_FLOOR'):
            pos=acc[p['attributes']['POSITION']]
            assert pos['min'][0]<-16 and pos['max'][0]>16 and pos['max'][1]<=.001
    totals.append(sum(counts.values()))
    print(name,totals[-1],len(raw))
assert totals==sorted(totals)
for name in ['ao.png','normal.png','orm.png','light1024.webp','light2048.webp','light4096.webp']:
    im=Image.open(root/name)
    assert max(ImageStat.Stat(im).stddev)>1
    print(name,im.size)
