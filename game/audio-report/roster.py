"""Generate three distinct 24 kHz takes per new move. Keep the approved bank intact."""
import json
from pathlib import Path
import numpy as np
from scipy.io.wavfile import write
from scipy.signal import butter,sosfilt

# material, modal fundamental, contact weight, air playback rate, motion family
scores = [
"""nose 330 39 3.8 jab
paw 270 44 3.4 slap
sand 179 52 2.6 sweep
shell 142 63 2.4 shove
teeth 384 74 1.94 bite
shell 126 86 1.6 roll
-
nut 218 67 2.12 cast""",
"""snout 285 40 3.9 jab
teeth 510 51 3.5 snap
wing 157 62 2.3 bank
snout 203 56 2.7 lift
jaw 225 84 1.86 bite
rudder 118 92 1.46 turn
-
jet 96 48 2.95 burst""",
"""oak 247 53 2.96 swing
oak 188 63 2.52 slam
bark 315 44 3.6 jab
toe 201 49 2.98 kick
ball 393 73 2.45 pitch
-
log 132 92 1.44 roll
oak 272 49 2.35 spin""",
"""nose 428 48 3.95 jab
-
sole 210 55 2.85 sweep
sole 304 61 2.72 kick
teeth 472 77 2.25 bite
fin 136 89 1.68 flip
sole 345 54 3.15 spin
sole 244 68 2.07 flip""",
"""silk 925 43 2.94 spin
satin 704 55 2.28 leap
satin 816 52 2.5 turn
cup 612 60 2.95 bow
satin 863 57 2.51 leap
cup 530 88 1.86 slam
wings 1184 59 3.1 flutter
-""",
"""trunk 169 51 2.98 jab
tusk 327 58 2.59 lift
leather 124 59 2.25 sweep
cactus 96 68 2.18 shove
thorn 474 72 2.31 dart
leather 103 91 1.19 slide
-
spines 212 79 1.76 bloom""",
"""fin 305 51 2.35 slap
skull 135 61 2.62 ram
claw 388 52 2.88 rake
belly 111 64 1.98 bounce
bubble 570 71 1.68 cast
paw 254 56 2.47 double
-
fin 332 52 2.68 leap""",
"""twig 382 42 3.58 jab
root 238 56 2.81 lift
heel 157 58 2.22 sweep
sole 181 62 2.17 kick
root 114 60 2.27 stomp
-
vine 174 87 1.55 swing
roots 144 77 1.82 bind"""]
sr=24000
rng=np.random.default_rng(411)
samples=[]
profiles={}
for i,score in enumerate(scores):
 for k,line in enumerate(score.splitlines()):
  if line=='-':continue
  mat,f,weight,air,kind=line.split()
  f=float(f);v=int(weight)/100
  code=str(i+1)+('b' if k<4 else 's')+str(k%4+1)
  row=profiles[code]=dict(material=mat,kind=kind,weight=v,air=float(air),takes=[])
  for take in range(3):
   t=np.arange(int(sr*(.082+.185*v)))/sr
   hz=f*(.976+.024*take)
   def tone(ratio,bend=0):
    return np.sin(np.cumsum(2*np.pi*hz*ratio*(1+bend*np.exp(-42*t))/sr))
   def dust(lo,hi):
    a=sosfilt(butter(2,[lo,hi],fs=sr,btype='band',output='sos'),rng.normal(size=len(t)))
    return a/a.std()
   grit=dust(750,8200)
   base=tone(1,.32)*np.exp(-22*t)
   if i==0: y=base+.58*tone(2.42,.09)*np.exp(-32*t)+.26*dust(210,690)*np.exp(-37*t)
   if i==1: y=.6*base+.53*dust(100,820)*np.exp(-16*t)+.23*tone(3.12,-.56)*np.exp(-13*t)
   if i==2: y=base+.62*tone(2.73)*np.exp(-28*t)+.45*tone(5.08)*np.exp(-48*t)
   if i==3: y=.68*base+.62*dust(230,3250)*np.exp(-29*t)+.4*tone(2,.8)*np.exp(-48*t)
   if i==4: y=.7*tone(1)*np.exp(-14*t)+.38*tone(2.36)*np.exp(-25*t)+.2*tone(3.71)*np.exp(-39*t)
   if i==5: y=base+.54*dust(62,350)*np.exp(-15*t)+.39*tone(1.63,.19)*np.exp(-24*t)
   if i==6: y=tone(1,-.58)*np.exp(-18*t)+.42*dust(360,2700)*np.exp(-23*t)+.37*tone(2.1,.65)*np.exp(-31*t)
   if i==7: y=base+.6*tone(3.44)*np.exp(-34*t)+.49*grit*(np.cos(240*t)>.23)*np.exp(-18*t)
   if kind in ('sweep','slide','roll','spin','rake'):y+=.55*dust(220,1900)*np.exp(-13*t)
   if mat in ('teeth','tusk','thorn','twig','spines'):y+=.65*grit*np.exp(-54*t)
   y+=.35*grit*np.exp(-105*t)
   y*=np.clip((t[-1]-t)*55,0,1)*np.minimum(1,t*1500)
   row['takes'].append([sum(map(len,samples))/sr,len(t)/sr])
   samples.append(y/max(abs(y)))
assert len(profiles)==56
dest=Path('../assets/audio')
write(dest/'roster.wav',sr,(np.concatenate(samples)*29000).astype('<i2'))
(dest/'roster.json').write_text(json.dumps(profiles,indent=2)+'\n')
