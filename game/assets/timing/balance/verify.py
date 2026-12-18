from pathlib import Path
import json,itertools,os,collections
os.chdir(Path(__file__).resolve().parent)
def read(name):return json.loads(Path(name+'.json').read_text())
P,C,D,S,L=map(read,['passports','clashes','responseGrid','cycles','localTiming'])
assert len(P)==len(D)==len(L)==64
assert all(len(p['tests'])==56 and len(p['chains'])==8 for p in P)
assert all(len(t)==14 for t in L)
assert len(C)==10752 and len({tuple(c[:4]) for c in C})==len(C)
assert len({(a,b) for a,b,*_ in C if a%8>=4 and b%8>=4})==448
assert sum(r[-1]!=None for r in C)==168
assert len(S)==2688 and len({tuple(s[:5]) for s in S})==2688
assert all([v[1] for v in s[5]]==[s[2],s[3],s[2],s[3]][:len(s[5])] for s in S)
rows=[json.loads(line) for line in Path('rounds.ndjson').read_text().splitlines()]
pairs=list(itertools.combinations(range(8),2))
for n,block in enumerate(rows):
 assert [(r[0],r[1]) for r in block]==pairs
 assert all(r[2]==n and 0<r[10]<=1800 and r[11] in (0,1,2,None) and (r[11]==None or r[8+(1-r[11])%2]==0) for r in block)
print(len(rows)*28,'rounds',sum(bool(r[-1] and r[-1][-1]) for r in C),'trades')
print('unresolved including failures',sum(r[11] in (2,None) for b in rows for r in b))
print('four moves',collections.Counter(len(s[5]) for s in S))
print('no miss', [i for i,p in enumerate(P) if not p.get('miss') and not any(v[4]==0 for v in D[i])])
I=read('interrupts')
assert len(I)==3584 and len({(i,b,t,c) for i,b,t,_,_,_,c in I})==len(I)
assert len(read('escapes'))==1750
assert len(read('movingFoot'))==28
assert sum(len(t) for t in D)==7694
for r,series in enumerate(rows):
    assert all(v[7]==100000*(8*v[0]+v[1])+(r>>1)+1 for v in series)
    if r%2:
        assert all(x[3:8]==y[3:8] for x,y in zip(series,rows[r-1]))
