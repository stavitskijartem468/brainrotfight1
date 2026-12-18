import os,http.server,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parent)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 page=b.new_page()
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(f'http://127.0.0.1:{server.server_port}/')
 page.wait_for_timeout(1500);print(errors,page.locator('#status').inner_text(),flush=True)
 page.wait_for_selector('tbody tr',timeout=12000)
 for button in page.locator('nav button').all():
  button.click()
  for select in page.locator('section select').all():
   select.select_option(index=select.locator('option').count()-1)
  assert page.locator('tbody tr').count()
  assert not any(t in page.locator('article').inner_text() for t in ['NaN','undefined'])
  print(button.inner_text(),page.locator('tbody tr').count())
 assert not errors,errors
 b.close()
