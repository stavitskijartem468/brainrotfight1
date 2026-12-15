from playwright.sync_api import sync_playwright
import json,os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=720,height=360))
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:print(m.text[:250]) if m.type=='error' else None)
 p.add_init_script('window.requestAnimationFrame=()=>0')
 p.goto(os.getenv('GAME','http://localhost:3000/assets/')+'?arena=temple&quality=Low&audioLab=1')
 p.mouse.click(1,1)
 p.evaluate('arenaAudio.unlock()')
 p.evaluate('audioStudio.ready.then(()=>true)')
 print(p.evaluate('arenaAudio.info()'),errors)
 p.evaluate('renderer3.render=()=>{}; window.log=[]; arenaAudio.listen=e=>log.push(e)')
 rows=[]
 for code in p.evaluate('Object.keys(arenaAudio.pilots)'):
  for miss in [False,True]:
   for side in [False,True]:
    row=p.evaluate("""([c,m,r])=>{
     log.length=0;audioStudio.run(c,m,r)
     for(let i=0;i<135;i++)frame(last+1000/60)
     const hits=log.filter(e=>e.layer==='Impact')
     return [c,m,r,100-hp,hits.length,log.filter(e=>e.layer==='Whoosh').length,arenaAudio.dispatchMs,arenaAudio.info().sources]
    }""",[code,miss,side])
    rows.append(row);print(row)
 print(errors)
 p.evaluate("arcade.pause()")
 p.wait_for_function("arenaAudio.info().state==='suspended'",polling=50)
 p.locator(".audio-mixer input").first.fill("0")
 assert p.evaluate("arenaAudio.levels.master===0")
 p.locator(".audio-mixer button").evaluate("b=>b.click()")
 assert p.evaluate("arenaAudio.levels.master===100")
 p.evaluate("document.querySelector('#menu button').click()")
 p.wait_for_function("arenaAudio.info().state==='running'",polling=50)
 p.evaluate('audioStudio.stop()')
 p.wait_for_timeout(250)
 print(p.evaluate('arenaAudio.info()'))
 assert not errors
 assert p.evaluate("arenaAudio.info().sources===0")
 assert all(r[7]<=28 and (not r[4] or r[6]<16.67) for r in rows)
 assert all(bool(r[3])==bool(r[4])== (not r[1]) for r in rows)
 open('checks.json','w').write(json.dumps(rows,indent=1)+'\n')
