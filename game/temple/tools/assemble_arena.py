"""Original temple kit. Blender units = game metres. +Y recedes into the valley."""
import bpy as b, sys, random, math, json, numpy as np
from pathlib import Path
from math import sin,cos,pi,tau
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
level,folder=args[:2]; out=Path(folder).resolve();out.mkdir(parents=True,exist_ok=True)
q=['block','low','high','ultra','reference'].index(level)
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
names='ARENA_FLOOR ARENA_EMBLEM ARCHITECTURE_LEFT ARCHITECTURE_RIGHT ARCHITECTURE_BACK GUARDIAN_STATUES BRAZIERS BANNERS VEGETATION CLIFFS WATERFALLS DISTANT_BRIDGE COLLISION LIGHTING BAKE_HIGH BAKE_LOW'.split()
groups={}
for key in names:
 c=b.data.collections.new(key);s.collection.children.link(c);groups[key]=c
R=random.Random(137);u=R.uniform
data={}
def use(group,kind='stone'):
 global layer,typ
 layer=group;typ=kind
def add(verts,faces,col,uv=None,smooth=False):
 v,f,c,t,a=data.setdefault((layer,typ),([],[],[],[],[]))
 start=len(v);v.extend(verts)
 for face in faces:
  f.append(tuple(start+i for i in face));c.append(col);a.append(smooth)
  if uv:t.extend(uv[i] for i in face)
  else:
   x,y,z=[Vector(verts[i]) for i in face[:3]]
   normal=(y-x).cross(z-x)
   axes=[0,1,2];axes.remove(max(axes,key=lambda i:abs(normal[i])))
   t.extend(tuple(verts[i][k]*.79+sin(verts[0][0]*31+verts[0][1]*57+k)*.49 for k in axes) for i in face)
def tint(rgb,k):return tuple(min(1,v*k) for v in rgb)
stone=(.42,.335,.215);dark=(.15,.135,.091);light=(.59,.48,.305);moss=(.105,.18,.043);gold=(.74,.395,.098);bronze=(.26,.105,.044);jade=(.04,.164,.115)
def box(x,y,z,w,d,h,col=stone,bevel=.024):
 # Chamfered courses keep the chipped edge in the silhouette.
 r=min(bevel,w*.19,d*.19,h*.26) if q else 0
 if q==1 and h<.13:r=0
 verts=[];f=[]
 for a,k in ([(-h/2,0),(h/2-r,0),(h/2,r*.66)] if r else [(-h/2,0),(h/2,0)]):
  X=w/2-k;Y=d/2-k
  ring=[(-X+r,-Y),(X-r,-Y),(X,-Y+r),(X,Y-r),(X-r,Y),(-X+r,Y),(-X,Y-r),(-X,-Y+r)] if r else [(-X,-Y),(X,-Y),(X,Y),(-X,Y)]
  n=len(ring)
  if verts:
   j=len(verts)-n
   f.extend((j+i,j+(i+1)%n,j+(i+1)%n+n,j+i+n) for i in range(n))
  verts.extend((x+xx,y+yy,z+a) for xx,yy in ring)
 f.append(tuple(range(len(verts)-n,len(verts))))
 add(verts,f,col)
def grid(fn,n,m,col,smooth=True,flip=False):
 v=[];t=[];f=[]
 for j in range(m+1):
  for i in range(n+1):
   v.append(fn(i/n,j/m));t.append((i/n,1-j/m))
   if i<n and j<m:
    k=j*(n+1)+i;a=(k,k+1,k+n+2,k+n+1)
    f.append(a[::-1] if flip else a)
 add(v,f,col,t,smooth)
N=[6,8,14,20,36][q]
def orb(x,y,z,a,d,h,col=stone,tilt=0,detail=1):
 n=max(6,int(N*detail))
 def pt(i,j):
  p=(j-.5)*pi;l=cos(p)*a*cos(tau*i);r=h*sin(p)
  return (x+l*cos(tilt)-r*sin(tilt),y+d*sin(tau*i)*cos(p),z+r*cos(tilt)+l*sin(tilt))
 grid(pt,n,max(4,n//2),col)
def lathe(x,y,z,path,col,n=None):
 n=n or N
 def pt(i,j):
  r,h=path[round(j*(len(path)-1))]
  return x+r*cos(tau*i),y+r*sin(tau*i),z+h
 grid(pt,n,len(path)-1,col,False)
def pipe(points,r,col,n=5):
 pts=list(map(Vector,points));v=[];f=[]
 for i,p in enumerate(pts):
  axis=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
  t=axis.cross(Vector((0,1,0)))
  if t.length<.01:t=axis.cross(Vector((0,0,1)))
  t.normalize();a=axis.cross(t)
  for j in range(n):
   v.append(tuple(p+r*(t*cos(tau*j/n)+a*sin(tau*j/n))))
   k=i*n+j;l=i*n+(j+1)%n
   if i:f.append((k-n,l-n,l,k))
 add(v,f,col,smooth=True)
def hoop(x,y,z,r,w,col,sy=1,face=False):
 n=max(12,2*N)
 if face:pipe([(x+r*cos(tau*i/n),y,z+r*sy*sin(tau*i/n)) for i in range(n+1)],w,col)
 else:pipe([(x+r*cos(tau*i/n),y+sy*r*sin(tau*i/n),z) for i in range(n+1)],w,col)
use('ARENA_FLOOR','ground')
box(0,-6,-.13,36,32,.16,(.068,.09,.047),0)
for j in range(-24,6):
 for i in range(-13,13):
  x=1.28*(i+.5*(j%2));y=.86*j
  if q<=1 and j< -9:
   shade=tint((.34,.32,.25),u(.81,1.14));u(-.002,.001)
   add([(x+a,y+d,-.004) for a,d in [(-.635,-.425),(.635,-.425),(.635,.425),(-.635,.425)]],[(0,1,2,3)],shade)
   continue
  box(x,y,-.061+u(-.002,.001),1.27,.85,.118,tint((.34,.32,.25),u(.81,1.14)),.017 if j>=-9 and abs(x)<10 else 0)
use('ARENA_EMBLEM','metal')
lathe(0,0,0,[(1.31,0),(1.31,.008),(0,.008)],bronze,96)
for r in [.81,.86,1.14,1.26,1.305]:hoop(0,0,.014,r,.012,gold)
for i in range(32):
 a=i*tau/32
 pipe([(r*cos(a+b0),r*sin(a+b0),.017)for r,b0 in [(.9,0),(1.10,.087),(.9,.19)]],.013,gold,4)
def tree(x,y,z,k,face):
 def line(pts,w):pipe([(x+k*a,y if face else y+k*h,z+k*h if face else z)for a,h in pts],w*k,gold)
 line([(0,-.52),(0,.22)],.057)
 for d in [-1,1]:
  line([(0,-.29),(.12*d,-.47),(.39*d,-.51)],.039)
  for i in range(3):
   line([(0,-.17+i*.15),(d*(.34-.085*i),.03+.13*i),(d*(.47-.16*i),.29+.12*i)],.03)
   hoop(x+d*k*(.44-.17*i),y if face else y+k*(.25+.13*i),z+k*(.25+.13*i) if face else z,.152*k,.022*k,gold,1,face)
tree(0,0,.023,1,False)
def arch(x,y,z,r,w,col,blocks):
 for i in range(blocks):
  a=i*pi/blocks+.004;c=(i+1)*pi/blocks-.004
  verts=[(x+t*cos(p),y+v,z+t*sin(p)) for v in [-w*.5,w*.5] for t,p in [(r,a),(r+.19,a),(r+.19,c),(r,c)]]
  add(verts,[(0,1,2,3),(7,6,5,4),(1,0,4,5),(2,1,5,6),(3,2,6,7),(0,3,7,4)],tint(col,u(.78,1.12)))
for side in [-1,1]:
 part='ARCHITECTURE_LEFT' if side<0 else 'ARCHITECTURE_RIGHT'
 use(part)
 for i in range(9):
  x=side*(1.85+1.66*i);y=4.2
  for h,w,d in [(.17,.79,.34),(.39,.68,.1),(.48,.54,.08),(2.47,.54,.1),(2.6,.68,.16),(2.76,.78,.15)]:
   box(x,y,h,w,w,d,light if d<.14 else stone)
  for j in range(5):box(x,y,.71+j*.38,.44,.49,.375,tint(stone,u(.7,1.06)))
  if q>=2:
   for a in [-.15,.15]:box(x+a,y-.256,1.46,.036,.048,1.87,light,.008)
   for j in range(4):
    z=.84+.395*j
    pipe([(x+a,y-.265,z+h)for a,h in [(0,-.15),(.105,0),(0,.15),(-.105,0),(0,-.15)]],.016,light,4)
  arch(x+side*.83,y,2.38,.67,.46,stone,9 if q>1 else 5)
  for h,d,col in [(3.27,.21,stone),(3.43,.11,light),(3.56,.15,dark)]:box(x+side*.83,y,h,1.65,.71,d,col)
  if i%3==1:
   for j in range(8):box(x+side*.85,3.05+j*.25,.068+j*.13,1.42,.29,.135,tint(stone,1-.025*j))
  if i%3==0:
   use('BANNERS','cloth')
   grid(lambda a,t:(x+(a-.5)*.51,3.78+.035*sin(16*a)+.02*sin(t*9),3.49-1.47*t-.14*t**5*(1-abs(2*a-1))),12,16,(.72,.037,.022),True,True)
   use(part)
use('ARCHITECTURE_BACK')
for i in range(-16,17):
 x=i*.99
 box(x,2.97,.071,.98,.38,.14,dark)
 if abs(i)<2 or i%3==0:
  box(x,3,.32,.24,.25,.49,stone)
  box(x,3,.58,.32,.32,.095,light)
  hoop(x,2.866,.365,.071,.014,bronze,1,True)
 box(x,3,.47,.995,.09,.082,bronze,0)
for x in [-9.2,-5.7,-1.69,1.69,5.7,9.2]:
 use('BRAZIERS')
 lathe(x,2.37,0,[(.39,0),(.39,.08),(.30,.12),(.23,.36),(.29,.41),(.2,.48),(.34,.55),(.39,.72),(.405,.765),(0,.76)],dark,max(10,N))
 use('BRAZIERS','metal')
 for z,r in [(.12,.31),(.36,.25),(.71,.39),(.76,.411)]:hoop(x,2.37,z,r,.026,gold)
use('DISTANT_BRIDGE','far')
for i in range(-8,9):
 x=2.2*i;z=1.42+.06*i
 box(x,9,z-1.32,.37,.64,2.72,dark,0)
 arch(x+1.1,9,z,1,.48,stone,9)
 box(x+1.1,9,z+1.19,2.2,.53,.2,stone,0)
use('CLIFFS','far')
for j in range(2):
 for i in range(-32,33):
  x=i*.64;y=7+j*4+u(-.5,.5)
  h=u(.5,1.24)+j*.09+min(3,max(0,(abs(x)-1.75)*.77))
  lathe(x,y,-2,[(.86,0),(.75,h+1.25),(.63,h+1.96),(.43,h+2.1),(0,h+2.12)],tint((.123,.177,.125),u(.55,1.46)),5 if q<=1 else 7)
  orb(x,y,h+.12,.83,.62,.34,tint(moss,u(.6,1.4)),detail=.55)
use('WATERFALLS','water')
for x,y,h,w in [(-1.04,5.94,1.88,.8),(.15,5.83,1.25,.84),(1.03,5.8,2.28,.61),(-4.49,5.2,3.25,.92),(6.1,5.45,3.4,1.14),(-7.8,5.1,3.6,.83),(9,5.2,3.32,1)]:
 use("CLIFFS","far")
 lathe(x,y+.51,-1,[(w,-.1),(.85*w,h+.69),(.71*w,h+1),(0,h+1)],dark,10)
 orb(x,y+.45,h-.044,w*.89,.45,.118,moss)
 use("WATERFALLS","water")
 grid(lambda a,t:(x+w*(a-.5)*(1+.17*t),y+.036*sin(a*37)-.32*t*t,h*(1-t)-.3*t),18,6,(.63,.88,.84),True,True)
# Far canopy layers behind the open bridge spans.
use('CLIFFS','far')
for j in range(2):
 for i in range(-10,11):
  x=2.23*i+j; y=14+j*5
  h=1.22+.46*sin(i*1.72+j)+.25*cos(5*i)+min(1.7,abs(x)*.25)
  lathe(x,y,-2,[(2,0),(1.6,h+1.24),(.89,h+1.78),(.37,h+1.99),(0,h+2)],(.095,.23,.17),7)
use('DISTANT_BRIDGE','sky')
grid(lambda a,t:((a-.5)*90,26,34*t-13),2,8,(.68,.81,.87))
# Paired seated guardians. Inset eyes, broad muzzle, curled ears and tiered crowns.
for side in [-1,1]:
 x=side*2.99;y=2.91
 use('GUARDIAN_STATUES','idol')
 st=(.37,.265,.123);lip=(.59,.437,.24);cut=(.088,.053,.022)
 box(x,y,.145,1.58,1.1,.29,stone)
 box(x,y,.30,1.42,1.04,.098,light)
 orb(x,y,1.02,.52,.45,.69,st,detail=1.36)
 for d in [-1,1]:
  orb(x+d*.48,y-.06,.64,.34,.39,.33,st)
  orb(x+d*.57,y-.4,.51,.245,.31,.16,lip)
  orb(x+d*.50,y-.11,1.15,.22,.28,.41,st,d*.19)
  orb(x+d*.57,y-.34,.89,.181,.21,.33,lip,-d*.13)
  orb(x+d*.58,y-.52,.67,.20,.17,.14,st)
  if q:
   for j in range(4):
    orb(x+d*(.485+j*.067),y-.645,.635,.046,.078,.115,lip,detail=.62)
    orb(x+d*(.45+j*.085),y-.644,.487,.055,.093,.074,st,detail=.55)
  orb(x+d*.463,y-.075,1.956,.186,.126,.22,st)
  hoop(x+d*.479,y-.19,1.96,.122,.043,lip,1.19,True)
  orb(x+d*.477,y-.205,1.96,.084,.03,.105,cut)
  if q>=2:hoop(x+d*.51,y-.16,1.72,.079,.016,gold,1.32,True)
 for j in range(3):
  pipe([(x+.4*cos(t),y-.27-.245*sin(t),1.534-.33*sin(t)-j*.063) for t in [i*pi/12 for i in range(13)]],.026,gold,6)
 hoop(x,y-.47,1.039,.109,.032,gold,1,True)
 orb(x,y-.059,1.96,.466,.39,.498,st,detail=1.6)
 orb(x,y-.351,1.777,.359,.245,.249,lip,detail=1.27)
 orb(x,y-.522,1.876,.167,.102,.105,st)
 for d in [-1,1]:
  orb(x+d*.062,y-.614,1.871,.044,.025,.028,cut)
  orb(x+d*.192,y-.384,2.035,.152,.091,.115,cut,d*.26)
  orb(x+d*.179,y-.47,2.038,.073,.021,.047,gold,d*.21)
  orb(x+d*.183,y-.422,2.138,.235,.093,.065,lip,d*.29)
 pipe([(x+i*.049,y-.595+i*i*.003,1.715-i*i*.002) for i in range(-5,6)],.013,cut)
 for j in range(4):hoop(x,y-.052,2.258+j*.057,.484-j*.036,.039,lip if j%2==0 else st,.91)
 orb(x,y-.05,2.443,.344,.32,.151,st)
 orb(x,y-.489,2.275,.076,.055,.105,gold)
 if q>1:
  for i in range(11):
   t=pi*i/10
   pipe([(x+cos(t)*r,y-.05-sin(t)*r*.9,z) for r,z in [(.42,2.375),(.267,2.53),(.02,2.6)]],.019,lip)
# Seed-independent placement for matching LOD comparisons.
R.seed(88)
for i in range(50):
 x=(-1 if i%2 else 1)*u(1.7,16)
 y=u(3.94,4.56);z=u(3.48,3.83)
 use('VEGETATION','leaf')
 orb(x,y,z,.9,.67,.47,tint(moss,u(.75,1.63)),detail=.52)
 if i%2:
  pipe([(x+.075*sin(j*.63+i),3.7+.05*cos(j),z-j*.18)for j in range(12)],.02,moss,4)
for i in range(148):
 R.seed(330+i)
 x=u(-16,16);y=u(1.68,2.62);z=.025;size=u(.26,.65)
 if i<62:
  y=u(3.96,4.45);z=3.59;size*=1.24
  if abs(x)<1.86:x+=1.95 if x>=0 else -1.95
 elif i<97:
  y=5.1;z=u(.4,2.4);size*=1.9
 elif abs(x)<1.9:continue
 if q==0 or (q==1 and i%3==0):continue
 use('VEGETATION','leaf')
 if y==5.1:pipe([(x+.14,y,0),(x,y,z)],.048,dark,5)
 for j in range([0,5,8,11,14][q]):
  a=tau*j*.618;length=size*u(.56,1.16);height=u(.42,1.31)
  def blade(t,b0):
   width=(b0-.5)*length*.33*(sin(t*pi)**.65+.002)
   return (x+cos(a)*length*t-sin(a)*width,y+sin(a)*length*t+cos(a)*width,z+length*(height*t-.72*t*t)+.18*abs(width))
  grid(blade,[1,3,4,5,8][q],1 if q<3 else 2,tint((.16,.33,.041) if j or i%6 else (.79,.071,.018),u(.52,1.32)),False)
use('COLLISION','guide');box(0,0,-.055,16,6,.11,dark,0)
exec(Path(__file__).with_name('export_arena.py').read_text())
