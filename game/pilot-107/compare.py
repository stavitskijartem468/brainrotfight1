from pathlib import Path
import subprocess as sp, json, csv, hashlib, io, zipfile

dest=Path('comparisons')
dest.mkdir(exist_ok=True)
codes=['12','13','33','62']
def make(group):
 fps=30 if '30' in group else 60
 paths=[Path('runs'+s) for s in ['Orig','Polish']]
 if not all((p/f'{code}-{group}.json').exists() for code in codes for p in paths):return
 if (dest/(group+'.mp4')).exists() or group in ['reverse60','miss60']:return
 print('Encoding',group,flush=True)
 cam='MK' if 'MK' in group else 'FIXED'
 label=f'{cam}   /   {fps} FPS'+('   /   REPEAT' if group.endswith('r') else '')
 fs=[]
 for i,title in enumerate(['Original','Polish']):
  color='white' if not i else '0x8ff5c6'
  crop='crop=320:156:160:128' if cam=='FIXED' else 'crop=360:176:140:100'
  fs.append(f"[{i}:v]split[main{i}][detail{i}];[detail{i}]{crop},scale=640:312:flags=lanczos,setsar=1[zoom{i}];[main{i}]setsar=1,pad=640:408:0:48:0x111a23,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text={title}:fontcolor={color}:fontsize=24:x=16:y=10,drawtext=text='{label}':fontcolor=0xadc2d4:fontsize=16:x=w-tw-16:y=15[full{i}];[full{i}][zoom{i}]vstack[panel{i}]")
 fs.append('[panel0][panel1]hstack,drawbox=639:0:2:720:0x111a23:t=fill,drawbox=0:406:1280:3:0x111a23:t=fill')
 cmd=['ffmpeg','-y','-loglevel','error','-filter_complex_threads','1']
 for p in paths:cmd+=['-threads','1','-f','mjpeg','-framerate',str(fps),'-i','concat:'+'|'.join(str(p/f'{c}-{group}.mjpg')for c in codes)]
 sp.run(cmd+['-filter_complex',';'.join(fs),'-c:v','libx264','-threads','2','-crf','15','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart',str(dest/(group+'.mp4'))],check=True)
def report():
 rows=[];z=zipfile.ZipFile(dest/'traces.zip','w',zipfile.ZIP_DEFLATED)
 for a in sorted(Path('runsOrig').glob('*-*.json')):
  b=Path('runsPolish')/a.name
  assert b.exists(), b
  for p in [a,b]:z.write(p)
  r=json.loads(a.read_text());j=r['journal']
  print(a.stem,a.read_bytes()==b.read_bytes(),flush=True)
  assert a.read_bytes()==b.read_bytes(),a
  rows.append([a.stem,r['attack'],r['target'],len(j),','.join(str(x[0])+'(-'+str(x[3])+')' for x in j if x[3]),r['recovery'],r['idle'],hashlib.sha256(a.read_bytes()).hexdigest()])
 z.close()
 assert len(rows)==28
 with (dest/'checks.csv').open('w',encoding='utf-8-sig')as f:
  w=csv.writer(f);w.writerow(['scenario','attack','target','frames','contact(damage)','first_recovery','idle','both_sha256']);w.writerows(rows)
if __name__=='__main__':
 report()
 for g in ['fixed60','MK60','fixed30','MK30','fixed60r']:make(g)
