;(() => {
  const bar = $('roofModes')
  const labels = [
    'A Original',
    'B Materials',
    'C Baked Lighting',
    'D Floor & Shadows',
    'E Depth',
    'F Atmosphere',
    'G Fighter Lighting',
    'H Combined',
    'I Optimized',
  ]
  const redraw = () => api()?.redraw()
  function choose(key) {
    bar.dataset.mode = key
    for (const b of bar.children) b.classList.toggle('on', b.textContent[0] === key)
    redraw()
  }
  for (const title of labels) {
    const b = document.createElement('button')
    b.textContent = title
    b.onclick = () => choose(title[0])
    bar.append(b)
  }
  const toggles = ['Материалы', 'Световая карта', 'Пол и тени', 'Глубина', 'Пыль и лучи', 'Свет бойцов']
  bar.insertAdjacentHTML(
    'afterend',
    '<div class="row" id="layers">' +
      toggles
        .map(
          (t, i) => '<label><input type="checkbox" checked value="' + (1 << i) + '">' + t + '</label>',
        )
        .join('') +
      '</div>',
  )
  $('layers').oninput = () => {
    bar.dataset.mask = Array.from($('layers').querySelectorAll(':checked')).reduce(
      (n, e) => n + Number(e.value),
      0,
    )
    redraw()
  }
  $('layers').insertAdjacentHTML(
    'afterend',
    `<div class="row"><label><input id="probe" type="checkbox"> PMREM крыши</label><label><input id="empty" type="checkbox"> Без бойцов</label>
 <label>X <input type="range" min="-4" max="4" step=".1" value="0" id="pan"></label>
 <label>Y <input type="range" min="-2" max="2" step=".1" value="0" id="elevation"></label>
 <label>Поворот <input type="range" min="-25" max="25" value="0" id="orbit"></label>
 <button id="native">Камера боя</button><button id="clean">Скрыть интерфейс</button><output id="fps"></output></div>`,
  )
  for (const id of ['probe', 'empty', 'pan', 'elevation', 'orbit']) $(id).oninput = redraw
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
    '<style>#stage:fullscreen{display:grid;place-items:center;background:black}#stage:fullscreen canvas{max-height:100vh;object-fit:contain}#stage:fullscreen input{display:none}#roofModes .on{background:#ffdf41}#roofModes button{font-weight:bold}#roofModes{margin-top:16px}</style>',
  )
  $('layout').value = 'split'
  $('layout').oninput = refresh
  $('legend').textContent = 'Слева оригинал • бойцы и следы одинаковы • перетащите границу'
  document.querySelector('small').textContent =
    'Крыша · профиль бойцов E. Стрелки параметров камеры служат для анализа проекции. Для зачётного сравнения используйте камеру боя.'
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
  choose('I')
})()
