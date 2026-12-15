// Orthographic projected layers from the authored Pass 6 camera.
// No simulation time, RNG, collision data or camera state is written here.
const roofPilot = (() => {
  const lab =
    window !== parent && location.href === 'about:srcdoc' && parent.document.getElementById('roofModes')
  const query = new URLSearchParams(location.search)
  const live = window === parent && query.get('arena') === 'I'
  const tier = Math.max(0, ['Low', 'High', 'Ultra'].indexOf(query.get('quality') || 'High'))
  const opts = {
    key: 0xffe1b5,
    fill: 0xfff3ef,
    bounce: 0x9caed4,
    rim: 0xffbc79,
    light: [-4.4, 5, 4.2],
    particles: [8, 20, 36],
    shadow: [0.65, 1.05, 0.5, 0.88, 0.45, 0.9, 0.65, 0.82],
  }
  const rand = (i) => Math.sin(i * 42.23 + 1) * 0.5 + 0.5
  const motes = Array.from({ length: 36 }, (_, i) => [
    rand(i) * 1440,
    260 + rand(i + 44) * 311,
    0.7 + rand(71 + i) * 1.6,
  ])
  const P = new THREE.Vector3()
  const sprites = {}
  function sprite(name, w, h, paint) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    paint(c.getContext('2d'), w, h)
    sprites[name] = c
  }
  function atlas() {
    sprite('contact', 192, 64, (ctx, w, h) => {
      ctx.scale(w / 2, h / 2)
      const f = ctx.createRadialGradient(1, 1, 0, 1, 1, 1)
      f.addColorStop(0, '#090719ce')
      f.addColorStop(0.45, '#0d0a1e91')
      f.addColorStop(1, '#0d0a1e00')
      ctx.fillStyle = f
      ctx.fillRect(0, 0, 2, 2)
    })
    sprite('ray', 256, 256, (c, w, h) => {
      const f = c.createLinearGradient(0, 0, w, 0)
      f.addColorStop(0, '#ffc07900')
      f.addColorStop(0.44, '#ffd89548')
      f.addColorStop(0.5, '#fff0c144')
      f.addColorStop(1, '#ffb86900')
      c.fillStyle = f
      c.fillRect(0, 0, w, h)
      c.globalCompositeOperation = 'destination-in'
      const a = c.createLinearGradient(0, 0, 0, h)
      a.addColorStop(0, '#0000')
      a.addColorStop(0.4, '#000')
      a.addColorStop(1, '#0000')
      c.fillStyle = a
      c.fillRect(0, 0, w, h)
    })
  }
  // Optional low-resolution reflection probe for inspection in the lab.
  // Build a closed horizon from mirrored skyline and concrete projections.
  let probe
  function environment(nativeRender) {
    if (probe) return probe.texture
    if (!ready) return null
    sprite('probe', 256, 128, (c) => {
      c.fillStyle = '#59494a'
      c.fillRect(0, 0, 256, 128)
      for (let i = 0; i < 2; i++) {
        c.save()
        if (i) {
          c.translate(256, 0)
          c.scale(-1, 1)
        }
        c.drawImage(
          maps.distance,
          0,
          0,
          maps.distance.width,
          maps.distance.height * 0.655,
          0,
          0,
          128,
          64,
        )
        c.drawImage(
          maps.deck,
          0,
          maps.deck.height * 0.74,
          maps.deck.width,
          maps.deck.height * 0.26,
          0,
          64,
          128,
          64,
        )
        c.restore()
      }
    })
    const pano = new THREE.CanvasTexture(sprites.probe)
    pano.encoding = THREE.sRGBEncoding
    pano.mapping = THREE.EquirectangularReflectionMapping
    const gen = new THREE.PMREMGenerator(renderer3),
      hook = renderer3.render
    try {
      renderer3.render = nativeRender
      probe = gen.fromEquirectangular(pano)
      return probe.texture
    } finally {
      renderer3.render = hook
      gen.dispose()
      pano.dispose()
    }
  }
  let maps = {},
    level = -1,
    generation = 0,
    pending,
    ready = false
  function release() {
    if (probe) {
      if (scene3.environment === probe.texture) scene3.environment = null
      probe.dispose()
      probe = null
    }
    generation++
    pending = null
    level = -1
    ready = false
    for (const image of Object.values(maps)) image.close()
    maps = {}
    for (const key in sprites) {
      sprites[key].width = 0
      delete sprites[key]
    }
  }
  function prepare(q) {
    if (level === q) return pending
    release()
    level = q
    const serial = generation
    const names = lab ? ['deck', 'distance', 'lighting', 'surface'] : ['deck', 'distance']
    pending = Promise.all(
      names.map(async (key) => {
        const url = 'arena/' + key + (q === 0 ? '-low' : '') + '.webp'
        const r = await fetch(url)
        if (!r.ok) throw Error(url + ' ' + r.status)
        const image = await createImageBitmap(await r.blob())
        if (serial !== generation) image.close()
        else maps[key] = image
      }),
    )
      .then(() => {
        if (serial === generation) {
          atlas()
          ready = true
        }
      })
      .catch((e) => {
        if (serial === generation) release()
        throw e
      })
    return pending
  }
  const masks = { A: 0, B: 1, C: 2, D: 4, E: 8, F: 16, G: 32, H: 63, I: 63 }
  const box = (k) => parent.document.getElementById(k)
  function mask(mode) {
    return lab && mode !== 'A' ? masks[mode] & +box('roofModes').dataset.mask : masks[mode]
  }
  function atmosphere(c, t, q) {
    c.save()
    c.transform(1, 0, 0.52, 1, 0, 0)
    c.globalAlpha = 0.6 + 0.13 * Math.sin(0.53 * t)
    c.drawImage(sprites.ray, 85 + 12 * Math.sin(0.34 * t), -40, 320, 601)
    if (q) c.drawImage(sprites.ray, 345, 0, 122, 498)
    c.restore()
    c.fillStyle = '#ffdb9a'
    for (let i = 0; i < opts.particles[q]; i++) {
      const a = motes[i],
        p = t * 0.42 + i
      c.globalAlpha = 0.24 + 0.2 * Math.cos(p)
      c.fillRect(a[0] + Math.sin(p) * 44, a[1] + Math.sin(0.7 * p) * 18, a[2], a[2])
    }
    c.globalAlpha = 1
  }
  function paint(c, w, h, mode) {
    const bits = mask(mode)
    if (!ready) return false
    if (
      !(bits & 31) &&
      (!lab ||
        (camera3.zoom === 1 && !+box('pan').value && !+box('orbit').value && !+box('elevation').value))
    )
      return false
    const ratio = w / canvas.width,
      z = Math.max((scale * camera3.zoom) / 55, canvas.width / 1440, canvas.height / 810)
    const x0 = canvas.width / 2 - 720 * z
    P.set(0, 0, 0).project(camera3)
    const dx = lab ? (P.x * canvas.width) / 2 : -cx * scale
    const projectedY = lab ? ((1 - P.y) * canvas.height) / 2 : floorY
    const left = Math.max(x0 * 2, Math.min(0, x0 + dx))
    const top = Math.max(canvas.height - 810 * z, Math.min(0, projectedY - 615 * z))
    const depth = bits & 8
    c.save()
    c.scale(ratio, h / canvas.height)
    if (depth) {
      const far = Math.max(2 * x0, Math.min(0, x0 + dx * 0.42))
      c.drawImage(maps.distance, far, top, 1440 * z, 810 * z)
    } else c.drawImage(roofPlate, left, top, 1440 * z, 810 * z)
    c.translate(left, top)
    c.scale(z, z)
    if (bits & 16) atmosphere(c, last * 0.001, mode === 'H' ? 2 : level)
    // Isolate the original silhouette for the depth-only comparison.
    if (bits & 3)
      c.drawImage(
        (bits & 3) === 3 ? maps.deck : bits & 1 ? maps.surface : maps.lighting,
        0,
        0,
        1440,
        810,
      )
    else if (depth) {
      if (!sprites.original)
        sprite('original', 1440, 810, (ctx, w, h) => {
          ctx.drawImage(maps.deck, 0, 0, w, h)
          ctx.globalCompositeOperation = 'source-in'
          ctx.drawImage(roofPlate, 0, 0)
        })
      c.drawImage(sprites.original, 0, 0)
    }
    if ((mode === 'I' || mode === 'H') && !(bits & 4))
      c.drawImage(roofPlate, 0, 578, 1440, 232, 0, 578, 1440, 232)
    if (bits & 4 && !(bits & 3)) {
      c.beginPath()
      c.rect(0, 578, 1440, 232)
      c.clip()
      c.drawImage(maps.deck, 0, 0, 1440, 810)
    }
    c.restore()
    return true
  }
  function contacts(c, w, h, mode, mirror) {
    if (!ready || !(mask(mode) & 4)) return
    const unit = (scale * camera3.zoom * w) / canvas.width
    c.save()
    for (let j = 0; j < 2; j++) {
      const i = j ? (mirror ? id : opponentId()) : id
      const root = j && mirror ? mirror.root : actors[i].root
      const p = root.position
      P.set(p.x, 0, p.z).project(camera3)
      const y = Math.max(0, p.y) + (i === 1 ? 0.4 : 0)
      const x = ((1 + P.x) * w) / 2,
        b = ((1 - P.y) * h) / 2
      const r = opts.shadow[i] * unit * (1 + y * 0.28),
        d = r * (0.19 + y * 0.065)
      c.globalAlpha = 0.9 / (1 + y * 1.7)
      c.drawImage(sprites.contact, x - r, b - d, r * 2, d * 2)
      if (level && i !== 1 && y < 0.32) {
        c.globalAlpha = 0.52 * (1 - y / 0.32)
        for (let side = -1; side <= 1; side += 2)
          c.drawImage(sprites.contact, x + side * r * 0.37 - r * 0.43, b - d * 0.37, r * 0.86, d * 0.87)
      }
    }
    c.restore()
  }
  const hemi = scene3.children.find((o) => o.isHemisphereLight)
  const saved = [
    sun.color.clone(),
    sun.position.clone(),
    sun.intensity,
    hemi.color.clone(),
    hemi.groundColor.clone(),
    hemi.intensity,
  ]
  function light(mode, edge) {
    if (!(mask(mode) & 32)) return
    sun.color.setHex(opts.key)
    sun.position.set(...opts.light)
    sun.intensity = 1.84
    hemi.color.setHex(opts.fill)
    hemi.groundColor.setHex(opts.bounce)
    hemi.intensity = 1.51
    if (edge) {
      edge.color.setHex(opts.rim)
      edge.position.set(-3, 2, -4)
      edge.intensity = 1.95
    }
  }
  function restore() {
    sun.color.copy(saved[0])
    sun.position.copy(saved[1])
    sun.intensity = saved[2]
    hemi.color.copy(saved[3])
    hemi.groundColor.copy(saved[4])
    hemi.intensity = saved[5]
  }
  let floorY = 0
  return {
    lab,
    environment,
    prepare,
    release,
    paint,
    contacts,
    light,
    live,
    mask,
    start() {
      if (live) prepare(tier).catch(console.error)
    },
    stop() {
      if (live) {
        release()
        restore()
      }
    },
    background(w, h, floor) {
      floorY = floor
      return live && paint(g, w, h, 'I')
    },
    beforeRender() {
      if (live && ready) {
        light('I')
        camera3.updateMatrixWorld()
        contacts(g, canvas.width, canvas.height, 'I')
      }
    },
    info() {
      return {
        ready,
        level,
        bytes: Object.values(maps).reduce((s, v) => s + v.width * v.height * 4, 0),
      }
    },
  }
})()
