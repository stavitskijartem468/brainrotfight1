from playwright.sync_api import sync_playwright
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport=dict(width=1180,height=850))
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('console',lambda msg:print(msg.text,flush=True) if msg.type=='error' else None)
 p.goto('http://localhost:3000/announcer/')
 p.wait_for_selector('#lines button',timeout=8000)
 p.evaluate("""async()=>{
 window.calls=[]
 const {AnnouncerManager:M}=await import('./manager.js'),source=M.prototype.source
 M.prototype.source=function(buffer,dest){
  const node=source.call(this,buffer,dest)
  if(dest===this.bus.announcer){
   window.current=this
   const start=node.s.start.bind(node.s)
   node.s.start=(...args)=>{calls.push(this.live.key);start(...args)}
  }
  return node
 }
 }""")
 def click(name):p.click('[data-k="'+name+'"]')
 click('fight')
 p.wait_for_function('window.current')
 p.screenshot(path='/tmp/annlab.png')
 for v in 'ABCD':
  click(v)
  for mode in ['Quake','Arcade','Studio','Original','Arena']:
   click(mode)
   p.wait_for_function('prof=>current.profile===prof',arg=v+'-'+mode,timeout=5000)
   p.evaluate('()=>{for(const key of Object.keys(current.registry.banks[current.profile]))current.play(key,true)}')
 p.click('#stop')
 print('auditions',p.evaluate('calls.length'),errors,flush=True)
 for key in ['full','lose','again']:
  p.evaluate('calls.length=0');p.click('#modes [data-k='+key+']')
  p.wait_for_function('calls.length>0',timeout=5000)
  p.wait_for_function("document.querySelector('#status').textContent==='Готово'",timeout=40000)
  a=p.evaluate('calls')
  print(key,a,errors,flush=True)
  assert a==dict(full=['tung','bella','vs','fight','ko','win'],lose=['lose'],again=['again','tung','bella','vs','fight'])[key]
 p.set_viewport_size(dict(width=375,height=800))
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert p.evaluate('!current.live&&!current.stems.length')
 assert not errors,errors
