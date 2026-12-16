"""One fixed audition per fighter, eight seconds each."""
import json,subprocess
from pathlib import Path
import numpy as np
from scipy.io.wavfile import read
audio=Path('../assets/audio')
bank=json.loads((audio/'identity.json').read_text())
sr,y=read(audio/'identity.wav')
out=np.zeros(sr*64)
for i in range(8):
 for k,t,g in [('intro',0,.72),('step',1.8,.47),('step',2.2,.45),('light',2.7,.45),('heavy',3.15,.59),('impact',3.58,.65),('rise',4,.48),('win',4.8,.73),('lose',6.3,.73)]:
  if i==1 and k=='step':
   if t>2:continue
   k='motor';g=.23
  takes=bank['@motor' if k=='motor' else '@'+str(i)+k]
  a,d=takes[int(t==2.2)]
  j=round((i*8+t)*sr)
  clip=y[round(a*sr):round(a*sr)+round(d*sr)]/32768*g
  if k=='motor':
   clip=clip[:sr]
   clip*=np.sin(np.linspace(0,np.pi,len(clip)))
  if k in ('light','heavy','impact'):clip*=.7
  out[j:j+len(clip)]+=clip
assert abs(out).max()<1
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-b:a','112k','voices.mp3'],input=out.astype('<f4').tobytes(),check=True)
