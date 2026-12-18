// One GLB and one light atlas resident at a time. The arena shares the combat pass.
const temple = (() => {
  const T = THREE,
    query = new URLSearchParams(location.search)
  const lab =
    window !== parent && location.href === 'about:srcdoc' && parent.document.getElementById('jungle')
  const mobile = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent)
  const state = {
    quality: Math.max(0, ['Low', 'High', 'Ultra'].indexOf(query.get('quality') || (mobile ? 'Low' : 'High'))),
  }
  const clock = { value: 0 },
    pool = new Set(),
    tex = {},
    actorsFX = []
  const hemi = scene3.children.find((l) => l.isHemisphereLight)
  const ranges = [-9.2, -5.7, -1.69, 1.69, 5.7, 9.2]
  let root,
    polish,
    env,
    rim,
    key = '',
    seq = 0,
    promise,
    loadedAt = 0,
    mode = 'I',
    quality = 1
  const keep = (r) => {
    pool.add(r)
    return r
  }
  const dirt = ['ground', 'stone', 'idol', 'far']
  // Change only the WebGL backing buffer. Camera, touch and overlays stay in CSS pixels.
  let scaleIndex = 0, frames = 0, elapsed = 0, previous = 0, fastWindows = 0
  const meter = query.get('fps') === '1' ? document.createElement('output') : null
  let sampleStart = 0, samples = 0
  if (meter) meter.style.cssText = 'position:fixed;left:50%;bottom:4px;transform:translateX(-50%);pointer-events:none;background:#000b;color:white;padding:3px 7px;font:12px monospace;z-index:99'
  const scales = [0.85, 0.75, 0.65]
  function renderScale(w, h) {
    if (window !== parent) return 1
    const now = performance.now()
    if (meter) {
      if (!sampleStart || now - previous > 1000) {
        sampleStart = now
        samples = 0
      } else if (++samples && now - sampleStart >= 1000) {
        const surface = renderer3.domElement
        meter.textContent = Math.round(samples * 1000 / (now - sampleStart)) + ' FPS · ' + surface.width + '×' + surface.height
        if (!meter.isConnected) document.body.append(meter)
        sampleStart = now
        samples = 0
      }
    }
    const dt = now - previous
    previous = now
    if (state.quality !== 0) return 1
    if (dt > 0 && dt < 500) {
      elapsed += dt
      if (++frames >= 60) {
        const mean = elapsed / frames
        fastWindows = mean < 17.6 ? fastWindows + 1 : 0
        if (mean > 21) scaleIndex = Math.min(scales.length - 1, scaleIndex + 1)
        if (fastWindows >= 6) {
          scaleIndex = Math.max(0, scaleIndex - 1)
          fastWindows = 0
        }
        frames = elapsed = 0
      }
    }
    return Math.min(1, Math.max(Math.min(1, 240 / h), scales[scaleIndex] * Math.min(1, Math.sqrt(500000 / (w * h)))))
  }
  function release() {
    meter?.remove()
    sampleStart = samples = 0
    scaleIndex = frames = elapsed = previous = fastWindows = 0
    seq++
    polish = null
    key = ''
    promise = null
    if (root) {
      scene3.remove(root)
      root = null
    }
    for (const item of pool) {
      item.dispose()
      if (item.isTexture) item.image?.close?.()
    }
    for (const id of Object.keys(tex)) delete tex[id]
    pool.clear()
    actorsFX.length = 0
    env = null
    rim = null
  }
  function reset() {
    if (!lab) release()
  }
  function destroy(model) {
    model.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose()
        o.material.dispose()
      }
    })
  }
  function load(request = 'I', tier = state.quality, nativeRender, lightSize = 0) {
    const model = { A: 'block', B: 'high', C: 'reference' }[request] || ['low', 'high', 'ultra'][tier]
    const size = lightSize || [1024, 2048, 2048][tier]
    const id = [model, request, tier, size].join('/')
    if (id === key) return promise
    release()
    const token = seq,
      start = performance.now()
    mode = request
    quality = tier
    key = id
    const files = []
    if (mode >= 'E') files.push('normal.png')
    if (mode === 'E') files.push('ao.png')
    if (mode >= 'F') files.push('stone.webp', 'orm.png', 'banner.webp', 'canopy.webp')
    if (mode >= 'G' && (lab || mode !== 'I')) files.push('light' + size + '.webp')
    if (mode >= 'H') files.push('flame.png')
    if (mode === 'I')
      files.push('paving.webp', 'pore.png', 'spray.png', 'sun' + Math.min(size, 2048) + '.webp')
    promise = (async () => {
      const loader = new T.TextureLoader()
      const glb = await new T.GLTFLoader().loadAsync('temple/' + model + '.glb')
      if (token !== seq) {
        destroy(glb.scene)
        return
      }
      root = glb.scene
      root.visible = false
      root.traverse((o) => {
        if (o.isMesh) {
          keep(o.geometry)
          keep(o.material)
        }
      })
      await Promise.all(
        files.map(async (file) => {
          const t = await loader.loadAsync('temple/' + file)
          if (token !== seq) {
            t.dispose()
            return
          }
          const k = file.startsWith('sun')
            ? 'sun'
            : file.startsWith('light')
              ? 'light'
              : file.split('.')[0]
          t.flipY = false
          if (['stone', 'banner', 'canopy', 'light', 'flame', 'sun', 'paving'].includes(k))
            t.colorSpace = T.SRGBColorSpace
          if (['stone', 'normal', 'ao', 'orm', 'paving', 'pore', 'spray'].includes(k)) {
            t.wrapS = t.wrapT = T.RepeatWrapping
            t.anisotropy = [1, 2, 4][quality]
          }
          if (k === 'light' || k === 'sun') t.channel = 1
          tex[k] = keep(t)
        }),
      )
      if (token !== seq) return
      if (tex.canopy) {
        tex.canopy.mapping = T.EquirectangularReflectionMapping
        const hook = renderer3.render,
          generator = new T.PMREMGenerator(renderer3)
        try {
          if (nativeRender) renderer3.render = nativeRender
          env = keep(generator.fromEquirectangular(tex.canopy)).texture
        } finally {
          renderer3.render = hook
          generator.dispose()
        }
      }
      if (tex.sun && !tex.light) tex.light = tex.sun
      const materials = {}
      root.traverse((o) => {
        if (!o.isMesh) return
        const type = o.name.split('__')[1]
        if (type === 'water') o.position.z += 0.51
        if (type === 'ground') {
          const a = o.geometry.attributes.position
          for (let i = 0; i < a.count; i++) {
            // Fold the decorative apron down before it crosses the near plane at wide zoom.
            // Preserve its projected spacing at the original orthographic camera pitch.
            const z = a.getZ(i)
            if (z <= 8) continue
            const depth = 8 + (z - 8) * 0.26
            const projected = z > 21.5 ? 66 : z
            a.setZ(i, depth)
            a.setY(i, a.getY(i) - (projected - depth) * Math.tan(cameraPitch))
          }
          o.geometry.computeBoundingSphere()
          o.geometry.computeBoundingBox()
        }
        if (!o.geometry.attributes.uv1) o.geometry.setAttribute('uv1', o.geometry.attributes.uv2)
        o.material = materials[type] ??= material(type)
        o.castShadow = false
        o.receiveShadow = type === 'ground'
      })
      if (mode >= 'G') {
        rim = new T.DirectionalLight(0xffdf8b, 1.67)
        rim.position.set(-2, 3, -4)
        root.add(rim)
      }
      effects()
      if (mode === 'I')
        polish = polishTemple({ T, root, tex, clock, keep, quality, lab, shadows: actorsFX, env })
      scene3.add(root)
      loadedAt = performance.now() - start
    })().catch((err) => {
      if (token === seq) release()
      throw err
    })
    return promise
  }
  function material(kind) {
    if (kind === 'sky') return keep(new T.MeshBasicMaterial({ color: 0xbfe2ec, side: T.DoubleSide }))
    if (kind === 'water') return water()
    const isStone = dirt.includes(kind),
      lit = tex.light && isStone
    const m = keep(
      new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.88 }),
    )
    if (isStone && tex.normal) {
      m.normalMap = tex.normal
      m.normalScale.setScalar(kind === 'ground' ? 0.8 : 0.48)
      m.aoMap = tex.orm || tex.ao
    }
    if (isStone && tex.stone) {
      m.map = tex.stone
      m.roughnessMap = tex.orm
      m.roughness = kind === 'ground' ? 1 : 1.28
      if (kind === 'ground') (m.metalnessMap = tex.orm), (m.metalness = 0.46)
    }
    if (kind === 'metal') {
      m.metalness = tex.stone ? 0.71 : 0.18
      m.roughness = 0.38
    }
    if (kind === 'cloth' && tex.banner) {
      m.vertexColors = false
      m.map = tex.banner
    }
    if (lit) {
      m.lightMap = tex.light
      m.lightMapIntensity = 4.2
    }
    const wind = mode >= 'H' && (kind === 'leaf' || kind === 'cloth')
    m.customProgramCacheKey = () => kind + Boolean(lit) + wind
    m.onBeforeCompile = (shader) => {
      if (kind === 'ground' && tex.stone) {
        shader.vertexShader =
          'varying vec3 courtyard;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
     #include <begin_vertex>
     courtyard=position;
    `,
          )
        shader.fragmentShader =
          'varying vec3 courtyard;\n' +
          shader.fragmentShader
            .replace(
              '#include <roughnessmap_fragment>',
              `
     #include <roughnessmap_fragment>
     vec2 groundXZ=courtyard.xz;
     vec2 patchUV=groundXZ*mat2(.113,.042,-.067,.157);
     float pool=smoothstep(.36,.67,1.-texture2D(roughnessMap,patchUV).g+.18*(.52-texture2D(roughnessMap,groundXZ*.43).g));
     roughnessFactor=mix(roughnessFactor,.24,pool);
     diffuseColor.rgb*=mix(vec3(.84,.80,.74),vec3(.29,.38,.42),pool);
    `,
            )
            .replace(
              '#include <opaque_fragment>',
              `
     float offset=abs(groundXZ.x+normal.x*.56);
     float streak=min(abs(offset-1.69),min(abs(offset-5.7),abs(offset-9.2)));
     float sparkle=pool*max(0.,1.-streak*1.92)*smoothstep(.085,.35,normal.z);
     outgoingLight+=sparkle*vec3(.82,.31,.05);
     #include <opaque_fragment>
    `,
            )
      }
      if (lit)
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <lights_fragment_maps>',
          `
    irradiance *= 0.18;
    reflectedLight.directDiffuse *= 0.12;
    #include <lights_fragment_maps>
   `,
        )
      if (wind) {
        shader.uniforms.seconds = clock
        shader.vertexShader =
          'uniform float seconds;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
     #include <begin_vertex>
     float phase=position.x*2.15+seconds*1.67;
     ${kind === 'cloth' ? 'transformed.z+=.11*uv.y*sin(phase+uv.y*5.); transformed.x+=.028*uv.y*cos(phase);' : 'transformed.x+=.028*uv.x*sin(phase+position.y*1.2); transformed.y+=.018*uv.x*sin(phase*.9);'}
    `,
          )
      }
      if (kind === 'far' || kind === 'leaf')
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
    outgoingLight=mix(outgoingLight,vec3(.29,.50,.53),smoothstep(20.,36.,vViewPosition.z)*.76);
    #include <opaque_fragment>
   `,
        )
    }
    return m
  }
  function water() {
    return keep(
      new T.ShaderMaterial({
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        uniforms: { seconds: clock, rate: { value: mode >= 'H' ? 1 : 0 } },
        vertexShader:
          'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 v;uniform float seconds,rate;
    void main(){
     float x=v.x+.009*sin(18.*v.y+v.x*30.);
     float t=seconds*rate;
     float f=sin(72.*x+1.6*sin(x*23.)+sin(v.y*9.-t*8.))*.13+sin(159.*x+v.y*5.-t*6.)*.11;
     float a=smoothstep(.0,.12,min(x,1.-x));
     f+=.048*sin(37.*v.y-12.*t+sin(93.*x)+2.*sin(x*21.));
     float foam=smoothstep(.69,.86,v.y+.027*sin(x*35.+t*4.));
     vec3 col=mix(vec3(.18,.48,.54),vec3(.91,.97,.94),clamp(.24+f+foam,0.,1.));
     gl_FragColor=vec4(col,a*(.76+f*.42)*smoothstep(0.,.065,v.y));
     #include <colorspace_fragment>
    }`,
      }),
    )
  }
  function effects() {
    const plane = keep(new T.PlaneGeometry(1, 1))
    const shade = keep(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { fade: { value: 1 } },
        vertexShader:
          'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 v;uniform float fade;void main(){float a=1.-smoothstep(.0,.5,length(v-.5)); gl_FragColor=vec4(.023,.018,.02,a*.78*fade);}',
      }),
    )
    for (let i = 0; i < 2; i++) {
      const shadow = new T.Mesh(plane, i ? keep(shade.clone()) : shade)
      shadow.rotation.x = -Math.PI / 2
      root.add(shadow)
      actorsFX.push(shadow)
    }
    if (mode < 'H') return
    const v = [],
      uv = [],
      faces = []
    for (const x of ranges)
      for (let k = 0; k <= (quality ? 1 : 0); k++) {
        const i = v.length / 3
        for (const [a, b] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ]) {
          v.push(x + (a - 0.5) * (k ? 0.52 : 0.83), 0.73 + b * (k ? 0.61 : 0.82), -2.37 + k * 0.03)
          uv.push(a, b)
        }
        faces.push(i, i + 1, i + 2, i, i + 2, i + 3)
      }
    const geo = keep(new T.BufferGeometry())
    geo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(faces)
    const fire = keep(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { flame: { value: tex.flame }, seconds: clock },
        vertexShader: `varying vec2 v;varying float phase;uniform float seconds;void main(){phase=(floor(abs(position.x)/4.)+sign(position.x)*1.3)*2.1+position.z*15.;v=uv;vec3 p=position;p.x+=.055*v.y*sin(phase+seconds*7.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader: `uniform sampler2D flame;uniform float seconds;varying vec2 v;varying float phase;
    void main(){float i=mod(floor(phase+seconds*16.),16.);vec2 uv=(vec2(mod(i,4.),floor(i/4.))+vec2(v.x,1.-v.y))*.25;
    gl_FragColor=texture2D(flame,uv);gl_FragColor.rgb*=1.12;
    #include <colorspace_fragment>
    }`,
      }),
    )
    root.add(new T.Mesh(geo, fire))
    if (mode === 'I') {
      const positions = [],
        coords = [],
        colors = [],
        indices = []
      function sheet(x, y, z, w, h, slant, color) {
        const i = positions.length / 3
        for (const [a, b] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ]) {
          positions.push(x + w * (a - 0.5) + slant * b, y + h * (b - 0.5), z)
          coords.push(a, b)
          colors.push(...color)
        }
        indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
      }
      for (const x of ranges) sheet(x, 1, -2.16, 2, 1.9, 0, [1, 0.39, 0.066, 0.32])
      for (const x of [-7.8, -4.49, -1, 0.1, 1, 6.1, 9])
        sheet(x, 0.38, -4.72, 2.4, 1.55, 0, [0.72, 0.92, 1, 0.26])
      if (quality)
        for (const x of [-9, -6, -2, 2, 5, 8])
          sheet(x, 2.4, -2.02, 0.9 + 0.5 * Math.sin(x), 5, 2, [1, 0.88, 0.53, 0.105])
      const g = keep(new T.BufferGeometry())
      for (const [key, a, n] of [
        ['position', positions, 3],
        ['uv', coords, 2],
        ['tone', colors, 4],
      ])
        g.setAttribute(key, new T.Float32BufferAttribute(a, n))
      g.setIndex(indices)
      const haze = keep(
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          uniforms: { seconds: clock },
          vertexShader: `attribute vec4 tone;varying vec4 tint;varying vec2 v;uniform float seconds;
   void main(){tint=tone;v=uv;float t=seconds+position.x*11.;vec3 p=position;
    if(tone.b<.1)tint.a*=.8+.16*sin(t*9.)+.04*cos(t*16.);
    if(tone.b>.9)p.y+=.078*sin(t*1.6);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
          fragmentShader:
            'varying vec4 tint;varying vec2 v;void main(){float a=max(0.,1.-length(v*2.-1.));gl_FragColor=vec4(tint.rgb,tint.a*a*a);}',
        }),
      )
      const veil = new T.Mesh(g, haze)
      veil.renderOrder = 2
      root.add(veil)
    }
    const points = []
    for (let i = 0; i < [50, 135, 210][quality]; i++) {
      const spark = i % 2 === 0
      points.push(
        spark ? ranges[(i / 2) % 6] + 0.18 * Math.sin(i * 81) : 13 * Math.sin(i * 9.42 + i * 0.61),
        spark ? 1 : 2.1 + 1.75 * Math.sin(i * 5),
        spark ? -2.25 : -3.3 - 0.85 * Math.cos(i),
      )
    }
    const particles = keep(new T.BufferGeometry())
    particles.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    const dust = keep(
      new T.ShaderMaterial({
        uniforms: { seconds: clock },
        transparent: true,
        depthWrite: false,
        vertexShader: `uniform float seconds;varying float a;void main(){vec3 p=position;float t=seconds+p.x*25.;if(p.z>-2.3){float f=fract(t*.88);p.y+=.78*f;p.x+=.07*sin(t*4.);a=.9*(1.-f);}else if(p.z< -3.8){p.y=4.*fract(.14*t);p.y=4.-p.y;p.x+=.34*sin(t*2.);a=.85*sin(p.y*.78);}else{p.x+=.36*sin(t);p.y+=.24*cos(t);a=.45+.21*cos(t);}gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=p.z< -3.8?7.:3.;}`,
        fragmentShader:
          'varying float a;void main(){gl_FragColor=vec4(1.,.78,.32,a*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));}',
      }),
    )
    root.add(new T.Points(particles, dust))
  }
  function draw(render, show = true, empty = false, mirror = null) {
    if (!root || !actorsFX.length || !show) return render(scene3, camera3)
    const prev = scene3.environment,
      sky = hemi.color.getHex(),
      ground = hemi.groundColor.getHex(),
      fill = hemi.intensity,
      power = sun.intensity,
      color = sun.color.getHex()
    const px = sun.position.x,
      py = sun.position.y,
      pz = sun.position.z
    root.visible = true
    clock.value = last * 0.001
    if (env) scene3.environment = env
    if (rim) {
      hemi.color.setHex(0xe0f3ff)
      hemi.groundColor.setHex(0xb9c59e)
      hemi.intensity = 1.38
      sun.color.setHex(0xffe6bc)
      sun.position.set(-4, 6, 3)
      sun.intensity = 1.78
    }
    for (let j = 0; j < 2; j++) {
      const i = j ? (mirror ? id : opponentId()) : id
      const p = (j && mirror ? mirror : actors[i]).root.position
      const h = Math.max(0, p.y) + (i === 1 ? 0.37 : 0)
      const w = [1.43, 2.4, 0.84, 2.05, 0.82, 1.88, 1.47, 1.65][i] * (1 + 0.26 * h)
      const m = actorsFX[j]
      m.visible = !empty && (!lab || lab.ownerDocument.getElementById('shade').selectedIndex !== 1)
      m.position.set(p.x, 0.048, p.z)
      m.scale.set(w, 0.84 + 0.68 * h, 1)
      m.material.uniforms.fade.value = 1 / (1 + 1.87 * h)
    }
    try {
      return polish ? polish.draw(render, mirror, empty, rim, sun, hemi) : render(scene3, camera3)
    } finally {
      root.visible = false
      scene3.environment = prev
      hemi.color.setHex(sky)
      hemi.groundColor.setHex(ground)
      hemi.intensity = fill
      sun.color.setHex(color)
      sun.position.set(px, py, pz)
      sun.intensity = power
    }
  }
  return {
    lab,
    state,
    load,
    release,
    reset,
    renderScale,
    draw,
    get live() {
      return window === parent || location.search === '?doubleHitLab'
    },
    info: () => ({ key, loadedAt: key ? loadedAt : 0, resources: pool.size, ready: !!actorsFX.length }),
  }
})()
window.isTempleActive = () => temple.live
