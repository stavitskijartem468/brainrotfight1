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
  const { scene: model } = await new THREE.GLTFLoader().loadAsync('../assets/models/' + id + '.glb')
  const nodes = {},
    rest = []
  model.traverse((o) => {
    nodes[o.name] = o
    if (o.isMesh) o.frustumCulled = false
    if (o.name === 'BindingRoots') o.visible = false
    const p = o.position.clone(),
      q = o.quaternion.clone(),
      s = o.scale.clone()
    rest.push(() => {
      o.position.copy(p)
      o.quaternion.copy(q)
      o.scale.copy(s)
    })
  })
  const root = new THREE.Group()
  root.add(model)
  root.scale.setScalar(1 / script.height)
  return {
    id,
    root,
    pose(t) {
      rest.forEach((reset) => reset())
      return script.pose(nodes, t)
    },
  }
}
