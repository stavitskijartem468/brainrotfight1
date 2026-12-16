"""Generate the audition or the additional production lines. Kokoro v1 ONNX and voices from thewh1teagle."""
import numpy as np,onnxruntime as ort,json,sys
from scipy.io.wavfile import write
from pathlib import Path
model,voices,config=sys.argv[1:4]
production="--production" in sys.argv
opts=ort.SessionOptions();opts.intra_op_num_threads=3
net=ort.InferenceSession(model,opts,providers=['CPUExecutionProvider'])
vocab=json.load(open(config))['vocab']
styles=np.load(voices)
lines=dict(fight='fˈIt!',ko='nˈɑk ˈWt!',win='jˌuː wˈɪn!',lose='juː lˈuːz.',vs='vˈɜɹsəs!',again='ɹˈiːmæʧ!',tung='tˈʊŋ tˈʊŋ sɑhˈuːɹ!',bella='bˌɑləɹˈiːnɑ kˌɑpʊʧˈiːnɑ!')
profiles={'A':('am_fenrir','bm_george',.34,.9),'B':('am_eric','am_michael',.33,1.025),'C':('bm_daniel','am_michael',.43,.97),'D':('am_michael','am_fenrir',.49,.95)}
if production:
 lines=dict(capy='bʊɹbɑlˈoʊni lulilˈoʊli!',croc='bɑmbɑɹdˈiːɹoʊ kɹokodˈiːloʊ!',shark='tɹɑlɑlˈɛɹoʊ tɹɑlɑlˈɑ!',elephant='lɪɹɪlˈiː lɑɹˈiːlɑ!',fish='tɹˈɪpi tɹˈɔpi!',patapim='bɜɹ bɜɹ pɑtɑpˈiːm!',select='səlˈɛkt jɔɹ fˈItɚ!')
 names={k:v for k,v in lines.items() if k!='select'}
 names.update(tung='tˌʊŋ tˈʊŋ sɑhˈuːɹ!',bella='bˌɑləɹˈiːnɑ kˌɑpʊʧˈiːnɑː!')
 for key, ipa in names.items():
  lines['pick_'+key]=ipa.rstrip('!')+'.'
  lines['champ_'+key]=ipa
 profiles={'D':profiles['D']}
Path('raw').mkdir(exist_ok=True)
for letter,(a,b,blend,speed) in profiles.items():
 for key,ipa in lines.items():
  if '--variants' in sys.argv and '_' not in key:continue
  if letter in ('B','D') and key=='bella':ipa='bˌɑləɹˈiːnɑ kˌɑpʊʧˈiːnɑː!'
  if letter=='D':ipa=dict(fight='fˈIːt!',ko='nˈɑːk—ˌWt!',win='jˈuː—wˈɪn!',tung='tˌʊŋ tˈʊŋ—sɑhˈuːɹ!').get(key,ipa)
  if letter=='A':ipa=ipa.replace('ɑk ','ɑːk ')
  local_blend=.78 if letter=='B' and key=='fight' else blend
  idx=len(ipa)-1
  style=styles[a][idx]*(1-local_blend)+styles[b][idx]*local_blend
  x=net.run(None,dict(tokens=np.array([[0,*map(vocab.__getitem__,ipa),0]],np.int64),style=style.reshape(1,256),speed=np.array([speed*(.91 if key=='ko' or key.startswith('champ_') else 1.18 if key.startswith('pick_') else 1)],np.float32)))[0].flatten()
  write(f'raw/{letter}-{key}.wav',24000,x)
  print(letter,key,len(x)/24000,float(abs(x).max()),flush=True)
