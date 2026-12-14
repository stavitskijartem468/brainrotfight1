"""Serve game/ on port 8888 or set ARENA_URL. Requires Playwright."""
import os
from playwright.sync_api import sync_playwright

CHECK = """async id => {
  const {actors} = await import('../assets/intro/stage.js')
  const {duration, VictoryIdle, DefeatIdle} = await import('../assets/intro/idles.js')
  const actor = actors[id]
  let max = 0
  for (const win of [true, false]) for (const fps of [30, 60]) {
    const count = duration(win) * fps
    const refs = []
    for (let i = 0; i <= count * 10; i++) {
      const phase = i % count
      const pose = win ? VictoryIdle : DefeatIdle
      const rise = actor.pose(2 * Math.PI * phase / count, (n, p) => pose(id, n, p))
      const state = [rise ?? 0]
      actor.root.traverse(n => {
        if (n !== actor.root) state.push(...n.position.toArray(), ...n.quaternion.toArray(),
          ...n.scale.toArray(), ...(n.morphTargetInfluences || []))
      })
      if (i < count) refs.push(state)
      else for (let j = 0; j < state.length; j++)
        max = Math.max(max, Math.abs(state[j] - refs[phase][j]))
    }
  }
  return max
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv('CHROMIUM', '/usr/bin/chromium'),
        args=['--enable-unsafe-swiftshader'],
    )
    page = browser.new_page(viewport={'width': 844, 'height': 390})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(os.getenv('ARENA_URL', 'http://127.0.0.1:8888') + '/intro/results.html')
    page.click('#play')
    fighters = page.locator('#fighter option').evaluate_all('items => items.map(o => o.value)')
    assert len(fighters) == 8
    for fighter in fighters:
        page.select_option('#fighter', fighter)
        page.wait_for_function('!fighter.disabled')
        delta = page.evaluate(CHECK, fighter)
        print(fighter, delta, flush=True)
        assert delta == 0, (fighter, delta)
    assert not errors, errors
    browser.close()
