;(() => {
  const bar = $('jungle')
  function choose(key) {
    bar.dataset.mode = key
    for (const b of bar.children) b.classList.toggle('on', b.textContent[0] === key)
    refresh()
  }
  for (const label of [
    'R Крыша',
    'A Макет',
    'B Сборка',
    'C High Poly',
    'D Игровая сетка',
    'E Рельеф',
    'F PBR',
    'G Освещение',
    'H Движение',
    'I Финал',
  ]) {
    const b = document.createElement('button')
    b.textContent = label
    b.onclick = () => choose(label[0])
    bar.append(b)
  }
  const redraw = () => api()?.redraw()
  const flags =
    'bake pbr detail wet reflection contact water fire rays fog leaf cloth particles color'.split(' ')
  const names = [
    'Запечённый свет',
    'PBR',
    'Рельеф',
    'Влажность',
    'Отражения',
    'Контакт',
    'Водопады',
    'Огонь',
    'Лучи',
    'Дымка',
    'Растения',
    'Ткань',
    'Частицы',
    'Цветокоррекция',
  ]
  const cfg = (bar.polish = { mode: 'Mobile', rig: 'E', ref: 1, ev: 1 })
  bar.insertAdjacentHTML(
    'beforebegin',
    '<div class="row" id="polishModes"></div><div class="row" id="polishLayers"></div>',
  )
  const layers = $('polishLayers')
  layers.innerHTML =
    '<select id="rig"><option value="A">A · Исходный</option><option value="B">B · Солнце</option><option value="C">C · Джунгли</option><option value="D">D · Закат</option><option selected value="E">E · Комбинированный</option></select><select id="reflectionMode"><option value="1">A · Окружение</option><option value="2">B · Силуэт</option><option value="3">C · Планарное</option><option value="4">D · Вместе</option></select><select id="grade"><option value="0">Без тональной компрессии</option><option value="4">ACES Filmic</option><option value="6">AgX</option></select><label>Экспозиция <input id="exposure" type="range" min=".65" max="1.45" step=".05" value="1"></label>' +
    flags
      .map((k, i) => '<label><input type="checkbox" checked id="jt-' + k + '">' + names[i] + '</label>')
      .join('')
  function update() {
    cfg.rig = $('rig').value
    cfg.ref = +$('reflectionMode').value
    cfg.ev = +$('exposure').value
    cfg.tone = +$('grade').value
    for (const k of flags) cfg[k] = $('jt-' + k).checked
    if (bar.dataset.mode !== 'I') choose('I')
    else redraw()
  }
  layers.oninput = () => {
    cfg.mode = 'Custom'
    update()
    highlight()
  }
  function highlight() {
    for (const b of $('polishModes').children) b.classList.toggle('on', b.dataset.preset === cfg.mode)
  }
  for (const [key, title, features] of [
    ['Original', 'Original', ''],
    ['Lighting', 'Lighting', 'bake contact'],
    ['Materials', 'Materials', 'bake pbr detail contact'],
    ['Floor', 'Floor', 'bake pbr detail contact wet reflection'],
    ['Living', 'Living Environment', 'bake pbr detail contact wet reflection water fire leaf cloth'],
    [
      'Atmosphere',
      'Atmosphere',
      'bake pbr detail contact wet reflection water fire leaf cloth particles rays fog',
    ],
    ['Combined', 'Combined'],
    ['Mobile', 'Mobile Optimized'],
  ]) {
    const b = document.createElement('button')
    b.textContent = title
    b.dataset.preset = key
    b.onclick = () => {
      cfg.mode = key
      for (const k of flags) $('jt-' + k).checked = !features || features.split(' ').includes(k)
      $('reflectionMode').value = key === 'Combined' ? 2 : 1
      $('rig').value = key === 'Original' ? 'A' : 'E'
      $('grade').value = 0
      $('exposure').value = 1
      update()
      highlight()
    }
    $('polishModes').append(b)
  }
  highlight()
  $('zoom').min = 0.5
  $('arena').hidden = true
  $('bg').hidden = true
  $('screen').hidden = true
  $('legend').hidden = true
  $('ref').disabled = true
  $('layout').options[0].text = 'Крыша ↔ храм'
  bar.insertAdjacentHTML(
    'afterend',
    `<div class="row"><select id="lm"><option value="0">Свет по профилю</option><option>1024</option><option>2048</option><option>4096</option></select><label><input id="empty" type="checkbox"> Без бойцов</label>
 <label>X <input type="range" min="-8" max="8" step=".1" value="0" id="pan"></label>
 <label>Y <input type="range" min="-2" max="2" step=".1" value="0" id="elevation"></label>
 <label>Поворот <input type="range" min="-25" max="25" value="0" id="orbit"></label>
 <button id="native">Камера боя</button><button id="clean">Скрыть интерфейс</button><output id="fps"></output></div>`,
  )
  for (const id of ['empty', 'pan', 'elevation', 'orbit']) $(id).oninput = redraw
  $('native').onclick = () => {
    for (const id of ['pan', 'elevation', 'orbit', 'yaw']) $(id).value = 0
    $('zoom').value = 1
    $('fixed').checked = false
    redraw()
  }
  $('clean').onclick = () => $('stage').requestFullscreen()
  $('stage').ondblclick = () => {
    if (document.fullscreenElement) document.exitFullscreen()
  }
  document.head.insertAdjacentHTML(
    'beforeend',
    '<style>#stage:fullscreen{display:grid;place-items:center;background:black}#stage:fullscreen canvas{max-height:100vh;object-fit:contain}#stage:fullscreen input{display:none}#polishModes .on,#jungle .on{background:#ffdf41}#jungle button{font-weight:bold}#jungle{margin-top:16px}</style>',
  )
  $('layout').value = 'one'
  $('layout').oninput = refresh
  $('legend').textContent = 'Слева крыша, справа храм'
  document.querySelector('small').textContent =
    'Jungle Temple · слева в сравнении показана крыша. C загружает детальную модель только по запросу.'
  for (const d of document.querySelectorAll('details')) d.open = false
  let prev = 0
  const base = advance
  window.advance = (t) => {
    const before = stamp
    base(t)
    if (playing && stamp !== before && prev) {
      const ms = t - prev
      $('fps').textContent = (1000 / ms).toFixed(1) + ' FPS · ' + ms.toFixed(1) + ' мс'
    }
    prev = playing ? stamp : 0
  }
  $('lm').oninput = refresh
  choose('I')
  // Keep the stage within easy reach on short landscape screens.
  function fold(panel, title) {
    const box = document.createElement('details')
    const summary = document.createElement('summary')
    summary.textContent = title
    panel.before(box)
    box.append(summary, panel)
  }
  fold(layers, 'Свет, отражения и эффекты')
  fold(bar, 'Стадии сборки · сравнение с крышей')
  $('lm').lastElementChild.textContent = '4096 · исходный свет'
  $('clean').textContent = 'Бой на весь экран'
  $('clean').onclick = () => {
    $('native').click()
    $('stage').requestFullscreen()
  }
  const jump = document.createElement('button')
  jump.textContent = 'До ↔ после'
  jump.onclick = () =>
    $('polishModes')
      .querySelector('[data-preset=' + (cfg.mode === 'Original' ? 'Mobile' : 'Original') + ']')
      .click()
  $('polishModes').prepend(jump)
  const report = document.createElement('a')
  report.href = '../../temple/polish/'
  report.textContent = 'Видео и сравнение ↗'
  report.style.color = '#bbf575'
  $('polishModes').append(report)
})()
