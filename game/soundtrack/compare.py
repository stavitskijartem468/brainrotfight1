"""Re-score the same captured match four times. Run after soundscape/demo.py."""
import json,subprocess as sp
from pathlib import Path
import numpy as np
from scipy.io.wavfile import read,write
sr=24000
def decode(path):
 return np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',str(path),'-ar','24000','-ac','2','-f','f32le','-']),'<f4').reshape(-1,2)
audio=Path('../assets/audio')
cues=json.loads((audio/'announcer.json').read_text())['cues']
rate,voice=read(audio/'announcer.wav')
assert sr==rate
n=sr*18
fx=decode('../announcer/effects.ogg')[130000:130000+n].copy()
amb=np.fromfile('/tmp/H.raw','<i2').reshape(-1,2)/32768
a,l=cues['fight'][:2]
j=int(l*sr)
fx[:j]+=.78*.90*voice[int(a*sr):int(a*sr)+j,None]/32768
fx+=.30*amb
t=np.arange(n)/sr
for k,score in json.loads(Path('../assets/music/scores.json').read_text()).items():
 tracks=[decode(f'../assets/music/{k}-{layer}.ogg') for layer in ['drums','bass','melody','air','extra','tension']]
 full=sum(tracks)
 print(k,len(full),abs(full).max(),abs(full[0]-full[-1]).max(),np.percentile(abs(np.diff(full,axis=0)),99))
 beat=60/score['bpm']
 ramp=lambda when:1-np.exp(-np.maximum(0,t-beat*np.ceil(when/beat))/.12)
 music=sum(x[:n] for x in tracks[:4])+tracks[4][:n]*ramp(7)[:,None]+tracks[5][:n]*ramp(13)[:,None]
 mix=(fx+music*.45*(1-.37*np.exp(-np.maximum(0,t-l)/.095))[:,None])*np.clip((18-t)*3,0,1)[:,None]
 write('/tmp/score.wav',sr,(np.tanh(mix)*31000).astype('<i2'))
 sp.run(['ffmpeg','-v','error','-y','-i','../soundscape/H.mp4','-i','/tmp/score.wav','-map','0:v','-map','1:a','-vf',f"drawtext=text='{k}   /   {score['name']}    {score['bpm']} BPM':fontsize=15:fontcolor=white:x=16:y=h-31:box=1:boxcolor=black@0.8:boxborderw=6",'-threads','3','-c:v','libx264','-crf','21','-c:a','aac','-b:a','160k','/tmp/'+k+'.mp4'],check=True)
Path('/tmp/parts').write_text(''.join(f"file '{k}.mp4'\n" for k in 'ABCD'))
sp.run('ffmpeg -v error -y -f concat -safe 0 -i /tmp/parts -c copy -movflags +faststart comparison.mp4'.split(),check=True)
