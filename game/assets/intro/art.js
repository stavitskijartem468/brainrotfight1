import { profiles, placement } from './profiles.js'
import { theme } from './themes.js'
import { contact } from './sequence.js'
import { roster } from './actors.js'
import { scripts, ramp } from './poses.js'
const bg = document.querySelector('#art').getContext('2d')
const fg = document.querySelector('#titles').getContext('2d')
const noise = (i) => Math.abs(Math.sin(i * 84.311) * 43758) % 1
function poly(c, color, ...points) {
  c.beginPath()
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  c.closePath()
  c.fillStyle = color
  c.fill()
}
function burst(c, fish, t, x, y, color) {
  for (let i = 0; i < 46; i++) {
    const p = (t - noise(i) * 0.11) / (0.34 + noise(i + 2) * 0.44)
    if (p < 0 || p > 1) continue
    const dx = (noise(i + 6) - 0.5) * 1220
    c.save()
    c.translate(x + dx * p, y - (80 + noise(i + 3) * 410) * 4 * p * (1 - p))
    c.rotate(fish ? Math.atan2(-350 * (1 - 2 * p), dx) : p * 8 + i)
    c.scale(1 - p, 1 - p)
    poly(c, i % 3 ? color : '#fff', -53, 0, 0, -12, 28, 0, 0, fish ? 5 : 12)
    c.restore()
  }
}
function motifs(c, fish, t, x, y, bright, dark, drift = 0) {
  const hit = t - (fish ? scripts.shark.hit : scripts.patapim.hit)
  if (fish) {
    // Separate ribbons trace takeoff and the two fans of spray.
    const air = ramp(0.21, 0.5, t) - ramp(0.68, 0.92, t)
    if (air > 0) {
      c.save()
      c.translate(x, 445)
      c.rotate(-0.27)
      c.globalAlpha = air
      for (let i = 0; i < 4; i++) {
        c.strokeStyle = i % 2 ? 'white' : bright
        c.lineWidth = 15 - i * 4
        c.beginPath()
        c.ellipse(0, 0, 490 + i * 35, 130 + i * 19, 0, t * 8, t * 8 + 3.4)
        c.stroke()
      }
      c.restore()
    }
    if (hit >= 0 && hit < 0.52)
      for (const sign of [-1, 1]) {
        c.save()
        c.translate(x, y)
        c.scale(sign * (0.4 + 0.6 * ramp(0, 0.27, hit)), Math.sin(Math.PI * (hit / 0.52) ** 0.65))
        for (let i = 0; i < 3; i++) {
          c.fillStyle = [bright, 'white', '#139cff'][i]
          c.beginPath()
          c.moveTo(20, 0)
          c.quadraticCurveTo(366, -26, 515, -351)
          c.quadraticCurveTo(494, -195, 407, -107)
          c.lineTo(622, -198)
          c.quadraticCurveTo(447, 22, 20, 0)
          c.fill()
          c.scale(0.97, 0.83)
        }
        c.restore()
      }
  } else {
    const swirl = 1 - ramp(0.14, 0.74, t)
    for (let i = 0; i < 52; i++) {
      const a = i * 2.39 + swirl * 4.1 + drift
      c.save()
      c.translate(
        x + Math.cos(a) * (420 - 180 * swirl + 110 * noise(i)),
        y - 880 * noise(i + 9) + 90 * Math.sin(a),
      )
      c.rotate(a + 0.8)
      const size = 0.41 + noise(i) * 0.78 + swirl
      c.scale(size, size)
      c.fillStyle = i % 3 ? bright : dark
      c.beginPath()
      c.moveTo(-33, 0)
      c.quadraticCurveTo(-3, -34, 33, 0)
      c.quadraticCurveTo(0, 26, -33, 0)
      c.fill()
      poly(c, '#20400a', -32, 0, 21, -2, -18, 3)
      c.restore()
    }
  }
  if (hit >= 0 && hit < 0.26) {
    c.save()
    c.translate(x, y)
    c.globalAlpha = 1 - hit / 0.26
    c.strokeStyle = bright
    c.lineWidth = 14
    c.beginPath()
    c.ellipse(0, 0, 205 + hit * 1500, 32 + hit * 90, 0, 0, 7)
    c.stroke()
    c.restore()
  }
}
const seamTop = 874,
  seamBottom = 726

function glow(clock) {
  const pulse = ramp(4.04, contact, clock) * (1 - ramp(contact, 4.47, clock))
  const width = 8 + 34 * pulse
  fg.save()
  fg.setTransform(1, 0, (seamBottom - seamTop) / 900, 1, seamTop, 0)
  const beam = fg.createLinearGradient(-width, 0, width, 0)
  beam.addColorStop(0, '#ffb30000')
  beam.addColorStop(0.39, '#ffcb2180')
  beam.addColorStop(0.5, '#fff66b')
  beam.addColorStop(0.61, '#ffcb2180')
  beam.addColorStop(1, '#ffb30000')
  fg.globalAlpha = 0.57 + 0.43 * pulse
  fg.fillStyle = beam
  fg.fillRect(-width, 0, 2 * width, 900)
  fg.restore()
}

function panel({ id, t, side, vs, gap, result = false, drift = 0 }, fx, type) {
  const fish = id === 'shark'
  const profile = profiles[id]
  const [dark, mid, bright] = profile.colors
  const c = bg
  c.save()
  if (side < 0) {
    c.translate(1600, 0)
    c.scale(-1, 1)
  }
  // Draw the left field underneath so the two edges never leave a gap.
  if (vs && side < 0) {
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(1600 - seamTop, 0)
    c.lineTo(1600 - seamBottom, 900)
    c.lineTo(0, 900)
    c.clip()
  }
  c.fillStyle = dark
  c.fillRect(0, 0, 1600, 900)
  const x = result ? 467 : 800 - 900 * placement(profile, vs, gap, type) - (vs ? 25 : type ? 9.7 : 0),
    y = result ? 684 : vs ? 670 : 802
  if (fx) {
    const shift = 180 * (1 - ramp(0, 0.35, t))
    c.save()
    c.translate(x - shift, 440)
    c.transform(1, -0.19, -0.45, 1, 0, 0)
    c.fillStyle = mid
    c.fillRect(-456, -680, vs ? 1600 : 902, 1360)
    for (let i = 0; i < 37; i++) {
      const k = (i % 2 ? 1 : -1) * (320 + noise(i) * 350)
      if (vs && k > 0) continue
      poly(c, i % 4 ? mid : bright, k, -700, k + noise(i + 1) * 62, -700, k - 54, 720)
    }
    c.restore()
    const g = c.createRadialGradient(x, 480, 0, x, 480, 495)
    g.addColorStop(0, bright)
    g.addColorStop(1, bright + '00')
    c.fillStyle = g
    c.fillRect(0, 0, 1600, 900)
    for (let i = 0; i < 98; i++) {
      const a = noise(i) * 6.283,
        r = 390 + noise(i + 1) * 570 - 130 * (1 - ramp(0, 0.42, t))
      if (vs && Math.cos(a) > 0) continue
      c.save()
      c.translate(x, 445)
      c.rotate(a)
      poly(c, i % 4 ? '#ffffff4d' : bright, r, 0, r + noise(i + 4) * 445, -6, r + 298, 0)
      c.restore()
    }
    if (fish)
      for (let i = 0; i < 38; i++) {
        const a = i * 2.39 + drift + (0.96 - ramp(0, 1.67, t)) * 2
        c.save()
        c.translate(x + Math.cos(a) * (316 + noise(i) * 255), 444 + Math.sin(a) * 410)
        c.rotate(a + 0.81)
        c.fillStyle = i % 3 ? bright : dark
        c.beginPath()
        c.ellipse(0, 0, 6 + noise(i) * 16, 6, 0, 0, 7)
        c.fill()

        c.restore()
      }
    if (fish || id === 'patapim') motifs(c, fish, t, x, y, bright, dark, drift)
    else theme(c, profile, x, y, t, scripts[id].hit, vs)
    const impact = t - scripts[id].hit
    burst(c, fish, impact, x, y, bright)
    if (id === 'elephant' && !vs) burst(c, false, t - 1.49, x - 110, 354, bright)
    if (id === 'patapim') burst(c, false, t - 1.23, x, 343, bright)
    c.fillStyle = '#06132080'
    c.beginPath()
    c.ellipse(x, y, vs || result ? profile.shadow : (profile.shadow * 367) / 275, 34, 0, 0, 7)
    c.fill()
  }
  c.restore()
}
function label({ id, t, side, vs, gap, result = false }) {
  const c = fg,
    profile = profiles[id],
    color = profile.colors[2]
  const enter = vs ? 1 : ramp(1.54, 1.77, t)
  if (!enter) return
  c.save()
  if (result) c.translate(467, 795)
  else c.translate(800 + side * (vs ? -profile.nameX - gap : 463 + 310 * (1 - enter)), vs ? 753 : 440)
  c.rotate(-0.086)
  c.transform(1, 0, -0.15, 1, 0, 0)
  const name = roster[id].toUpperCase(),
    split = name.lastIndexOf(' ')
  const words = [name.slice(0, split), name.slice(split + 1)]
  const size = vs ? profile.nameHeight : 120
  c.font = '1000 ' + size + 'px Arial, sans-serif'
  c.textAlign = 'center'
  c.lineJoin = 'round'
  words.forEach((word, i) => {
    c.save()
    c.translate(0, (i - 0.5) * size * 0.88 + size * 0.35)
    c.scale((vs ? profile.nameWidth : 551) / c.measureText(word).width, 1)
    c.strokeStyle = '#041021'
    c.lineWidth = 16
    c.strokeText(word, 0, 5)
    c.fillStyle = i ? color : 'white'
    c.fillText(word, 0, 0)
    c.restore()
  })
  c.restore()
}
export function paint(shots, options, clock) {
  fg.clearRect(0, 0, 1600, 900)
  for (const shot of shots) {
    panel(shot, options.fx, options.type)
    if (options.fx && !shot.vs) {
      const k = ramp(0, 0.24, shot.t)
      const x = shot.side === 1 ? 1600 * k : 1600 * (1 - k)
      bg.save()
      bg.globalAlpha = 0.6 * (1 - k)
      poly(bg, 'white', x, -10, x + 212, -10, x - 290, 910, x - 342, 910)
      bg.restore()
    }
    if (options.type) label(shot)
  }
  if (shots.length === 2) {
    if (options.fx) glow(clock)
    if (options.type) {
      fg.save()
      fg.translate(800, 450)
      fg.rotate(-0.12)
      const z = 1 + 0.39 * (1 - ramp(4, contact, clock))
      fg.scale(z, z)
      fg.font = 'italic 1000 152px Arial'
      fg.textAlign = 'center'
      fg.lineWidth = 23
      fg.strokeStyle = '#051027'
      fg.strokeText('VS', 0, 50)
      fg.fillStyle = '#ffed45'
      fg.fillText('VS', 0, 50)
      fg.restore()
    }
  }
}

export function resultArt(id, win, time, fx, ui) {
  const drift = time * (win ? 0.55 : 0.23)
  const shot = { id, side: 1, t: 3 + drift, vs: false, gap: 0, result: true, drift }
  panel(shot, fx, true)
  fg.clearRect(0, 0, 1600, 900)
  if (!ui) return
  const accent = win ? '#ffed45' : '#ff625e'
  poly(bg, '#060d20ed', 1020, 0, 1600, 0, 1600, 900, 845, 900)
  poly(bg, accent, 1014, 0, 1022, 0, 847, 900, 839, 900)
  poly(bg, '#ffffff0d', 958, 349, 1600, 195, 1600, 229, 951, 393)
  poly(bg, '#ffffff0d', 890, 735, 1600, 560, 1600, 688, 863, 869)
  label({ ...shot, vs: true })
  fg.save()
  fg.translate(467, 127)
  fg.rotate(-0.07)
  fg.font = 'italic 1000 126px Arial, sans-serif'
  fg.lineWidth = 20
  fg.lineJoin = 'round'
  fg.textAlign = 'center'
  fg.strokeStyle = '#041021'
  fg.strokeText(win ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ', 0, 0, 826)
  fg.fillStyle = accent
  fg.fillText(win ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ', 0, -4, 826)
  fg.restore()
}
