if (new URLSearchParams(location.search).has('audioLab')) {
  const liveAI = tickDuel
  window.audioStudio = {
    ready: loaded.then(() => new Promise((resolve) => setTimeout(resolve, 0))).then(() => temple.load()),
    prepare: () => temple.load(),
    names,
    skills,
    normal,
    run(code, miss = false, right = false, duelMode = false) {
      this.duelMode = duelMode
      const i = +code[0] - 1
      duel = null
      botMatch = null
      tickDuel = liveAI
      if (duelMode) {
        startDuel(i)
        return
      }
      tickDuel = () => {}
      startDuel(i, i === 3 ? 2 : i === 0 ? 1 : 0)
      const gap = miss && code !== '1s3' ? 5.4 : 0.015
      x = ((right ? 1 : -1) * (contactSpacing + gap)) / 2
      enemy = -x
      if (miss) victimPose = { clip: 'HalfJump', time: 0.26, heightFraction: 0.62, airborne: true }
      launch({ skill: code[1] === 's', k: +code[2] - 1 })
      if (miss && code === '1s3') enemy += right ? -3 : 3
    },
    stop() {
      if (!active) return
      tickDuel = liveAI
      active = false
      finishing = null
      choose()
    },
  }
}
