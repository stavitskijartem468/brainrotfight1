import { roster } from './actors.js'
import { scripts } from './poses.js'
import { setup, stage } from './stage.js'
import { paint } from './art.js'
import { sequence } from './sequence.js'
const ui = Object.fromEntries([...document.querySelectorAll('[id]')].map((e) => [e.id, e]))
const picks = [ui.left, ui.right]
let solo = null,
  t = 0,
  running = false,
  last = 0,
  rendered = -1
const end = () => (solo === null ? 4.5 : 2)
const fps = () => parseInt(ui.fps.value)
function draw() {
  const opts = {
    angle: +ui.angle.value,
    fixed: ui.fixed.checked,
    fx: ui.fx.checked,
    type: ui.type.checked,
  }
  const shots = sequence(
    picks.map((p) => p.value),
    solo,
    t,
  )
  stage(shots, opts)
  paint(shots, opts, t)
  ui.seek.max = end()
  ui.seek.value = t
  document.querySelector('output').value = t.toFixed(3) + ' / ' + end().toFixed(1)
  rendered = Math.floor(t * fps())
}
function go(time, play = false) {
  t = Math.min(end(), Math.max(0, time))
  running = play && t < end()
  ui.play.textContent = running ? 'Пауза' : 'Старт'
  last = performance.now()
  draw()
}
function tick(now) {
  if (running && now > last) {
    t += (now - last) * 0.001 * Number(ui.speed.value)
    last = now
    if (t >= end()) go(end())
    else if (Math.floor(t * fps()) !== rendered) draw()
  }
  requestAnimationFrame(tick)
}
function start(mode) {
  solo = mode
  go(0, true)
}
async function init() {
  await setup()
  ui.status.hidden = true
  picks.forEach((select, i) => {
    for (const id in scripts) select.add(new Option(roster[id], id))
    select.selectedIndex = i
    select.onchange = () => {
      const other = picks[1 - i]
      if (other.value === select.value) {
        other.value = Object.keys(scripts).find((id) => id !== select.value)
      }
      solo = null
      go(4.5)
    }
  })
  ui.swap.onclick = () => {
    const first = ui.left.value
    ui.left.value = ui.right.value
    ui.right.value = first
    ui.left.onchange()
  }
  ui.solo1.onclick = () => start(0)
  ui.solo2.onclick = () => start(1)
  ui.all.onclick = () => start(null)
  ui.again.onclick = () => go(0, true)
  ui.play.onclick = () => go(t >= end() ? 0 : t, !running)
  ui.seek.oninput = () => go(+ui.seek.value)
  ui.prev.onclick = () => go(t - 1 / fps())
  ui.next.onclick = () => go(t + 1 / fps())
  ui.skip.onclick = () => go(end())
  for (const key of ['angle', 'fixed', 'type', 'fx', 'fps']) ui[key].onchange = draw
  ui.full.onclick = async () => {
    await ui.screen.requestFullscreen()
    go(0, true)
  }
  ui.screen.onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen()
  }
  go(4.5)
  requestAnimationFrame(tick)
}
init().catch((e) => {
  ui.status.textContent = e.message
  console.error(e)
})
