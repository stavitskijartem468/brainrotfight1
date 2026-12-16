"""Run from soundscape with NumPy, SciPy and ffmpeg."""
import subprocess as sp
from pathlib import Path
from urllib.request import urlretrieve
import numpy as np
from scipy.signal import butter,sosfilt
sr=24000
rng=np.random.default_rng(451)
dest=Path('../assets/audio/jungle')
dest.mkdir(exist_ok=True)
def recording(name):
    path=Path('/tmp')/(name+'.ogg')
    if not path.exists():
        urlretrieve('https://raw.githubusercontent.com/rafaelmardojai/blanket/master/data/resources/sounds/'+name+'.ogg',path)
    return np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',str(path),'-ac','1','-ar',str(sr),'-f','f32le','-']),'<f4')
def band(x,lo,hi):
    return sosfilt(butter(3,[lo,hi],fs=sr,btype='bandpass',output='sos'),x)
def save(key,x,loop=True):
    if loop:
        n=sr
        ramp=np.linspace(0,np.pi/2,n)
        x=np.r_[x[n:-n],x[-n:]*np.cos(ramp)+x[:n]*np.sin(ramp)]
    else:
        x=x*np.sin(np.linspace(0,np.pi,len(x)))**1.25
    x=.78*np.tanh(x*.17/np.std(x))
    sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-i','-','-c:a','libvorbis','-q:a','5',str(dest/(key+'.ogg'))],input=x.astype('<f4').tobytes(),check=True)
water=recording('stream')
save('flow',band(water[:13*sr],90,1200))
save('impact',band(water[16*sr:27*sr],65,490))
save('spray',band(water[28*sr:37*sr],1450,5600))
save('distance',band(water[39*sr:53*sr],65,760))
save('insects',band(recording('summer-night')[:14*sr],900,6300))
save('wind',band(recording('wind')[:16*sr],65,1700))
fire=recording('fireplace')
save('flame',band(fire[:10*sr],100,7300))
save('ember',band(fire[sr:2*sr],1100,8000),False)
birds=recording('birds')
for i in range(3):
    segment=band(birds[i*12*sr:(i+1)*12*sr],1200,6900)
    peak=np.argmax(abs(segment))
    start=max(0,min(peak-sr,len(segment)-2*sr))
    save('bird'+str(i),segment[start:start+2*sr],False)
for key,duration in [('leaves',8),('branch',1.8)]:
    t=np.arange(int(sr*duration))/sr
    x=band(rng.standard_normal(len(t)),680,5700)
    x*=.5+.23*np.sin(4*t)+.21*np.cos(8*t)+.09*np.sin(53*t)
    if key=='branch':
        x+=np.sin(2*np.pi*(388*t-64*t*t))*.18*np.sin(19*t)**4
    save(key,x,key=='leaves')
t=np.arange(sr*3)/sr
save('call',np.sin(2*np.pi*(365*t+21*np.sin(4*t)))*np.sin(3*t)**4,False)
