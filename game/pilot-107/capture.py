from pathlib import Path
import base64, json, zipfile, subprocess, functools, http.server, threading, sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
assert sys.argv[1] in ('Orig','Polish')
out=Path('runs'+sys.argv[1])
out.mkdir(exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=root/'assets'))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-webgl'])
 page=browser.new_page(viewport={'width':640,'height':360})
 page.add_init_script('window.requestAnimationFrame=()=>0')
 if sys.argv[1]=='Orig':
  baseline=subprocess.check_output(['git','show','de809c0:game/assets/models.js'],cwd=root)
  page.route('**/models.js',lambda route:route.fulfill(body=baseline,content_type='application/javascript'))
 page.goto(f'http://127.0.0.1:{server.server_port}')
 page.evaluate("loaded.then(()=>true)")
 models=page.evaluate("""()=>actors.map((a,i)=>{
 const bones=[],nodes=[];
 a.root.traverse(n=>{
  const data={name:n.name,parent:n.parent?.name,position:n.position.toArray(),quaternion:n.quaternion.toArray(),scale:n.scale.toArray()};
  if(n.isBone)bones.push(data);
  else if(n.name||n.isMesh)nodes.push({...data,morphs:Object.keys(n.morphTargetDictionary||{})});
 });
 return {name:names[i],bones,nodes,clips:a.clips.map(c=>({name:c.name,duration:c.duration,tracks:c.tracks.map(t=>t.name)}))};
 })""")
 (out/'models.json').write_text(json.dumps(models,ensure_ascii=False,indent=2),encoding='utf-8')
 page.evaluate("""()=>{
 const draw=renderer3.render.bind(renderer3);
 const layer=document.createElement('canvas'),result=document.createElement('canvas');
 layer.width=result.width=640;layer.height=result.height=360;
 const ctx=result.getContext('2d');
 renderer3.render=(s,c)=>{if(probe)return;draw(s,c);layer.getContext('2d').clearRect(0,0,640,360);layer.getContext('2d').drawImage(renderer3.domElement,0,0)};
 const update=updateCamera;
 let fixed=false,probe=false,fixedCenter=0;
 updateCamera=(w,h,dt)=>{
  const floor=update(w,h,dt);
  if(!fixed)return floor;
  cx=fixedCenter;scale=54;
  cameraRig.current={yaw:0,foreground:0};
  return 272;
 };
 window.trial=([i,k,skill,kind,camera,options])=>{
  probe=options?.probe??false;
  fixed=camera==='fixed';cameraMode='MK';
  fixedCenter=options?.wall?6:0;
  const j=options?.target??(i===0?2:0);
  startDuel(i);duel.cpu=j;start(i);
  if(options){
   last=10000;
   for(const model of actors){
    model.mixer.stopAllAction();
    model.name=null;model.anim=null;model.reaction=null;model.reactionName=undefined;
    model.spineClock=model.stepPhase=0;model.rotors?.setTime(0);
   }
  }
  tickDuel=()=>{};
  contactSpacing=bodySpacing(i,j);
  const reach=duelReach[i][k];
  const distance=options?.gap??(kind==='work'?Math.min(1.35,reach*.62):kind==='miss'?5-contactSpacing:.015);
  x=-Math.min(2,(contactSpacing+distance)/2);enemy=x+contactSpacing+distance;
  const tick=()=>frame(last+1000/options.fps);
  tick();tick();
  if(kind==='miss' && skill){
   // Test a legal evasive pose where the ability supports one.
   const evade=duelDefense[i][k];
   if(evade==='down')victimPose={clip:'GroundPress',time:.20};
   if(evade==='jump'&&reach>=3)victimPose={clip:'HalfJump',time:.28,airborne:true,heightFraction:.5};
  }
  if(options?.pose==='down')victimPose={clip:'GroundPress',time:.23};
  if(options?.wall){
   x=6.5;enemy=8;
   x=enemy-contactSpacing-(options?.gap??0);
  }
  if(options?.reverse){x=-x;enemy=-enemy;fixedCenter=-fixedCenter;}
  if(options?.pose==='jump')victimPose={clip:'HalfJump',time:.30,airborne:true,heightFraction:.5};
  launch({k,skill});
  const cast=action, frames=[],journal=[];
  let repeat=options.repeat;let previousHP=hp,idle=null,recovery=null;
  for(let n=0;n<240;n++){
   if(options?.retreat)enemy=Math.min(x+5,enemy+3/60);
   tick();
   const pose=action?.pose, dmg=previousHP-hp;previousHP=hp;
   if(action===cast&&recovery===null&&(cast.recovery||cast.resting||cast.afterHit||cast.pairTime>=.56))recovery=n;
   if(!action&&repeat){repeat=false;launch({k,skill})}else if(!action&&idle===null)idle=n;
   journal.push([n,Math.round(n*1000/options.fps),hp,dmg,action?.t??null,pose?.clip??null,pose?.time??null,x,enemy,action?.pairTime,action?.afterHit,duel.health.slice(),!!action?.connected,playerLocked,freeze]);
   if(!probe){
   ctx.drawImage(canvas,0,0);ctx.drawImage(layer,0,0);ctx.drawImage(sparkCanvas,0,0);
   ctx.font='14px sans-serif';ctx.fillStyle='#111c';ctx.fillRect(0,0,640,25);ctx.fillStyle='white';
   ctx.fillText(names[i]+' · '+(skill?skills:normal)[i][k]+' · '+Math.round(n*1000/options.fps)+' ms · HP '+hp+(dmg?' · HIT −'+dmg:''),8,17);
   frames.push(result.toDataURL('image/jpeg',.94).split(',')[1]);
   }
   if(idle!==null&&n-idle>=15&&!missiles.length)break;
  }
  return {frames,journal,recovery,idle,attack:(skill?skills:normal)[i][k],target:names[j]};
 };
 }""")
 for camera,fps,rep in [('fixed',60,False),('MK',60,False),('fixed',30,False),('MK',30,False),('fixed',60,True),('miss',60,False),('reverse',60,False)]:
  for i,k in [(0,1),(0,2),(2,2),(5,1)]:
   stem=f'{i+1}{k+1}-{camera}{fps}'+('r' if rep else '')

   args=[i,k,True,'miss' if camera=='miss' else 'near',camera,dict(fps=fps,repeat=rep,probe=camera in ('miss','reverse'),reverse=camera=='reverse')]
   r=page.evaluate('a=>trial(a)',args)
   frames=r.pop('frames')
   if frames:
    (out/(stem+'.mjpg')).write_bytes(b''.join(map(base64.b64decode,frames)))
   (out/(stem+'.json')).write_text(json.dumps(r))
   print(stem,r['idle'],sum(j[3] for j in r['journal']),flush=True)
