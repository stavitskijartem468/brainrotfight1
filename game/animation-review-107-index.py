from pathlib import Path
import zipfile,json,csv,collections,sys
root=Path('brainrot-fight/game/animation-review-107')
rows=[]
for path in sorted(root.glob('0*.zip')):
 try:
  with zipfile.ZipFile(path) as z:
   for item in z.namelist():
    if '/' not in item or not item.endswith('.json'):continue
    r=json.loads(z.read(item))
    hits=[f'{p[1]} (+{p[3]})' for p in r['journal'] if p[3]>0]
    rows.append([path.name,item[:-5]+'.mp4',r['attack'],r['target'],'HIT' if hits else 'MISS','; '.join(hits),r['recovery'],r['idle'],len(r['journal'])])
 except zipfile.BadZipFile:continue
with (root/'index.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow(['Archive','Video','Attack','Target','Outcome','Damage ms (HP)','Recovery frame','Idle frame','Total frames']);w.writerows(rows)
groups=collections.defaultdict(set)
for row in rows:
 groups[(row[0][:2],row[1].split('/')[0],'fixed' if 'fixed' in row[1] else 'MK')].add(row[4])
print('videos',len(rows),'groups',len(groups),'missing',[(k,v) for k,v in groups.items() if len(v)<2])
if '--pack' in sys.argv:
 if len(groups)!=128:
  raise SystemExit('Expected 64 attacks in two camera modes')
 archive=root.parent/'BrainrotArena-107-animation-review.zip'
 with zipfile.ZipFile(archive,'w',zipfile.ZIP_STORED,allowZip64=True) as output:
  for path in sorted(root.iterdir()):
   if path.suffix=='.zip':
    with zipfile.ZipFile(path) as part:
     if part.testzip():raise ValueError(path)
   elif path.name not in {'README.md','index.csv','models.json'}:continue
   output.write(path,path.name)
  output.write(root.parent/'animation-review-107.py','capture.py')
 print(archive,archive.stat().st_size)
