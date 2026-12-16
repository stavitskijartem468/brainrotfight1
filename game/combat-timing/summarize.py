from pathlib import Path
import csv,json
from collections import Counter
root=Path(__file__).parent
def read(name):
    return [json.loads(l) for l in (root/(name+'.jsonl')).read_text().splitlines()]
def write(name,rows):
    with (root/(name+'.csv')).open('w',encoding='utf-8-sig',newline='') as f:
        out=csv.DictWriter(f,lineterminator="\n",fieldnames=rows[0]);out.writeheader();out.writerows(rows)
def frames(row,event):
    return ' '.join(str(e['frame']) for e in row['log'] if e['type']==event)
def pair(name):
    items=read(name)
    return zip(items[::2],items[1::2])
names=['Капибара','Крокодил','Сахур','Акула','Балерина','Слон','Триппи','Патапим']
changed={(0,6),(4,4),(4,5),(4,7),(6,5),(7,6)}
summary=[]
for a,b in pair('player'):
    i,k=a['i'],a['k']
    row=dict(fps=a['fps'],fighter=names[i],slot=k,move=a['name'],target=names[a['j']],gap=a['gap'])
    for p,r in [('before',a),('after',b)]:
        row[p+'_contacts']=' '.join(str(h[0]) for h in r['hits'])
        row[p+'_damage']=' '.join(str(h[1]) for h in r['hits'])
        row[p+'_reaction']=' '.join(h[2] or '-' for h in r['hits'])
        row[p+'_free']=r['free']
        row[p+'_DPS']=round(sum(h[1] for h in r['hits'])*r['fps']/r['free'],4) if r['free'] else ''
    if (i,k) not in changed:
        factor=.8 if i in (2,3) else 1
        assert [(h[0],round(h[1]*factor,2),h[2]) for h in a['hits']]==[(h[0],h[1],h[2]) for h in b['hits']],row
        assert a['free']==b['free'],row
    row['result']='нет контакта' if not b['hits'] else 'тайминг / реакция' if (i,k) in changed else '×0.8' if i in (2,3) else 'без изменений'
    summary.append(row)
assert len(summary)==128
write('attacks',summary)
maps=[]
for r in read('windows'):
    assert 'map' in r and '?' not in r['map'],r
    offsets=[i+r['first'] for i,c in enumerate(r['map']) if c=='o']
    maps.append(dict(fps=r['fps'],target=names[r['j']],move={4:'Гран-жете',6:'Комета',7:'Обороты'}[r['k']],gap=r['gap'],interval=r['interval'],
                     first_frame=r['first'],map=r['map'],escape_frames=' '.join(map(str,offsets)),width_ms=round(len(offsets)*1000/r['fps'],2)))
assert len(maps)==128
write('escape',maps)
out=[]
for a,b in pair('chains'):
    i=a['i']
    row=dict(fps=a['fps'],fighter=names[i],first=a['k'],second=a['chain'])
    for label,r in [('before',a),('after',b)]:
        for key in ['Startup','Contact','Attacker Free','Defender Free']:
            row[label+'_'+key]=frames(r,key)
        row[label+'_damage']=round(100-r['hp'],2)
    if i in (2,3):
        assert abs(row['before_damage']*.8-row['after_damage'])<.001,row
        assert row['before_Contact']==row['after_Contact'],row
    out.append(row)
assert len(out)==256
write('pairs',out)
print(Counter(r['result'] for r in summary))
print(Counter((r['fps'],r['move'],r['width_ms']) for r in maps))
print('missing second cast',sum(len(r['after_Startup'].split())<2 for r in out))
