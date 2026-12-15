from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter as blur
from pathlib import Path
import numpy as np,sys
out=Path('game/assets/temple')
source=Path(sys.argv[1])
def img(x):return Image.fromarray(np.uint8(np.clip(x,0,255)))
def clip(v):return np.clip(v,0,1)
def field(v):return v[...,None]
r=np.random.default_rng(234)
def noise(n,k):
 a=blur(r.normal(size=(n,n)).astype('f'),k,mode='wrap')
 return a/a.std()
n=512
y,x=np.mgrid[0:n,0:n]/n
grain=noise(n,.55);pock=noise(n,2);wear=noise(n,8);cloud=noise(n,26)
fissure=np.exp(-(np.sin(np.pi*(2*x+y+.068*wear+.07*cloud))/.055)**2)
wet=clip((-cloud+.23*wear-.79)*2)
moss=clip((cloud+.4*wear+.19*pock-1.11)*1.5)
tone=171+grain*14+pock*10+wear*15+cloud*8-fissure*79
base=field(tone)*[1.04,1.015,.94]+field(moss)*[-62,-15,-94]-field(wet)*[32,20,6]
img(base).save(out/'stone.webp',quality=95)
ao=np.array(Image.open(out/'ao.png').convert('L'))
img(np.stack([ao,195-123*wet+grain*11+wear*13,wet*20],2)).save(out/'orm.png')
# Embroidered tree, double border and forked lower trim.
flag=Image.new('RGB',(512,1024),(152,13,16));d=ImageDraw.Draw(flag)
gold=(252,174,45)
for k in [8,19]:d.rectangle((k,k,511-k,1023-k),outline=gold,width=5)
d.ellipse((75,174,437,536),outline=gold,width=10)
d.line((256,529,256,275),gold,23)
for side in [-1,1]:
 for j in range(4):
  a,b=256+side*(135-j*27),386-j*44
  d.line([(256,b+79),(a,b+21),(a,b-12)],gold,10)
  d.ellipse((a-29,b-38,a+29,b+18),outline=gold,width=9)
 d.line([(256,460),(256+side*64,524)],gold,16)
 d.line([(20,740),(256,923),(491,740)],gold,9)
flag.save(out/'banner.webp',quality=96)
# Cyclic fire sprites, soft alpha. Each cell has the same baseline.
atlas=Image.new('RGBA',(512,512))
Y,X=np.mgrid[0:128,0:128]/127
for i in range(16):
 t=i*np.pi/8;z=1-Y
 v=0
 for j in range(5):
  h=.55+.3*np.sin(t+3*j)+.08*np.sin(t*2+j)
  axis=.5+.117*(j-2)+z*.085*np.sin(z*12+t*2+j)
  dist=((X-axis)/(.115+.025*np.cos(j+t)))**2+(z/h)**2
  v=np.maximum(v,clip((1-dist)*3.2)*(.42+.58*clip(1.34-dist)))
 v=clip(v+.18*np.exp(-((X-.5)**2+z*z)*8))
 rgba=np.stack([255+0*v,46+158*v,7+85*v**4,255*v**1.5*clip(z*45)*clip((1-z)*25)],2)
 atlas.paste(img(rgba),((i%4)*128,i//4*128))
atlas.save(out/'flame.png')
y,x=np.mgrid[0:128,0:256]
probe=np.zeros((128,256,3));probe[:]=[79,107,72];probe[:56]=[171,208,223];probe[78:]=[105,85,57]
probe+=field(np.exp(-((x-47)/31)**2-((y-39)/17)**2))*[171,85,37]
img(blur(probe,(4,4,0))).save(out/'canopy.webp',quality=94)
if (source/'top.png').exists():
 atlas=Image.new('RGB',(4096,4096),(162,174,165))
 for key,offset in [('top',2048),('front',0)]:
  im=Image.open(source/(key+'.png')).convert('RGBA')
  if key=='front':im=im.resize((4096,2048),Image.Resampling.BICUBIC)
  atlas.paste(im,(0,offset),im)
 for n in [1024,2048,4096]:
  a=atlas.resize((n,n),Image.Resampling.LANCZOS)
  a.save(out/f'light{n}.webp',quality=91)
