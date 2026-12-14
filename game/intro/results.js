import { roster } from '../assets/intro/actors.js'
import { prepare, release } from '../assets/intro/stage.js'
import { controls, drawResult } from '../assets/intro/result.js'
import { duration } from '../assets/intro/idles.js'
const el = Object.fromEntries([...document.querySelectorAll('[id]')].map((e) => [e.id, e]))
const out = document.querySelector('output')
const buttons = controls(document.querySelector('.result-stage'))
for (const [id, name] of Object.entries(roster)) el.fighter.add(new Option(name, id))
let time = 0,
  last = 0,
  playing = true,
  ready = false,
  frame = -1
const victory = () => el.mood.value === 'win'
const fps = () => parseInt(el.fps.value)
function draw() {
  if (!ready) return
  buttons.hidden = !el.ui.checked
  drawResult(el.fighter.value, victory(), time, el.fx.checked, el.ui.checked)
  el.seek.max = duration(victory())
  el.seek.value = time % el.seek.max
  out.value = Number(el.seek.value).toFixed(2)
  frame = Math.floor(time * fps())
}
function pause(stop) {
  playing = !stop
  el.play.textContent = playing ? 'Пауза' : 'Старт'
}
async function load() {
  ready = false
  el.fighter.disabled = true
  out.value = 'Загрузка…'
  try {
    release()
    await prepare(el.fighter.value)
    time = 0
    ready = true
    draw()
  } catch (error) {
    out.value = error.message
  } finally {
    el.fighter.disabled = false
  }
}
el.fighter.onchange = load
el.mood.onchange = () => {
  time = 0
  draw()
}
el.fx.onchange = el.ui.onchange = draw
el.play.onclick = () => pause(playing)
el.seek.oninput = () => {
  pause(true)
  time = Number(el.seek.value)
  draw()
}
for (const [button, sign] of [
  [el.prev, -1],
  [el.next, 1],
])
  button.onclick = () => {
    pause(true)
    time += sign / fps()
    if (time < 0) time += duration(victory())
    draw()
  }
el.full.onclick = () => el.box.requestFullscreen()
el.box.onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen()
}
function tick(now) {
  if (playing && ready && last) {
    time += (now - last) * 0.001 * Number(el.speed.value)
    if (Math.floor(time * fps()) !== frame) draw()
  }
  last = now
  requestAnimationFrame(tick)
}
load()
requestAnimationFrame(tick)
