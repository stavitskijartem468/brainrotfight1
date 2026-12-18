"""Offline Chromium check. Replace WebSocket before loading any application code."""
from pathlib import Path
from playwright.sync_api import sync_playwright

assets=Path(__file__).resolve().parents[1]/'assets'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport=dict(width=760,height=360))
    page.route('**/*',lambda r:r.fulfill(path=assets/r.request.url.split('offline/')[-1])
               if r.request.url.startswith('http://offline/') else r.abort())
    errors=[]
    page.on('pageerror',lambda e: errors.append(e.stack))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.add_init_script("""
    window.sent=[]
    window.WebSocket=class {
      constructor(){this.readyState=1;window.deliver=(...args)=>this.onmessage({data:JSON.stringify(args)})
        setTimeout(()=>this.onopen(),0)}
      send(raw){
        const p=JSON.parse(raw);sent.push(p)
        if(p[0]==='join')deliver('match_found','local',0,6,7,30,90)
        if(p[0]==='clock')setTimeout(()=>deliver('clock','local',p[2],performance.now()),0)
      }
      close(){this.readyState=3}
    }
    """)
    page.goto('http://offline/index.html')
    page.locator('#menu button').nth(2).click()
    page.locator('#menu button').nth(6).click()
    page.wait_for_function("sent.some(p=>p[0]==='player_ready')||!online",timeout=100000)
    assert not errors,errors
    assert page.evaluate("online.phase==='ready'&&!active&&actors.filter(Boolean).length===2")
    page.evaluate("""()=>{
      sendControl(1,false,true,1)
      deliver('intro_start','old',0)
      deliver('loading_progress','local',74)
    }""")
    assert page.evaluate("online.phase==='ready'&&online.size===0&&loadingSession.remote===74")
    assert page.evaluate("sent.every(p=>typeof p[0]==='string')")
    page.evaluate("""()=>{
      deliver('intro_start','local',performance.now()+100)
      deliver('intro_start','local',0)
    }""")
    page.wait_for_function("sent.some(p=>p[0]==='intro_finished')",timeout=30000)
    assert page.evaluate("!active&&!versusPanel.hidden&&sent.filter(p=>p[0]==='intro_finished').length===1")
    page.evaluate("deliver('fight_start','local',performance.now()+online.offset+3000)")
    assert page.evaluate('!active')
    page.wait_for_function("document.querySelector('#roundCue').textContent==='2'")
    assert page.evaluate('!active&&online.tick===0&&x===-2&&enemy===2')
    page.wait_for_function("active&&document.querySelector('#roundCue').textContent==='FIGHT!'")
    page.evaluate("deliver('tick',0,[0,0,0,-1],[0,0,0,-1])")
    page.wait_for_function("active&&online.tick===1&&versusPanel.hidden")
    page.wait_for_timeout(500)
    assert not errors,errors
    print('Offline ready / VS / tick zero OK')
    for number,winner in [(1,0),(2,1),(3,0)]:
        page.evaluate("""winner=>{
          if(winner)asOpponent(()=>damage(100,'strong'))
          else damage(100,'strong')
          deliver('tick',1,[0,0,0,-1],[0,0,0,-1])
        }""",winner)
        page.wait_for_function("knockout!==null")
        assert page.evaluate("!active&&!online.size")
        page.wait_for_function("['roundReady','result'].includes(online.phase)")
        assert page.evaluate("sent.filter(e=>e[0]==='round_ready').length") == number
        if number==3:break
        assert page.evaluate("duel.health.every(h=>h===100)&&x===-2&&enemy===2&&!action&&!duel.attack&&!path&&!online.tick")
        page.evaluate("n=>deliver('fight_start','local',performance.now()+online.offset+3800,n)",number+1)
        page.wait_for_function("cue.textContent.startsWith('ROUND')")
        page.wait_for_function('active')
        page.evaluate("deliver('tick',0,[0,0,0,-1],[0,0,0,-1])")
        page.wait_for_function('online.tick===1')
    assert page.evaluate("duel.score.join()==='2,1'&&sent.filter(e=>e[0]==='intro_finished').length===1")
    page.evaluate("deliver('end','win')")
    assert page.evaluate("!online&&!active")
    assert not errors,errors
    print('Three rounds OK')
