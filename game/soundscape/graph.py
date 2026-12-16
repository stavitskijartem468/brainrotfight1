"""Render 20 minutes in accelerated Web Audio time. No WebGL, no real device."""
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page()
 p.goto('http://localhost:3000/assets/audio/')
 p.add_script_tag(url='soundscape.js')
 for q in [-1,0,1,2]:
  print(q,p.evaluate("""async q=>{
  const seconds=q===0?1200:60
  const ctx=new OfflineAudioContext(2,24000*seconds,24000)
  const load=async file=>ctx.decodeAudioData(await (await fetch(file)).arrayBuffer())
  let t=performance.now()
  const s=createSoundscape(ctx,ctx.destination,load,{})
  await s.ready
  const loadMs=performance.now()-t
  if(q>=0)s.start(q,false)
  let peak=0,cost=0
  for(let i=1;i<seconds*5;i++)ctx.suspend(i/5).then(()=>{
   let a=performance.now()
   s.update(5*Math.sin(i*.05),i/5)
   cost+=performance.now()-a
   peak=Math.max(peak,s.stats().voices)
   ctx.resume()
  })
  t=performance.now()
  const mix=await ctx.startRendering(),renderMs=performance.now()-t
  let min=1,max=0
  for(let c=0;c<2;c++){
    const data=mix.getChannelData(c)
    for(let i=24000;i<data.length;i+=2400){
      let sum=0
      for(let j=i;j<i+2400;j++){sum+=data[j]*data[j];max=Math.max(max,Math.abs(data[j]))}
      min=Math.min(min,Math.sqrt(sum/2400))
    }
  }
  return {loadMs,seconds,renderMs,cost,min,max,peak}
  }""",q),flush=True)
