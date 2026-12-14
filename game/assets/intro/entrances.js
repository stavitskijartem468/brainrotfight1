import { ramp } from './timing.js'
const pulse = (a, b, c, t) => ramp(a, b, t) - ramp(b, c, t)
const V = (...xyz) => new THREE.Vector3(...xyz)
const tau = 2 * Math.PI
const offset = (x = 0, y = 0, spin = 0) => ({ x, y, spin })
export function pivot(part, center, q) {
  part.quaternion.copy(q)
  part.position.sub(center).applyQuaternion(q).add(center)
}
export function aim(mesh, origin, rest, target, dir) {
  const q = new THREE.Quaternion().setFromUnitVectors(
    rest.clone().sub(origin).normalize(),
    dir.clone().normalize(),
  )
  mesh.quaternion.copy(q)
  mesh.position.copy(target).sub(origin.clone().applyQuaternion(q))
}
function batter(n, t) {
  const shoulder = V(-0.083, 0.655, -0.055),
    hand = V(-0.084, 0.378, 0.015),
    tip = V(-0.22, 0.025, 0.225)
  const prepare = ramp(0, 0.39, t),
    strike = pulse(0.98, 1.36, 1.83, t),
    finish = ramp(1.38, 1.91, t)
  const arm = V(
    -0.12 - 0.69 * prepare + 0.55 * finish,
    -0.91 + 0.8 * prepare - 0.755 * strike - 0.29 * finish,
    0.38 + 0.23 * prepare + 0.29 * finish,
  )
  const grip = shoulder.clone().addScaledVector(arm.normalize(), hand.distanceTo(shoulder))
  const angle =
    0.51 + 0.73 * prepare + tau * ramp(0.36, 1.03, t) - 1.24 * ramp(1.02, 1.36, t) + 4.21 * finish
  const dir = V(-0.57 * (1 - prepare) - 0.04 * prepare, -Math.cos(angle), Math.sin(angle))
  // The same anchor drives the hand and the grip through the whole turn.
  aim(n.BatArm, shoulder, hand, shoulder, arm)
  aim(n.Club, hand, tip, grip, dir)
  const other = V(0.125, 0.655, -0.049)
  aim(
    n.FreeArm,
    other,
    V(0.121, 0.395, 0.013),
    other,
    V(0.24 + 0.6 * strike, -0.94, 0.18 + 0.65 * pulse(0.18, 0.48, 0.93, t)),
  )
  n.HitMotion.scale.y = 1 - 0.044 * pulse(1.21, 1.38, 1.57, t)
  return offset(0, 0, -0.23 * pulse(0.05, 0.45, 1.14, t) + 0.12 * strike)
}
function ballerina(n, t) {
  const rise = ramp(0.02, 0.38, t),
    arab = ramp(1.13, 1.68, t),
    spin = tau * ramp(0.36, 1.26, t)
  const support = n.LPointe.position.clone()
  const q = new THREE.Quaternion().setFromAxisAngle(
    V(1, 0, 0),
    0.35 * pulse(0.17, 0.8, 1.31, t) + 1.04 * arab,
  )
  for (const key of ['RPointe', 'RShin', 'RThigh']) pivot(n[key], n.RThigh.position.clone(), q)
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? -1 : 1
    const shoulder = n[side + 'UpperArm'].position.clone()
    const sweep =
      0.74 * ramp(0, 0.4, t) + 0.98 * pulse(0.41, 0.78, 1.28, t) + (s < 0 ? 0.84 : -0.16) * arab
    const rot = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -s * 0.32 * arab, s * sweep))
    for (const key of ['UpperArm', 'Forearm', 'Hand']) pivot(n[side + key], shoulder, rot)
    n[side + 'Hand'].rotation.x = 0.34 * Math.sin(5 * t) * rise
  }
  n.LPointe.rotation.x = 0.22 * rise
  n.Torso.rotation.x = 0.17 * arab
  n.Cup.rotation.z = 0.12 * pulse(0.37, 0.95, 1.51, t) - 0.09 * arab
  n.Cup.position.z += 0.048 * arab
  pivot(n.Motion, support, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), spin))
  return offset(0, 0.011 * rise)
}
function croc(n, t) {
  const fly = ramp(0, 0.45, t),
    roll = ramp(0.36, 1.14, t),
    brake = pulse(1.04, 1.37, 1.83, t)
  n.Pitch_pivot.rotation.set(
    0.16 * (1 - fly) - 0.38 * brake - 0.09 * ramp(1.45, 1.95, t),
    0,
    tau * roll,
    'XYZ',
  )
  for (let i = 1; i <= 4; i++) n['Propeller_' + i + '_pivot'].rotation.z = t * 33
  n.Aircraft.traverse((mesh) => {
    if (!mesh.morphTargetInfluences) return
    const jaw = mesh.morphTargetInfluences
    jaw[0] = mesh.material.name === 'Ivory' ? 0 : 0.84 * ramp(1.51, 1.88, t)
    jaw[1] = 0.21 * brake
    jaw[2] = jaw[0] * jaw[1]
    mesh.material.userData.wave.value = 0.18 * Math.sin(t * 7) * pulse(0.08, 0.84, 1.96, t)
  })
  return offset(-0.115 * (1 - fly), 0.072 * brake + 0.035 * (1 - fly), -0.26 * (1 - fly))
}
function elephant(n, t) {
  const step = pulse(0, 0.21, 0.42, t),
    lift = pulse(0.33, 0.64, 0.85, t),
    impact = pulse(0.75, 0.91, 1.16, t)
  const up = ramp(0.87, 1.48, t),
    settle = ramp(1.49, 1.96, t)
  const rear = ramp(0, 0.42, t),
    front = ramp(0.37, 0.85, t)
  const weight = 0.034 * lift - 0.015 * impact - 0.006 * step
  const travel = -0.012 * (1 - rear) - 0.012 * (1 - front)
  n.RearSandal.position.y += 0.021 * step
  n.RearSandal.position.x -= 0.024 * (1 - rear)
  n.FrontSandal.position.y += 0.052 * lift
  n.FrontSandal.position.x -= 0.024 * (1 - front)
  n.FrontSandal.rotation.z = 0.048 * lift
  for (const key of [
    'Cactus',
    'Shoulders',
    'ElephantHead',
    'FrontUpper',
    'RearUpper',
    'FrontLegs',
    'RearLeg',
  ]) {
    n[key].position.x += travel
    n[key].position.y += weight
  }
  n.ElephantHead.rotation.z = 0.045 * lift - 0.055 * impact + 0.205 * up - 0.08 * settle
  // Rotate around the centre of the trunk rather than the high bind pivot.
  const curl = -0.07 * impact + 0.29 * ramp(0.99, 1.56, t) - 0.11 * settle
  const joint = n.TrunkCurl
  const hinge = V(0.268, -0.131, 0.005)
  pivot(joint, hinge, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), curl))
  return offset()
}
function fish(n, t) {
  const dive = ramp(0.85, 1.36, t),
    hit = pulse(1.22, 1.4, 1.66, t),
    fan = ramp(1.38, 1.92, t)
  const wave = (u) => Math.sin(7 * u) * (1 - ramp(0.86, 1.94, u))
  n.Body.position.y -= 0.055 * hit
  n.Head.rotation.z = 0.16 * wave(t) - 0.13 * hit + 0.12 * fan
  n.Belly.rotation.x = 0.17 * wave(t - 0.08)
  n.Jaw.rotation.z = -0.16 * fan
  n.Tail.rotation.y = 0.56 * wave(t - 0.14) - 0.23 * fan
  n.TailFin.rotation.z = 0.5 * wave(t - 0.28) + 0.37 * fan
  n.Dorsal.rotation.x = 0.19 * wave(t - 0.18)
  for (const side of ['Near', 'Far']) {
    const s = side === 'Near' ? 1 : -1
    n[side + 'Foot'].position.y += 0.055 * hit
    n[side + 'Arm'].rotation.x = -s * (0.23 * wave(t) + 0.82 * fan)
    n[side + 'Paw'].rotation.z = 0.32 * ramp(1.56, 2, t)
    n[side + 'Gill'].rotation.y = s * 0.3 * wave(t - 0.11)
  }
  return offset(
    -0.15 * (1 - ramp(0, 0.65, t)),
    (0.122 + 0.035 * wave(t)) * (1 - dive),
    -0.63 + 0.98 * ramp(0.37, 0.95, t) - 0.35 * ramp(0.86, 1.32, t),
  )
}
// Contact heights sampled from the tucked GLB every 50 ms, with a
// Catmull-Rom interpolation to carry velocity across support changes.
const support = [
  -0.039, -0.035, 0.013, 0.073, 0.112, 0.112, 0.091, 0.128, 0.185, 0.188, 0.174, 0.164, 0.153, 0.147,
  0.165, 0.145, 0.1, 0.046, -0.021, -0.079, -0.091, -0.071, -0.058, -0.049, -0.04, -0.031, -0.021,
  -0.014, -0.008, -0.003, 0, 0,
]
function rollHeight(t) {
  const k = t * 20,
    i = Math.floor(k),
    f = k - i
  const at = (j) => support[Math.max(0, i + j)] ?? 0
  const a = at(-1),
    b = at(0),
    c = at(1),
    d = at(2)
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
}
function capy(n, t) {
  const tuck = 1 - ramp(0.96, 1.57, t),
    land = pulse(1.28, 1.56, 1.83, t)
  const center = V(0, 0.314, -0.052)
  for (const key of ['Head', 'Jaw']) {
    n[key].position.y -= 0.092 * tuck + 0.04 * land
    n[key].position.z -= 0.19 * tuck
    n[key].rotation.x = 0.66 * tuck - 0.16 * ramp(1.44, 1.89, t)
  }
  for (const key of ['ForeL', 'ForeR', 'HindL', 'HindR']) {
    n[key].position.lerp(center, 0.46 * tuck)
    n[key].rotation.x = (key.startsWith('Fore') ? 1 : -1) * 0.86 * tuck
  }
  n.Shell.position.y -= 0.025 * land
  pivot(
    n.Skeleton,
    center,
    new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -tau * (1 - ramp(-0.18, 1.11, t))),
  )
  return offset(-0.195 * (1 - ramp(-0.19, 1.16, t)), rollHeight(t))
}
export const entrances = {
  batter: { height: 1.094, hit: 1.36, pose: batter },
  ballerina: { height: 1.151, hit: 1.22, pose: ballerina },
  croc: { height: 1.18, hit: 1.19, pose: croc },
  elephant: { height: 0.582, hit: 0.85, pose: elephant },
  'fish-bear': { height: 0.976, hit: 1.36, pose: fish },
  capy: { height: 0.786, hit: 1.52, pose: capy },
}
