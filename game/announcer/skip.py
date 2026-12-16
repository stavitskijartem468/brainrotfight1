"""Throttle only the lab cue polling. No changes to the game."""
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 for fps in [30,60]:
  p=b.new_page(viewport=dict(width=375,height=800))
  p.add_init_script('window.requestAnimationFrame=fn=>setTimeout(()=>fn(performance.now()),1000/'+str(fps)+');window.cancelAnimationFrame=clearTimeout')
  p.goto('http://localhost:3000/announcer/')
  p.wait_for_selector('#lines button')
  p.evaluate("""async()=>{
  const {AnnouncerManager:M}=await import('./manager.js'),play=M.prototype.play
  window.log=[]
  M.prototype.play=function(k,manual){
    if(this.oncue!==this.watched){
     const show=this.oncue
     this.watched=this.oncue=(k,...args)=>{log.push(k);show(k,...args)}
    }
    return play.call(this,k,manual)
  }}""")
  p.click('#modes [data-k=intro]')
  p.wait_for_function('log.length===1')
  p.click('#stop')
  p.click('#modes [data-k=ko]')
  p.wait_for_function('log.length===3',timeout=9000)
  p.click('#stop')
  print(fps,p.evaluate('log'),p.evaluate('document.documentElement.scrollWidth'),flush=True)
  assert p.evaluate('log')==['tung','ko','win']
  p.close()
