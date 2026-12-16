"""Render the existing game on a fixed clock. Requires the local game server."""
from pathlib import Path
import base64,json
from playwright.sync_api import sync_playwright
d=Path('/tmp/calls');d.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-webgl'])
 p=b.new_page(viewport=dict(width=640,height=360))
 p.on('pageerror',lambda e: print(e,flush=True))
 p.add_init_script('window.requestAnimationFrame=()=>0')
 p.goto('http://localhost:3000/assets/?arena=temple&quality=Low&audioLab=1')
 p.mouse.click(1,1);p.evaluate('arenaAudio.unlock()');p.evaluate('audioStudio.ready.then(()=>true)')
 p.evaluate("""async()=>{
 const {prepare,stage}=await import('./intro/stage.js'),{sequence}=await import('./intro/sequence.js'),{paint}=await import('./intro/art.js'),{drawResult}=await import('./intro/result.js')
 await prepare('batter');await prepare('ballerina')
 const out=document.createElement('canvas');out.width=640;out.height=360
 const g=out.getContext('2d'),real=renderer3.render
 window.eventsLog=[];arenaAudio.listen=e=>eventsLog.push({...e,n:window.idx})
 window.postBattle=r=>window.result=r
 window.shot=(n,mode,j)=>{
 window.idx=n*2
 const t=j/12,draw=c=>g.drawImage(c,0,0,640,360)
 if(mode==='fight'){
 if(!j){audioStudio.duelMode=true;startDuel(2,4);last=10000}
 for(let k=0;k<2;k++){
 window.idx=n*2+k
 move=Math.abs(enemy-x)>contactSpacing+.16?Math.sign(enemy-x):0
 if(!move&&!action&&!playerLocked&&!falls[id]&&!freeze&&!hitStates[id]&&active)launch({k:Math.floor(j/13)%4,skill:true})
 renderer3.render=k?real:()=>{}
 frame(last+1000/24)
 }
 draw(renderer3.domElement);draw(sparkCanvas)
 g.fillStyle='#061521d9';g.fillRect(0,0,640,36);g.fillStyle='#deff56';g.font='italic 900 14px sans-serif'
 g.fillText('ТУНГ ТУНГ САХУР',14,22);g.fillStyle='#fff';g.fillText('БАЛЕРИНА КАПУЧИНО',445,22)
 g.fillStyle='#c9ff43';g.fillRect(12,30,duel.health[id]*3,4);g.fillStyle='#ff6761';g.fillRect(628,30,-hp*3,4)
 }else{
 if(!j)renderer3.setSize(640,360,false)
 if(mode==='intro'){
 const shots=sequence(['batter','ballerina'],null,t)
 stage(shots,{type:true,fixed:false,angle:0});paint(shots,{type:true,fx:true},t)
 }else drawResult('batter',mode==='win',t)
 draw(document.querySelector('#art'));draw(renderer3.domElement);draw(document.querySelector('#titles'))
 }
 return [out.toDataURL('image/jpeg',.94).split(',')[1],window.result]
 }
 }""")
 n=0
 for mode,count in [('intro',54),('fight',1000),('win',36),('lose',36)]:
  print(n,mode,flush=True)
  for j in range(count):
   img,result=p.evaluate('a=>shot(...a)',[n,mode,j])
   (d/f'{n:04}.jpg').write_bytes(base64.b64decode(img));n+=1
   if mode=='fight' and result:
    print(result,flush=True)
    (d/'log.json').write_text(json.dumps([n,result,p.evaluate('eventsLog')]))
    break
 b.close()
