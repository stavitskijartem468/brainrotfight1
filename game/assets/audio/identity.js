const damageReactionGain = 0.7
// All clocks are game seconds. Keep audio randomness independent of gameplay RNG.
window.characterSounds = ({ emit, stereo, allowed, original }) => {
  let seed = Date.now() | 1
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const previous = {}
  const states = []
  let time = 0
  const state = (i) => (states[i] ??= { idle: time + 8 + 12 * random(), next: 0, heavy: 0 })
  // First foot plant modulo half a cycle, forward and reverse, sampled from rig tracks.
  // Sahur uses the zero crossing of the procedural stride instead of a clip.
  const profiles = [
    [0, 0, 0.135],
    [0, 0, 0],
    [0, 0, 0.17],
    [0.2, 0, 0.15],
    [0, 0, 0.098],
    [0, 0.25, 0.23],
    [0.25, 0.3, 0.155],
    [0.035, 0.05, 0.205],
  ]
  function fire(i, k, layer, level, priority = 3) {
    const s = state(i),
      key = '@' + (['stone', 'wet', 'motor'].includes(k) ? '' : i) + k
    const voice = layer === 'Character Voice'
    const sound = emit(
      key,
      layer,
      level * (0.95 + 0.1 * random()),
      s.pan ?? 0,
      1 + (voice ? 0.04 : 0.08) * (random() - 0.5),
      voice ? 'voice' : 'sfx',
      priority,
      (count) => {
        let take = Math.floor(random() * (count - (previous[key] == null ? 0 : 1)))
        if (take >= previous[key]) take++
        return (previous[key] = take % count)
      },
    )
    if (sound) sound.owner = i
    return sound
  }
  function voice(i, k, v, rank = 1) {
    const s = state(i)
    if ((s.dead && k !== 'ko') || (rank < 2 && time < s.next) || (rank === 2 && time < s.heavy)) return
    if (s.voice && !s.voice.retired && !s.voice.finished) {
      const old = s.voice,
        t = old.context.currentTime
      old.vol.gain.setTargetAtTime(0, t, 0.008)
      old.stop(t + 0.04)
    }
    s.voice = fire(i, k, 'Character Voice', v, rank >= 2 ? 1 : 3)
    s.next = time + (rank >= 2 ? 0.31 : 0.65)
    if (rank >= 2) s.heavy = time + 0.38
  }
  function react(i, pos, strength, ko, covered = false, ground = false) {
    if (!allowed() || original()) return
    const s = state(i)
    s.pan ??= stereo(pos)
    if (ko) {
      s.dead = true
      voice(i, 'ko', 0.45 * damageReactionGain, 3)
      return
    }
    if (ground) s.cover = time + 0.38
    if (covered) {
      s.next = time + 0.55
      s.heavy = time + 0.34
      return
    }
    if (strength === 'strong') voice(i, 'heavy', 0.36 * damageReactionGain, 2)
    else if (strength === 'throw' || ground) voice(i, 'fall', 0.26 * damageReactionGain)
    else if (strength === 'medium') voice(i, 'effort', 0.265 * damageReactionGain)
    else voice(i, 'light', 0.19 * damageReactionGain)
  }
  function motor(i, thrust) {
    const s = state(i)
    const m = (s.motor ??= fire(i, 'motor', 'Character Loop', 0, 1))
    if (!m || s.thrust === thrust) return
    s.thrust = thrust
    const now = m.context.currentTime
    m.playbackRate.setTargetAtTime(0.89 + 0.22 * thrust, now, 0.095)
    m.vol.gain.setTargetAtTime(thrust < 0 ? 0 : 0.062 + 0.042 * thrust, now, 0.085)
  }
  function present(i, k, pan) {
    const s = state(i)
    s.pan = pan
    fire(i, 'body', 'Body Movement', 0.105)
    voice(i, k, k === 'intro' ? 0.48 : 0.42, 3)
    if (i === 1 && !allowed()) {
      motor(i, k === 'lose' ? 0 : 1.55)
      const m = s.motor
      if (m) {
        const t = m.context.currentTime
        m.vol.gain.setTargetAtTime(0, t + 0.56, 0.22)
        m.stop(t + 1.85)
      }
    }
  }
  const body = (i, v) => fire(i, 'body', 'Body Movement', v)
  function contact(i, k, v) {
    const s = state(i)
    if (s.contact === time) return
    s.contact = time
    if (!(s.cover > time)) fire(i, k, 'Body Impact', v, 2)
  }
  function update(i, p, other, pose, attack, dir, dt) {
    const s = state(i),
      v = actors[i],
      hit = hitStates[i],
      strength = hit?.strength
    const dx = p - (s.x ?? p),
      air = !!(pose.airborne || falls[i]),
      back = dir * (other - p) < 0
    s.pan = (s.pan ?? stereo(p)) + (stereo(p) - (s.pan ?? stereo(p))) * (1 - Math.exp(-dt * 13))
    s.x = p
    const down = strength === 'strong' || strength === 'throw'
    if (i === 1) motor(i, attack || down || s.dead ? -1 : air ? 1.6 : dir && dx ? (back ? 0.46 : 1.18) : 0)
    if (hit && hit !== s.hit && !s.dead) {
      if (strength === 'throw' && !s.down && !s.damage) voice(i, 'fall', 0.28 * damageReactionGain)
      else if (!s.damage && !s.down && !s.hit) react(i, p, strength, false)
    }
    s.damage = false
    s.hit = hit
    if (down && !s.down) {
      s.fell = false
      s.rising = false
      body(i, 0.115 * damageReactionGain)
    }
    if (down && !s.fell && !air) {
      const t = hit.pose?.time ?? pose.time ?? 0
      const floorTime = strength === 'throw' ? 0.56 : [2, 4, 5, 7].includes(i) ? 0.45 : 0.34
      if (t >= floorTime - 1e-6) {
        contact(i, 'impact', 0.31 * damageReactionGain)
        s.fell = true
      }
    }
    if (
      s.down &&
      s.fell &&
      !s.dead &&
      !s.rising &&
      (!down || hit.pose?.time > (strength === 'throw' ? 0.67 : [2, 4, 5, 7].includes(i) ? 0.45 : 0.34))
    ) {
      s.rising = true
      body(i, 0.115)
      voice(i, 'rise', 0.22)
    }
    s.down = down
    if (air && !s.air && !attack && !hit && !falls[i]) {
      body(i, 0.14)
      voice(i, 'effort', 0.26)
    }
    if (!air && s.air && !attack && !down && !s.attack && i !== 1)
      contact(i, 'land', 0.16 + profiles[i][2] * 0.74)
    s.air = air
    s.attack = !!attack
    const low = pose.clip === 'GroundPress'
    if (low && !s.low && !attack) body(i, 0.078)
    s.low = low
    const free = !attack && !hit && !air && !pose.clip && !s.dead
    const walk = free && dir && Math.abs(dx) > 0.00001 && (i === 2 || v.name?.startsWith('Walk'))
    if (walk) {
      const [forward, reverse, volume] = profiles[i]
      // A neutral vertical pose supplies time=0, pinning some Walk actions.
      // Reconstruct their phase from actual travel at the game gait speed.
      const duration = v.anim?.getClip().duration
      if (!s.walk || s.back !== back) s.travel = 0
      s.travel += Math.abs(dx)
      const phase =
        i === 2
          ? v.stepPhase / (Math.PI * 2)
          : v.anim.paused
            ? s.travel / (3 * duration)
            : v.anim.time / duration
      const beat = ((phase - (back ? reverse : forward)) * 2 + 2) % 1
      if (!s.walk || s.back !== back) body(i, 0.085)
      else if (beat < s.beat) {
        fire(i, 'step', 'Footsteps', volume * (back ? 0.82 : 1))
        fire(i, temple.live ? 'wet' : 'stone', 'Surface', 0.044)
      }
      s.beat = beat
      s.back = back
    } else if (s.walk && free) fire(i, 'stop', 'Body Movement', i === 3 ? 0.16 : 0.092)
    s.walk = walk
    if (!free || dir) s.idle = 0
    else if (!s.idle) s.idle = time + 8 + random() * 12
    else if (time >= s.idle) {
      if (i !== 1) fire(i, 'idle', 'Body Movement', i === 4 ? 0.022 : 0.082)
      s.idle = time + 8 + random() * 12
    }
  }
  return {
    reset() {
      states.length = 0
      time = 0
    },
    present,
    damage(i, p, strength, ko, covered, ground) {
      if (original() || !allowed()) return
      state(i).damage = true
      react(i, p, strength, ko, covered, ground)
    },
    frame(dt) {
      if (!allowed() || original()) return
      time += dt
      update(id, x, enemy, verticalPose, action, move, dt)
      update(opponentId(), enemy, x, victimPose, duel?.attack, duel?.intent || 0, dt)
    },
    idle(i) {
      if (i !== 1) fire(i, 'idle', 'Body Movement', i === 4 ? 0.022 : 0.082)
    },
  }
}
