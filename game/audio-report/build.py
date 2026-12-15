"""Generate an original mono sample bank and phase-locked stems. Python, SciPy, ffmpeg with Flite."""
from scipy import signal
from scipy.io import wavfile
import numpy as np, subprocess as sp,json
from pathlib import Path
assets=Path('../assets/audio')
rng=np.random.default_rng(746)
sr=24000
def time(d):return np.arange(round(sr*d))/sr
def wave(f,t):return np.sin(2*np.pi*np.cumsum(f+0*t)/sr)
def noise(t,l,h):
 a=signal.sosfilt(signal.butter(2,[l,h],fs=sr,btype='band',output='sos'),rng.normal(size=len(t)))
 return a/a.std()
def norm(a):return a/max(.001,abs(a).max())
def add(a,x,y):
 i=round(x*sr);a[i:i+len(y)]+=y[:len(a)-i]
bank=[];table={}
def put(key,a):
 a=norm(a*np.minimum(1,np.arange(len(a))[::-1]/350))
 table.setdefault(key,[]).append([sum(map(len,bank)),len(a)])
 bank.append(a)
for j in range(5):
 r=.92+.04*j;t=time(.65)
 put('body',(wave((64+158*np.exp(-42*t))*r,t)+.46*wave(144*r,t))*np.exp(-13*t))
 put('crack',noise(t,460,8900)*np.exp(-78*t)+noise(t,130,570)*np.exp(-26*t)*.95)
 put('air',noise(t,240,2700)*np.sin(np.pi*t/.65)**3*(.6+.35*wave(8*r,t)))
 put('step',(noise(t,100,650)+.35*noise(t,1600,5300))*np.exp(-38*t))
 put('land',noise(t,80,900)*np.exp(-16*t)+wave(98*r,t)*np.exp(-20*t))
for i,f in enumerate([182,88,246,320,880,66,138,430]):
 for j in range(3):
  t=time(.78);r=.97+.03*j;n=noise(t,180,5200)
  if i==0:a=wave((f+520*np.exp(-10*t))*r,t)*np.exp(-9*t)+.31*n*np.exp(-6*t)
  if i==1:a=noise(t,52,290)*np.exp(-6*t)+.26*n*np.exp(-16*t)+wave(92-50*t,t)*np.exp(-5*t)
  if i==2:a=sum(wave(f*k*r,t)*np.exp(-d*t) for k,d in [(1,16),(2.72,24),(5.4,42)])+1.6*n*np.exp(-90*t)
  if i==3:a=noise(t,660,7000)*np.exp(-13*t)+noise(t,200,600)*np.exp(-9*t)
  if i==4:a=sum(wave(f*k*r,t)*np.exp(-6*k*t) for k in [1,1.5,2.008,3.8])
  if i==5:a=noise(t,54,300)*np.exp(-6*t)+.47*n*np.exp(-20*t)+wave(92+155*np.exp(-45*t),t)*np.exp(-6*t)
  if i==6:a=noise(t,370,3500)*np.exp(-9*t)+wave(320+410*t+100*wave(15,t),t)*np.exp(-7*t)
  if i==7:a=n*np.exp(-99*t)+.48*wave(1400*np.exp(-27*t)+155,t)*np.exp(-21*t)+.26*n*np.exp(-10*t)*(wave(24,t)>.5)
  put('sig'+str(i),a)
  v=wave((.58*f+66)*(1.3-.88*t+.072*wave(19+i,t))*r,t)
  put('vox'+str(i),np.tanh(2*v+.19*n)*(.7+.3*wave(i+6,t))*np.sin(np.pi*t/.78)**2*np.exp(-4*t))
for key,notes in dict(tap=[740,1110],back=[620,415],win=[294,440,587,740,880],lose=[330,294,220,165],vs=[146,293,440]).items():
 a=time(2)*0;short=key in ('tap','back')
 for i,f in enumerate(notes):
  t=time(.11 if short else 1);add(a,i*(.045 if short else .164),(wave(f,t)+.32*wave(f*2,t))*np.exp((-39 if short else -5)*t))
 put(key,a[:4200] if short else a)
for key,phrase in dict(fight='Fight!',ko='Knockout!',victory='You win!',defeat='You lose!',again='Rematch!').items():
 data=sp.check_output(['ffmpeg','-loglevel','error','-f','lavfi','-i','flite=text='+phrase+':voice=kal16','-af','asetrate=13900,aresample=24000,highpass=f=75,aecho=0.8:0.7:52|112:0.21|0.11','-f','s16le','-'])
 a=np.frombuffer(data,'<i2')/32768
 put(key,np.tanh(4*a[np.argmax(abs(a)>.007):]))
def write(name,a):wavfile.write(str(assets/(name+'.wav')),sr,(a*30000).astype('<i2'))
write('bank',np.concatenate(bank))
open(assets/'bank.json','w').write(json.dumps({k:[[s/sr,d/sr] for s,d in v] for k,v in table.items()},indent=1)+'\n')
def loop(name,a):
 a[:250]*=np.linspace(0,1,250);a[-250:]*=np.linspace(1,0,250)
 sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-c:a','libvorbis','-q:a','4',str(assets/(name+'.ogg'))],input=norm(a).astype('f').tobytes(),check=True)
t=time(8);base=t*0;drum=t*0;lead=t*0
for i in range(64):
 f=[73.42,73.42,55,65.41][i//16]
 if i%16 in [0,3,6,8,11,14]:
  u=time(.234);add(base,i/8,(wave(f,u)+.42*wave(2*f,u)+.19*wave(3*f,u))*np.exp(-10*u))
 if i%4==0:
  u=time(.34);add(base,i/8,1.55*wave(53+136*np.exp(-40*u),u)*np.exp(-12*u))
 if i%8 in [4,7] or i%16==14:
  u=time(.124);add(drum,i/8,(noise(u,300,5500)+wave(185,u))*np.exp(-26*u))
 if i%2==0:
  u=time(.116);add(drum,i/8,.44*noise(u,5500,10700)*np.exp(-55*u))
 if i%8 in [0,3,5,6]:
  u=time(.23);v=f*[4,6,8,9,12,8,6,8][i%8];add(lead,i/8,(wave(v,u)+.3*wave(v*2.013,u))*np.exp(-18*u))
for name,a in zip(['pulse','drums','bell'],[base,drum,lead]):loop(name,a)
t=time(16);loop('falls',noise(t,100,4900)*(.8+.14*wave(.36,t))+noise(t,42,310))
forest=noise(t,180,1400)*.15*(1+.6*wave(.24,t))+noise(t,4200,7600)*.04*wave(19,t)
fire=noise(t,65,440)*.25
for i in range(90):
 u=time(.09);add(fire,rng.uniform(0,15.8),noise(u,1200,8200)*np.exp(-95*u)*rng.uniform(.3,2))
for x in [1,1.24,6.6,10.5,10.8,11]:
 u=time(.18);add(forest,x,wave(2100+400*wave(4,u),u)*np.sin(np.pi*u/.18)**2)
loop('forest',forest);loop('fire',fire)
