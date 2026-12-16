"""Mix the Quake audition against the same match and stems as the lab."""
from pathlib import Path
import tempfile,json,subprocess as sp
from scipy.io.wavfile import read,write
import numpy as np
marks=json.loads(Path('match.json').read_text())
bank_name='D-Quake'
idx=json.loads(Path('registry.json').read_text())['banks'][bank_name]
sr,bank=read('bank/'+bank_name+'.wav')
stop=round(sr*(marks[marks['winner']]+3))
def stem(name):
 data=sp.check_output(['ffmpeg','-loglevel','error','-i',name+'.ogg','-f','f32le','-'])
 return np.frombuffer(data,'<f4').reshape(-1,2)[:stop].copy()
out,music,amb=map(stem,['effects','music','arena'])
previous=0
for k in ['tung','bella','vs','fight','ko',marks['winner']]:
 a,l=idx[k][:2];j=max(round(sr*marks[k]),previous);l=round(l*sr)
 out[j:j+l]+=.52*bank[round(a*sr):round(a*sr)+l,None]/32768
 previous=j+l+960
 for track,ratio in [(music,.63),(amb,.75)]:
  track[j:j+l]*=ratio
  track[j+l:j+l+6000]*=np.linspace(ratio,1,6000)[:,None]
mix=out+.45*music+.30*amb
with tempfile.TemporaryDirectory() as d:
 wav=Path(d)/'voice.wav'
 write(wav,sr,(np.tanh(mix)*30700).astype('<i2'))
 sp.run(['ffmpeg','-loglevel','error','-y','-i','scene.mp4','-i',str(wav),'-t',str(stop/sr),'-c:v','copy','-c:a','aac','-b:a','144k','-movflags','+faststart','quake-D.mp4'],check=True)
