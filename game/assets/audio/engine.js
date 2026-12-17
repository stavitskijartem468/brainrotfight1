// All times below are animation seconds. Only the damage hook can emit Impact.
window.arenaAudio = (() => {
  const announcerLab = document.currentScript?.hasAttribute("data-announcer-lab")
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
  const roster = {}
  const fighterCues = ['capy', 'croc', 'tung', 'shark', 'bella', 'elephant', 'fish', 'patapim']
  let announcerCues, announcerVoice
  function announce(key, next) {
    if (!announcerCues?.[key] || !enabled || paused || document.hidden || !levels.announcer || muted.has('Announcer')) return
    const previous = announcerVoice
    if (previous && !previous.finished) {
      if (previous.cue === 'ko') {
        if (key === 'win' || key === 'lose') previous.addEventListener('ended', () => {
          if (announcerVoice === previous && phase === key) announce(key, next)
        }, { once: true })
        if (key !== 'fight' && key !== 'again') return
      }
      gain(previous.vol, 0, 0.004)
      previous.stop(ctx.currentTime + 0.022)
    }
    const [offset, duration] = announcerCues[key]
    const voice = node('announcer', 'announcer', 0.78, 0, 0)
    if (!voice) return
    if (!monitorMuted.has('announcer')) api.soundscape?.duck(duration)
    announcerVoice = voice
    voice.cue = key
    if (next) voice.addEventListener('ended', () => {
      if (announcerVoice === voice && phase === key) announce(next)
    }, { once: true })
    const t = ctx.currentTime
    voice.start(t + (previous && !previous.finished ? 0.018 : 0), offset, duration)
    duck.gain.cancelScheduledValues(t)
    duck.gain.setTargetAtTime(api.score ? (monitorMuted.has('announcer') ? 1 : 10 ** (-api.score.db/20)) : 0.63, t, 0.022)
    duck.gain.setTargetAtTime(1, t + duration, 0.095)
    api.listen?.({key, channel: 'announcer', layer: 'Announcer', offset, length: duration, level: 0.78, speed: 1, pan: 0, time: timeline})
  }
  let pilotOnly = false
  const original = () => pilotOnly || api.original
  const releaseTimes = { '6s4': 0.18, '8s4': 0.28 }
  const launched = new WeakSet()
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
  const monitorMuted = new Set()
  const loopNames = ['pulse', 'drums', 'bell', 'falls', 'forest', 'fire']
  const gain = (node, value, time = 0.025) => node.gain.setTargetAtTime(value, ctx.currentTime, time)
  function set(k, v) {
    levels[k] = Number(v)
    if (k === 'arena') syncArena()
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
    if (announcerLab) {
      api.preview = { ctx, bus }
      return (ready = Promise.resolve())
    }
    const decoder = window.OfflineAudioContext ? new OfflineAudioContext(1, 1, 24000) : ctx
    const load = async (file) => {
      const r = await fetch('audio/' + file)
      if (!r.ok) throw Error(file)
      return decoder.decodeAudioData(await r.arrayBuffer())
    }
    if (lab && query.has('soundLab') && query.has('musicLab')) {
      api.score = {ctx, decoder, duck, db:4, moves:true, effects:true,
        volume: v => gain(bus.music, v / 100),
      }
    }
    if (typeof createSoundscape==='function' && (!lab || query.has('soundLab'))) {
      api.soundscape = createSoundscape(ctx, bus.arena, load, buffers)
      if (query.has('soundLab')) api.previewArena = value => {
        levels.arena = Number(value)
        gain(bus.arena, enabled ? levels.arena / 100 : 0)
        syncArena()
      }
    }
    ready = Promise.all([fetch('audio/bank.json').then((r) => r.json()), load('bank.wav')])
      .then(([t, b]) => {
        table = t
        buffers.bank = b
        return Promise.all([
          Promise.all([fetch('audio/identity.json').then((r) => r.json()), load('identity.wav')])
            .then(([rows, pcm]) => {
              buffers.identity = pcm
              Object.assign(table, rows)
            })
            .catch((e) => console.warn('Character audio', e)),
          ...(!lab || query.has('soundLab') ? [Promise.all([fetch('audio/announcer.json').then(r => r.json()), load('announcer.wav')])
            .then(([registry, pcm]) => {
              buffers.announcer = pcm
              announcerCues = registry.cues
            }).catch(error => console.warn('Announcer audio', error))] : []),
          api.soundscape?.ready,
          Promise.all(loopNames.map(async (k) => (buffers[k] = await load(k + '.ogg')))),
          Promise.all([fetch('audio/roster.json').then((r) => r.json()), load('roster.wav')])
            .then(([rows, pcm]) => {
              buffers.roster = pcm
              for (const [code, row] of Object.entries(rows)) {
                roster[code] = row
                table[code] = row.takes
              }
            })
            .catch((e) => console.warn('Roster audio', e)),
        ])
      })
      .then(() => {
        syncArena()
        if (phase === 'battle') startLoops()
      })
      .catch((e) => console.warn('Audio bank', e))
    return ready
  }
  function finish(s) {
    if (!sources.delete(s)) return
    s.finished = true
    s.stop()
    s.disconnect()
    s.vol.disconnect()
    s.pan.disconnect()
  }
  function stop(keepKnockout = false) {
    if (duck) {
      duck.gain.cancelScheduledValues(ctx.currentTime)
      gain(duck, 1)
    }
    for (const s of sources) {
      if (keepKnockout && s === announcerVoice && s.cue === 'ko') continue
      s.retired = true
      s.priority = 5
      gain(s.vol, 0, 0.008)
      s.stop(ctx.currentTime + 0.045)
    }
    for (const k in loops) delete loops[k]
    if (!keepKnockout) announcerVoice = null
    steps = []
    characters.reset()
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
  function play(
    key,
    layer,
    level = 1,
    pan = 0,
    rate = 1,
    channel = 'sfx',
    priority = 2,
    code = '',
    cursor = key,
    pick,
  ) {
    if (channel === 'announcer' && announcerCues) {
      announce(({victory: 'win', defeat: 'lose'})[key] ?? key)
      return
    }
    if (api.score && channel === 'sfx') {
      const movement = ['Footsteps','Body Impact','Body Movement','Surface','Character Loop','Ground'].includes(layer)
      if (!(movement ? api.score.moves : api.score.effects)) return
    }
    if (lab && api.solo && api.solo !== layer) return
    if (!enabled || muted.has(layer) || !table?.[key] || paused || document.hidden) return
    // Recovery cues must not advance the approved attacks' sample rotation.
    const list = table[key],
      i = pick ? pick(list.length) : (variant[cursor] = ((variant[cursor] ?? -1) + 1) % list.length)
    const mixLevel = channel === 'sfx' && code === '5s4' ? level * 0.7 : level
    const [offset, length] = list[i],
      s = node(pick ? 'identity' : roster[key] ? 'roster' : 'bank', channel, mixLevel, pan, priority)
    if (!s) return
    if (!code && ['Footsteps', 'Surface', 'Body Impact', 'Ground'].includes(layer) && levels.sfx && !monitorMuted.has('sfx'))
      api.soundscape?.surface(s.pan)
    const speed = rate * (!pick && list.length > 1 ? [1, 0.976, 1.029, 0.991, 1.016][i] : 1)
    s.playbackRate.value = speed
    if (key === '@motor') {
      s.loop = true
      s.loopStart = offset
      s.loopEnd = offset + length
      s.start(0, offset)
    } else s.start(0, offset, length)
    if (!api.score && (channel === 'announcer' || (layer === 'Impact' && (level > 0.36 || code === '1s3')))) {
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
    return s
  }
  const characters = window.characterSounds({
    stereo,
    original,
    allowed: () => enabled && buffers.identity && phase === 'battle' && !paused && !document.hidden,
    emit: (key, layer, level, pan, rate, channel, priority, pick) =>
      play(key, layer, level, pan, rate, channel, priority, '', key, pick),
  })
  function syncArena() {
    if (!api.soundscape) return
    if (enabled && levels.arena && temple.live && buffers.fire && (phase === 'intro' || phase === 'battle'))
      api.soundscape.start(temple.state.quality, phase === 'intro')
    else api.soundscape.stop()
  }
  function startLoops() {
    if (api.score) return
    if (!buffers.fire || loopNames.some((k) => !buffers[k]) || loops.pulse || !enabled) return
    const t = ctx.currentTime + 0.025
    for (const [i, k] of loopNames.entries()) {
      if (i >= 3 && (!window.temple?.live || api.soundscape)) continue
      const s = node(k, i < 3 ? 'music' : 'arena', 0, 0, 1)
      if (!s) continue
      loops[k] = s
      s.loop = true
      s.start(t)
    }
  }
  function scene(name, winner) {
    if (name === phase && name === 'menu' && !announcerVoice) return
    stop(name === 'win' || name === 'lose')
    timeline = 0
    phase = name
    api.score?.scene?.(name)
    syncArena()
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
      if (announcerCues) announce(name, fighterCues[winner] ? 'champ_' + fighterCues[winner] : undefined)
      else play(name === 'win' ? 'victory' : 'defeat', 'Announcer', 0.6, 0, 1, 'announcer', 0)
      if (!original() && buffers.identity) characters.present(id, name, 0)
      else play('vox' + id, 'Voice', 0.22, 0, name === 'win' ? 1.18 : 0.78, 'voice')
    }
  }
  function intro(t, a, b) {
    api.soundscape?.update(0, performance.now() / 1000)
    while (introBeat < 3 && t >= [0, 2, announcerCues ? 4 : 4.16][introBeat]) {
      const beat = introBeat++,
        i = beat ? b : a
      play(beat === 2 ? 'vs' : 'air', 'Interface', 0.31, beat === 2 ? 0 : beat ? 0.42 : -0.42, 1.25, 'ui')
      if (announcerCues) announce(beat === 2 ? 'vs' : fighterCues[i])
      else if (beat < 2 && !original() && buffers.identity) characters.present(i, 'intro', beat ? 0.32 : -0.32)
      else if (beat < 2) play('vox' + i, 'Voice', 0.31, beat ? 0.32 : -0.32, 1, 'voice')
    }
  }
  // The jaws close on the authored bite frame even if the target dodges.
  const biteFrame = { '1s1': 7 / 24, '2s1': 4 / 24, '4s1': 7 / 24 }
  // Use local move time, including slowdown. There are no pending attack timers.
  function scoreMotion(a, code, row) {
    if (pilotOnly) return
    const prev = seen.get(a) ?? -1,
      pan = stereo(x),
      v = row.weight
    const cross = (t) => prev < t && a.t >= t
    if (biteFrame[code]) {
      if (prev < 0) {
        if (id === 0) play('snuffle', 'Voice', 0.45, pan, 1.04, 'voice', 1, code)
        else play('growl', 'Voice', 0.44, pan, id === 1 ? 0.96 : 1.09, 'voice', 1, code)
        lastVoice = ctx.currentTime
      }
      if (id === 0 && cross(0.143)) play('snuffle', 'Voice', 0.51, pan, 0.9, 'voice', 1, code)
      if (cross(trailConfig[code].tracks[0].start))
        play('air', 'Whoosh', 0.095, pan, row.air, 'sfx', 2, code)
      if (cross(biteFrame[code]))
        play('jaws', 'Character', 0.39, pan, id === 0 ? 1.19 : id === 1 ? 0.84 : 1, 'sfx', 1, code)
      seen.set(a, a.t)
      return
    }
    if (code === '8s1') {
      for (const beat of [0.48, 0.82, 1.16])
        if (cross(beat))
          play(
            'stomp',
            'Ground',
            beat === 1.16 ? 0.64 : 0.55,
            pan,
            beat === 1.16 ? 0.88 : 1,
            'sfx',
            1,
            code,
          )
      seen.set(a, a.t)
      return
    }
    if (code === '6s2' || code === '6b3') {
      if (code === '6b3' && cross(0.021)) play('skid', 'Ground', 0.35, pan, 1.53, 'sfx', 2, code)
      if (code === '6s2' && !a.slideStop) {
        for (const at of [0.27, 0.46, 0.69, 0.92])
          if (cross(at)) play('skid', 'Ground', at === 0.92 ? 0.26 : 0.41, pan, 0.94, 'sfx', 2, code)
      }
      seen.set(a, a.t)
      return
    }
    if (code === '7s1') {
      if (cross(0.29)) play('glug', 'Anticipation', 0.23, pan, 1.27, 'sfx', 2, code)
      seen.set(a, a.t)
      return
    }
    if (prev < 0) {
      play('step', 'Anticipation', 0.09 + 0.085 * v, pan, 1.58 - v, 'sfx', 3, code)
      if (a.skill && v > 0.7 && ctx.currentTime - lastVoice > 0.85) {
        play('vox' + id, 'Voice', 0.17, pan, 1.06, 'voice', 2, code)
        lastVoice = ctx.currentTime
      }
    }
    const tracks = trailConfig[code].tracks
    const air = () => {
      play('air', 'Whoosh', 0.12 + 0.17 * v, pan, row.air, 'sfx', 2, code)
      play(code, 'Character', 0.06 + 0.077 * v, pan, 1.36, 'sfx', 2, code)
    }
    for (const track of tracks) if (!track.lane && cross(track.start)) air()
    const release = releaseTimes[code]
    if (release && cross(release)) air()
    if (!tracks.length && !release) {
      seen.set(a, a.t)
      return
    }
    const end = tracks.length ? tracks[tracks.length - 1].end : release + 0.12
    if (cross(end)) play('air', 'Tail', 0.075 * v, pan, row.air * 1.35, 'sfx', 1, code)
    seen.set(a, a.t)
  }
  function scoreHit(code, row) {
    if (pilotOnly) return
    const v = row.weight,
      pan = stereo(enemy),
      pitch = 1.63 - 0.85 * v
    const quick = ['2s4', '3s4', '4s3', '5s1', '7s2', '7s4', '8s1'].includes(code)
    const power = v * (quick ? 0.83 : 1)
    lastStrike = ctx.currentTime
    if (biteFrame[code]) {
      play('crunch', 'Impact', 0.48 * v, pan, pitch, 'sfx', 0, code)
      play('body', 'Body', 0.32 * v, pan, pitch, 'sfx', 1, code)
      return
    }
    if (code === '8s1') {
      play('land', 'Impact', 0.18, pan, 0.82, 'sfx', 0, code)
      return
    }
    if (code === '7s1') {
      play('glug', 'Impact', 0.34, pan, 1.61, 'sfx', 0, code)
      play('body', 'Body', 0.16, pan, 1.43, 'sfx', 1, code)
      return
    }
    play('crack', 'Impact', 0.37 * power, pan, pitch, 'sfx', 0, code)
    play(code, 'Character', 0.58 * power, pan, 1, 'sfx', 0, code)
    play('body', 'Body', (0.22 + 0.29 * v) * power, pan, pitch, 'sfx', 1, code)
    if (!quick && v > 0.54) play('sig' + id, 'Tail', 0.16 * v, pan * 0.78, pitch, 'sfx', 2, code)
    if (['sweep', 'slide', 'roll', 'stomp', 'bind'].includes(row.kind))
      play('land', 'Ground', 0.23 * power, pan, 0.95, 'sfx', 2, code)
    if (v >= 0.72 && lastStrike - lastVoice > 0.43) {
      play('vox' + opponentId(), 'Voice', 0.19 * damageReactionGain, pan, 0.9, 'voice', 2, code)
      lastVoice = lastStrike
    }
  }
  function motion(a) {
    if (!enabled || !table) return
    const code = id + 1 + (a.skill ? 's' : 'b') + (a.k + 1),
      cfg = pilots[code]
    if (!cfg) return roster[code] && scoreMotion(a, code, roster[code])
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
        if (id === 0 || id === 4 || id === 7)
          play('sig' + id, 'Character', 0.14 * stretch, pan, 1.3, 'sfx', 2, code)
      }
    seen.set(a, a.t)
  }
  function hit(slot, strength, ko) {
    if (ko || slot != null) api.soundscape?.duck(ko ? 0.8 : 0.16)
    const now = performance.now()
    if (!enabled || !table) return
    const code =
      id + 1 + (slot != null ? 's' + (slot + 1) : action && !action.skill ? 'b' + (action.k + 1) : '')
    const cfg = pilots[code]
    const before = lastVoice
    const reaction = () =>
      characters.damage(
        opponentId(),
        enemy,
        strength,
        ko,
        lastVoice !== before,
        cfg
          ? id === 5 || id === 6
          : ['sweep', 'slide', 'roll', 'stomp', 'bind'].includes(roster[code]?.kind),
      )
    if (!cfg) {
      if (roster[code]) scoreHit(code, roster[code])
      reaction()
      api.dispatchMs = performance.now() - now
      return
    }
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
      play('vox' + opponentId(), 'Voice', 0.25 * damageReactionGain, p, 0.8, 'voice', 2, code)
      lastVoice = lastStrike
    }
    reaction()
    api.dispatchMs = performance.now() - now
  }
  function tick() {
    if (!enabled || !ctx || phase !== 'battle' || paused || document.hidden) return
    const t = ctx.currentTime
    api.score?.health?.(Math.min(hp, duel?.health[id] ?? 100))
    api.soundscape?.update(cx, last / 1000)
    if (!original())
      for (const s of sources) {
        if (s.owner != null && !s.retired) {
          const target = stereo(s.owner === id ? x : enemy)
          if (Math.abs(target - (s.targetPan ?? s.pan.pan.value)) > 0.012) {
            s.targetPan = target
            s.pan.pan.setTargetAtTime(target, t, 0.075)
          }
        }
      }
    if (original())
      for (let n = 0; n < 2; n++) {
        const i = n ? opponentId() : id,
          p = n ? enemy : x,
          pose = n ? victimPose : verticalPose
        const state = (steps[i] ??= { x: p, air: false, d: 0 })
        const air = !!(pose?.airborne || falls[i])
        const low = pose?.clip === 'GroundPress',
          down = hitStates[i]?.strength === 'strong'
        const rate = [1.11, 1.25, 1.02, 1.29, 1.49, 0.7, 0.87, 0.79][i]
        if (!pilotOnly) {
          if (low && !state.low) play('air', 'Whoosh', 0.08, stereo(p), 2.1 * rate, 'sfx', 3)
          if (state.down && !down) play('step', 'Ground', 0.13, stereo(p), rate, 'sfx', 3, '', 'rise')
          if (
            state.down &&
            hitStates[i]?.pose?.time >= ([2, 4, 5, 7].includes(i) ? 0.2 : 0.26) &&
            !state.fell
          ) {
            play('land', 'Ground', 0.25 * damageReactionGain, stereo(p), rate, 'sfx', 2, '', 'fall')
            state.fell = true
          }
          if (!down) state.fell = false
          state.low = low
          state.down = down
        }
        if (air !== state.air)
          play(
            air ? 'air' : 'land',
            air ? 'Whoosh' : 'Ground',
            air ? 0.12 : 0.26,
            stereo(p),
            pilotOnly ? 1.35 : rate * 1.14,
            'sfx',
            2,
          )
        const retreat = (p - state.x) * (p - (n ? x : enemy)) > 0
        state.d += Math.abs(p - state.x)
        if (state.d > 0.54) {
          if (!air && !down && !hitStates[i] && !(n ? duel?.attack : action)) {
            if (i !== 1)
              play(
                'step',
                'Ground',
                retreat ? 0.155 : 0.19,
                stereo(p),
                rate * (retreat ? 0.91 : 1),
                'sfx',
                3,
              )
            else play('air', 'Whoosh', 0.09, stereo(p), 1.22, 'sfx', 3)
          }
          state.d = 0
        }
        state.air = air
        state.x = p
      }
    if (t < nextUpdate || !loops.pulse) return
    nextUpdate = t + 0.12
    const critical = hp <= 25 || (duel && duel.health[id] <= 25)
    if (lab && api.solo) {
      for (const s of Object.values(loops)) gain(s.vol, 0)
      return
    }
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
      gain(
        s.vol,
        (k === 'forest' ? 0.45 : k === 'falls' ? 0.31 * 0.6 : 0.31) / (1 + 0.12 * Math.abs(p - cx)),
        0.26,
      )
    }
  }
  const api = {
    characters,
    announce,
    confirmFighter: i => announce('pick_' + fighterCues[i]),
    original: false,
    monitor(channel, on) {
      if (on) monitorMuted.delete(channel)
      else monitorMuted.add(channel)
      if (ctx) gain(bus[channel], on && enabled ? levels[channel] / 100 : 0)
    },
    advance(dt) {
      if (lab) {
        timeline += dt * 1000
        window.audioStudio?.advance(dt)
      }
    },
    rocket(pos) {
      play('air', 'Whoosh', 0.42, stereo(pos), 1.37, 'sfx', 1, '2s3')
      play('sig1', 'Character', 0.33, stereo(pos), 1.6, 'sfx', 1, '2s3')
    },
    roster,
    baseline(value) {
      pilotOnly = value
    },
    cast(m) {
      if (!enabled || pilotOnly || !m.castSource || launched.has(m)) return
      launched.add(m)
      const code = id + 1 + 's' + (m.castSource.k + 1)
      if (!['1s4', '5s3', '7s1'].includes(code)) return
      const row = roster[code]
      if (!row) return
      const p = stereo(m.x),
        v = row.weight
      if (code === '7s1') {
        play('glug', 'Character', 0.54, p, 0.84, 'sfx', 1, code)
        return
      }
      play('air', 'Whoosh', 0.12 + 0.17 * v, p, row.air, 'sfx', 2, code)
      play(code, 'Character', 0.06 + 0.077 * v, p, 1.36, 'sfx', 2, code)
      play('sig' + id, 'Tail', 0.075 * v, p, row.air * 0.72, 'sfx', 3, code)
    },
    salvo(pos, index) {
      if (!pilotOnly) {
        play('air', 'Whoosh', 0.17, stereo(pos), roster['2s4']?.air || 2.95, 'sfx', 1, '2s4')
        play('2s4', 'Character', 0.1, stereo(pos), 1.6, 'sfx', 2, '2s4')
        if (index === 3) play('sig1', 'Tail', 0.095, stereo(pos), 1.14, 'sfx', 1, '2s4')
      }
    },
    landing(pos, i) {
      if (original() && !pilotOnly)
        play('land', 'Ground', 0.31 * damageReactionGain, stereo(pos), i === 5 ? 0.73 : 0.93, 'sfx', 1)
    },
    pilots,
    levels,
    muted,
    unlock,
    prepared: () => !!(buffers.bank && buffers.identity && buffers.announcer && buffers.roster && loopNames.every(k=>buffers[k])),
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
      syncArena()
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
