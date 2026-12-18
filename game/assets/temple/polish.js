// One set of geometry and textures. Only the comparison lab retains original materials.
function polishTemple({ T, root, tex, clock, keep, quality, lab, shadows, env }) {
  const uniform = (value) => ({ value })
  const u = {
    jtTime: clock,
    jtNoise: uniform(tex.spray),
    jtStone: uniform(tex.paving),
    jtRelief: uniform(tex.pore),
    jtWet: uniform(1),
    jtDetail: uniform(1),
    jtFire: uniform(1),
    jtFog: uniform(1),
    jtWind: uniform(1),
    jtFlag: uniform(1),
    jtRays: uniform(1),
    jtSpray: uniform(1),
    jtMirror: uniform(1),
    jtPair: uniform(new T.Vector4()),
    jtImage: uniform(null),
    jtBalance: uniform(1),
  }
  const rigs = {
    A: [0xffe6bc, 1.78, -4, 6, 3, 0xe0f3ff, 1.38, 0xb9c59e, 0xffdf8b, 1.67, 1, 1],
    B: [0xffdfab, 2.38, -5, 6, 4, 0xc3e6fb, 1.19, 0xc7a779, 0xffebad, 1.95, 1.04, 1.12],
    C: [0xe6fff6, 1.6, 2, 7, 5, 0xcfeee6, 1.63, 0x899f75, 0xb5eaff, 1.35, 0.93, 1.06],
    D: [0xffac69, 2.65, -7, 3, 2, 0xb7d4ff, 1.15, 0xc38658, 0xffac55, 2.5, 0.87, 1.15],
    E: [0xffe1b5, 2.24, -5, 5, 4, 0xbbe8ff, 1.42, 0xd3be92, 0xffedb8, 2.32, 1, 1.08],
  }
  const vary = 'varying vec3 jtPos; varying vec2 jtUV; uniform float jtTime;\n'
  const frag =
    vary +
    `uniform float jtWet,jtFire,jtFog,jtMirror,jtDetail,jtBalance;
 uniform vec4 jtPair;uniform mat4 projectionMatrix;
 uniform sampler2D jtStone,jtRelief,jtImage;
 float bowl(float x){x=abs(x);return min(abs(x-1.69),min(abs(x-5.7),abs(x-9.2)));}
 `
  const floor = `
 vec2 p=jtPos.xz;
 p.y+=max(0.,-jtPos.y-.006)*6.313;
 vec2 st=p*vec2(.153,.184);
 vec4 rock=texture2D(jtRelief,st);
 vec2 slope=(rock.rg-.5)*jtDetail;
 float moisture=smoothstep(.04,.96,rock.b)*jtWet;
 vec3 tile=texture2D(jtStone,st).rgb;
 tile*=.76+.85*texture2D(jtStone,vec2(p.x*.44,p.y*.19)+.326).g;
 diffuseColor.rgb=mix(vec3(.29,.265,.225),tile,.91)*mix(.56,.23,moisture)*rock.a*rock.a;
 roughnessFactor=mix(.92,.28,moisture);
 `
  const sheen = `
 float shimmer=sin(jtTime*6.+p.x*3.)*.09+1.;
 float rx=bowl(p.x+slope.x*.76+.045*sin(p.y*18.));
 float streak=exp(-rx*rx*9.)*(.46+.47*slope.y);
 float gloss=moisture*(.48+.38*rock.r)*(.84+.24*sin(p.y*29.+slope.x*17.));
 outgoingLight+=gloss*(vec3(.053,.102,.127)+jtFire*vec3(1.,.4,.08)*streak*shimmer)*step(.5,jtMirror);
 `
  const labReflections = `
 if(jtMirror>1.5){
  vec2 d=(p.xx-jtPair.xy)/vec2(.58,.65);
  vec2 depth=(p.yy-jtPair.zw)*.16;
  vec2 weight=exp(-d*d*2.-depth*depth*1.65)*smoothstep(vec2(0.),vec2(.25),depth);
  float mask=max(weight.x,weight.y);
  if(jtMirror>2.5){
   vec4 clip=projectionMatrix*vec4(vViewPosition.xy*-1.,-vViewPosition.z,1.);
   vec2 at=clip.xy/clip.w*.5+.5+slope*.027;
   vec4 image=texture2D(jtImage,at);
   image+=texture2D(jtImage,at+vec2(.006,.009))+texture2D(jtImage,at-vec2(.006,.009));
   image/=3.;
   outgoingLight=mix(outgoingLight,image.rgb,.38*gloss*image.a);
  }
  if(jtMirror<2.5||jtMirror>3.5)outgoingLight*=1.-gloss*mask*.68;
 }
 `
  const mats = new Map(),
    parts = []
  function surface(src, k) {
    if (mats.has(k)) return mats.get(k)
    // Low uses baked diffuse light, retaining full environment reflections on bronze.
    const diffuse = quality === 0 && k !== 'metal'
    const m = keep(diffuse ? new T.MeshLambertMaterial({
      vertexColors: src.vertexColors, side: src.side, map: src.map, lightMap: src.lightMap,
      normalMap: k === 'idol' ? src.normalMap : null, aoMap: k === 'idol' ? src.aoMap : null,
    }) : src.clone())
    mats.set(k, m)
    const deck = k === 'ground'
    if (deck) {
      m.map = null
      m.roughnessMap = null
      m.metalnessMap = null
      m.metalness = 0.025
      m.aoMap = null
      m.normalMap = null
    }
    if (k === 'metal') {
      m.roughnessMap = tex.orm
      m.roughness = 0.69
      m.metalness = 0.8
    }
    if (k === 'idol') {
      m.roughness = 1.17
      m.normalScale.setScalar(0.24)
      m.aoMapIntensity = 0.74
    }
    if (k === 'stone') m.normalScale.setScalar(0.39)
    if (k === 'far') {
      m.roughness = 1.4
      m.normalMap = null
    }
    if (k === 'cloth') m.roughness = 0.99
    if (k === 'leaf') m.roughness = 0.81
    if (m.lightMap) {
      m.lightMap = tex.sun
      m.lightMapIntensity = 4.75
    }
    m.customProgramCacheKey = () => 'polished-' + k + quality
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u)
      s.vertexShader =
        vary +
        'uniform float jtWind,jtFlag;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
   #include <begin_vertex>
   jtPos=position;jtUV=uv;
   float phase=position.x*2.7+position.z*.48;
   ${
     k === 'cloth'
       ? `
    float ripple=sin(phase+jtTime*1.35+uv.y*3.)+.32*sin(phase*1.9-jtTime*2.+uv.y*5.);
    transformed.z+=jtFlag*.105*uv.y*ripple;
    transformed.x+=jtFlag*.034*uv.y*uv.y*sin(phase*.42+jtTime*1.7);
   `
       : k === 'leaf'
         ? `
    float crown=smoothstep(1.3,3.8,position.y);
    float gust=sin(jtTime*(1.9-.94*crown)+phase)+.29*sin(phase*2.+jtTime*2.8);
    transformed.x+=jtWind*uv.x*(.017+.034*crown)*gust;
    transformed.y+=jtWind*uv.x*.019*sin(phase*.91+jtTime*1.62);
   `
         : ''
   }
   `,
        )
      if (diffuse && deck) {
        s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>',
          '#include <color_fragment>\n' + floor.replace('roughnessFactor=', 'float roughnessFactor='))
      }
      s.fragmentShader =
        frag +
        s.fragmentShader
          .replace(
            '#include <roughnessmap_fragment>',
            '#include <roughnessmap_fragment>\n' + (deck ? floor : ''),
          )
          .replace(
            '#include <normal_fragment_maps>',
            '#include <normal_fragment_maps>\n' +
              (deck ? 'normal=normalize(normal+vec3(slope.x,.0,slope.y)*.45);' : ''),
          )
          .replace(
            '#include <lights_fragment_maps>',
            (m.lightMap ? 'irradiance*=.13;reflectedLight.directDiffuse*=.21;\n' : '') +
              '#include <lights_fragment_maps>',
          )
          .replace(
            '#include <opaque_fragment>',
            `
     ${deck ? sheen + (lab ? labReflections : '') : ''}
     ${
       k === 'leaf'
         ? `
      float veins=texture2D(jtStone,jtPos.xy*.7).g;
      outgoingLight*=vec3(.43,.64,.41)*(.63+veins*1.6);
      outgoingLight+=vec3(.038,.061,.008)*smoothstep(.42,.98,jtUV.x);
     `
         : ''
     }
     ${k === 'cloth' ? 'outgoingLight*=.79+.18*sin(jtUV.x*16.+.15*sin(jtTime));' : ''}
     ${k === 'idol' ? 'outgoingLight*=vec3(.99,.88,.79)*(.73+.34*max(0.,normal.y));' : ''}
     ${k === 'metal' ? 'outgoingLight+=vec3(.089,.043,.01)*(.55+normal.y*.45);' : ''}
     float heat=exp(-1.54*dot(vec3(bowl(jtPos.x),jtPos.y-1.,jtPos.z+2.37),vec3(bowl(jtPos.x),jtPos.y-1.,jtPos.z+2.37)));
     outgoingLight+=jtFire*heat*vec3(.27,.076,.011)*(.88+.08*sin(jtTime*7.+jtPos.x*3.));
     outgoingLight=pow(max(outgoingLight,vec3(.0)),vec3(1.105))*jtBalance;
     float distanceFog=smoothstep(3.9,17.,-jtPos.z);
     outgoingLight=mix(outgoingLight,vec3(.19,.35,.37),jtFog*distanceFog*.74);
     #include <opaque_fragment>
    `,
          )
    }
    return m
  }
  function effect(src, k) {
    const m = keep(src.clone())
    Object.assign(m.uniforms, u, { seconds: clock })
    if (k === 'water') {
      m.forceSinglePass = true
      m.vertexShader =
        'varying float seed;' + m.vertexShader.replace('v=uv;', 'seed=floor(position.x+1.-uv.x);v=uv;')
      m.fragmentShader = `varying vec2 v; varying float seed; uniform sampler2D jtNoise;uniform float seconds;
   void main(){
    float t=seconds*(.54+.12*sin(seed*4.2));
    vec2 p=vec2(v.x+seed*.45,v.y-t);
    vec3 n=texture2D(jtNoise,p*vec2(1.14,.77)).rgb;
    float edge=smoothstep(.0,.155,min(v.x,1.-v.x)+.084*(n.b-.5));
    float foam=smoothstep(.66,.93,v.y+.125*(n.g-.5));
    float w=smoothstep(.34,.86,n.r+.24*n.b);
    ${quality ? 'w*=.54+.69*texture2D(jtNoise,p*vec2(1.8,1.43)+vec2(.02*n.b,-t*.58)).r;' : ''}
    vec3 body=mix(vec3(.037,.172,.202),vec3(.62,.85,.85),w);
    gl_FragColor=vec4(mix(body,vec3(.76,.88,.84),foam*n.b),edge*(.5+.34*w)*smoothstep(.0,.082,v.y));
    #include <colorspace_fragment>
   }`
    } else if (k === 'fire') {
      m.uniforms.flame.value = tex.flame
      m.fragmentShader =
        'uniform sampler2D jtNoise;' +
        m.fragmentShader.replace('seconds*16.', 'seconds*(16.+2.8*sin(phase))').replace(
          'gl_FragColor=texture2D(flame,uv);gl_FragColor.rgb*=1.12;',
          `
    vec2 n=texture2D(jtNoise,vec2(v.x*.49+phase,v.y*.46-seconds*.87)).gb-.5;
    uv+=n*vec2(.056,.067)*v.y;
    gl_FragColor=texture2D(flame,uv);
    gl_FragColor.rgb*=vec3(1.8,1.12,.91)*(.84+n.x*.56);
    gl_FragColor.a*=1.-smoothstep(.68,.99,v.y);
   `,
        )
    } else if (k === 'haze') {
      m.vertexShader =
        'uniform float jtRays,jtFire,jtSpray;' +
        m.vertexShader
          .replace(
            'tint=tone;',
            `
    tint=tone;tint.a*=tone.b>.9?jtSpray:(tone.b<.1?jtFire:jtRays*1.63);`,
          )
          .replace(
            'gl_Position=',
            `
    if(tone.b>.4&&tone.b<.8){p.z=-4.85;p.x+=.1*sin(seconds*.6+p.x*.18);}
    gl_Position=`,
          )
    } else if (k === 'contact') {
      m.uniforms.fade = src.uniforms.fade
      m.fragmentShader = `varying vec2 v;uniform float fade;
   void main(){
    vec2 d=v-.5;
    float base=exp(-dot(d,d)*19.);
    float contact=exp(-dot(d*vec2(1.,2.2),d*vec2(1.,2.2))*27.);
    gl_FragColor=vec4(.036,.024,.021,fade*(.51*base+.38*contact*fade));
   }`
    }
    return m
  }
  for (const o of root.children) {
    if (!o.material) continue
    const k =
      o.name.split('__')[1] ||
      (shadows.includes(o)
        ? 'contact'
        : o.isPoints
          ? 'particles'
          : o.renderOrder === 2
            ? 'haze'
            : 'fire')
    const src = o.material
    const dst =
      k === 'sky' || k === 'particles' ? src : src.isShaderMaterial ? effect(src, k) : surface(src, k)
    parts.push({ o, k, src, dst, normal: dst.normalMap, light: dst.lightMap })
  }

  let target
  const reflected = new T.OrthographicCamera()
  const flip = new T.Matrix4().makeScale(1, -1, 1)
  function draw(render, mirror, empty, rim, sun, hemi) {
    const cfg = lab?.polish || {}
    const original = cfg.mode === 'Original'
    const opt = (k) => original || cfg[k] !== false
    const scheme = original ? 'A' : cfg.rig || 'E'
    const [key, power, x, y, z, sky, fill, ground, back, edge, contrast, exposure] = rigs[scheme]
    sun.color.setHex(key)
    sun.intensity = power
    sun.position.set(x, y, z)
    hemi.color.setHex(sky)
    hemi.intensity = fill
    hemi.groundColor.setHex(ground)
    rim.color.setHex(back)
    rim.intensity = edge
    const old = renderer3.toneMapping,
      ev = renderer3.toneMappingExposure
    if (!original && opt('color')) {
      renderer3.toneMapping = cfg.tone ?? T.NoToneMapping
      renderer3.toneMappingExposure = exposure * (cfg.ev || 1)
    }
    const ref = original ? 1 : opt('reflection') ? cfg.ref || 1 : 0
    u.jtBalance.value = contrast * (opt('color') ? cfg.ev || 1 : 1)
    u.jtDetail.value = +opt('detail')
    u.jtFire.value = +opt('fire')
    u.jtWet.value = +opt('wet')
    u.jtFog.value = +opt('fog')
    u.jtRays.value = +opt('rays')
    u.jtSpray.value = +opt('water')
    u.jtWind.value = opt('leaf') ? (quality ? 1 : 0.36) : 0
    u.jtFlag.value = +opt('cloth')
    u.jtMirror.value = empty ? Math.min(ref, 1) : ref
    u.jtPair.value.set(
      shadows[0].position.x,
      shadows[1].position.x,
      shadows[0].position.z,
      shadows[1].position.z,
    )
    for (const { o, k, src, dst, normal, light } of parts) {
      if (k === 'contact') {
        o.visible = o.visible && opt('contact')
        if (!original) o.scale.multiplyScalar(quality ? 1.32 : 1.13)
      } else if (['water', 'fire', 'particles'].includes(k)) o.visible = opt(k)
      const lit = dst.isMeshStandardMaterial || dst.isMeshLambertMaterial
      o.material = original || (!opt('pbr') && lit) ? src : dst
      if (o.material === dst && lit) {
        const nm = opt('detail') ? normal : null,
          lm = opt('bake') ? light : null
        if (dst.normalMap !== nm || dst.lightMap !== lm) {
          dst.normalMap = nm
          dst.lightMap = lm
          dst.needsUpdate = true
        }
        dst.envMapIntensity = ref ? (k === 'metal' ? 1.32 : 0.58) : 0
      }
    }
    try {
      if (ref >= 3 && !empty && !original) {
        target ??= keep(new T.WebGLRenderTarget(192, 108))
        const oldTarget = renderer3.getRenderTarget()
        reflected.copy(camera3)
        camera3.updateMatrixWorld()
        reflected.matrixAutoUpdate = false
        reflected.matrix.multiplyMatrices(flip, camera3.matrixWorld)
        reflected.matrixWorldNeedsUpdate = true
        root.visible = false
        try {
          renderer3.setRenderTarget(target)
          render(scene3, reflected)
        } finally {
          root.visible = true
          renderer3.setRenderTarget(oldTarget)
        }
        u.jtImage.value = target.texture
      }
      return render(scene3, camera3)
    } finally {
      renderer3.toneMapping = old
      renderer3.toneMappingExposure = ev
    }
  }
  return { draw }
}
