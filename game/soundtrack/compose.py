"""Rebuild the four pilot scores with Python, SciPy, NumPy and FFmpeg."""
from pathlib import Path
import numpy as np, subprocess as sp,json
from scipy.signal import butter,sosfilt
from functools import lru_cache
R=48000
sin=np.sin
tau=np.pi*2
rng=np.random.default_rng(739)
layers=['drums','bass','melody','air','extra','tension']
out=Path('../assets/music')
catalog={}
@lru_cache(None)
def instrument(k,n,length,color):
    f=440*2**((n-69)/12)
    t=np.arange(round(R*length))/R
    p=tau*t*f
    env=lambda rate:np.exp(-rate*t)
    noise=rng.normal(size=len(t))
    def hiss(h):return sosfilt(butter(2,h,fs=R,btype='high',output='sos'),noise)
    if k=='kick':
        a=sin(p+25*(1-env(32))+4*(1-env(370)))*env(9)+.25*noise*env(350)
        a=np.tanh(a*1.65)
    elif k=='skin':
        a=(sin(p+4*(1-env(23)))+.46*sin(1.51*p)*env(8)+.22*sin(2.07*p))*env(10)+.33*noise*env(75)
    elif k=='snare':
        a=.48*hiss(1000)*env(15)+sin(p+2*(1-env(32)))*env(23)+.2*hiss(2300)*np.exp(-abs(t-.021)*85)
    elif k=='hat':a=hiss(6800)*env(n)
    elif k=='bass':
        a=np.tanh(1.35*sin(p+.33*sin(2*p)*env(13))+.44*sin(2*p)+.24*sin(3*p)+.14*sin(5*p)*env(9))
        a*=np.minimum(1,t*185)*(.71+.29*env(11))
    elif k=='pad':
        a=sum(sin(p*h*(1+det)+.24*sin(3*t+h))/h**1.25 for h in range(1,7) for det in [-.003,.003])
        a*=np.minimum(1,t*3)*np.minimum(1,(length-t)*2.5)*(.78+.18*sin(5*t))
    elif k=='rise':a=hiss(1900)*(t/length)**2
    else:
        if color==0:a=sum(sin(p*h+.5*env(13))/h for h in range(1,9))*env(3)
        if color==1:a=sum(sin(p*h*d)/h for h in [1,2,3,5,7] for d in [.996,1.004])*.6*env(4)
        if color==2:a=(sin(p)+.52*sin(3.96*p)*env(16)+.28*sin(7.23*p)*env(25))*env(6)+.06*noise*env(90)
        if color==3:a=(sin(p+2.6*sin(2*p)*env(19))+.41*sin(1.5*p+.8*sin(p)))*env(5)
    return (a*np.minimum(1,t*1300)*np.minimum(1,(length-t)*45)).astype('f')
def write(file,x,codec):
    sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-',*codec,str(file)],input=x.astype('<f').tobytes(),check=True)
scores=[
('Dark Combat',128,28,26,[0,0,-2,1,0,3,-2,-5],[0,6,10,14],[0,3,7,6,0,-2,3,1]),
('Arcade Rush',150,32,28,[0,-4,3,-2,0,-4,-2,3],[0,3,4,7,10,12,14],[0,7,12,10,7,3,5,7]),
('Tribal Power',138,28,26,[0,0,5,3,0,-2,0,5],[0,3,6,8,11,14],[0,7,3,0,10,7,5,3]),
('Brainrot Fusion',144,32,29,[0,-2,0,3,-5,-4,-2,0],[0,2,5,8,9,13],[0,12,7,3,6,7,0,10])]
for c,(name,bpm,bars,root,roots,grid,hook) in enumerate(scores):
    key='ABCD'[c]
    beat=60/bpm
    N=round(R*beat*bars*4)
    stems=np.zeros((6,N,2),'f')
    def put(layer,j,k,n,v,d=.4,pan=0,col=c):
        a=instrument(k,n,d,col)
        pos=round((bar*16+j)*R*beat/4)%N
        v*=rng.uniform(.93,1.06)
        for ch,side in enumerate([-1,1]):
            b=a*(v*np.sqrt(1+pan*side))
            m=min(N-pos,len(a))
            stems[layer,pos:pos+m,ch]+=b[:m]
            stems[layer,:len(a)-m,ch]+=b[m:]
    for bar in range(bars):
        r=root+roots[bar%8]
        turn=bar%4==3
        drop=bar in (12,13,bars-2)
        swing=lambda j:j+(.15 if c in [2,3] and j%2 else 0)
        kicks=[[0,3,7,10],[0,4,8,12],[0,6,8,11],[0,3,6,10,12]][c]
        if drop:kicks=[0]
        if turn:kicks=kicks+[15]
        for j in kicks:put(0,j,'kick',31,.77 if j%4==0 else .56)
        for j in ([8] if c==0 else [4,12]):
            if not drop:put(0,j,'snare',53+c,.47,.32)
        for j in range(0,16,2):
            if not drop:put(0,swing(j),'hat',23 if j==14 else 68,.105 if j%4 else .06,.22,(-1)**(j//2)*.34)
            put(4,j+1,'hat',85,.064,.11,.44)
            if j%4==2:put(5,j,'lead',r+36+[0,1,7,12][j//4],.13,.16,-.32,1)
        for j in ([0,3,6,10,12,15] if c==2 else [3,7,10,14]):
            put(0 if c==2 else 4,swing(j),'skin',38+[0,7,12,5][j%4],.32,.44,(j-7)*.055)
        if turn:
            for j in [12,13,14,14.5,15,15.5]:put(0,j,'skin',47-int((j-12)*3),.15+.04*(j-12),.3,(j-14)*.23)
            put(3,8,'rise',1,.066,beat*2)
        bass=[[0,3,6,8,10,13],[2,5,6,10,13,14],[0,3,6,9,11,14],[0,2,5,7,10,13,15]][c]
        for i,j in enumerate(bass+[16]):
            if j==16 or (drop and i):break
            put(1,swing(j),'bass',r+(12 if i==3 else 7 if turn and j>=13 else 0),.48,min(.43,(bass+[16])[i+1]*beat/4-j*beat/4))
        for i,n in enumerate([12,19,27]):
            put(3,0,'pad',r+n,.095,beat*4+.35,(i-1)*.52)
        for j in [0,6,12]:put(5,j,'pad',r+24,.18,.58,.23)
        if bar%8 in (2,6) or drop:
            for j,n in zip([0,5,10],[7,3,0]):put(2,j,'lead',r+24+n,.36,.78,-.24,2 if c!=2 else 3)
        else:
            for i,j in enumerate(grid):
                if turn and j>=12:break
                n=r+24+hook[(i+4*(bar%2))%8]+(12 if bar>=16 and bar%4==1 else 0)
                put(2,swing(j),'lead',n,.39 if i%2==0 else .29,.55 if c!=1 else .27,.13*sin(i))
                if bar>=16 and i%2==0:put(2,swing(j),'lead',n+12,.095,.34,.45,2)
    for i,delay in enumerate([.19,.375,.75,1.125,1.5]):
        stems[2]+=np.roll(stems[2, :, ::-1],round(R*beat*delay),axis=0)*(.15/(1+i))
    stems*=.8/np.max(abs(stems.sum(0)))
    catalog[key]=dict(name=name,bpm=bpm,bars=bars,frames=N)
    for layer,x in zip(layers,stems):
        write(out/(key+'-'+layer+'.ogg'),x,['-c:a','libvorbis','-q:a','5'])
    mix=stems.sum(0)
    write('/tmp/'+key+'.wav',mix,['-c:a','pcm_s24le'])
    write(key+'.m4a',mix,['-c:a','aac','-b:a','192k'])
    print(key,N,np.std(mix),flush=True)
(out/'scores.json').write_text(json.dumps(catalog,indent=2))
