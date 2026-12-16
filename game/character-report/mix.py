"""Reconstruct the timeline in stereo for the software-rendered film. No real-time recording."""
from pathlib import Path
import numpy as np,json,subprocess as sp,os
from scipy.io import wavfile
root=Path(os.environ.get('FRAMES','/tmp/identity-final'))
audio=Path('../assets/audio')
roster=json.loads((audio/'roster.json').read_text())
pcm={k:wavfile.read(audio/(k+'.wav'))[1]/32768 for k in ('identity','roster','bank')}
sr=24000
for film in ['fight','roster']:
 dest=root/film
 n,events=json.loads((dest/'events.json').read_text())
 out=np.zeros((n*sr//12,2))
 for e in events:
  k=e['key']
  src=pcm['identity' if k.startswith('@') else 'roster' if k in roster else 'bank']
  a=round(e['offset']*sr);l=round(e['length']*sr)
  y=np.interp(np.arange(0,l,e['speed']),np.arange(l),src[a:a+l])
  pos=round(e['n']*sr/24)
  pan=e['pan']
  gain=e['level']*dict(announcer=.9,voice=.75).get(e['channel'],1)
  if k=='@motor':
   t=np.arange(sr*5)/sr
   power=np.interp(t,[0,1.15,1.5,2,2.1,2.8,3,3.35,3.65,3.74,4.52,4.7,5],[0,0,1.18,1.18,.46,.46,1.6,0,0,-1,-1,0,0])
   y=src[a+(np.cumsum(.89+.22*power).astype(int)%l)]
   gain=1
   y*=np.maximum(0,.062+.042*power)*np.minimum(1,t*20)*np.minimum(1,(5-t)*15)
  out[pos:pos+len(y)]+=y[:len(out)-pos,None]*np.sqrt([(1-pan)/2,(1+pan)/2])*gain
 print(film,'character + combat peak',np.max(abs(out)),flush=True)
 if film=='fight':
  for k,v in zip(['pulse','drums','forest','falls','fire'],[.15,.13,.11,.08*.6,.07]):
   a=np.frombuffer(sp.check_output(['ffmpeg','-loglevel','error','-i',str(audio/(k+'.ogg')),'-f','f32le','-']),'<f4')
   out+=np.resize(a,len(out))[:,None]*v
 print(film,'raw peak',np.max(abs(out)),'RMS',np.mean(out**2)**.5,flush=True)
 out[-2400:]*=np.linspace(1,0,2400)[:,None]
 wavfile.write(dest/'mix.wav',sr,(np.tanh(out*1.6)*30500).astype('<i2'))
 sp.run(['ffmpeg','-loglevel','error','-y','-framerate','12','-i',str(dest/'%04d.jpg'),'-i',str(dest/'mix.wav'),'-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','144k','-movflags','+faststart',film+'.mp4'],check=True)
