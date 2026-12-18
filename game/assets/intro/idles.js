import { aim, pivot } from './entrances.js'
const { sin, cos } = Math
const vec = (...a) => new THREE.Vector3(...a)
const sides = ['Near', 'Far']
const lift = (x) => Math.max(0, x) ** 2

function shark(n, p, win) {
  const bob = win ? 0.024 * sin(2 * p) : 0.009 * sin(p) - 0.022
  n.Body.position.y += bob
  n.Body.rotation.z = (win ? 0.08 : 0.035) * sin(p)
  n.Head.position.y += bob + (win ? 0.025 : -0.036)
  n.Head.rotation.x = (win ? -0.24 : 0.27) + 0.05 * sin(p - 0.35)
  for (const [i, key] of ['TailBase', 'TailTip'].entries()) {
    n[key].rotation.y = (win ? 0.38 : 0.095) * sin((win ? 2 : 1) * p - 0.52 * i)
    n[key].rotation.x = win ? 0.09 : -0.19
    n[key].position.y += bob + (win ? 0.013 : -0.028) * (i + 1)
  }
  for (const [i, key] of ['FrontL', 'FrontR', 'RearR', 'RearL'].entries()) {
    const foot = n[key],
      step = lift(sin(p + (i * Math.PI) / 2))
    foot.position.y += win ? 0.006 * step : 0.022 * step
    foot.rotation.x = (win ? 0.025 : 0.085) * step
  }
}
function tree(n, p, win) {
  const sway = sin(p)
  n.Chest.rotation.x = (win ? 0.145 : 0.065) * sway
  n.Chest.rotation.z = win ? 0.08 + 0.055 * sin(2 * p) : -0.23 + 0.032 * cos(p)
  n.Head.rotation.z = win ? 0.11 : -0.22
  n.Canopy.rotation.x = (win ? 0.19 : 0.06) * sin((win ? 4 : 1) * p - 0.6)
  n.Canopy.rotation.z = win ? 0.07 * cos(2 * p) : -0.16
  sides.forEach((side, i) => {
    const sign = i ? -1 : 1
    n[side + 'Arm'].rotation.x = sign * (win ? -0.66 - 0.45 * sin(p + i * 0.48) : 0.52 + 0.08 * sway)
    n[side + 'Forearm'].rotation.x = sign * (win ? -0.24 - 0.28 * sin(p - 0.5) : 0.23)
    n[side + 'Hand'].rotation.z = (win ? 0.35 : 0.09) * sin(p - 0.82)
    n[side + 'Foot'].position.x += 0.045 * sign
    for (let j = 1; j < 10; j += 2) {
      const sprig = n[side + 'Sprig' + j]
      sprig.scale.setScalar(0.43)
      sprig.rotation.z = (win ? 0.37 : 0.11) * sin(3 * p - j * 0.22)
    }
  })
}
function batter(n, p, win) {
  const shoulder = vec(-0.083, 0.655, -0.055),
    wrist = vec(-0.084, 0.378, 0.015)
  const sway = 0.065 * sin(p)
  const lean = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(win ? -0.04 : 0.18 + 0.025 * cos(p), 0, win ? sway : 0.075 + 0.02 * sin(p)),
  )
  const joint = shoulder.clone().applyQuaternion(lean)
  const length = shoulder.distanceTo(wrist)
  // Keep the planted club vertical and solve for the remaining arm reach.
  const arm = win
    ? vec(-0.25, -0.11 + sway, 0.93)
        .applyQuaternion(lean)
        .normalize()
        .multiplyScalar(length)
    : vec(-0.29 - joint.x, 0.432 - joint.y, 0)
  if (!win) arm.z = Math.sqrt(length * length - arm.lengthSq())
  const grip = joint.clone().add(arm)
  aim(n.BatArm, shoulder, wrist, joint, arm)
  aim(
    n.Club,
    wrist,
    vec(-0.22, 0.025, 0.225),
    grip,
    win ? vec(0.12, 0.34 - sway, -0.94).applyQuaternion(lean) : vec(0, -1, 0),
  )
  const free = vec(0.125, 0.655, -0.049)
  aim(
    n.FreeArm,
    free,
    vec(0.121, 0.395, 0.013),
    free,
    vec(win ? 0.51 + 0.27 * cos(p) : 0.16, -1, 0.19 + sway),
  )
  for (const key of ['Body', 'FreeArm']) {
    const part = n[key]
    part.position.applyQuaternion(lean)
    part.quaternion.premultiply(lean)
  }
}
function ballet(n, p, win) {
  const sway = 0.07 * sin(p)
  n.Torso.rotation.z = sway
  n.Cup.rotation.x = win ? -0.09 : 0.31 + 0.05 * cos(p)
  n.Cup.rotation.z = sway
  n.Cup.position.x -= sway * 0.27
  for (const s of ['L', 'R']) {
    const sign = s === 'L' ? -1 : 1
    const shoulder = n[s + 'UpperArm'].position.clone()
    const q = new THREE.Quaternion().setFromAxisAngle(
      vec(0, 0, 1),
      sign * (win ? 1.06 + 0.55 * sin(p + sign * 0.45) : -0.61 + 0.07 * sin(p)),
    )
    for (const key of ['UpperArm', 'Forearm', 'Hand']) pivot(n[s + key], shoulder, q)
    n[s + 'Hand'].rotation.x = 0.18 * sin(p - 0.52)
    n[s + 'Pointe'].rotation.x = win ? 0.18 + 0.1 * cos(2 * p) : 0
  }
  return win ? 0.009 * (1 + cos(2 * p)) : 0
}
function plane(n, p, win) {
  n.Pitch_pivot.rotation.set((win ? -0.25 : 0.19) + 0.05 * sin(p), 0, (win ? 0.29 : 0.08) * sin(2 * p))
  for (let i = 1; i <= 4; i++) n['Propeller_' + i + '_pivot'].rotation.z = p * (win ? 15 : 6)
  n.Aircraft.traverse((mesh) => {
    if (!mesh.morphTargetInfluences) return
    mesh.morphTargetInfluences.splice(
      0,
      3,
      win && mesh.material.name !== 'Ivory' ? 0.48 + 0.18 * sin(2 * p) : 0,
      0,
      0,
    )
    mesh.material.userData.wave.value = (win ? 0.112 : 0.048) * sin(p - 0.6)
  })
  return (win ? 0.032 : 0.019) * sin(p) + (win ? 0.04 : -0.018)
}
function elephant(n, p, win) {
  const beat = sin((win ? 2 : 1) * p)
  const step = win ? 0.039 : 0.012
  n.FrontSandal.position.y += step * lift(beat)
  n.RearSandal.position.y += step * lift(-beat)
  for (const key of [
    'Cactus',
    'Shoulders',
    'ElephantHead',
    'FrontUpper',
    'RearUpper',
    'FrontLegs',
    'RearLeg',
  ]) {
    n[key].position.y += step * 0.42 * beat * beat
    n[key].position.x += 0.009 * cos(p)
  }
  n.ElephantHead.rotation.z = win ? 0.21 + 0.075 * beat : -0.14 + 0.025 * sin(p)
  pivot(
    n.TrunkCurl,
    vec(0.268, -0.131, 0.005),
    new THREE.Quaternion().setFromAxisAngle(
      vec(0, 0, 1),
      win ? 0.3 + 0.14 * sin(2 * p - 0.55) : -0.21 + 0.045 * sin(p - 0.42),
    ),
  )
}
function fish(n, p, win) {
  const breath = (win ? 0.027 : 0.014) * sin(win ? 2 * p : p)
  n.Body.position.y += breath
  n.Belly.rotation.x = (win ? 0.18 : 0.08) * cos(p)
  n.Belly.scale.setScalar(1 + breath * 0.86)
  n.Head.rotation.z = (win ? 0.15 : -0.26) + 0.055 * cos(p)
  n.Tail.rotation.y = (win ? 0.5 : 0.12) * sin(2 * p)
  n.Tail.rotation.z = win ? -0.14 : 0.32
  n.TailFin.rotation.z = (win ? 0.37 : 0.08) * sin(2 * p - 0.5)
  n.Dorsal.rotation.x = 0.16 * cos(p)
  sides.forEach((side, i) => {
    const s = i ? -1 : 1
    n[side + 'Foot'].position.y -= breath
    n[side + 'Arm'].rotation.x = s * (win ? -0.68 - 0.31 * sin(p + i * 0.38) : 0.48 + 0.055 * cos(p))
    n[side + 'Gill'].rotation.y = s * (win ? 0.28 : 0.08) * sin(2 * p - 0.2)
  })
}
function capy(n, p, win) {
  const bounce = lift(sin(2 * p))
  n.Shell.rotation.z = (win ? 0.12 : 0.045) * sin(p)
  for (const key of ['Head', 'Jaw']) {
    n[key].position.y += win ? 0.026 * bounce : -0.095 + 0.009 * sin(p)
    n[key].position.z -= win ? 0 : 0.123
    n[key].rotation.x = win ? -0.18 - 0.08 * bounce : 0.39 + 0.04 * cos(p)
  }
  for (const key of ['ForeL', 'ForeR', 'HindL', 'HindR']) {
    n[key].rotation.x = (key.startsWith('Fore') ? 1 : -1) * (win ? 0.28 * bounce : 0.11)
  }
  return win ? 0.061 * bounce : 0
}
const poses = {
  shark,
  patapim: tree,
  batter,
  ballerina: ballet,
  croc: plane,
  elephant,
  'fish-bear': fish,
  capy,
}
export function VictoryIdle(id, n, p) {
  return poses[id](n, p, true)
}
export function DefeatIdle(id, n, p) {
  return poses[id](n, p, false)
}
export const duration = (win) => (win ? 3.2 : 4)
