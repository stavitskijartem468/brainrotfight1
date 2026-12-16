import { AnnouncerManager } from './manager.js'
const $ = (id) => document.getElementById(id),
  video = document.querySelector('video')
const [registry, m] = await Promise.all(
  ['registry', 'match'].map((k) => fetch(k + '.json?v=quake').then((r) => r.json())),
)
const production = await fetch('../assets/audio/announcer.json').then(r => r.json())
const names = ['capy', 'croc', 'tung', 'shark', 'bella', 'elephant', 'fish', 'patapim']
registry.banks['D-Quake'] = production.cues
Object.assign(registry.titles, production.titles)
const voices = { A: 'Dark Power', B: 'Arcade Energy', C: 'Arena Champion', D: 'Brainrot Hybrid' }
let voice = 'D',
  mix = 'Quake',
  key = 'fight',
  manager,
  generation = 0,
  raf
const status = (t) => ($('status').textContent = t)
function config() {
  return { voice, mix, level: +$('level').value, duck: +$('depth').value }
}
function display() {
  $('profile').textContent = voice + ' / ' + mix.toUpperCase()
  $('line').textContent = registry.titles[key]
  for (const el of document.querySelectorAll('.grid button[data-k]'))
    el.classList.toggle('on', [key, mix, voice].includes(el.dataset.k))
}
function wave(k, offset, duration) {
  key = k
  display()
  const canvas = $('wave'),
    g = canvas.getContext('2d'),
    samples = manager.buffer.getChannelData(0),
    rate = manager.buffer.sampleRate
  canvas.hidden = false
  const count = Math.floor((rate * duration) / 240)
  g.clearRect(0, 0, 960, 140)
  for (let j = 0; j < 240; j++) {
    let height = 0
    for (let h = 0; h < count; h++)
      height = Math.max(height, Math.abs(samples[Math.round(offset * rate) + j * count + h]))
    g.fillStyle = j % 6 ? '#b8fc49' : '#63e5ff'
    g.fillRect(j * 4, 69 - height * 83, 3, 2 + height * 166)
  }
  status(duration.toFixed(2) + ' с')
}
function levels() {
  const c = config()
  $('vol').textContent = c.level + '%'
  $('db').textContent = c.duck + ' дБ'
  if (manager) {
    manager.duck = c.duck
    manager.bus.announcer.gain.setTargetAtTime(c.level / 100, manager.ctx.currentTime, 0.012)
  }
}
function stop() {
  generation++
  cancelAnimationFrame(raf)
  video.pause()
  manager?.stop()
  status('Готово')
}
async function run(fn) {
  stop()
  const current = generation,
    valid = () => current === generation
  try {
    status('Загрузка…')
    await arenaAudio.unlock()
    if (!valid()) return
    manager ??= new AnnouncerManager(arenaAudio.preview, registry)
    manager.oncue = wave
    levels()
    await manager.prepare(voice + '-' + mix)
    if (valid()) await fn(valid)
  } catch (e) {
    if (valid()) {
      stop()
      status(e.message)
      console.error(e)
    }
  }
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
async function series(keys, valid, compare = false) {
  for (const [i, k] of keys.entries()) {
    if (!compare && !(k in registry.banks[manager.profile])) continue
    if (!valid()) return
    if (compare) {
      voice = 'ABCD'[i]
      display()
      await manager.prepare(voice + '-' + mix)
      if (!valid()) return
    }
    manager.play(k, true)
    await wait(1000 * registry.banks[manager.profile][k][1] + 240)
  }
}
let videoReady
function loadVideo() {
  return (videoReady ??= fetch('scene.mp4')
    .then((r) => r.blob())
    .then(
      (blob) =>
        new Promise((resolve, reject) => {
          video.onloadedmetadata = resolve
          video.onerror = () => reject(Error('Видео недоступно'))
          video.src = URL.createObjectURL(blob)
        }),
    ))
}
const scenarios = {
  names: 'Имена',
  picks: 'При выборе',
  champions: 'Победители',
  intro: 'Интро',
  fight: 'Старт',
  ko: 'Нокаут',
  win: 'Победа',
  lose: 'Поражение',
  again: 'Реванш',
  full: '▶ Полный бой',
}
async function scene(mode, valid) {
  if (['names', 'picks', 'champions'].includes(mode)) {
    voice = 'D'
    mix = 'Quake'
    await manager.prepare('D-Quake')
    const prefix = { names: '', picks: 'pick_', champions: 'champ_' }[mode]
    if (valid()) return series(names.map(name => prefix + name), valid)
    return
  }
  const [buffers] = await Promise.all([manager.loadMatch(), loadVideo()])
  if (!valid()) return
  if (mode === 'again') await series(['again'], valid)
  if (!valid()) return
  const start =
    mode === 'ko'
      ? m.ko - 1
      : mode === 'fight'
        ? m.fight - 0.25
        : ['win', 'lose'].includes(mode)
          ? m[mode]
          : 0
  const end = ['intro', 'again', 'fight'].includes(mode)
    ? m.fight + 2
    : mode === 'lose'
      ? m.finish
      : mode === 'win'
        ? m.win + 3
        : m[m.winner] + 3
  const cues = [
    'tung',
    'bella',
    'vs',
    'fight',
    'ko',
    mode === 'lose' || mode === 'win' ? mode : m.winner,
  ].filter((k) => m[k] >= start && m[k] < end)
  video.currentTime = start
  await video.play()
  if (!valid()) return
  manager.startStems(buffers, video.currentTime)
  function update() {
    if (!valid()) return
    const t = video.currentTime
    while (cues.length && m[cues[0]] <= t + 0.012) manager.play(cues.shift())
    if (video.ended || t >= end - 0.01) {
      stop()
      return
    }
    raf = requestAnimationFrame(update)
  }
  update()
}
function button(group, k, text, fn) {
  const b = document.createElement('button')
  b.dataset.k = k
  b.innerHTML = text
  b.onclick = fn
  $(group).append(b)
}
const single = () => run(() => manager.play(key in registry.banks[manager.profile] ? key : 'fight', true))
for (const [v, title] of Object.entries(voices))
  button('voices', v, '<b>' + v + '</b>' + title, () => {
    voice = v
    display()
    single()
  })
for (const p of ['Original', 'Studio', 'Arcade', 'Arena', 'Quake'])
  button('mix', p, p, () => {
    mix = p
    display()
    single()
  })
for (const [k, title] of Object.entries(registry.titles).filter(([k]) => !k.includes('_')))
  button('lines', k, title, () => {
    key = k
    if (k in production.titles) { voice = 'D'; mix = 'Quake' }
    display()
    single()
  })
for (const [k, title] of Object.entries(scenarios))
  button('modes', k, title, () => run((valid) => scene(k, valid)))
$('all').onclick = () => run((valid) => series(Object.keys(registry.titles), valid))
$('compare').onclick = () => run((valid) => series(Array(4).fill(key in production.titles ? 'fight' : key), valid, true))
$('stop').onclick = stop
$('level').oninput = $('depth').oninput = levels
$('copy').onclick = async () => {
  const text = JSON.stringify(config())
  try {
    await navigator.clipboard.writeText(text)
    status('Скопировано')
  } catch {
    prompt('Настройки', text)
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop()
})
window.addEventListener('pagehide', stop)
display()
levels()
status('Выберите реплику')
