"""Reconstruct synchronized stems from the captured game's dispatch log."""
import json,subprocess as sp,numpy as np
from pathlib import Path
from scipy.io.wavfile import read,write
d=Path('/tmp/calls')
audio=Path('../assets/audio')
n,result,events=json.loads((d/'log.json').read_text())
sr=24000
roster=json.loads((audio/'roster.json').read_text())
pcm={k:read(audio/(k+'.wav'))[1]/32768 for k in ('identity','roster','bank')}
# Replace the loading screen with a hold on VS for the existing 0.9 second transition.
hold=11
fight=(54+hold)/12
end=(n+hold)/12
ko=next(e['n'] for e in events if e['key']=='ko')/24+hold/12
out=np.zeros(((n+hold+72)*2000,2))
win=end if result['win'] else end+3
marks=dict(intro=0,tung=.09,bella=2.06,vs=4,fight=fight,ko=ko,result=end,win=end,lose=end+3,finish=end+6,winner='win' if result['win'] else 'lose')
Path('match.json').write_text(json.dumps(marks,indent=2))
for e in events:
 if e['channel']=='announcer':continue
 k=e['key'];src=pcm['identity' if k.startswith('@') else 'roster' if k in roster else 'bank']
 a=round(e['offset']*sr);l=round(e['length']*sr)
 y=np.interp(np.arange(0,l,e['speed']),np.arange(l),src[a:a+l])
 pos=round(e['n']*sr/24)+hold*2000
 pan=e['pan']
 out[pos:pos+len(y)]+=y[:,None]*np.sqrt([(1-pan)/2,(1+pan)/2])*e['level']*(.75 if e['channel']=='voice' else 1)
table=json.load(open(audio/'bank.json'))
for t,k in [(0,'air'),(2,'air'),(4,'vs')]:
 a,l=table[k][0];j=round(t*sr)
 out[j:j+round(l*sr)]+=.13*pcm['bank'][round(a*sr):round(a*sr)+round(l*sr),None]
def encode(name,x):
 sp.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-c:a','libvorbis','-q:a','5',name+'.ogg'],input=x.astype('<f4').tobytes(),check=True)
encode('effects',out)
music=np.zeros_like(out);amb=np.zeros_like(out)
start=round(fight*sr);stop=round(end*sr)
for k,v in zip(['pulse','drums','forest','falls','fire'],[.33,.33,.36,.16,.23]):
 a=np.frombuffer(sp.check_output(['ffmpeg','-loglevel','error','-i',str(audio/(k+'.ogg')),'-ac','1','-ar',str(sr),'-f','f32le','-']),'<f4')
 stem=music if k in ('pulse','drums') else amb
 stem[start:stop]+=np.resize(a,stop-start)[:,None]*v
for stem in [music,amb]:
 stem[start:start+1800]*=np.linspace(0,1,1800)[:,None]
 stem[stop-3500:stop]*=np.linspace(1,0,3500)[:,None]
for k in ['win','lose']:
 j=round(marks[k]*sr);a,l=table[k][0];l=min(3*sr,round(l*sr))
 music[j:j+l]+=.28*pcm['bank'][round(a*sr):round(a*sr)+l,None]
encode('music',music);encode('arena',amb)
frames=d/'frames';frames.mkdir(exist_ok=True)
for j,num in enumerate([*range(54),*([53]*hold),*range(54,n+72)]):
 f=frames/f'{j:04}.jpg'
 if not f.exists():f.symlink_to(d/f'{num:04}.jpg')
sp.run(['ffmpeg','-loglevel','error','-y','-framerate','12','-i',str(frames/'%04d.jpg'),'-vcodec','libx264','-pix_fmt','yuv420p','-crf','19','-movflags','+faststart','scene.mp4'],check=True)
bank=read('bank/D-Arcade.wav')[1]/32768
idx=json.load(open('registry.json'))['banks']['D-Arcade']
previous=0
for k in ['tung','bella','vs','fight','ko',marks['winner']]:
 a,l=idx[k][:2];j=max(round(sr*marks[k]),previous);l=round(l*sr)
 out[j:j+l]+=.52*bank[round(a*sr):round(a*sr)+l,None]
 previous=j+l+960
 for stem,ratio in [(music,.63),(amb,.75)]:
  stem[j:j+l]*=ratio
  stem[j+l:j+l+6000]*=np.linspace(ratio,1,6000)[:,None]
mix=out+.45*music+.30*amb
if not result['win']:mix[stop:stop+72000]=mix[stop+72000:stop+144000]
write(d/'mix.wav',sr,(np.tanh(mix)*30700).astype('<i2'))
sp.run(['ffmpeg','-loglevel','error','-y','-i','scene.mp4','-i',str(d/'mix.wav'),'-t',str(win+3),'-c:v','copy','-c:a','aac','-b:a','144k','-movflags','+faststart','pilot-D.mp4'],check=True)
