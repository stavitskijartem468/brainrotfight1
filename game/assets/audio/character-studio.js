import { roster } from '../intro/actors.js'
import { prepare, release, stage } from '../intro/stage.js'
import { sequence } from '../intro/sequence.js'
import { paint } from '../intro/art.js'
import { drawResult } from '../intro/result.js'
const surface = renderer3.domElement,
  anchor = document.createComment('lab')
surface.before(anchor)
const overlay = document.getElementById('post'),
  audio = arenaAudio
let raf,
  clock = 0,
  mode = '',
  cached
const advance = audioStudio.advance
audioStudio.advance = (dt) => {
  advance(dt)
  const prev = clock
  clock += dt
  if (mode === 'walk') move = clock < 1 ? 1 : clock < 2 ? -1 : 0
  if (mode === 'jump' && prev < 0.15 && clock >= 0.15) jumpRequested = true
  if (['weak', 'medium', 'strong', 'ko'].includes(mode) && prev < 0.18 && clock >= 0.18) {
    beginReaction(id, mode === 'ko' ? 'strong' : mode)
    if (mode === 'ko') audio.characters.damage(id, x, 'strong', true)
  }
}
function stop() {
  cancelAnimationFrame(raf)
  active = false
  finishing = null
  mode = ''
  overlay.hidden = true
  anchor.after(surface)
  audio.scene('menu')
}
window.characterStudio = {
  roster,
  stop,
  get clock() {
    return clock
  },
  async run(i, key, original) {
    stop()
    await new Promise((resolve) => requestAnimationFrame(resolve))
    audio.original = original
    const actor = Object.keys(roster)[i]
    if (cached && cached !== actor) {
      release()
      cached = null
    }
    clock = 0
    mode = key
    if (['intro', 'win', 'lose'].includes(key)) {
      await prepare(actor)
      cached = actor
      menu.style.display = 'none'
      overlay.hidden = false
      document.getElementById('art').style.filter = ''
      document.getElementById('titles').before(surface)
      renderer3.setSize(innerWidth, (innerWidth * 9) / 16, false)
      id = i
      audio.scene(key)
      if (key === 'intro') audio.intro(0, i, i)
      const start = performance.now()
      function draw(now) {
        const t = (clock = (now - start) / 1000)
        if (key === 'intro') {
          const shots = sequence([actor], 0, Math.min(t, 1.999))
          stage(shots, { type: true, fixed: false, angle: 0 })
          paint(shots, { type: true, fx: true }, t)
        } else drawResult(actor, key === 'win', t)
        raf = requestAnimationFrame(draw)
      }
      draw(start)
    } else {
      tickDuel = () => {}
      startDuel(i, i === 2 ? 3 : 2)
      x = -2.7
      enemy = 2.7
      if (key === 'throw') {
        x = -contactSpacing / 2
        enemy = -x
        asOpponent(() => {
          action = { dir: -1, t: 0.5, origin: x, pose: {}, skill: true, k: 1 }
          startPairedThrow(action)
        })
        tickDuel = (dt) =>
          asOpponent(() => {
            if (action?.pairedThrow && tickPairedThrow(action, dt)) action = null
          })
      }
      if (key === 'idle' && !original) audio.characters.idle(i)
    }
  },
}
