import './screens.js'
import { roster } from './actors.js'
import { prepare, release, stage } from './stage.js'
import { sequence } from './sequence.js'
import { paint } from './art.js'
import { controls, drawResult } from './result.js'

const ids = Object.keys(roster)
const overlay = document.querySelector('#post')
const host = overlay.querySelector('.result-stage')
const surface = renderer3.domElement
const origin = document.createComment('combat renderer')
surface.before(origin)
const buttons = controls(host, {
  again: replay,
  pick: () => leave(() => pickFighter(match.versus)),
  home: () => leave(choose),
})
let match, frameId
function pickOpponent(human, previous) {
  const choices = ids.map((_, i) => i).filter(i => i !== human && i !== previous)
  return choices[Math.floor(Math.random() * choices.length)]
}
window.pickOpponent = pickOpponent
const pointers = new Map()
document.addEventListener('gotpointercapture', (e) => pointers.set(e.pointerId, e.target))
document.addEventListener('lostpointercapture', (e) => pointers.delete(e.pointerId))

function leave(next) {
  cancelAnimationFrame(frameId)
  overlay.hidden = true
  overlay.classList.remove('entering')
  document.body.classList.remove('finishing')
  origin.after(surface)
  renderer3.clear()
  release()
  duel = null
  next()
}

function animate(render) {
  cancelAnimationFrame(frameId)
  const startTime = performance.now()
  function tick(now) {
    const w = Math.min(1600, host.clientWidth),
      h = Math.round((w * 9) / 16)
    if (surface.width !== w || surface.height !== h) renderer3.setSize(w, h, false)
    if (render((now - startTime) / 1000) !== false) frameId = requestAnimationFrame(tick)
  }
  tick(startTime)
}

function replay() {
  if (buttons.hidden) return
  buttons.hidden = true
  window.arenaAudio?.play('again','Announcer',.48,0,1,'announcer')
  const { human, cpu, versus } = match
  if (versus === 'pvp') return leave(() => joinOnline(human))
  enterArena(human, cpu, versus)
}

window.enterArena = async (human, cpu, versus) => {
  window.arenaAudio?.unlock()
  const progress = arcade.loading()
  cancelAnimationFrame(frameId)
  overlay.hidden = true
  buttons.hidden = true
  const startFight = () =>
    leave(async () => {
      await arcade.fly()
      if (versus) { startDuel(human, cpu); startCountdown(null) }
      else start(human)
    })
  const pair = [ids[human], ids[cpu]]
  try {
    await Promise.all([loadFighter(human), loadFighter(cpu)])
    for (const key of pair) {
      await prepare(key)
      progress.value++
    }
    await temple.load()
  } catch (error) {
    console.error(error)
    leave(() => {
      menuScreen('Не удалось загрузить храм', 'error')
      menuButton('Повторить', () => enterArena(human, cpu, versus)).classList.add('gold')
      menuButton('В меню', choose)
    })
    return
  }
  host.querySelector('#titles').before(surface)
  overlay.hidden = false
  window.arenaAudio?.scene('intro')
  host.querySelector('#art').style.filter = ''
  animate((time) => {
    window.arenaAudio?.intro(time,human,cpu)
    if (time >= 4.5) {
      startFight()
      return false
    }
    const shots = sequence(pair, null, time)
    stage(shots, { type: true, fixed: false, angle: 0 })
    paint(shots, { type: true, fx: true }, time)
  })
}
let onlineIntro=false
window.prepareOnlineIntro=async (pair,isCurrent)=>{
  const sound=window.arenaAudio?.unlock()
  await Promise.all([...pair.map(loadFighter),temple.load(),sound])
  if(!isCurrent())return
  for(const fighter of pair){
    await prepare(ids[fighter])
    if(!isCurrent())return
    const actor=actors[fighter]
    if(!actor.contacts)prepareContacts(actor)
    actor.anim?.stop()
    actor.name=null
    actor.stepPhase=0
  }
  actors.forEach((actor,i)=>actor.root.visible=pair.includes(i))
  if(renderer3.compileAsync)await renderer3.compileAsync(scene3,camera3)
  else renderer3.compile(scene3,camera3)
}
window.playOnlineIntro=(pair,done)=>{
  onlineIntro=true
  buttons.hidden=true
  menu.style.display='none'
  host.querySelector('#titles').before(surface)
  overlay.hidden=false
  host.querySelector('#art').style.filter=''
  window.arenaAudio?.scene('intro')
  animate(time=>{
    const t=Math.min(time,4.5)
    window.arenaAudio?.intro(t,...pair)
    const shots=sequence(pair.map(i=>ids[i]),null,t)
    stage(shots,{type:true,fixed:false,angle:0})
    paint(shots,{type:true,fx:true},t)
    if(time>=4.5){done();return false}
  })
}
window.closeOnlineIntro=()=>{
  if(!onlineIntro)return
  onlineIntro=false
  cancelAnimationFrame(frameId)
  overlay.hidden=true
  origin.after(surface)
  release()
}

window.cancelTouches = () => {
  for (const [id, target] of pointers)
    if (target.hasPointerCapture(id)) target.releasePointerCapture(id)
}
window.postBattle = async (result) => {
  window.arenaAudio?.scene(result.win?'win':'lose',result.win?result.human:result.cpu)
  match = result
  cancelTouches()
  const key = ids[result.human]
  try {
    await prepare(key)
    host.querySelector('#titles').before(surface)
    overlay.hidden = false
    overlay.classList.add('entering')
    buttons.hidden = false
    animate((time) => drawResult(key, result.win, time))
    showMatchResultAd(overlay)
  } catch (error) {
    console.error(error)
    leave(() => {
      menuScreen(result.win ? 'Победа' : 'Поражение')
      menuButton('В меню', choose)
      showMatchResultAd()
    })
  }
}
