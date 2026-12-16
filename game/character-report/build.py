"""Render mono character cues offline. Run here with numpy, scipy and FFmpeg + Flite."""
from pathlib import Path
import numpy as np, json, subprocess
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
sr=24000
rng=np.random.default_rng(814)
rand=rng.uniform
sin=np.sin
tau=np.pi*2
dst=Path('../assets/audio')
samples=[]
index={}
offset=0
def add(key,y,loop=False):
 global offset
 if not loop:
  y[:24]*=np.linspace(0,1,24)
  y[-360:]*=np.linspace(1,0,360)
 y=np.tanh(0.26*y/(np.std(y)+1e-8))
 samples.extend([y,np.zeros(480)])
 index.setdefault(key,[]).append([offset/sr,len(y)/sr])
 offset+=len(y)+480
def noise(t,f):
 a=sosfilt(butter(2,[f*.42,f*1.65],fs=sr,btype='band',output='sos'),rng.normal(size=len(t)))
 return a/a.std()
# Name, fundamental, vocal resonances, irregularity, syllables, heel, material, friction
profiles=[
 ('Burr bah lo nee',142,[435,930,1830],.07,2,145,408,970),
 ('Bom bar dee ro',83,[510,1100,2450],.48,1,87,750,2230),
 ('Toong toong sah hoor',108,[345,775,1410],.12,3,179,560,1850),
 ('Tra la lay ro',172,[670,1560,2710],.17,3,133,710,3220),
 ('Bah leh ree nah',269,[815,1850,3250],.025,2,305,2350,4270),
 ('Lee ree lee',76,[305,715,1220],.25,1,71,218,1220),
 ('Tree pee tro pee',101,[385,860,1620],.36,2,109,245,700),
 ('Brr brr pah tah peem',64,[245,590,970],.41,2,80,330,2740)]
# duration, takes, pitch contour
lines=dict(effort=(.21,4,[.82,1.34,.9]),light=(.15,4,[1.26,1,.75]),heavy=(.37,4,[1.4,1.22,.66]),fall=(.26,3,[1.05,1.3,.73]),rise=(.31,2,[.68,1.13,1]),ko=(.63,2,[1.57,1.15,.53]),win=(.92,3,[.93,1.34,1.59]),lose=(.83,3,[1.09,.79,.53]))
for i,(phrase,f0,form,rough,count,heel,ring,rub) in enumerate(profiles):
 def put(k,y):add('@'+str(i)+k,y)
 for k,(duration,n,curve) in lines.items():
  for j in range(n):
   t=np.arange(int(sr*duration*rand(.88,1.16)))/sr
   u=t/t[-1]
   pulses=count if k=='win' else 1
   s=(u*pulses)%1
   env=sin(np.pi*s)**(.56 if k!='lose' else 1.1)
   tone=np.interp(u,[0,.4,1],curve*rand(.9,1.11,3))
   if i==5 and k=='win':tone*=1+1.55*sin(np.pi*u)**.45
   freq=f0*tone*(1+.032*sin(t*tau*(5+j))+.086*sin(tau*s)+rough*.23*noise(t,42))
   phase=tau*np.cumsum(freq)/sr
   y=0
   for h in range(1,41):
    bands=sum(w*np.exp(-((h*freq-f*(1+.16*sin(s*np.pi)+.04*j))/(f*.17))**2) for f,w in zip(form,[1,.72,.44]))
    y+=(.55/h+bands/h**.36)*sin(h*phase)
   y=y*(1+rough*sin(phase/2))+.11*noise(t,form[1])
   if i==4 and k=='lose':y=.28*y+.34*noise(t,1700)
   if i==6:y*=.8+.2*sin(tau*(12*t+4*t*t))
   if i==1:y=np.tanh(y*2)+.18*noise(t,800)
   if i in (0,2,7):y+=.27*sin(tau*ring*t)*np.exp(-7*s)
   put(k,y*env)
 for j in range(2):
  rate=[15400,12400,14300,17600,21000,12000,13600,11200][i]+800*j
  data=subprocess.check_output(['ffmpeg','-loglevel','error','-f','lavfi','-i','flite=text='+phrase+':voice=kal16','-af',f'asetrate={rate},aresample=24000,highpass=f=65','-f','f32le','-'])
  y=np.frombuffer(data,'<f4')
  a=np.flatnonzero(abs(y)>.009)
  y=y[max(0,a[0]-400):a[-1]+500]
  t=np.arange(len(y))/sr
  y=y*(1+rough*sin(tau*f0*.6*t))+.24*np.roll(y,round(sr/ring))
  if i==1:y=np.tanh(y*7)
  if len(y)>sr*1.72:y=np.interp(np.linspace(0,len(y)-1,int(sr*1.72)),np.arange(len(y)),y)
  put('intro',y)
 for k,n,d in [('step',6,.19),('land',3,.34),('impact',3,.43),('body',4,.24),('idle',2,.78),('stop',2,.16)]:
  if i==1 and k=='step':continue
  for j in range(n):
   t=np.arange(int(sr*d*rand(.9,1.12)))/sr
   u=t/t[-1]
   if k in ('idle','body','stop'):
    y=noise(t,rub)*(.65+.25*noise(t,22))
    if i in (2,7):y+=sin(tau*ring*(.62*t+.14*t*t))*(.36+.32*sin(tau*33*t))
    if i==3 and k=='stop':y+=.63*sin(tau*(910*t-1700*t*t))
    if i==6:y+=.42*sin(tau*(240*t+1450*t*t))*np.exp(-15*u)
    if k=='idle' and i not in (2,7):y=.3*y+noise(t,form[0])*(1+.25*sin(tau*5*t))
    put(k,y*sin(np.pi*u)**1.4)
   else:
    f=heel*rand(.91,1.09)*dict(step=1,land=.8,impact=.62)[k]
    r=ring*rand(.96,1.04)
    y=(sin(tau*f*(t+.014*(1-np.exp(-110*t))))+.64*noise(t,f*1.45))*np.exp(-7*u)
    y+=noise(t,rub)*rand(.36,.79)*np.exp(-u*(10 if i in (5,7,3) else 25))
    y+=[.49,.63,.94,.13,.16,.22,.11,.34][i]*(sin(tau*r*t)+.38*sin(tau*1.57*r*t))*np.exp(-u*(5 if i in (2,4) else 11))
    if i in (5,7,1) or k=='impact':y+=.44*np.roll(y,int(sr*rand(.023,.055)))
    put(k,y)
for surface,f in [('stone',2700),('wet',1720)]:
 for j in range(5):
  t=np.arange(3600)/sr
  y=noise(t,f)*np.exp(-48*t)
  if surface=='wet':y+=.45*noise(t,4100)*sin(101*t)**2*np.exp(-19*t)
  add('@'+surface,y)
t=np.arange(2*sr)/sr
add('@motor',sum(sin(tau*f*t+.22*sin(tau*3*t)) for f in [58,115,117,174,232,348,405])*(1+.19*sin(tau*29*t)),True)
wavfile.write(dst/'identity.wav',sr,(np.concatenate(samples)*27000).astype('<i2'))
(dst/'identity.json').write_text(json.dumps(index,indent=1)+'\n')
print(offset/sr,sum(map(len,index.values())))
