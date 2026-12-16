if (new URLSearchParams(location.search).has('audioLab')) {
  const liveAI = tickDuel
  // The target needs to intersect the authored attack height. No hit is injected.
  const targets = {
    '1b1': 3,
    '1b3': 3,
    '2b1': 2,
    '2b2': 2,
    '2b4': 2,
    '3b3': 4,
    '6b1': 2,
    '6b2': 3,
    '6b4': 2,
    '7b1': 3,
    '7b2': 2,
    '8b1': 2,
    '8b2': 2,
    '8b3': 6,
    '8b4': 3,
    '1s2': 2,
  }
  let clock = 0,
    stopAt = Infinity,
    dodge = false
  window.audioStudio = {
    explore(center) {
      if (!new URLSearchParams(location.search).has('soundLab')) return
      this.center = center
      this.duelMode = false
      tickDuel = () => {}
      startDuel(2, 4)
    },
    advance(dt) {
      if (this.center != null) {
        x = this.center - 1.6
        enemy = this.center + 1.6
      }
      clock += dt
      if (dodge && action?.salvoZone) {
        enemy += action.dir * 2
        dodge = false
      }
      if (clock >= stopAt) {
        stopAt = Infinity
        if (action && !action.pairedThrow) beginReaction(id, 'medium')
      }
    },
    get elapsed() {
      return clock
    },
    get done() {
      return !action && !missiles.length && !duel?.attack && clock > 0.45
    },

    ready: loaded.then(() => new Promise((resolve) => setTimeout(resolve, 0))).then(() => temple.load()),
    prepare: () => temple.load(),
    names,
    skills,
    normal,
    run(code, miss = false, right = false, duelMode = false, interrupt = false) {
      this.center = null
      clock = 0
      stopAt = interrupt ? 0.08 : Infinity
      dodge = miss && code === '2s4'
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
      startDuel(i, targets[code] ?? (i === 3 ? 2 : i === 0 ? 1 : 0))
      const evadeComet = rebalance && miss && code === '1s3'
      const gap = evadeComet ? 2 : miss && code !== '1s3' ? 5.4 : 0.015
      x = ((right ? 1 : -1) * (contactSpacing + gap)) / 2
      enemy = -x
      if (!miss && code === '8b4') {
        // Counter the shark's spin while it closes the gap.
        asOpponent(() => launch({ skill: true, k: 2 }))
        tickDuel = (dt) =>
          asOpponent(() => {
            if (action && tickMove(action, attackDelta(dt))) action = null
          })
      }
      if (miss && ['1s4', '3s1', '5s1', '6s1', '7s1'].includes(code))
        victimPose = { clip: 'GroundPress', time: 0.25 }
      else if (miss && !dodge && !evadeComet)
        victimPose = { clip: 'HalfJump', time: 0.26, heightFraction: 0.62, airborne: true }
      launch({ skill: code[1] === 's', k: +code[2] - 1 })
      if (evadeComet) {
        // The new target is acquired in flight. Use a real retreating jump.
        const comet = action
        let sent = false
        tickDuel = (dt) => {
          // The CPU moves before the player attack in this direction of the duel.
          if (!(comet.flightTime >= dt - 1e-8)) return
          asOpponent(() => {
            jumpDirection = comet.dir
            jumpRequested = !sent
            sent = true
            updateMovement(dt)
          })
        }
      } else if (miss && code === '1s3') enemy += right ? -3 : 3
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
if (new URLSearchParams(location.search).has('characterLab')) import('./character-studio.js')
