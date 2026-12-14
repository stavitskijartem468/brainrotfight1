// The detached limb meshes leave open edges and fragments at the old
// contact points. The local masks stop the original cut edges from protruding.
function clip(mesh, condition) {
  const mat = (mesh.material = mesh.material.clone())
  mat.customProgramCacheKey = () => condition
  mat.onBeforeCompile = (shader) => {
    const header = 'varying vec3 bindPoint;\n'
    shader.vertexShader =
      header +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n bindPoint=position;',
      )
    shader.fragmentShader =
      header +
      shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
      vec3 p=bindPoint;
      if(${condition})discard;`,
      )
  }
}
function wood() {
  const material = new THREE.MeshStandardMaterial({ color: 0xf57d20, roughness: 0.87, metalness: 0.14 })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 localWood;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlocalWood=position;',
      )
    shader.fragmentShader =
      'varying vec3 localWood;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
    float grain=localWood.x*590.+localWood.z*710.+sin(localWood.y*17.);
    diffuseColor.rgb*=.96+.04*sin(grain)-.14*pow(abs(sin(grain*.29)),36.);`,
      )
  }
  return material
}
export function closeSeams(n) {
  const material = wood()
  const body = n.Body
  clip(body, `p.y>.352 && p.y<.682 && (p.y<.645 || p.z<.035)`)
  const profile = [
    [0.082, 0.352],
    [0.086, 0.44],
    [0.09, 0.55],
    [0.094, 0.61],
    [0.099, 0.662],
    [0.102, 0.682],
    [0.098, 0.691],
  ].map(([r, y]) => new THREE.Vector2(r, y))
  const liner = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), material)
  liner.position.set(0.021, 0, -0.055)
  body.add(liner)
  function seal(parent, x, y, z, w, h, d) {
    const joint = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), material)
    joint.position.set(x, y, z)
    joint.scale.set(w, h, d)
    parent.add(joint)
  }
  function sleeve(parent, a, b, r1, r2) {
    const axis = b.clone().sub(a)
    const part = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, axis.length(), 24), material)
    part.position.lerpVectors(a, b, 0.5)
    part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize())
    parent.add(part)
  }
  for (const [arm, x, z] of [
    [n.BatArm, -0.083, -0.055],
    [n.FreeArm, 0.125, -0.049],
  ]) {
    const bat = arm === n.BatArm
    const elbow = bat ? new THREE.Vector3(-0.104, 0.545, -0.066) : new THREE.Vector3(0.14, 0.55, -0.043)
    const shoulder = new THREE.Vector3(x, 0.655, z)
    const wrist = bat
      ? new THREE.Vector3(-0.089, 0.43, -0.012)
      : new THREE.Vector3(0.119, 0.437, -0.011)
    clip(arm, bat ? 'p.y>.54 || p.y<.394 || (p.y<.432 && p.z<-.015)' : 'p.y>.55 || p.y<.432')
    sleeve(arm, shoulder, elbow, 0.016, 0.018)
    sleeve(arm, elbow, wrist, 0.016, 0.012)
    seal(arm, ...elbow.toArray(), 0.018, 0.018, 0.018)
    seal(arm, x, 0.655, z, 0.019, 0.02, 0.019)
    seal(body, x, 0.655, z, 0.02, 0.021, 0.021)
  }
  seal(n.FreeArm, 0.118, 0.426, -0.007, 0.016, 0.025, 0.02)
  for (let i = -1; i <= 1; i++) seal(n.FreeArm, 0.116 + i * 0.009, 0.405, -0.003, 0.0056, 0.016, 0.01)
  seal(n.BatArm, -0.084, 0.395, 0.009, 0.019, 0.023, 0.022)
  // The club carries triangles from the palm. End the old handle inside
  // the grip and let the rounded knuckles turn with it.
  const grip = new THREE.Vector3(-0.084, 0.378, 0.015)
  const axis = new THREE.Vector3(-0.22, 0.025, 0.225).sub(grip).normalize()
  clip(n.Club, 'dot(p-vec3(-.084,.378,.015),normalize(vec3(-.136,-.353,.21)))<.019')
  sleeve(
    n.Club,
    grip,
    grip
      .clone()
      .addScaledVector(axis, 0.04)
      .add(new THREE.Vector3(0.01, -0.002, 0.004)),
    0.011,
    0.016,
  )
  for (const d of [-0.009, 0, 0.009]) {
    const center = grip.clone().addScaledVector(axis, d)
    seal(n.Club, ...center.toArray(), 0.019, 0.016, 0.018)
  }
}

// Blend the motion of the rigid sole into the leg over the full height
// of the ribs. The source GLB concentrates this transition at the ankle.
export function smoothLegs(mesh) {
  const geo = mesh.geometry.clone()
  const { position, skinIndex, skinWeight } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    const front = position.getX(i) > -0.15
    const sole = front ? 4 : 6,
      upper = front ? 7 : 8
    if (y > 0.295) continue
    let leg = 0
    for (let j = 0; j < 4; j++) {
      const k = skinIndex.getComponent(i, j)
      if (k === sole || k === upper || k === (front ? 3 : 5)) leg += skinWeight.getComponent(i, j)
    }
    if (leg < 0.001 && (position.getX(i) > 0.17 || y < 0.18)) continue
    const blend = THREE.MathUtils.smoothstep(y, front ? 0.145 : 0.11, front ? 0.293 : 0.255)
    skinIndex.setXYZW(i, sole, upper, 0, 0)
    skinWeight.setXYZW(i, 1 - blend, blend, 0, 0)
  }
  mesh.geometry = geo
}
