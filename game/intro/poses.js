// Absolute time in seconds. Smooth ramps have zero velocity at each end.
export function ramp(a, b, t) {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return x * x * (3 - 2 * x)
}
const pulse = (a, b, c, t) => ramp(a, b, t) - ramp(b, c, t)
const shark = {
  height: 0.571,
  hit: 0.91,
  pose(n, t) {
    const coil = pulse(0, 0.24, 0.39, t),
      land = pulse(0.84, 1, 1.26, t)
    const crouch = 0.043 * coil + 0.06 * land
    const air = Math.max(0, 1 - ((t - 0.605) / 0.305) ** 2)
    const bank = pulse(0.29, 0.48, 0.8, t),
      swag = ramp(1.05, 1.62, t)
    const turn = 0.25 * (1 - ramp(0, 0.15, t)) - 0.43 * coil + 0.84 * bank - 0.24 * land + 0.22 * swag
    for (const [bone, k] of [
      [n.Body, 1],
      [n.Head, 0.84],
      [n.TailBase, 0.73],
      [n.TailTip, 0.54],
    ]) {
      bone.position.y -= crouch
      bone.rotation.set(
        0.18 * coil - 0.26 * bank + 0.23 * land - 0.09 * swag,
        k * turn,
        0.26 * bank - 0.09 * swag,
      )
    }
    n.Head.rotation.x -= 0.11 * swag
    for (const [bone, delay] of [
      [n.TailBase, 0],
      [n.TailTip, 0.1],
    ]) {
      const u = t - delay
      bone.rotation.y +=
        0.46 * pulse(0.2, 0.48, 0.78, u) -
        0.52 * pulse(0.68, 1, 1.4, u) +
        0.4 * pulse(1.21, 1.47, 1.87, u)
      bone.rotation.x += 0.22 * Math.sin(10 * u) * pulse(0, 0.4, 1.9, u)
    }
    for (const key of ['FrontL', 'FrontR', 'RearL', 'RearR']) {
      const leg = n[key],
        side = key.endsWith('L') ? 1 : -1
      leg.position.y += air * (0.042 + 0.021 * side)
      leg.rotation.x = air * (key.startsWith('Front') ? -0.46 : 0.43)
      leg.rotation.z = side * air * 0.25
    }
    return {
      x: -0.025 * (1 - ramp(0, 0.38, t)),
      y: 0.21 * air,
      spin: 2 * Math.PI * ramp(0.28, 0.91, t),
    }
  },
}
const patapim = {
  height: 0.9635,
  hit: 0.79,
  pose(n, t) {
    const step = ramp(0.29, 0.79, t),
      lift = pulse(0.26, 0.55, 0.79, t)
    const drop =
      0.022 * pulse(0.06, 0.3, 0.53, t) +
      0.033 * pulse(0.69, 0.86, 1.19, t) +
      0.006 * ramp(1.35, 1.84, t)
    const travel = 0.068 * (step - 1)
    n.Pelvis.position.x += travel
    n.Pelvis.position.y -= drop
    n.Chest.rotation.z = -0.18 * lift - 0.26 * pulse(0.67, 0.87, 1.18, t) + 0.11 * ramp(0.94, 1.28, t)
    n.Chest.rotation.y = 0.34 * lift - 0.24 * pulse(0.72, 1.16, 1.57, t) + 0.12 * ramp(1.37, 1.8, t)
    n.Head.rotation.z = -0.67 * n.Chest.rotation.z
    const shake = (u) => Math.sin(23 * (u - 1.17)) * pulse(1.14, 1.3, 1.88, u)
    n.Head.rotation.x = 0.095 * shake(t)
    n.Canopy.rotation.x = 0.21 * shake(t - 0.068)
    n.Canopy.rotation.z = -0.19 * pulse(0.79, 0.98, 1.29, t)
    for (const side of ['Near', 'Far']) {
      const near = side === 'Near',
        s = near ? 1 : -1
      // Compensate pelvis travel so each planted foot stays in world space.
      const dx = near ? 0.038 * step + travel : -0.043
      const dy = near ? 0.056 * lift : 0
      // Tilt the whole leg toward the plant, then distribute compression
      // along both segments to avoid folding the bark above the ankle.
      const hip = n[side + 'Hip']
      const shin = n[side + 'Shin']
      const foot = n[side + 'Foot']
      const x = shin.position.x + foot.position.x + dx - travel
      const y = shin.position.y + foot.position.y + dy + drop
      const tilt = Math.atan2(x, -y)
      const length = Math.hypot(x, y)
      hip.rotation.z = tilt
      shin.position.x = 0.006 + 0.23 * (dy + drop)
      shin.position.y = -0.53 * length
      foot.position.x = -shin.position.x
      foot.position.y = -0.47 * length
      foot.rotation.z = -tilt + (near ? 0.075 * lift : 0)
      const open = (u) =>
        -0.39 * pulse(0.04, 0.77, 1.12, u) +
        0.87 * pulse(0.78, 1.14, 1.69, u) +
        0.39 * ramp(1.15, 1.72, u)
      const u = t - (near ? 0 : 0.065)
      n[side + 'Arm'].rotation.set(-s * open(u), 0.14 * s, 0.48 * s * lift + 0.23 * open(u))
      n[side + 'Forearm'].rotation.x = -s * 0.51 * open(u - 0.085)
      n[side + 'Hand'].rotation.z = 0.51 * open(u - 0.15) + 0.21 * shake(u - 0.08)
      // The GLB hides these clusters at rest. Use a sparse fringe on each arm.
      for (let i = 1; i < 10; i += 2) {
        const sprig = n[side + 'Sprig' + i]
        sprig.scale.setScalar(0.43 + 0.09 * Math.sin(i))
        sprig.rotation.set(0.24 * open(u - i * 0.009), i, 0.43 * shake(u - i * 0.005))
      }
    }
    return { x: 0, y: 0, spin: 0 }
  },
}
export const scripts = { shark, patapim }
