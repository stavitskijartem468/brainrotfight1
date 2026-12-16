export const layers = ['drums', 'bass', 'melody', 'air', 'extra', 'tension']
export function manager({ ctx, decoder, duck }, scores) {
  let key,
    bank,
    voices = [],
    origin = 0,
    offset = 0,
    state = -1,
    revision = 0
  const mix = layers.map(() => 1)
  const position = () =>
    bank ? (voices.length ? Math.max(0, ctx.currentTime - origin) : offset) % bank[0].duration : 0
  function stop() {
    offset = position()
    for (const { node, gain } of voices) {
      const t = ctx.currentTime
      gain.gain.cancelScheduledValues(t)
      gain.gain.setTargetAtTime(0, t, 0.009)
      node.stop(t + 0.06)
    }
    voices = []
  }
  function play(pos = offset) {
    if (!bank) return
    stop()
    offset = pos
    const t = ctx.currentTime + 0.065
    origin = t - pos
    voices = bank.map((buffer, i) => {
      const node = ctx.createBufferSource(),
        gain = ctx.createGain()
      node.buffer = buffer
      node.loop = true
      gain.gain.value = 0
      gain.gain.setTargetAtTime(level(i), t, 0.015)
      node.connect(gain).connect(duck)
      node.onended = () => {
        node.disconnect()
        gain.disconnect()
      }
      node.start(t, pos)
      return { node, gain }
    })
  }
  function level(i) {
    return i < 4 || state >= i - 3 ? mix[i] : 0
  }
  function fade(i, t, d) {
    const v = voices[i]
    if (!v) return
    v.gain.gain.cancelScheduledValues(ctx.currentTime)
    v.gain.gain.setTargetAtTime(level(i), t, d)
  }
  function intensity(hp) {
    const target = hp <= 20 ? 2 : hp <= 50 ? 1 : 0
    if (target === state) return
    state = target
    if (!voices.length) return
    const beat = 60 / scores[key].bpm,
      now = ctx.currentTime
    const next = origin + Math.ceil((now - origin) / beat) * beat
    for (const i of [4, 5]) fade(i, next, 0.12)
  }
  async function select(k) {
    const rev = ++revision
    if (key === k && bank) {
      play(0)
      return
    }
    const data = await Promise.all(
      layers.map(async (l) => {
        const r = await fetch(k + '-' + l + '.ogg')
        if (!r.ok) throw Error(l)
        return decoder.decodeAudioData(await r.arrayBuffer())
      }),
    )
    if (rev !== revision) return
    if (data.some((b) => b.length !== data[0].length)) throw Error('Разная длина дорожек')
    key = k
    bank = data
    play(0)
  }
  return {
    select,
    play,
    stop,
    intensity,
    position,
    layer(i, v) {
      mix[i] = v
      fade(i, ctx.currentTime, 0.03)
    },
    status: () => ({
      key,
      state,
      playing: !!voices.length,
      voices: voices.length,
      seconds: bank?.[0].duration,
      bytes: bank?.reduce((a, b) => a + b.length * b.numberOfChannels * 4, 0),
      mix,
    }),
  }
}
