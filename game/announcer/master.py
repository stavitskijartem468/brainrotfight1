"""Offline 24 kHz mono mastering. Keep raw model output unchanged."""
import numpy as np,json,subprocess as sp,pyloudnorm as pyln
from scipy import signal as sig
from scipy.io.wavfile import read,write
from pathlib import Path
sr=24000
meter=pyln.Meter(sr,block_size=.30)
def filt(x,band):
 return sig.sosfilt(sig.butter(2,band,btype='bandpass',fs=sr,output='sos'),x)
def trim(y):
 ix=np.flatnonzero(abs(y)>.0025)
 x=y[max(0,ix[0]-400):ix[-1]+800].astype(float)
 x[:100]*=np.linspace(0,1,100);x[-340:]*=np.linspace(1,0,340)
 return x
def envelope(y):
 return np.sqrt(np.maximum(0,sig.fftconvolve(y*y,np.ones(360)/360,'same')))
def quake(x,letter,key):
 # Lower the vocal tract with resampling, restore cadence independently.
 ratio=dict(A=.77,B=.88,C=.866,D=.765)[letter]*(.96 if key=='ko' else 1)
 if letter=='B' and key=='fight':ratio=.90
 tempo=(.96 if key=='ko' else 1)/ratio
 raw=sp.check_output(['ffmpeg','-loglevel','error','-f','f32le','-ar',str(sr),'-ac','1','-i','-',
  '-af',f'asetrate={round(sr*ratio)},aresample={sr},atempo={tempo}','-f','f32le','-'],
  input=np.pad(x,(0,2600)).astype('<f4').tobytes())
 y=trim(np.frombuffer(raw,'<f4'))
 y=sig.sosfilt(sig.butter(2,61,fs=sr,btype='high',output='sos'),y)
 y=y/(.045+envelope(y))**.68
 # Parallel grit, clean consonants, slightly detuned shadow.
 grit=np.tanh(4*filt(y,[105,1700]))
 dry=np.tanh(1.68*y+.34*grit+.78*filt(y,[1650,4750]))
 t=np.arange(len(y))/sr
 shadow=np.interp((t-.019)*.978,t,dry,left=0)
 dry+=(.13 if letter in "BC" else .235)*shadow
 # Sparse steel reflections feeding a short, dark diffuse tail.
 n=int(sr*(.185 if key=='fight' else .325))
 ir=filt(np.random.default_rng(954).normal(size=n),[205,3950])
 ir*=np.exp(-np.linspace(0,5,n));ir[:600]=0
 ir*=.31/np.linalg.norm(ir)
 for ms,v in [(29,.195),(43,-.143),(71,.116),(107,.067)]:
  ir[round(sr*ms/1000)]+=v
 if letter in "BC":ir*=.67
 ir[0]=1
 return sig.fftconvolve(dry,ir)

def master(x,mode,letter,k):
 if mode=="Quake":return quake(x,letter,k)
 if mode=='Original':return x
 # Pitch contour and short emphasis on the stressed syllable.
 u=np.linspace(0,1,len(x))
 pitch=dict(A=.865,B=.985,C=.944,D=.9)[letter]
 pitch*=dict(ko=.935,lose=.966,win=1.025).get(k,1)
 contour=dict(A=.04-.08*u,B=.048*np.sin(5*u),C=.035*np.sin(4*u),D=.069*np.sin(7*u)-.04*u)[letter]
 idx=np.cumsum(pitch+contour)
 x=np.interp(np.arange(0,len(x),idx[-1]/len(idx)),idx,x)
 x=sig.sosfilt(sig.butter(2,68,fs=sr,btype='high',output='sos'),x)
 high=filt(x,[5500,10200])
 x=x-.48*high*np.minimum(1,envelope(high)/.042)
 x+=filt(x,[1450,3800])*.29+filt(x,[105,295])*dict(A=.14,B=.32,C=.22,D=.27)[letter]
 x=x/(1+envelope(x)*12)**.58
 if mode=='Studio':return x
 low=filt(x,[85,240])
 sub=np.interp(np.arange(len(x))*.5,np.arange(len(x)),low)
 x=np.tanh(3.1*x+.49*sub*envelope(x)*8)
 if k in ['fight','ko']:
  t=np.maximum(0,np.arange(len(x))/sr-(.09 if k=='fight' else .04))
  if letter=='B' and k=='fight':
   x[:2600]+=filt(x,[3300,9100])[:2600]*.85
   t=np.maximum(0,np.arange(len(x))/sr-.16)
  x+=.19*np.sin(6.283*(78*t+.92*(1-np.exp(-58*t))))*np.exp(-22*t)
 arena=mode=='Arena'
 length=int(sr*(.15 if k=='fight' else .32 if arena else .16))
 ir=filt(np.random.default_rng(42).standard_normal(length),[210,6400])*np.exp(-np.linspace(0,5,length))
 ir[:420]=0
 ir/=np.linalg.norm(ir)
 ir[610]+=.45
 return np.pad(x,(0,length-1))+(.22 if arena else .115)*sig.fftconvolve(x,ir)
def normalize(x):
 for _ in range(5):
  x=np.clip(x*10**((-19-meter.integrated_loudness(x))/20),-.77,.77)
 return x
if __name__ == '__main__':
 titles=dict(fight='FIGHT!',ko='KNOCKOUT!',win='YOU WIN!',lose='YOU LOSE!',vs='VERSUS!',again='REMATCH!',tung='Tung Tung Sahur',bella='Ballerina Cappuccina')
 index={};Path('bank').mkdir(exist_ok=True)
 for letter in 'ABCD':
  for m in ['Original','Studio','Arcade','Arena','Quake']:
   bank=[];total=0;rows={};name=letter+'-'+m
   for k in titles:
    x=trim(read(f'raw/{letter}-{k}.wav')[1])
    y=normalize(master(x,m,letter,k))
    rows[k]=[total/sr,len(y)/sr,round(meter.integrated_loudness(y),2),round(float(abs(y).max()),4)]
    bank.extend([y,np.zeros(3600)]);total+=len(y)+3600
   index[name]=rows
   write('bank/'+name+'.wav',sr,(np.concatenate(bank)*32767).astype('<i2'))
   print(name,[round(row[1],2) for row in rows.values()],flush=True)
 Path('registry.json').write_text(json.dumps(dict(titles=titles,banks=index),indent=2)+'\n')
 def cut(profile,k):
  a,d,*_=index[profile][k]
  return read('bank/'+profile+'.wav')[1][round(a*sr):round((a+d)*sr)]
 # Same order and length per voice block for blind comparisons.
 out=np.zeros(sr*48,dtype='<i2')
 for i,v in enumerate('ABCD'):
  for k,t in zip(titles,[0,1.08,2.57,3.82,5.19,6.44,7.7,9.65]):
   a=round((i*12+t)*sr);y=cut(v+'-Arcade',k);out[a:a+len(y)]=y
 sp.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar','24000','-ac','1','-i','-','-b:a','128k','compare.mp3'],input=out.tobytes(),check=True)
 ab=[]
 for k in ['fight','ko','win','lose','vs','again','tung','bella']:
  for m in ['Arcade','Quake']:
   ab.extend([cut('D-'+m,k),np.zeros(8000,dtype='<i2')])
 sp.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar','24000','-ac','1','-i','-','-b:a','128k','quake.mp3'],input=np.concatenate(ab).tobytes(),check=True)
