// Only the lab constructs this adapter. No new AudioContext or changes to game defaults.
export class AnnouncerManager {
  constructor({ ctx, bus }, registry) {
    this.ctx = ctx
    this.bus = bus
    this.registry = registry
    this.duck = 4
    this.priority = { ko: 0, fight: 1, win: 2, lose: 2, tung: 4, bella: 4, vs: 4, again: 5 }
    this.beds = {}
    for (const name of ['music', 'arena', 'sfx']) {
      const g = ctx.createGain()
      g.connect(bus[name])
      this.beds[name] = g
    }
  }
  async decode(path) {
    const r = await fetch(path)
    if (!r.ok) throw Error(path)
    return this.ctx.decodeAudioData(await r.arrayBuffer())
  }
  async prepare(profile) {
    const token = (this.loading = Symbol())
    if (profile === this.profile) return
    const buffer = await this.decode(profile === 'D-Quake' ? '../assets/audio/announcer.wav' : 'bank/' + profile + '.wav')
    if (token === this.loading) {
      this.buffer = buffer
      this.profile = profile
    }
  }
  source(buffer, dest) {
    const s = this.ctx.createBufferSource(),
      g = this.ctx.createGain()
    s.buffer = buffer
    s.connect(g).connect(dest)
    s.onended = () => {
      s.disconnect()
      g.disconnect()
    }
    return { s, g }
  }
  fade(node) {
    if (!node) return
    const t = this.ctx.currentTime
    node.g.gain.setTargetAtTime(0, t, 0.004)
    node.s.stop(t + 0.022)
  }
  reduce(length) {
    const t = this.ctx.currentTime
    for (const name of ['music', 'arena']) {
      const gain = this.beds[name].gain
      gain.cancelScheduledValues(t)
      if (length) gain.setTargetAtTime(10 ** (-(name === 'music' ? this.duck : 2.5) / 20), t, 0.022)
      gain.setTargetAtTime(1, t + length, 0.095)
    }
  }
  stop() {
    this.pending = null
    this.fade(this.live)
    this.live = null
    this.reduce(0)
    for (const stem of this.stems || []) this.fade(stem)
    this.stems = []
  }
  play(key, manual = false) {
    const old = this.live
    if (!manual && old) {
      if (old.key === 'ko' && (key === 'win' || key === 'lose')) {
        this.pending = key
        return
      }
      if (key === old.key || this.priority[key] > this.priority[old.key]) return
    }
    this.fade(old)
    this.pending = null
    const live = (this.live = this.source(this.buffer, this.bus.announcer))
    const [offset, length] = this.registry.banks[this.profile][key]
    live.key = key
    const cleanup = live.s.onended
    live.s.onended = () => {
      cleanup()
      if (this.live !== live) return
      this.live = null
      if (this.pending) this.play(this.pending)
    }
    this.reduce(length)
    live.s.start(this.ctx.currentTime + (old ? 0.018 : 0), offset, length)
    this.oncue?.(key, offset, length)
  }
  async loadMatch() {
    return (this.match ??= Promise.all(['music', 'arena', 'effects'].map((k) => this.decode(k + '.ogg'))))
  }
  startStems(buffers, position) {
    this.stems = buffers.map((buffer, i) => {
      const node = this.source(buffer, this.beds[['music', 'arena', 'sfx'][i]])
      node.s.start(0, position)
      return node
    })
  }
}
