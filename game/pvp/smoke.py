"""Run from game/ with Playwright installed. Uses the public PvP queue."""
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--disable-background-timer-throttling','--disable-renderer-backgrounding','--allow-file-access-from-files','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=384,height=216),has_touch=True,is_mobile=True)
 p.on('pageerror',lambda e: print(str(e)[:120]))
 import http.server,threading,os
 os.chdir('assets')
 class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H)
 threading.Thread(target=server.serve_forever,daemon=True).start()
 q=b.new_page(viewport=dict(width=352,height=198),has_touch=True)
 errors=[]
 for t in [p,q]:
  t.on('pageerror',lambda e:errors.append(str(e)[:120]))
  t.goto('http://127.0.0.1:%s/'%server.server_port)
  t.evaluate('async()=>{await loaded;const render=drawWithRecovery;let count=0;drawWithRecovery=(...args)=>{if(count++%8===0)render(...args)};}')
  t.evaluate('menu.querySelectorAll("button")[2].click()')
  t.evaluate('n=>menu.querySelectorAll("button")[n].click()',int(t==q))
 for t in [p,q]:
  t.wait_for_timeout(500)
  print(t.evaluate('[active,online?.seat,menu.textContent]'),errors[:2],flush=True)
  t.evaluate('sendControl(online.seat?-1:1,false,false)')
 p.wait_for_timeout(1000)
 for t in [p,q]:t.evaluate('sendControl(0,false,false)')
 p.evaluate('sendControl(0,false,false,0)')
 p.wait_for_timeout(450)
 q.evaluate('sendControl(0,false,false,6)')
 p.wait_for_timeout(1600)
 snapshots=[t.evaluate('[online?.tick,x,enemy,duel?.health,online?.seat]') for t in [p,q]]
 print(snapshots)
 assert snapshots[0][1:4]==snapshots[1][1:4]
 assert not errors
 print(errors[:3])
 q.evaluate('online&&quitOnline()')
 p.wait_for_timeout(350)
 assert all(t.evaluate('!active&&!online') for t in [p,q])
 b.close()
