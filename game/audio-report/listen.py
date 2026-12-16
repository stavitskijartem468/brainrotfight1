"""Record dispatched events in the real lab, then render isolated stereo listening reels."""
import json,os,subprocess
from pathlib import Path
import numpy as np
from scipy.io.wavfile import read
from playwright.sync_api import sync_playwright
assets=Path('../assets/audio')
profiles=json.loads(Path('profiles.json').read_text())
bank=json.loads((assets/'bank.json').read_text())
roster=json.loads((assets/'roster.json').read_text())
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=720,height=360))
 p.add_init_script('window.requestAnimationFrame=()=>0')
 p.goto(os.getenv('GAME','http://localhost:3000/assets/')+'?arena=temple&quality=Low&audioLab=1')
 p.mouse.click(1,1)
 p.evaluate('arenaAudio.unlock()')
 p.evaluate('audioStudio.ready.then(()=>true)')
 p.evaluate('renderer3.render=()=>{};window.log=[];arenaAudio.listen=e=>log.push(e);true')
 for c,row in sorted(profiles.items()):
  events=p.evaluate("""c=>{
    log.length=0;audioStudio.run(c)
    for(let n=0;n<240;n++){
      frame(last+1000/60)
      if(audioStudio.done)break
    }
    return log.filter(e=>e.code===c)
  }""",c)
  assert any(e['layer']=='Impact' for e in events),c
  expected={'6b3':'skid','6s2':'skid','8s1':'stomp','7s1':'glug'}.get(c,'air')
  assert any(e['key']==expected for e in events),c
  if c=='8s1':assert sum(e['key']=='stomp' for e in events)==3
  if c in ['1s1','2s1','4s1']:
   assert [e['key'] for e in events if e['layer']=='Voice']==(['snuffle']*2 if c=='1s1' else ['growl'])
   assert next(e['time'] for e in events if e['key']=='jaws')<=next(e['time'] for e in events if e['key']=='crunch')
  row['status']='IMPLEMENTED' if c in roster else 'REFERENCE'
  row['stop']='local-clock / scene fade'
  row['events']=[]
  for e in events:
   key=e['key']
   e['ms']=round(e.pop('time'),2)
   e.pop('at');e.pop('code')
   e['file']='roster.wav' if key in roster else 'bank.wav'
   e['variants']=len(roster[key]['takes'] if key in roster else bank[key])
   row['events'].append(e)
  p.wait_for_timeout(85)
Path('registry.json').write_text(json.dumps(dict(sorted(profiles.items())),ensure_ascii=False,indent=1)+'\n')
sr=24000
pcm={f:read(assets/f)[1].astype(float)/32768 for f in ('bank.wav','roster.wav')}
lines=['# 64 атаки · звуковой реестр','',
'На записи сначала идут четыре обычные атаки, затем четыре специальных. В каждой строке указаны время события в миллисекундах от начала приёма, слой, ключ семпла и линейный уровень до микшера. В [JSON](registry.json) дополнительно даны имена файлов, позиции в банках, скорости, панорама, число вариантов, параметры приёма и окна трейлов.','',
'Снимок получен с шагом 1/60 в сцене с попаданием. Метки времени служат для проверки. Движок отслеживает фактическую фазу анимации, запуск снаряда и каждое подтверждение урона. Прерывание прекращает будущие фазы движения. Выпущенный снаряд сохраняет собственную проверку контакта. Уже запущенные короткие семплы затухают естественно. При смене сцены за 45 мс останавливаются все источники. Варианты меняются циклически. Уровни приведены без общих шагов и отдельного звука приземления жертвы броска.','']
names=['Бурбалони','Бомбардиро','Сахур','Тралалеро','Балерина','Лирили','Триппи','Патапим']
preview=[]
for i,name in enumerate(names,1):
 lines+=['## ['+name+'](fighter-'+str(i)+'.mp3)','']
 mix=np.zeros((sr*16,2))
 for n,c in enumerate(sorted(k for k in profiles if k.startswith(str(i)))):
  row=profiles[c]
  start=n if n<4 else 4+3*(n-4)
  lines+=['### %02d с · %s · %s · %s'%(start,c,row['name'],row['status']),'']
  for e in row['events']:
   lines.append('- %g · %s · %s × %.4g'%(e['ms'],e['layer'],e['key'],e['level']))
   a=round(e['offset']*sr);l=round(e['length']*sr)
   y=np.interp(np.arange(0,l,e['speed']),np.arange(l),pcm[e['file']][a:a+l])
   pos=round((start+.04+e['ms']/1000)*sr);pan=e['pan']
   mix[pos:pos+len(y)]+=y[:len(mix)-pos,None]*np.sqrt([(1-pan)/2,(1+pan)/2])*e['level']*(.75 if e['channel']=='voice' else 1)
  lines.append('')
 if i in (1,2,4,6,7,8):
  start=7 if i==6 else 4
  preview.append(mix[start*sr:(start+2)*sr])
 print(i,abs(mix).max(),flush=True)
 mix=np.tanh(mix)*.9
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-b:a','112k',f'fighter-{i}.mp3'],input=mix.astype('f').tobytes(),check=True)
Path('REGISTRY.md').write_text('\n'.join(lines))

# Capybara, crocodile, shark, slide, stomps, bubble.
preview[4],preview[5]=preview[5],preview[4]
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-b:a','112k','six.mp3'],input=(np.tanh(np.concatenate(preview))*.9).astype('f').tobytes(),check=True)
