"""Alternate the silent source mix and pilot audio with exactly matching frames."""
import subprocess as sp
args=[]
for i in [0,1,2,3]:
 for j,caption in enumerate(['ORIGINAL','UPGRADE']):
  a=i*2.25;b=a+2.25;k=i*2+j
  args.extend([f"[0:v]trim=start={a}:end={b},setpts=PTS-STARTPTS,drawbox=x=0:y=350:w=166:h=50:color=black@0.8:t=fill,drawtext=text={caption}:x=20:y=364:fontsize=20:fontcolor={'yellow' if j else 'white'}[v{k}]",f"[0:a]atrim=start={a}:end={b},asetpts=PTS-STARTPTS,volume={j},afade=t=out:st=2.15:d=0.1[a{k}]"])
args.append(''.join(f'[v{i}][a{i}]' for i in range(8))+'concat=n=8:v=1:a=1[v][a]')
sp.run(['ffmpeg','-loglevel','error','-y','-i','pilot.mp4','-filter_complex',';'.join(args),'-map','[v]','-map','[a]','-c:v','libx264','-preset','veryfast','-threads','2','-crf','20','-c:a','aac','-movflags','+faststart','comparison.mp4'],check=True)
