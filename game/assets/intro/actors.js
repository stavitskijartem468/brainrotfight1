import { closeSeams, smoothLegs } from './repairs.js'
export const roster = {
  capy: 'Бурбалони Лулилоли',
  croc: 'Бомбардиро Крокодило',
  batter: 'Тунг Тунг Сахур',
  shark: 'Тралалеро Тралала',
  ballerina: 'Балерина Капучино',
  elephant: 'Лирили Ларила',
  'fish-bear': 'Триппи Троппи',
  patapim: 'Брр-Брр Патапим',
}
export async function load(id, script) {
  const { scene: model } = await new THREE.GLTFLoader().loadAsync(new URL('../models/' + id + '.glb', import.meta.url).href)
  const nodes = {},
    rest = []
  model.traverse((o) => {
    nodes[o.name] = o
    if (o.isMesh) o.frustumCulled = false
    if (id === 'shark' && o.isSkinnedMesh) cleanUnderside(o.material)
    if (id === 'croc' && o.morphTargetInfluences) {
      const wave = (o.material.userData.wave = { value: 0 })
      o.material.onBeforeCompile = (shader) => {
        shader.uniforms.wave = wave
        shader.vertexShader =
          'uniform float wave;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\n transformed.x += wave * smoothstep(.2,.62,-position.z);',
          )
      }
    }
    if (id === 'fish-bear' && o.isSkinnedMesh && o.geometry.attributes.uv2) {
      o.geometry.setAttribute('uv1', o.geometry.attributes.uv2)
      o.material.map.channel = 1
    }
    if (o.name === 'BindingRoots' || o.name === 'ThrownThorn' || o.name.startsWith('RisingCactus'))
      o.visible = false
    const p = o.position.clone(),
      q = o.quaternion.clone(),
      s = o.scale.clone()
    rest.push(() => {
      o.position.copy(p)
      o.quaternion.copy(q)
      o.scale.copy(s)
    })
  })
  if (id === 'batter') closeSeams(nodes)
  if (id === 'elephant') smoothLegs(nodes.CactusElephant)
  const root = new THREE.Group()
  root.add(model)
  root.scale.setScalar(1 / script.height)
  return {
    id,
    root,
    pose(t, motion = script.pose) {
      rest.forEach((reset) => reset())
      return motion(nodes, t)
    },
  }
}

// Use bind coordinates so the correction follows the skin through the spin.
// Exclude the sneaker joints and preserve warm mouth and gill colours.
function cleanUnderside(material) {
  material.onBeforeCompile = (shader) => {
    const varying = 'varying vec4 vBelly;\n'
    shader.vertexShader =
      varying +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
       vBelly = vec4(position, dot(skinWeight, step(skinIndex, vec4(3.5))));`,
      )
    shader.fragmentShader =
      varying +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
       vec3 p = vBelly.xyz;
       float limit = .242 + .066 * smoothstep(.105, .225, p.z)
                          + .021 * smoothstep(.24, .32, p.z);
       float mask = smoothstep(.55, .91, vBelly.w) * smoothstep(.002, .012, limit - p.y)
                  * smoothstep(-.19, -.10, p.z);
       vec3 ink = diffuseColor.rgb;
       // Keep the blue flanks and the outer faces of the legs.
       mask *= smoothstep(.169, .195, p.y) *
               (1.0 - smoothstep(.096, .112, abs(p.x)) * (1.0 - smoothstep(.257, .273, p.y)));
       float blue = smoothstep(.001, .018, ink.b - ink.r);
       // Saturated flecks directly below the gills extend into the leg fade.
       mask = max(mask, smoothstep(.230, .248, p.y) * smoothstep(.175, .205, p.z)
                       * (1.0 - smoothstep(.270, .285, p.y)) * smoothstep(.01, .05, ink.b - 1.5 * ink.g));
       diffuseColor.rgb = mix(ink, vec3(.79,.76,.74), mask * blue);`,
      )
  }
}
