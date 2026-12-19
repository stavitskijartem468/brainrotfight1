"""Generate compact dashboard data. Keep invalid placements separate from losses."""
from pathlib import Path
import json,statistics,os
os.chdir(Path(__file__).resolve().parent)
def load(name):return json.loads(Path(name+'.json').read_text())
def rounds(name):
 rows=[]
 for line in Path(name+'.ndjson').read_text().splitlines():
  for a,b,n,sa,sb,g,d,seed,h0,h1,t,w,*exc in json.loads(line):
   slot=(n%2)^int(a!=6)
   rows.append((a if b==6 else b,slot,w==slot,100-[h1,h0][slot],w,exc,n,seed))
 return rows
def stats(rows):
 valid=[r for r in rows if not r[5] and r[4] in (0,1)]
 return dict(n=len(rows),errors=sum(bool(r[5]) for r in rows),timeouts=sum(not r[5] and r[4]==None for r in rows),
  wins=sum(r[2] for r in valid),rate=round(100*sum(r[2] for r in valid)/len(valid),2),
  damage=round(statistics.mean(r[3] for r in valid),2))
def tournament(name):
 r=rounds(name)
 assert len(r)==7000 and len({(i[0],i[6]) for i in r})==7000
 return [stats(r)]+[stats([x for x in r if x[0]==j]) for j in [0,1,2,3,4,5,7]]+[stats([x for x in r if x[1]==s]) for s in [0,1]]
def attacks(tag):
 cases=load(tag)
 out=[]
 for k in (5,6,7):
  items=[v for rows in cases.values() for v in rows if v[0]==k and v[6]==0 and v[3]==0 and v[4]<3]
  fights=[v for v in items if v[5]=='counter']
  normal=[v for v in items if v[5]=='idle' and v[4]==0]
  seq=[v[7] for rows in cases.values() for v in rows if v[0]==k and v[6] and not v[3]]
  out.append(dict(first=sorted({v[7][0][0] for v in normal if v[7]}),
   damage=round(statistics.mean(sum(h[1] for h in v[7]) for v in items),2),
   miss=sum(not v[7] for v in items),total=len(items),counter=len(fights),
   denied=sum(not v[7] and v[9]<100 for v in fights),trade=sum(bool(v[7]) and v[9]<100 for v in fights),
   walls=sum(len(v)==(5 if k==6 else 3 if k==7 else 2) for v in seq),tests=len(seq)))
 return out
if __name__=='__main__':
 assert [(r[0],r[6:]) for r in rounds('before')]==[(r[0],r[6:]) for r in rounds('after')]
 data={name:tournament(name) for name in ['before','after']}
 data.update({tag:attacks(tag) for tag in ['old','new']})
 data['peers']={key:sum(len(v[key]) if key=='failed' else v[key] for v in load('peers').values()) for key in ['comparisons','trades','failed']}
 print(data)
 Path('summary.json').write_text(json.dumps(data,indent=2))
