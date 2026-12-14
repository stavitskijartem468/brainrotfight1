import { roster } from '../assets/intro/actors.js'
import { scripts } from '../assets/intro/poses.js'
import { setup, stage } from '../assets/intro/stage.js'
import { paint } from '../assets/intro/art.js'
import { sequence } from '../assets/intro/sequence.js'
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
  if (time < 4 && !ui.nav.hidden) gallery(false)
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
const pairs = Object.keys(scripts).flatMap((a) =>
  Object.keys(scripts)
    .filter((b) => a !== b)
    .map((b) => [a, b]),
)
function gallery(on) {
  ui.nav.hidden = !on
  ui.gallery.setAttribute('aria-pressed', String(on))
  if (on) {
    solo = null
    ui.counter.textContent = pairIndex() + 1 + ' / ' + pairs.length
    go(4.5)
  }
}
function pairIndex() {
  return pairs.findIndex(([a, b]) => a === ui.left.value && b === ui.right.value)
}
function advance(delta) {
  const [a, b] = pairs[(pairIndex() + delta + pairs.length) % pairs.length]
  ui.left.value = a
  ui.right.value = b
  gallery(true)
}
function start(mode) {
  gallery(false)
  solo = mode
  go(0, true)
}
async function init() {
  await setup((loaded, total) => {
    ui.status.textContent = 'Загрузка моделей… ' + loaded + ' / ' + total
  })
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
      if (ui.nav.hidden) go(4.5)
      else gallery(true)
    }
  })
  ui.gallery.onclick = () => gallery(ui.nav.hidden)
  ui.back.onclick = () => advance(-1)
  ui.forward.onclick = () => advance(1)
  ui.swap.onclick = () => {
    const first = ui.left.value
    ui.left.value = ui.right.value
    ui.right.value = first
    ui.left.onchange()
  }
  ui.solo1.onclick = () => start(0)
  ui.solo2.onclick = () => start(1)
  ui.all.onclick = () => start(null)
  ui.again.onclick = () => start(solo)
  ui.play.onclick = () => go(t >= end() ? 0 : t, !running)
  ui.seek.oninput = () => go(+ui.seek.value)
  ui.prev.onclick = () => go(t - 1 / fps())
  ui.next.onclick = () => go(t + 1 / fps())
  ui.skip.onclick = () => go(end())
  for (const key of ['angle', 'fixed', 'type', 'fx', 'fps']) ui[key].onchange = draw
  ui.full.onclick = async () => {
    await ui.screen.requestFullscreen()
    if (ui.nav.hidden) go(0, true)
  }
  ui.screen.onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen()
  }
  // Optional review link. Keep the usual opening pair for a bare URL.
  const query = new URLSearchParams(location.search)
  const pair = pairs.find(([a, b]) => query.get('pair') === a + ',' + b)
  if (pair) picks.forEach((select, i) => (select.value = pair[i]))
  const time = Number(query.get('t') ?? 4.5)
  go(Number.isFinite(time) ? time : 4.5)
  requestAnimationFrame(tick)
}
init().catch((e) => {
  ui.status.textContent = e.message
  console.error(e)
})
