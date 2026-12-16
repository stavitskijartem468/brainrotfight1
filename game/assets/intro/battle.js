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
  again: () => replay(false),
  search: () => replay(true),
  pick: () => leave(() => {window.arenaAudio?.scene('menu');pickFighter(match.versus)}),
  home: () => leave(choose),
})
let match, frameId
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

async function replay(search) {
  if (buttons.hidden) return
  buttons.hidden = true
  const { human, versus } = match
  const cpu = search ? pickOpponent(human, match.cpu) : match.cpu
  if(!search)window.arenaAudio?.play('again','Announcer',.48,0,1,'announcer')
  enterArena(human, cpu, search || versus)
}

window.enterArena = async (human, cpu, versus) => {
  const progress = arcade.loading()
  cancelAnimationFrame(frameId)
  overlay.hidden = true
  buttons.hidden = true
  const startFight = () =>
    leave(async () => {
      await arcade.fly()
      if (versus) startDuel(human, cpu)
      else start(human)
    })
  const pair = [ids[human], ids[cpu]]
  try {
    await window.arenaAudio?.unlock()
    for (const key of pair) {
      await prepare(key)
      progress.value++
    }
    if(temple.live){try{await temple.load()}catch(error){console.error(error);temple.state.chosen=false;await roofImage.decode()}}
    else await roofImage.decode()
  } catch (error) {
    console.error(error)
    startFight()
    return
  }
  host.querySelector('#titles').before(surface)
  overlay.hidden = false
  host.querySelector('#art').style.filter = ''
  window.arenaAudio?.scene('intro')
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

window.cancelTouches = () => {
  for (const [id, target] of pointers)
    if (target.hasPointerCapture(id)) target.releasePointerCapture(id)
}
window.postBattle = async (result) => {
  window.arenaAudio?.scene(result.win?'win':'lose', result.win ? result.human : result.cpu)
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
  } catch (error) {
    console.error(error)
    leave(choose)
  }
}
