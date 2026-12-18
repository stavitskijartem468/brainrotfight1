"""Publish paired counts, separating incomplete rounds and invalid placements."""
from pathlib import Path
import json,os,collections,csv
os.chdir(Path(__file__).resolve().parent)
all_rows=[v for line in Path('rounds.ndjson').read_text().splitlines() for v in json.loads(line)]
groups=collections.defaultdict(list)
invalid=[]
for row in all_rows:
    a,b,r,sa,sb,g,side,seed,h0,h1,ticks,winner,*error=row
    if error:invalid.append(row)
    groups[a,b].append(None if winner not in (0,1) else winner^(r%2))
with open('matchups.csv','w',newline='') as f:
    w=csv.writer(f,lineterminator='\n')
    w.writerow(['A','B','rounds','winsA','winsB','excluded','winPctA','screen'])
    for (a,b),rows in sorted(groups.items()):
        u=rows.count(0);v=rows.count(1)
        p=100*u/(u+v) if u+v else None
        screen='insufficient'
        if u+v>=950:
            d=abs(p-50)
            screen='48–52' if d<=2 else '45–55' if d<=5 else '40–60' if d<=10 else '35–65' if d<=15 else 'outside 35–65'
        w.writerow([a+1,b+1,len(rows),u,v,rows.count(None),round(p,2) if p!=None else '',screen])
Path('invalid.json').write_text(json.dumps(invalid,indent=1))
print('rounds',len(all_rows),'errors',len(invalid))
