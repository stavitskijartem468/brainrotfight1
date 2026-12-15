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
    '<style>#stage:fullscreen{display:grid;place-items:center;background:black}#stage:fullscreen canvas{max-height:100vh;object-fit:contain}#stage:fullscreen input{display:none}#jungle .on{background:#ffdf41}#jungle button{font-weight:bold}#jungle{margin-top:16px}</style>',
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
})()
