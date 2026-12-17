import { ramp } from './timing.js'
const tau = 2 * Math.PI
function ellipse(c, x, y, w, h, angle = 0) {
  c.beginPath()
  c.ellipse(x, y, w, h, angle, 0, tau)
  c.fill()
}
export function theme(c, { motif, colors }, x, y, t, hit, vs) {
  const [dark, , light] = colors
  const force = ramp(hit - 0.18, hit, t) - ramp(hit, hit + 0.49, t)
  c.save()
  c.translate(x, y)
  c.fillStyle = light
  c.strokeStyle = light
  if (motif === 'ribbons' || motif === 'bubbles') {
    for (let i = 0; i < 3; i++) {
      c.beginPath()
      c.lineWidth = 9 - i * 3
      c.globalAlpha = 0.72 - i * 0.16
      if (motif === 'ribbons')
        c.ellipse(0, -340, 428 + i * 40, 112 + i * 29, -0.53, 3 * t + i * 0.25, 3 * t + 4.9 + i * 0.25)
      else c.ellipse(0, -8, 241 + i * 53 + force * 135, 32 + i * 9, 0, 0, tau)
      c.stroke()
    }
  }
  if (motif === 'flight') {
    for (let i = 0; i < 3; i++) {
      c.globalAlpha = 0.35
      const dy = -290 + 54 * i
      for (let j = 0; j < 20; j++)
        ellipse(c, -196 - j * 28, dy + 6 * j + Math.sin(j * 0.5 + t * 6) * 18, 27 + j, 12 + j)
      c.fillRect(-600, dy, 390, 5)
    }
  }
  if (motif === 'flowers') {
    c.globalAlpha = 0.32
    c.fillStyle = dark
    for (let i = 0; i < 3; i++) ellipse(c, -245 + i * 280, 48, 475, 86 + i * 12, -0.14 + i * 0.11)
  }
  c.globalAlpha = 1
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4 + 0.38 * t,
      r = (vs ? 302 : 410) + 73 * Math.sin(i * 42) + force * 90
    const dx = Math.cos(a) * r
    if (vs && dx > 292) continue
    c.save()
    c.translate(dx, -326 + Math.sin(a) * (r * 0.86))
    c.rotate(a + t)
    c.fillStyle = i % 4 ? light : dark
    const size = 0.49 + 0.46 * Math.cos(i * 13) + 0.42 * force
    c.scale(size, size)
    if (motif === 'chips') {
      c.beginPath()
      c.moveTo(-44, 0)
      c.lineTo(26, -9)
      c.lineTo(12, 1)
      c.lineTo(37, 6)
      c.closePath()
      c.fill()
    } else if (motif === 'ribbons') {
      if (i % 2) {
        c.fillStyle = '#622e29'
        ellipse(c, 0, 0, 13, 22)
        c.fillStyle = light
        ellipse(c, 0, 0, 2, 17, 0.14)
      } else {
        ellipse(c, 0, 0, 4, 29)
        ellipse(c, 0, 0, 21, 4)
      }
    } else if (motif === 'flowers') {
      if (i % 3) c.fillRect(-28, -3, 56, 6)
      else {
        for (let k = 0; k < 6; k++) {
          c.rotate(tau / 6)
          ellipse(c, 14, 0, 15, 8)
        }
        c.fillStyle = '#fa597a'
        ellipse(c, 0, 0, 8, 8)
      }
    } else if (motif === 'coconut') {
      if (i % 3) ellipse(c, 0, 0, 20, 7)
      else {
        c.fillStyle = '#247653'
        for (let k = -3; k <= 3; k++)
          for (const s of [-1, 1]) ellipse(c, k * 11, 9 * s, 17, 5, s * 0.66)
      }
    } else if (motif === 'bubbles') {
      c.beginPath()
      c.arc(0, 0, 23, 0, tau)
      c.lineWidth = 3
      c.stroke()
      ellipse(c, -9, -11, 6, 3)
    } else {
      for (const s of [-1, 1]) {
        c.save()
        c.rotate(0.53 * s)
        c.fillRect(-32, -4, 35, 8)
        c.restore()
      }
    }
    c.restore()
  }
  c.restore()
}
