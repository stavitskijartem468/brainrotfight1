// Display time is independent of the 30 Hz combat clock.
let countdown=null, cueAnimation=null, zoomReturn=[]
const cue=document.createElement('div')
cue.id='roundCue'
cue.style.cssText='position:fixed;inset:0;display:grid;place-items:center;pointer-events:none;z-index:80;font:italic 1000 min(24vh,23vw)/1 system-ui;letter-spacing:-.06em;color:#ffed32;-webkit-text-stroke:.08em #04071e;paint-order:stroke fill;text-shadow:0 .075em #04071e'
document.body.append(cue)
function roundLabel(text,duration){
 cueAnimation?.cancel()
 cue.textContent=text
 cueAnimation=cue.animate([{opacity:0,transform:'scale(1.24)'},{opacity:1,transform:'scale(1)',offset:.13},
  {opacity:1,transform:'scale(.98)',offset:.76},{opacity:0,transform:'scale(.92)'}],{duration,fill:'forwards'})
}
function resetPresentation(){
 countdown=null
 cueAnimation?.cancel();cue.textContent=''
 for(const anim of zoomReturn)anim.cancel()
 zoomReturn=[]
 for(const layer of [canvas,renderer3.domElement])layer.style.transform=''
}
function startCountdown(s,target=performance.now()+3000,round=1){
 resetPresentation()
 s.phase='countdown'
 if(loadingSession===s)disposeLoading(s)
 active=false
 countdown={s,target,round,previous:performance.now()}
 arenaAudio.scene('countdown')
}
function releaseFight(){
 const {s}=countdown
 countdown=null
 roundLabel('FIGHT!',450)
 for(const layer of [canvas,renderer3.domElement]){
  zoomReturn.push(layer.animate([{transform:layer.style.transform||'scale(1.09)'},{transform:'scale(1)'}],{duration:450,easing:'ease-out'}))
  layer.style.transform=''
 }
 beginMatch(s)
}
function countdownFrame(now){
 const c=countdown,left=c.target-now
 if(left<=0){releaseFight();return}
 const dt=Math.max(0,Math.min(.05,(now-c.previous)/1000))
 c.previous=now
 const number=Math.ceil(left/1000)
 const label=number<=3?String(number):c.round>1?'ROUND '+c.round:''
 if(label&&label!==c.label){
  c.label=label
  roundLabel(label,Math.max(1,left-Math.min(3,number-1)*1000))
  arenaAudio.play('tap','Interface',.55,0,1.32-.09*number,'ui')
 }
 const w=innerWidth,h=innerHeight
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const floor=updateCamera(w,h,dt)
 drawRooftop(w,h,floor)
 drawModels(w,h,floor,dt,0)
 const zoom=1+.09*THREE.MathUtils.smoothstep(3000-left,0,3000)
 for(const layer of [canvas,renderer3.domElement])layer.style.transform='scale('+zoom+')'
}
