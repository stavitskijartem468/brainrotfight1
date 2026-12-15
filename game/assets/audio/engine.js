// All times below are animation seconds. Only the damage hook can emit Impact.
window.arenaAudio = (() => {
  const pilots = {
    '1s3': ['Комета', 0.87, 0.98, 1.42],
    '2s3': ['Тяжёлая ракета', 0.74, 1.05, 1],
    '3s2': ['Гигантская бита', 0.84, 1.1, 1.68],
    '4b2': ['Удар хвостом', 1.18, 0.73, 2.4],
    '5s4': ['Пять вращений', 1.32, 0.48, 2.8],
    '6s3': ['Падение набок', 0.73, 1.1, 1.24],
    '7s3': ['Плавучий бросок', 0.94, 0.88, 1.6],
    '8s2': ['Хлыст', 1.09, 0.92, 2.16],
  }
  const defaults = { master: 100, sfx: 100, voice: 75, announcer: 90, music: 45, arena: 30, ui: 60 }
  const labels = ['Общая', 'Боевые эффекты', 'Голоса', 'Диктор', 'Музыка', 'Окружение', 'Интерфейс']
  const levels = { ...defaults },
    muted = new Set(),
    sources = new Set(),
    bus = {},
    buffers = {},
    loops = {},
    variant = {}
  try {
    const saved = JSON.parse(localStorage.getItem('arena.volume'))
    for (const k in levels)
      if (Number.isFinite(saved?.[k])) levels[k] = Math.max(0, Math.min(100, saved[k]))
  } catch {}
  const query = new URLSearchParams(location.search),
    lab = query.has('audioLab')
  let timeline = 0,
    ctx,
    table,
    ready,
    enabled = query.get('audio') !== '0',
    phase = 'menu',
    paused = false,
    duck,
    introBeat = 0
  let lastStrike = -10,
    lastVoice = -10,
    nextUpdate = 0,
    steps = [],
    seen = new WeakMap()
  const loopNames = ['pulse', 'drums', 'bell', 'falls', 'forest', 'fire']
  const gain = (node, value, time = 0.025) => node.gain.setTargetAtTime(value, ctx.currentTime, time)
  function set(k, v) {
    levels[k] = Number(v)
    if (ctx) gain(bus[k], enabled ? levels[k] / 100 : 0)
    try {
      localStorage.setItem('arena.volume', JSON.stringify(levels))
    } catch {}
  }
  function mixer(parent) {
    parent.replaceChildren()
    Object.keys(levels).forEach((k, i) => {
      const l = document.createElement('label'),
        s = document.createElement('input'),
        out = document.createElement('span')
      s.type = 'range'
      s.value = levels[k]
      out.textContent = s.value + '%'
      s.oninput = () => {
        set(k, s.value)
        out.textContent = s.value + '%'
      }
      l.append(labels[i], s, out)
      parent.append(l)
    })
    const b = document.createElement('button')
    b.textContent = 'Сбросить настройки'
    b.onclick = () => {
      for (const k in defaults) set(k, defaults[k])
      mixer(parent)
    }
    parent.append(b)
  }
  function focus() {
    if (!ctx) return
    if (paused || document.hidden) ctx.suspend().catch(() => {})
    else ctx.resume().catch(() => {})
  }
  function unlock() {
    if (ctx) {
      if (ctx.state !== 'running') focus()
      return ready
    }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC || !AC.prototype.createStereoPanner) return
    ctx = new AC({ latencyHint: 'interactive' })
    const limit = ctx.createDynamicsCompressor()
    limit.threshold.value = -5
    limit.knee.value = 3
    limit.ratio.value = 18
    limit.attack.value = 0.002
    limit.release.value = 0.13
    limit.connect(ctx.destination)
    for (const k in levels) {
      bus[k] = ctx.createGain()
      bus[k].gain.value = enabled ? levels[k] / 100 : 0
      bus[k].connect(k === 'master' ? limit : bus.master)
    }
    duck = ctx.createGain()
    duck.connect(bus.music)
    focus()
    const decoder = window.OfflineAudioContext ? new OfflineAudioContext(1, 1, 24000) : ctx
    const load = async (file) => {
      const r = await fetch('audio/' + file)
      if (!r.ok) throw Error(file)
      return decoder.decodeAudioData(await r.arrayBuffer())
    }
    ready = Promise.all([fetch('audio/bank.json').then((r) => r.json()), load('bank.wav')])
      .then(([t, b]) => {
        table = t
        buffers.bank = b
        return Promise.all(loopNames.map(async (k) => (buffers[k] = await load(k + '.ogg'))))
      })
      .then(() => {
        if (phase === 'battle') startLoops()
      })
      .catch((e) => console.warn('Audio bank', e))
    return ready
  }
  function finish(s) {
    if (!sources.delete(s)) return
    s.stop()
    s.disconnect()
    s.vol.disconnect()
    s.pan.disconnect()
  }
  function stop() {
    if (duck) {
      duck.gain.cancelScheduledValues(ctx.currentTime)
      gain(duck, 1)
    }
    for (const s of sources) {
      s.retired = true
      s.priority = 5
      gain(s.vol, 0, 0.008)
      s.stop(ctx.currentTime + 0.045)
    }
    for (const k in loops) delete loops[k]
    steps = []
    seen = new WeakMap()
    nextUpdate = 0
    lastStrike = lastVoice = -10
  }
  function node(k, channel, level, pan, priority) {
    if (sources.size >= 28) {
      let victim
      for (const v of sources)
        if ((v.retired || !v.loop) && (!victim || v.priority > victim.priority)) victim = v
      if (!victim || victim.priority < priority) return
      finish(victim)
    }
    const s = ctx.createBufferSource()
    s.buffer = buffers[k]
    s.priority = priority
    s.vol = ctx.createGain()
    s.pan = ctx.createStereoPanner()
    s.vol.gain.value = level
    s.pan.pan.value = pan
    s.connect(s.vol)
      .connect(s.pan)
      .connect(channel === 'music' ? duck : bus[channel])
    sources.add(s)
    s.onended = () => finish(s)
    return s
  }
  const stereo = (p) =>
    Math.max(-0.72, Math.min(0.72, (((p - cx) * scale) / Math.max(1, innerWidth)) * 1.45))
  function play(key, layer, level = 1, pan = 0, rate = 1, channel = 'sfx', priority = 2, code = '') {
    if (!enabled || muted.has(layer) || !table?.[key] || paused || document.hidden) return
    const list = table[key],
      i = (variant[key] = ((variant[key] ?? -1) + 1) % list.length)
    const mixLevel = channel === 'sfx' && code === '5s4' ? level * 0.7 : level
    const [offset, length] = list[i],
      s = node('bank', channel, mixLevel, pan, priority)
    if (!s) return
    const speed = rate * (list.length > 1 ? [1, 0.976, 1.029, 0.991, 1.016][i] : 1)
    s.playbackRate.value = speed
    s.start(0, offset, length)
    if (channel === 'announcer' || (layer === 'Impact' && (level > 0.36 || code === '1s3'))) {
      const t = ctx.currentTime
      duck.gain.cancelScheduledValues(t)
      duck.gain.setTargetAtTime(0.42, t, 0.018)
      duck.gain.setTargetAtTime(1, t + (channel === 'announcer' ? 0.65 : 0.12), 0.18)
    }
    if (api.listen)
      api.listen({
        key,
        layer,
        code,
        channel,
        offset,
        length,
        speed,
        level: mixLevel,
        pan,
        time: timeline,
        at: performance.now(),
      })
  }
  function startLoops() {
    if (!buffers.fire || loopNames.some((k) => !buffers[k]) || loops.pulse || !enabled) return
    const t = ctx.currentTime + 0.025
    for (const [i, k] of loopNames.entries()) {
      if (i >= 3 && !temple.live) continue
      const s = node(k, i < 3 ? 'music' : 'arena', 0, 0, 1)
      if (!s) continue
      loops[k] = s
      s.loop = true
      s.start(t)
    }
  }
  function scene(name) {
    if (name === phase && name === 'menu') return
    stop()
    timeline = 0
    phase = name
    introBeat = 0
    if (paused) {
      paused = false
      focus()
    }
    if (name === 'battle') {
      startLoops()
      if (!lab || window.audioStudio?.duelMode) play('fight', 'Announcer', 0.56, 0, 1, 'announcer', 0)
    }
    if (name === 'win' || name === 'lose') {
      play(name, 'Music', 0.38, 0, 1, 'music')
      play(name === 'win' ? 'victory' : 'defeat', 'Announcer', 0.6, 0, 1, 'announcer', 0)
      play('vox' + id, 'Voice', 0.22, 0, name === 'win' ? 1.18 : 0.78, 'voice')
    }
  }
  function intro(t, a, b) {
    while (introBeat < 3 && t >= [0, 2, 4.16][introBeat]) {
      const beat = introBeat++,
        i = beat ? b : a
      play(beat === 2 ? 'vs' : 'air', 'Interface', 0.31, beat === 2 ? 0 : beat ? 0.42 : -0.42, 1.25, 'ui')
      if (beat < 2) play('vox' + i, 'Voice', 0.31, beat ? 0.32 : -0.32, 1, 'voice')
    }
  }
  function motion(a) {
    if (!enabled || !table) return
    const code = id + 1 + (a.skill ? 's' : 'b') + (a.k + 1),
      cfg = pilots[code]
    if (!cfg) return
    const pan = stereo(x),
      prev = seen.get(a) ?? -1
    if (prev < 0) {
      play('step', 'Anticipation', 0.18, pan, 0.83, 'sfx', 2, code)
      if (a.skill && ctx.currentTime - lastVoice > 0.85) {
        play('vox' + id, 'Voice', 0.23, pan, 1.08, 'voice', 2, code)
        lastVoice = ctx.currentTime
      }
    }
    for (const track of trailConfig[code].tracks)
      if (!track.lane && prev < track.start && a.t >= track.start) {
        const stretch = code === '8s2' ? 0.7 : 1
        play('air', 'Whoosh', 0.32 * stretch, pan, cfg[3], 'sfx', 1, code)
        if (id === 0 || id === 4 || id === 7) play('sig' + id, 'Character', 0.14 * stretch, pan, 1.3, 'sfx', 2, code)
      }
    seen.set(a, a.t)
  }
  function hit(slot) {
    const now = performance.now()
    if (!enabled || !table) return
    const code =
      id + 1 + (slot != null ? 's' + (slot + 1) : action && !action.skill ? 'b' + (action.k + 1) : '')
    const cfg = pilots[code]
    if (!cfg) return
    const [, r, v] = cfg,
      p = stereo(enemy)
    const contact = code === '1s3' ? v * 0.8 : v
    lastStrike = ctx.currentTime
    play('crack', 'Impact', 0.45 * contact, p, r, 'sfx', 0, code)
    play('body', 'Body', 0.52 * contact, p, r, 'sfx', 0, code)
    play('sig' + id, 'Character', 0.54 * contact, p, r, 'sfx', 1, code)
    play('sig' + id, 'Tail', 0.14 * contact, p * 0.68, r * 0.66, 'sfx', 2, code)
    if (id === 5 || id === 6) play('land', 'Ground', 0.32, p, 0.82, 'sfx', 1, code)
    if (v > 0.8 && lastStrike - lastVoice > 0.32) {
      play('vox' + opponentId(), 'Voice', 0.25, p, 0.8, 'voice', 2, code)
      lastVoice = lastStrike
    }
    api.dispatchMs = performance.now() - now
  }
  function tick() {
    if (!enabled || !ctx || phase !== 'battle' || paused || document.hidden) return
    const t = ctx.currentTime
    for (let n = 0; n < 2; n++) {
      const i = n ? opponentId() : id,
        p = n ? enemy : x,
        pose = n ? victimPose : verticalPose
      const state = (steps[i] ??= { x: p, air: false, d: 0 })
      const air = !!(pose?.airborne || falls[i])
      if (air !== state.air)
        play(air ? 'air' : 'land', air ? 'Whoosh' : 'Ground', air ? 0.12 : 0.26, stereo(p), 1.35, 'sfx', 2)
      state.d += Math.abs(p - state.x)
      if (state.d > 0.54) {
        if (!air && i !== 1 && !(n ? duel?.attack : action))
          play('step', 'Ground', 0.19, stereo(p), i === 5 ? 0.7 : 1, 'sfx', 3)
        state.d = 0
      }
      state.air = air
      state.x = p
    }
    if (t < nextUpdate || !loops.pulse) return
    nextUpdate = t + 0.12
    const critical = hp <= 25 || (duel && duel.health[id] <= 25)
    gain(loops.pulse.vol, 0.39, 0.2)
    gain(loops.drums.vol, critical || t - lastStrike < 2 || action || duel?.attack ? 0.42 : 0.09, 0.32)
    gain(loops.bell.vol, critical ? 0.24 : 0, 0.38)
    for (const [k, pos] of [
      ['falls', [-7.8, -4.49, 0, 6.1, 9]],
      ['forest', [0]],
      ['fire', [-9.2, -5.7, -1.69, 1.69, 5.7, 9.2]],
    ]) {
      const s = loops[k]
      if (!s) continue
      const p = pos.reduce((a, b) => (Math.abs(a - cx) < Math.abs(b - cx) ? a : b))
      s.pan.pan.setTargetAtTime(k === 'forest' ? 0 : stereo(p), t, 0.24)
      gain(s.vol, (k === 'forest' ? 0.45 : k === 'falls' ? 0.31 * 0.6 : 0.31) / (1 + 0.12 * Math.abs(p - cx)), 0.26)
    }
  }
  const api = {
    advance(dt) {
      if (lab) timeline += dt * 1000
    },
    rocket(pos) {
      play('air', 'Whoosh', 0.42, stereo(pos), 1.37, 'sfx', 1, '2s3')
      play('sig1', 'Character', 0.33, stereo(pos), 1.6, 'sfx', 1, '2s3')
    },
    pilots,
    levels,
    muted,
    unlock,
    mixer,
    scene,
    play,
    motion,
    hit,
    tick,
    intro,
    pause(v) {
      paused = v
      focus()
    },
    enable(v) {
      enabled = v
      if (ctx) for (const k in levels) gain(bus[k], v ? levels[k] / 100 : 0)
      if (v && phase === 'battle') startLoops()
    },
    info: () => ({
      sources: sources.size,
      phase,
      state: ctx?.state,
      bytes: Object.values(buffers).reduce((a, b) => a + b.length * 4, 0),
    }),
  }
  document.addEventListener('visibilitychange', focus)
  for (const event of ['pointerdown', 'keydown']) document.addEventListener(event, unlock, true)
  document.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('button')
      if (!b) return
      const back = /назад|отмен|меню/i.test(b.textContent)
      play(back ? 'back' : 'tap', 'Interface', 0.21, 0, 1, 'ui', 3)
    },
    true,
  )
  return api
})()
