// Coordinates follow temple.js (mist and fire emitters) and the planted rear ledge.
window.arenaAudioProfiles = {
  roof: {
    id: 'roof',
    surface: 'roof',
    room: 'Dry',
    sources: {},
    base: [],
    events: {},
    levels: {},
    falloff: 0,
    fadeIn: 0.32,
    fadeOut: 0.045,
  },
  temple: {
    id: 'temple',
    base: ['wind', 'insects'],
    events: { bird: [10, 30], gust: [15, 40], call: [30, 90], branch: [8, 20], ember: [5, 16] },
    levels: { water: 35, nature: 25, wind: 20, fire: 18, wildlife: 15, foliage: 12 },
    falloff: 0.095,
    fadeIn: 0.32,
    fadeOut: 0.045,
    surface: 'Stone',
    room: 'Hybrid',
    sources: {
      water: { x: [-7.8, -4.49, -1, 0.1, 1, 6.1, 9], z: -4.72, y: 0.38 },
      fire: { x: [-9.2, -5.7, -1.69, 1.69, 5.7, 9.2], z: -2.16, y: 1 },
      foliage: { x: [-9, -6, -2, 2, 6, 9], z: -2.02, y: 2 },
      wildlife: { x: [-8, -4, 4, 8], z: -9, y: 5 },
    },
  },
}
window.createSoundscape = (ctx, out, load, legacy) => {
  const profile = arenaAudioProfiles.temple,
    map = profile.sources
  const defaults = {
    mode: 'H',
    quality: null,
    room: profile.room,
    surface: profile.surface,
    solo: '',
    base: 100,
    spatial: 100,
    events: 100,
    contact: 100,
    reverb: 100,
    ...profile.levels,
  }
  const opt = { ...defaults },
    bank = {},
    voices = new Set()
  const files =
    'wind insects flow impact spray distance flame leaves bird0 bird1 bird2 branch ember call'.split(' ')
  const intervals = profile.events
  let seed = crypto.getRandomValues(new Uint32Array(1))[0],
    active = false,
    tier = 1,
    next = 0,
    listener = 0,
    windTime = 0,
    gust = -10,
    stamp = 0,
    loaded = false
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const due = {}
  const ready = Promise.all(files.map(async (k) => (bank[k] = await load('jungle/' + k + '.ogg'))))
    .then(() => {
      loaded = true
      if (active) build()
    })
    .catch((e) => console.warn('Jungle audio', e))
  const gain = (v = 0) => {
    const n = ctx.createGain()
    n.gain.value = v
    return n
  }
  const smooth = (p, v, t = 0.19) => p.setTargetAtTime(v, ctx.currentTime, t)
  const master = gain(),
    mix = gain(1),
    contact = ctx.createBiquadFilter(),
    send = gain(),
    delay = ctx.createDelay(0.15),
    tone = ctx.createBiquadFilter(),
    feedback = gain(),
    wet = gain()
  contact.type = 'bandpass'
  contact.connect(send).connect(mix)
  mix.connect(master).connect(out)
  mix.connect(delay).connect(tone).connect(feedback).connect(delay)
  tone.connect(wet).connect(master)
  const rooms = {
    Dry: [0.05, 0, 0, 4000],
    'Open Jungle': [0.082, 0.2, 0.11, 2900],
    'Stone Temple': [0.063, 0.45, 0.21, 5200],
    Hybrid: [0.074, 0.34, 0.155, 3800],
  }
  const quality = () => (opt.mode === 'I' ? 0 : (opt.quality ?? tier))
  const combined = () => ['H', 'I', 'G'].includes(opt.mode)
  function acoustics() {
    const [time, tail, amount, hz] = rooms[opt.room]
    smooth(delay.delayTime, time)
    smooth(feedback.gain, active ? tail * [0.62, 1, 1.12][quality()] : 0)
    smooth(tone.frequency, hz)
    smooth(wet.gain, combined() ? (amount * opt.reverb) / 100 : 0)
    smooth(contact.frequency, opt.surface === 'Stone' ? 540 : 1540)
    contact.Q.value = opt.surface === 'Stone' ? 2.2 : 0.88
    smooth(send.gain, combined() && !opt.solo ? opt.contact * 0.0028 : 0)
  }
  function voice(key, group, layer, level, points, loop = true, offset = 0) {
    const buffer = bank[key] || legacy[key]
    if (!buffer || (opt.solo && opt.solo !== key)) return
    const s = ctx.createBufferSource(),
      vol = gain(),
      pan = ctx.createStereoPanner()
    const filter = points && quality() && opt.mode !== 'A' ? ctx.createBiquadFilter() : null
    s.buffer = buffer
    s.loop = loop
    s.playbackRate.value = loop ? 1 + offset * 0.012 : 0.92 + 0.16 * rand()
    const v = { key, group, layer, level, points, s, vol, pan, filter }
    voices.add(v)
    s.connect(vol).connect(pan)
    if (filter) pan.connect(filter).connect(mix)
    else pan.connect(mix)
    s.onended = () => {
      voices.delete(v)
      for (const n of [s, vol, pan, filter]) n?.disconnect()
    }
    s.start(0, offset * buffer.duration)
  }
  function retire() {
    for (const v of voices)
      if (!v.done) {
        v.done = true
        smooth(v.vol.gain, 0, 0.026)
        v.s.stop(ctx.currentTime + 0.15)
      }
  }
  function plan(k, t) {
    const [lo, hi] = intervals[k]
    due[k] = t + lo + rand() * (hi - lo)
  }
  function event(k) {
    if (!active || !loaded) return
    if (k === 'gust') {
      gust = ctx.currentTime
      next = 0
      update(listener, windTime)
      return
    }
    const group = k === 'ember' ? 'fire' : k === 'branch' ? 'foliage' : 'wildlife'
    const points = map[group].x
    if ([...voices].filter((v) => !v.done && !v.s.loop).length >= quality() + 1) return
    voice(
      k,
      group,
      'events',
      k === 'call' ? 0.43 : 0.69,
      [points[Math.floor(rand() * points.length)]],
      false,
    )
  }
  function build() {
    retire()
    acoustics()
    if (!active) return
    const q = quality(),
      mode = opt.mode,
      all = 'FGHI'.includes(mode)
    if (mode === 'A' || !loaded) {
      for (const [k, l, x] of [
        ['forest', 0.45, [0]],
        ['falls', 0.186, [-7.8, -4.49, 0, 6.1, 9]],
        ['fire', 0.31, map.fire.x],
      ])
        voice(k, null, null, l, x)
      next = 0
      update(listener, windTime)
      return
    }
    const group = (key, g, level, parts) => {
      const xs = map[g].x
      for (let i = 0; i < parts; i++)
        voice(
          key,
          g,
          'spatial',
          level / Math.sqrt(parts),
          xs.slice(Math.round((i * xs.length) / parts), Math.round(((i + 1) * xs.length) / parts)),
          true,
          i / parts,
        )
    }
    if (all || 'BD'.includes(mode)) {
      voice(profile.base[0], 'wind', 'base', 0.74)
      voice(profile.base[1], 'nature', 'base', 0.42)
    }
    if (all || mode === 'C') {
      group('flow', 'water', q ? 0.42 : 0.51, q ? 2 : 1)
      if (q || opt.solo === 'impact') group('impact', 'water', 0.24, 1)
      if (q === 2 || opt.solo === 'spray') group('spray', 'water', 0.13, 2)
      if (q === 2 || opt.solo === 'distance') voice('distance', 'water', 'spatial', 0.16)
    }
    if (all || mode === 'D') group('leaves', 'foliage', 0.65, q === 2 ? 2 : 1)
    if (all || mode === 'E') group('flame', 'fire', 0.92, [1, 2, 3][q])
    for (const k in intervals) plan(k, ctx.currentTime)
    if (opt.solo && /^(bird|call|branch|ember)/.test(opt.solo)) event(opt.solo)
    next = 0
    update(listener, windTime)
  }
  function update(x, w) {
    const t = ctx.currentTime
    if (!active || t < next) return
    next = t + 0.1
    listener = x
    windTime = w
    const mode = opt.mode,
      q = quality()
    if (loaded && !opt.solo && 'DEHI'.includes(mode))
      for (const k in intervals) {
        if (t < due[k]) continue
        plan(k, t)
        if (
          (mode === 'E' && k !== 'ember') ||
          (mode === 'D' && k === 'ember') ||
          (!q && ['branch', 'call'].includes(k))
        )
          continue
        event(k === 'bird' ? 'bird' + Math.floor(rand() * 3) : k)
      }
    const wind =
      1 + 0.14 * Math.sin(0.96 * w) + 0.04 * Math.sin(2.8 * w) + 0.36 * Math.exp(-((t - gust - 2) ** 2) / 2)
    for (const v of voices) {
      if (v.done) continue
      let a = v.level,
        p = 0
      if (v.group) {
        a *= (opt[v.group] * opt[v.layer]) / 10000
        if (v.key === 'wind' || v.key === 'leaves') a *= wind
        if (v.points) {
          const z = map[v.group].z
          let sum = 0,
            d = 0
          for (const point of v.points) {
            const dx = point - x,
              dist = Math.hypot(dx, z),
              weight = 1 / (dist * dist)
            sum += weight
            p += (weight * dx) / dist
            d += weight * dist
          }
          d /= sum
          p = (0.88 * p) / sum
          a *= 1 / (1 + profile.falloff * (d - Math.abs(z)))
          if (v.filter) smooth(v.filter.frequency, Math.max(1800, 10200 / (1 + 0.15 * d)))
        }
      } else {
        const point = v.points.reduce((a, b) => (Math.abs(a - x) < Math.abs(b - x) ? a : b))
        p =
          v.key === 'forest'
            ? 0
            : Math.min(0.72, Math.max(-0.72, (((point - x) * scale) / Math.max(1, innerWidth)) * 1.45))
        a /= 1 + 0.12 * Math.abs(point - x)
      }
      smooth(v.vol.gain, a, v.s.loop ? 0.24 : 0.024)
      smooth(v.pan.pan, p, v.s.loop ? 0.21 : 0.02)
    }
  }
  return {
    ready,
    defaults,
    opt,
    map,
    files,
    update,
    event,
    configure(changes) {
      const rebuild = ['mode', 'quality', 'solo'].some((k) => k in changes && changes[k] !== opt[k])
      Object.assign(opt, changes)
      if (rebuild) build()
      else acoustics()
    },
    start(q, intro) {
      const changed = tier !== q
      tier = q
      if (!active || changed) {
        active = true
        stamp++
        build()
      }
      smooth(master.gain, intro ? 0.64 : 1, profile.fadeIn)
    },
    stop() {
      if (!active) return
      active = false
      stamp++
      retire()
      acoustics()
      smooth(master.gain, 0, profile.fadeOut)
    },
    surface(node) {
      if (active && combined() && !opt.solo) node.connect(contact)
    },
    duck(seconds) {
      if (!active || !['H', 'I'].includes(opt.mode)) return
      const t = ctx.currentTime
      mix.gain.cancelScheduledValues(t)
      mix.gain.setTargetAtTime(0.68, t, 0.039)
      mix.gain.setTargetAtTime(1, t + seconds, 0.29)
    },
    stats: () => ({
      active,
      loaded,
      quality: quality(),
      listener,
      voices: voices.size,
      bytes: Object.values(bank).reduce((a, b) => a + b.length * 4, 0),
      stamp,
    }),
  }
}
