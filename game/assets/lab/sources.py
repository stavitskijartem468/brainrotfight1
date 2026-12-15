"""List all releases and optionally fetch a SHA-verified attachment by asset id."""
import json,sys,hashlib,subprocess
from pathlib import Path
root=Path(__file__).resolve().parent
def get(*args):
 return subprocess.check_output(['curl','-fsSL','--retry','2',*args])
def download(i):
 p=Path(str(i['id'])+Path(i['name']).suffix)
 if not p.exists():
  data=get('-H','Accept: application/octet-stream',i['url'])
  assert 'sha256:'+hashlib.sha256(data).hexdigest()==i['digest']
  p.write_bytes(data)
 assert 'sha256:'+hashlib.sha256(p.read_bytes()).hexdigest()==i['digest']
 return p
if __name__=='__main__':
 if len(sys.argv)>1:
  for r in json.loads((root/'sources.json').read_text()):
   for i in r['assets']:
    if str(i['id']) in sys.argv[1:]:print(download(i))
 else:
  rows=[]
  for page in range(1,100):
   batch=json.loads(get('https://api.github.com/repos/stavitskijartem468/brainrotfight1/releases?per_page=100&page='+str(page)))
   for r in batch:
    rows.append(dict(release=r['html_url'],title=r['name'],assets=[{k:i.get(k) for k in ['name','id','url','size','digest','browser_download_url']} for i in r['assets']]))
   if len(batch)<100:break
  (root/'sources.json').write_text(json.dumps(rows,indent=2,ensure_ascii=False))
