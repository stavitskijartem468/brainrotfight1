"""Orthographic material resolve. Input and output in sRGB, irradiance in linear space."""
import numpy as np,sys,json,shutil
from PIL import Image
from scipy.ndimage import gaussian_filter as blur
from pathlib import Path
src=Path(sys.argv[1])
cfg=json.loads(Path(__file__).with_name('materials.json').read_text())
shutil.copy(src/'inventory.json','report/inventory.json')
def load(name):return Image.open(src/(name+'.png')).convert('RGBA')
def img(a):return Image.fromarray(np.uint8(np.clip(a,0,255)))
def save(a,name,alpha=None):
 im=img(a)
 if alpha is not None:im.putalpha(alpha)
 im.save(name+'.webp',quality=94,method=4)
 im.resize((1024,576),Image.Resampling.LANCZOS).save(name+'-low.webp',quality=91)
def field(n):return np.array(n,dtype='f')[...,None]
def sat(a):return np.clip(a,0,1)
y,x=np.indices((1152,2048),dtype='f')*1440/2048
rgb=np.array(load('sky'),dtype='f')[:,:,:3]
r,g,b=rgb.transpose(2,0,1)
sky=blur(sat((r-g-19)/16),.9)
lit=sat((r-128)/65)*sat((g-93)/40)
haze=sat(.20+(y-130)/780)
glow=np.exp(-((x-374)/340)**2-((y-235)/245)**2)
city=(rgb-80)*1.24+[36,55,80]
city=city*(1-field(haze)) + field(haze)*cfg['haze']
cloud=(rgb-98)*[1.4,1.2,1.1]+[152,119,123]+field(glow)*[74,56,19]
city=city*(1-field(sky))+cloud*field(sky)+field(glow)*[60,32,14]+field(lit+blur(lit,4)*2)*[66,42,19]
save(city,'distance')
base=load('albedo');alpha=base.getchannel('A')
raw=np.array(base,dtype='f')[:,:,:3]
deck=cfg['concrete']
rng=np.random.default_rng(411)
def noise(s):
 a=blur(rng.normal(size=x.shape).astype('f'),s)
 return a/a.std()
grain=noise(.55);pits=noise(1.7);wear=noise(8);stain=noise(35)
# Project world-space expansion joints onto the original flat deck.
span=deck['slabMetres']*1440/26
def joint(v):return np.abs((v+.5)%1-.5)
u=(x-730)/span;v=(y-580)/(span*.15643)
dist=np.minimum(joint(u)*span,joint(v)*span*.46)+grain*.19
seam=sat(1.3-dist)
h=.24*grain+.21*pits+.19*wear-1.6*seam
gy,gx=np.gradient(h)
normal=np.stack([-gx,-gy*.55,np.ones_like(h)],axis=2)*deck['normal']
normal[:,:,2]=1
normal/=np.linalg.norm(normal,axis=2,keepdims=True)
img((normal[813:]+1)*127.5).save('report/deck-normal.png')
rough=sat(deck['roughness']+.08*wear+.1*stain+grain*.035)
img(rough[813:]*255).save('report/deck-rough.png')
cement=raw*deck['albedo']+field(3.7*grain+3.4*pits+3.4*wear+2*stain)
cement*=1-field(seam)*.41
cement+=field(normal[:,:,0]*20+normal[:,:,1]*14)
reflect=field(np.exp(-((x-455)/250)**2)*(1-rough)**2*deck['specular']*32)
cement+=reflect*[156,105,68]
cement+=field(5+11*np.exp(-((x-540)/405)**2))*[1,.89,.73]
# Mask the façade, preserve lettering and pick out the chamfered steel edges.
fg=raw.copy()
for key,mask in [('parapet',y>=539),('vents',y<539)]:
 m=cfg[key]
 edge=np.maximum(0,raw-blur(raw,(1,1,0)))
 col=raw*m['albedo']+edge*(1+m['metal']-m['roughness'])+field(grain*m['normal']*14)
 fg[mask]=col[mask]
sign=(x>790)&(x<930)&(y>433)&(y<492)
floor=y>=578
fg[floor]=cement[floor]
def decode(a):
 a=a/255
 return np.where(a<.04045,a/12.92,((a+.055)/1.055)**2.4)
def encode(a):return 255*np.where(a<.0031308,a*12.92,1.055*np.maximum(a,0)**(1/2.4)-.055)
light=load('light')
def lm(size):return light.resize((size,size*9//16),Image.Resampling.LANCZOS)
def resolve(size):
 l=lm(size).resize(base.size,Image.Resampling.LANCZOS)
 return blur(decode(np.array(l,dtype='f')[:,:,:3]),(.75,.75,0))/.48
L=resolve(2048)
lm(2048).save('report/light.png')
def apply(a,l):
 c=encode(decode(np.maximum(a,0))*l)
 c[sign]+=raw[sign]*cfg['sign']['emission']
 return c
final=apply(fg,L)
save(final,'deck',alpha)
save(apply(raw,L),'lighting',alpha)
save(fg,'surface',alpha)
for n in [1024,2048,4096]:
 c=apply(fg,resolve(n))
 img(c[684:994,408:1008]).save('report/lm%d.png'%n)
 print(n,np.mean(abs(c-final)[np.array(alpha)>240]))
