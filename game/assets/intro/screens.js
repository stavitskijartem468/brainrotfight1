import { roster } from './actors.js'
import { profiles } from './profiles.js'
const menu = document.querySelector('#menu')
const ids = Object.keys(roster)
const portrait = (i) => 'intro/cards/' + ids[i] + '.webp'
const sample = new URLSearchParams(location.search).get('screen')
const previews = ['search', 'offline', 'wait', 'sync', 'opponent', 'rating', 'profile', 'draw']
let selected = 3,
  timer,
  nickname = 'Игрок',
  pausedAt
try {
  nickname = localStorage.getItem('arena.nick') || nickname
} catch {}
const $ = (q) => menu.querySelector(q)

function screen(kind, content) {
  ratingCleanup?.()
  clearInterval(timer)
  menu.className = 'arcade ' + kind + (window.isTempleActive?.() ? ' jungle' : '')
  menu.style.display = 'grid'
  menu.innerHTML = content
}
function button(label, run, primary = false) {
  const el = document.createElement('button')
  el.textContent = label
  el.onclick = run
  menu.append(el)
  if (primary) el.className = 'gold'
  return el
}
function name(i) {
  const parts = roster[ids[i]].split(' ')
  return parts.slice(0, -1).join(' ') + '<br><em>' + parts.at(-1) + '</em>'
}
function about() {
  screen(
    'dialog',
    '<small>ОБ ИГРЕ</small><h1>BRAINROT <em>KOMBAT</em></h1><p>Версия ' +
      (window.ArenaUpdates?.version?.() || '1.1.0') +
      '</p>',
  )
  button('Закрыть', choose, true)
}
function home() {
  screen(
    'home',
    '<div class="cover"><img src="' +
      portrait(3) +
      '"><h1>BRAINROT<br><em>KOMBAT</em></h1></div><small>ВЫБЕРИТЕ РЕЖИМ</small>',
  )
  button('Игра с ботом', () => pickFighter(true), true)
  button('Тренировка', () => pickFighter(false))
  button('PvP · Онлайн', () => pickFighter('pvp'))
  button('Рейтинг', () => ratingMenu(false))
  button('Звук', () => {
    screen('dialog','<h1>ЗВУК</h1>')
    mixerPanel()
    button('В меню',choose,true)
  })
  button('Об игре', about)
  addAdsMenuButton()
  renderUpdate()
  window.ArenaUpdates?.check()
}
function picker(versus, online = false) {
  screen(
    'pick',
    '<div class="cover"><img><h1></h1></div><small>ВЫБОР БОЙЦА</small><div class="grid"></div><label>НИК <input maxlength="16" autocomplete="off"></label>',
  )
  const input = $('input')
  input.value = nickname
  function select(i) {
    selected = i
    menu.style.setProperty('--tone', profiles[ids[i]].colors[1])
    $('.cover img').src = portrait(i)
    $('h1').innerHTML = name(i)
    for (const item of $('.grid').children) item.setAttribute('aria-pressed', +item.dataset.id === i)
  }
  ids.forEach((key, i) => {
    const tile = button('', () => select(i))
    tile.dataset.id = i
    tile.style.setProperty('--tile', profiles[key].colors[1])
    tile.innerHTML = '<img src="' + portrait(i) + '" alt="' + roster[key] + '">'
    $('.grid').append(tile)
  })
  select(selected)
  if (versus === 'pvp') diagnosticsButton()
  button(
    'Старт',
    () => {
      saveNick(input)
      window.arenaAudio?.confirmFighter(selected)
      if (online) return preview('search')
      if (versus === 'pvp') return joinOnline(selected)
      const cpu = versus ? pickOpponent(selected) : selected === 0 ? 1 : 0
      window.enterArena(selected, cpu, versus)
    },
    true,
  )
  button('В меню', online ? () => (location.href = '../intro/screens.html') : choose)
}
function saveNick(input) {
  nickname = input.value.trim() || 'Игрок'
  try {
    localStorage.setItem('arena.nick', nickname)
  } catch {}
}
function loading() {
  screen(
    'arena',
    '<small>ЗАГРУЗКА АРЕНЫ</small><h1>' + arenaTitle() + '</h1><progress max="2" value="0"></progress>',
  )
  return $('progress')
}
async function fly() {
  screen('arena fly', '<h1>' + arenaTitle() + '</h1>')
  await menu.animate([{ opacity: 1, offset: 0 }, { opacity: 1, offset: 0.87 }, { opacity: 0.95 }], 900)
    .finished
}
function arenaTitle() {
  return 'ХРАМ ДЖУНГЛЕЙ'
}
function pause() {
  if (!active || pausedAt != null || duel?.roundPause > 0) return
  window.cancelTouches()
  window.arenaAudio?.pause(true)
  pausedAt = performance.now()
  screen('dialog pause', '<h1>ПАУЗА</h1>')
  button('Продолжить', resume, true)
  mixerPanel()
  for (const [key, text] of [
    ['master', 'Общая'],
    ['music', 'Музыка'],
  ]) {
    const label = document.createElement('label')
    label.textContent = text
    const slider = document.createElement('input')
    slider.type = 'range'
    slider.value = volume[key]
    slider.oninput = () => {
      volume[key] = +slider.value
      try {
        localStorage.setItem('arena.volume', JSON.stringify(volume))
      } catch {}
      applyVolume()
    }
    label.append(slider)
    menu.append(label)
  }
  button('Сдаться', () => {
    resume()
    end(false)
  })
  button('В меню', () => {
    window.arenaAudio?.pause(false)
    pausedAt = null
    active = false
    renderer3.clear()
    choose()
  })
}
let volume = { master: 80, music: 60 }
try {
  Object.assign(volume, JSON.parse(localStorage.getItem('arena.volume')))
} catch {}
function applyVolume() {
  for (const el of document.querySelectorAll('audio,video'))
    el.volume = (volume.master / 100) * (el.dataset.music !== undefined ? volume.music / 100 : 1)
}
document.addEventListener('play', applyVolume, true)
function resume() {
  window.arenaAudio?.pause(false)
  const now = performance.now(),
    delta = (now - pausedAt) / 1000
  if (deadline) deadline += delta
  if (readyAt) readyAt += delta
  last = now
  pausedAt = null
  menu.style.display = 'none'
}
function mixerPanel(){
  const panel=document.createElement('div')
  panel.className='audio-mixer'
  menu.append(panel)
  window.arenaAudio?.mixer(panel)
}
export function preview(mode) {
  const back = () => (location.href = '../intro/screens.html')
  const stats = [
    ['Турбо', 18, 3, 420],
    ['Киви', 13, 5, 310],
    ['Вы', 9, 4, 210],
    ['Манго', 6, 5, 150],
  ]
  screen('dialog demo', '<small>ПРОСМОТР · ДЕМО-ДАННЫЕ</small>')
  if (mode === 'profile' || mode === 'rating') {
    const own = mode === 'profile'
    menu.insertAdjacentHTML(
      'beforeend',
      '<h1>' +
        (own ? 'ПРОФИЛЬ' : 'РЕЙТИНГ') +
        '</h1><div class="tabs"><button>Сегодня</button><button>За всё время</button></div><table></table>',
    )
    function table(all) {
      const rows = all
        ? [
            [47, 12, 1080],
            [55, 17, 1200],
            [30, 11, 710],
            [19, 12, 440],
          ]
            .map((v, i) => [stats[i][0], ...v])
            .sort((a, b) => b[3] - a[3])
        : stats
      $('table').innerHTML =
        '<tr><th>№</th><th>Ник</th><th>Победы</th><th>Поражения</th><th>Очки</th></tr>' +
        rows
          .map(([n, ...v], i) =>
            own && n !== 'Вы'
              ? ''
              : '<tr class="' +
                (n === 'Вы' ? 'me' : '') +
                '"><td>' +
                (i + 1) +
                '</td><td>' +
                n +
                '</td>' +
                v.map((x) => '<td>' + x + '</td>').join('') +
                '</tr>',
          )
          .join('')
      if (!own) {
        const row = $('.me td:nth-child(2)')
        row.textContent = nickname + ' · Вы'
      }
      Array.from($('.tabs').children).forEach((el, i) => el.classList.toggle('gold', !!i === all))
    }
    $('.tabs').firstChild.onclick = () => table(false)
    $('.tabs').lastChild.onclick = () => table(true)
    table(false)
    if (own) {
      menu.insertAdjacentHTML('beforeend', '<label>Ник <input maxlength="16"></label>')
      $('input').value = nickname
    }
    button(
      own ? 'Сохранить' : 'Мой профиль',
      () => {
        if (own) saveNick($('input'))
        preview(own ? 'rating' : 'profile')
      },
      true,
    )
  } else {
    const title = {
      search: 'Поиск противника',
      offline: 'Нет соединения',
      wait: 'Ожидание противника…',
      sync: 'Синхронизация…',
      opponent: 'Противник поставил паузу',
      draw: 'Ничья',
    }
    menu.insertAdjacentHTML('beforeend', '<h1>' + title[mode] + '</h1><output></output>')
    if (['wait', 'sync', 'opponent', 'draw'].includes(mode)) menu.classList.add('arena')
    if (mode === 'opponent') {
      menu.insertAdjacentHTML(
        'afterbegin',
        '<div class="rivals"><img src="' + portrait(3) + '"><img src="' + portrait(7) + '"></div>',
      )
    }
    if (mode === 'offline') button('Повторить', () => preview('search'), true)
    if (mode === 'search' || mode === 'opponent') {
      const start = performance.now(),
        opponent = mode === 'opponent'
      const finish = () => {
        clearInterval(timer)
        $('h1').textContent = 'Бой возобновлён'
        $('output').textContent = ''
        $('.gold').remove()
      }
      const tick = () => {
        const sec = Math.floor((performance.now() - start) / 1000)
        if (opponent && sec >= 30) return finish()
        $('output').textContent = (opponent ? 30 - sec : sec) + ' с'
      }
      tick()
      timer = setInterval(tick, 200)
      button(
        opponent ? 'Соперник вернулся' : 'Отменить',
        opponent ? finish : () => picker(true, true),
        true,
      )
    }
  }
  button('К списку экранов', back)
}
window.arcade = {
  names: Object.values(roster),
  home,
  picker,
  loading,
  fly,
  pause,
  get paused() {
    return pausedAt != null
  },
}
if (location.pathname.endsWith('/demo.html')) preview(previews.includes(sample) ? sample : 'search')
