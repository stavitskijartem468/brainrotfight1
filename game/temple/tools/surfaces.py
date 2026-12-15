"""Generate seamless worn paving and stream masks, plus linear-data normals."""
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image,ImageFilter
from pathlib import Path
import sys
out=Path(__file__).resolve().parents[2]/'assets/temple'
def save(name,v):
 im=Image.fromarray(np.uint8(np.clip(v,0,255)))
 im.save(out/name,quality=95)
def clip(a):return np.clip(a,0,1)
rng=np.random.default_rng(921)
n=1024
y,x=np.mgrid[:n,:n]/n
def noise(s,t=None):
 a=gaussian_filter(rng.normal(size=x.shape).astype('f'),(s,t if t else s),mode='wrap')
 return a/a.std()
grain=noise(.65);chips=noise(2);w=noise(7);f=noise(18);base=noise(40)
distort=.002*grain+.003*chips+.006*w+.011*f
v=(y+distort*.46)*7
u=(x+distort*.66)*5+np.floor(v)%7*.431
dx=np.abs(u%1-.5);dy=np.abs(v%1-.5)
edge=.51-(dx**6+dy**6)**(1/6)
relief=clip(edge*14);grout=clip((.022-edge)*62)
moss=clip((f*.52+base*.45+chips*.12+.93*grout-.56)*1.7)
crack=clip(1-abs(np.sin(np.pi*(4*x+3*y+.119*f+.034*w+.017*chips)))*12)*clip(w+.25)
variation=np.cos(np.floor(u)%5*19+np.floor(v)%7*37)
value=(149+grain*11+chips*10+w*9+f*10+variation*19+base*9)*(1-.45*grout-.35*crack)
rgb=value[...,None]*[1.04,1,.92]+moss[...,None]*[-60,-24,-84]
save('paving.webp',rgb)
h=relief*6+.45*grain+.64*chips+1.6*w+f*2-2*crack-grout
gy,gx=np.gradient(gaussian_filter(h,.94,mode='wrap'))
wet=clip((-base*.73-f*.25+chips*.06-.29)*2.1)*(1-.55*moss)
save('pore.png',np.stack([128-56*gx,128+56*gy,255*wet,255*(.35+.65*relief)*(1-.5*crack)],2))
n=256
y,x=np.mgrid[:n,:n]/n
save('spray.png',np.stack([129+39*noise(13,1.1)+28*noise(4,.6),129+48*noise(4)+21*noise(1),129+42*noise(10,3)],2))
if len(sys.argv)>1:
 src=Path(sys.argv[1]);atlas=Image.new('RGB',(2048,2048),(125,152,159))
 for name,row in [('top',1024),('front',0)]:
  im=Image.open(src/(name+'.png')).convert('RGBA').resize((2048,1024),Image.Resampling.BICUBIC)
  atlas.paste(im,(0,row),im)
 for size in [1024,2048]:
  atlas.filter(ImageFilter.GaussianBlur(.72)).resize((size,size),Image.Resampling.LANCZOS).save(out/f'sun{size}.webp',quality=93)
