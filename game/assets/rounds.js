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
 knockout=null
 countdown=null
 cueAnimation?.cancel();cue.textContent=''
 for(const anim of zoomReturn)anim.cancel()
 zoomReturn=[]
 for(const layer of [canvas,renderer3.domElement])layer.style.transform=''
}
function startCountdown(s,target=performance.now()+3000,round=1){
 resetPresentation()
 if(s)s.phase='countdown'
 active=false
 countdown={s,target,round,previous:performance.now()}
 window.arenaAudio?.scene('countdown')
}
function releaseFight(){
 const {s}=countdown
 countdown=null
 roundLabel('FIGHT!',450)
 for(const layer of [canvas,renderer3.domElement]){
  zoomReturn.push(layer.animate([{transform:layer.style.transform||'scale(1.09)'},{transform:'scale(1)'}],{duration:450,easing:'ease-out'}))
  layer.style.transform=''
 }
 active=true
 last=performance.now()
 window.arenaAudio?.scene('battle')
 if(s)s.phase='fight'
}
function countdownFrame(now){
 const c=countdown,left=c.target-now
 if(left<=0&&!c.s){releaseFight();return}
 const dt=Math.max(0,Math.min(.05,(now-c.previous)/1000))
 c.previous=now
 const number=Math.max(1,Math.ceil(left/1000))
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

// One finish shot for every KO. Camera timing and tilt follow OTA 140.
// Unlike the source's frozen pose, advance the remaining authored action at half speed.
let knockout=null
function finishRound(floor){
 const winner=duel.roundWinner,loser=winner?duel.human:duel.cpu
 const round=1+duel.score[0]+duel.score[1]
 const draw=winner===2
 if(!draw)duel.score[winner]++
 else roundLabel('DOUBLE KO',1100)
 active=false
 left.resetStick();right.resetStick()
 combatTrails.reset()
 bars()
 arenaAudio.play('ko','Announcer',.57,0,1,'announcer',0)
 if(online){
  online.phase='finishing'
  online.size=0;online.queue.fill(undefined)
  sendLoading(online,'round_end',round,online.tick,winner)
 }
 if(winner)action=null
 else duel.attack=null
 knockout={round,winner,draw,final:duel.score[winner]===2,fallen:draw?null:loser,
  direction:(Math.sign(enemy-x)||1)*(winner?-1:1),focus:winner?enemy:x,
  time:performance.now(),elapsed:0,center:cx,zoom:scale,floor,tilt:0}
}
function drawKnockout(now){
 const shot=knockout
 const delta=THREE.MathUtils.clamp((now-shot.time)/1000,0,.1)
 shot.elapsed+=delta;shot.time=now
 const t=shot.elapsed,dt=delta*.5,smooth=THREE.MathUtils.smoothstep
 function advance(){
  if(action&&tickMove(action,dt))action=null
 }
 tickReactions(dt)
 if(shot.winner)asOpponent(advance)
 else advance()
 const paired=action?.pairedThrow||duel.attack?.pairedThrow
 if(!paired&&!shot.fallStart)shot.fallStart=t
 if(!paired)shot.tilt=shot.direction*.95*smooth(t-shot.fallStart,0,.24)
 const zoom=shot.draw?0:smooth(t,.54,1.24)
 const w=innerWidth,h=innerHeight
 cx=THREE.MathUtils.lerp(shot.center,shot.focus,zoom)
 scale=shot.zoom*(1+.48*zoom)
 const floor=THREE.MathUtils.lerp(shot.floor||h*.74,h*.82,zoom)
 drawRooftop(w,h,floor)
 drawModels(w,h,floor,dt,0)
 const screen=v=>w/2+(v-cx)*scale
 effects(temple.live&&temple.info().ready?sparks:g,screen,floor,dt,true)
 asOpponent(()=>effects(temple.live&&temple.info().ready?sparks:g,screen,floor,dt,true))
 if(t<1.24||(t<5&&(action||duel.attack||falls[shot.fallen]||hitStates[shot.fallen]||t-shot.fallStart<.24)))return
 knockout=null
 if(shot.final){
  if(online){
   online.phase='result'
   sendLoading(online,'round_ready',shot.round)
  }else{
   active=true
   end(shot.winner===0)
  }
  return
 }
 const {human,cpu,score}=duel
 for(const i of [human,cpu]){
  const v=actors[i]
  v.anim?.stop();v.name=null;v.stepPhase=0
 }
 startDuel(human,cpu,score)
 active=false
 deadline=0;progress('')
 const nextRound=shot.round+(shot.draw?0:1)
 const s=online
 if(online){
  Object.assign(s,{phase:'roundReady',round:nextRound,tick:0,axis:'',up:false,current:null,controls:[{},{}],mustPaint:false})
  prepareQueue(s)
  sendLoading(s,'round_ready',shot.round)
 }else startCountdown(s,now+3800,nextRound)
}
