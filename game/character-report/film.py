"""Capture live frames at 12 fps from a 24 Hz simulation. Mix on its clock, independent of GPU speed."""
from pathlib import Path
import numpy as np,json,base64,subprocess as sp,os
from scipy.io import wavfile
from playwright.sync_api import sync_playwright
root=Path(os.environ.get('FRAMES','/tmp/identity-final'))
audio=Path('../assets/audio')
def capture(dest,battle):
 dest.mkdir(parents=True,exist_ok=True)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-webgl'])
  p=b.new_page(viewport=dict(width=640,height=360))
  p.on('pageerror',lambda e: print(e,flush=True))
  p.add_init_script('window.requestAnimationFrame=()=>0')
  p.goto('http://localhost:3000/assets/?arena=temple&quality=Low&audioLab=1')
  p.mouse.click(1,1);p.evaluate('arenaAudio.unlock()');p.evaluate('audioStudio.ready.then(()=>true)')
  p.evaluate("""()=>{
  window.eventsLog=[];window.realRender=renderer3.render
  arenaAudio.listen=e=>eventsLog.push({...e,n:window.idx})
  window.postBattle=()=>{}
  window.labels=['БУРБАЛОНИ ЛУЛИЛОЛИ','БОМБАРДИРО КРОКОДИЛО','ТУНГ ТУНГ САХУР','ТРАЛАЛЕРО ТРАЛАЛА','БАЛЕРИНА КАПУЧИНО','ЛИРИЛИ ЛАРИЛА','ТРИППИ ТРОППИ','БРР-БРР ПАТАПИМ']
  }""")
  n=0
  for i in ([5] if battle else range(8)):
   p.evaluate("""([i,n,fight])=>{
   window.idx=n*2;window.fight=fight;audioStudio.duelMode=fight
   if(!fight)tickDuel=()=>{}
   startDuel(i,fight?7:i===2?3:2);last=10000
   if(!fight){x=-2.5;enemy=2.5;arenaAudio.characters.present(i,'intro',-.28)}
   }""",[i,n,battle])
   for j in range(1200 if battle else 60):
    img,done=p.evaluate("""([n,j])=>{
    for(let k=0;k<2;k++){
     window.idx=2*n+k;const r=2*j+k
     if(fight){
      move=Math.abs(enemy-x)>contactSpacing+.16?Math.sign(enemy-x):0
      if(!move&&!action&&!playerLocked&&!falls[id]&&!freeze&&!hitStates[id]&&active)launch({k:Math.floor(j/13)%4,skill:true})
     }else{
      move=r>=28&&r<48?1:r>=48&&r<67?-1:0
      if(r===68)jumpRequested=true
      if(r===88)beginReaction(id,'strong')
     }
     renderer3.render=k?realRender:()=>{}
     frame(last+1000/24)
    }
    const out=window.out??=document.createElement('canvas');out.width=640;out.height=360
    const g=out.getContext('2d');g.drawImage(renderer3.domElement,0,0,640,360);g.drawImage(sparkCanvas,0,0)
    g.fillStyle='#061521d9';g.fillRect(0,0,640,36);g.fillStyle='#deff56';g.font='italic 900 14px sans-serif'
    g.fillText(labels[id],14,22);g.textAlign='right';g.fillStyle='#fff'
    g.fillText(fight?labels[duel.cpu]:'CHARACTER AUDIO    /    0'+(id+1),626,22)
    if(fight){g.fillStyle='#c9ff43';g.fillRect(12,30,duel.health[id]*3,4);g.fillStyle='#ff6761';g.fillRect(628,30,-hp*3,4)}
    return [out.toDataURL('image/jpeg',.94).split(',')[1],!active&&!finishing]
    }""",[n,j])
    (dest/f'{n:04}.jpg').write_bytes(base64.b64decode(img));n+=1
    if done:break
   print(dest,n,p.evaluate('[hp,duel.health[id],active]'),flush=True)
   if battle:assert done
  (dest/'events.json').write_text(json.dumps([n,p.evaluate('eventsLog')]))
  b.close()
for film in ['fight','roster']:
 dest=root/film
 if not (dest/'events.json').exists():capture(dest,film=='fight')
