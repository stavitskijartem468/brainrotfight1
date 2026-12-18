import { resultStage } from './stage.js'
import { resultArt } from './art.js'
import { duration, VictoryIdle, DefeatIdle } from './idles.js'
export function controls(host, actions) {
  const buttons = document.createElement('div')
  buttons.className = 'outcome-buttons'
  for (const [key, text] of Object.entries({
    again: 'РЕВАНШ',
    search: 'ПОИСК СОПЕРНИКА',
    pick: 'ВЫБОР БОЙЦА',
    home: 'ГЛАВНОЕ МЕНЮ',
  })) {
    if (actions && !actions[key]) continue
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = text
    b.dataset.result = key
    if (actions) b.onclick = actions[key]
    buttons.append(b)
  }
  host.append(buttons)
  return buttons
}
export function drawResult(id, win, time, fx = true, ui = true) {
  const period = duration(win)
  const phase = ((time % period) * 2 * Math.PI) / period
  resultStage(id, (nodes, p) => (win ? VictoryIdle : DefeatIdle)(id, nodes, p), phase)
  resultArt(id, win, time, fx, ui)
  document.getElementById('art').style.filter = win ? '' : 'saturate(.64) brightness(.77)'
}
