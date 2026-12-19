"""Regression checks against the collected raw traces, including per-slot results."""
from report import load
peers=load('peers')
assert sum(r['comparisons'] for r in peers.values())==4200
assert all(not r['failed'] for r in peers.values())
assert all(r[-1] for r in load('sharkControl'))
playback=load('playback')
assert len(playback)==168
assert all(r[4] and r[5]>=8 and r[6][:3]==[80,0,0] for r in playback)
for runs in load('evade').values():
 assert len(runs)==64
 for gap,slot,side,ticks,hits in runs:
  if ticks==2:assert [i for i,h in enumerate(hits) if h==0]==[4,5]
for k,slot,gap,events,path in load('resetChecks'):
 expected=['1',''] if k==6 else ['','1','1']
 assert [e[1] for e in events]==(expected if gap<1 else [])
 assert path=='1' and not any(e[2] for e in events)
for j,runs in load('new').items():
 for k,side,slot,pilot,gap,defense,wall,hits,*_ in runs:
  assert len(hits)<=(5 if wall and k==6 else {5:2,6:2,7:3}[k])
  if wall:continue
  if gap==3.5 and defense=='idle':assert not hits
  if k==6 and gap<=1 and defense not in ('counter',):assert hits
  if gap<=.4 and defense=='idle':
   assert [h[1] for h in hits]=={5:[3,3],6:[8,12],7:[3,3,3]}[k]
  if k==5 and gap<=.4:
   if defense=='down':assert hits==[[15,3]]
   if defense=='lateDown':assert hits==[[8,3],[15,3]]
for j,fps,k,side,events in load('newLocal'):
 assert [e[2] for e in events if e[0]=='Contact']=={5:[3,3],6:[8,12],7:[3,3,3]}[k]
for share,j,events in load('splits'):
 assert [h[1] for h in events]==[20*share,20-20*share,3,3,3]
assert load('gesture')[0]==[6,7]
assert all(len(e)==10 for _,_,_,d,_,e,_ in load('cycles') if d=='idle')
print('Trippi trace checks passed')
