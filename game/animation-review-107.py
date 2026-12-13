from pathlib import Path
import base64, json, zipfile, subprocess, functools, http.server, threading, sys
from playwright.sync_api import sync_playwright
root=Path('brainrot-fight/game')
out=root/'animation-review-107'
out.mkdir(exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=root/'assets'))
threading.Thread(target=server.serve_forever,daemon=True).start()
ff=next(Path('.tmp-video-tools/imageio_ffmpeg/binaries').glob('*.exe'))
apk=zipfile.ZipFile(root/'BrainrotArena-107.apk')
assert all(p.read_bytes()==apk.read(p.relative_to(root).as_posix()) for p in (root/'assets').rglob('*') if p.is_file() and p.relative_to(root).as_posix() in apk.namelist())
with sync_playwright() as pw:
 browser=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
 page=browser.new_page(viewport={'width':640,'height':360})
 page.add_init_script('window.requestAnimationFrame=()=>0')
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
  const tick=()=>frame(last+1000/60);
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
  let previousHP=hp,idle=null,recovery=null;
  for(let n=0;n<240;n++){
   if(options?.retreat)enemy=Math.min(x+5,enemy+3/60);
   tick();
   const pose=action?.pose, dmg=previousHP-hp;previousHP=hp;
   if(action===cast&&recovery===null&&(cast.recovery||cast.resting||cast.afterHit||cast.pairTime>=.56))recovery=n;
   if(!action&&idle===null)idle=n;
   journal.push([n,Math.round(n*1000/60),hp,dmg,action?.t??null,pose?.clip??null,pose?.time??null,x,enemy]);
   if(!probe){
   ctx.drawImage(canvas,0,0);ctx.drawImage(layer,0,0);ctx.drawImage(sparkCanvas,0,0);
   ctx.font='14px sans-serif';ctx.fillStyle='#111c';ctx.fillRect(0,0,640,25);ctx.fillStyle='white';
   ctx.fillText(names[i]+' · '+(skill?skills:normal)[i][k]+' · '+Math.round(n*1000/60)+' ms · HP '+hp+(dmg?' · HIT −'+dmg:''),8,17);
   frames.push(result.toDataURL('image/jpeg',.76).split(',')[1]);
   }
   if(idle!==null&&n-idle>=15&&!missiles.length)break;
  }
  return {frames,journal,recovery,idle,attack:(skill?skills:normal)[i][k],target:names[j]};
 };
 }""")
 def save(z,stem,r,i,skill):
  pics=[base64.b64decode(b) for b in r.pop('frames')]
  tmp=out/f'temp-{i}.mp4'
  subprocess.run([str(ff),'-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','-','-c:v','libx264','-threads','2','-preset','ultrafast','-crf','22','-pix_fmt','yuv420p',str(tmp)],input=b''.join(pics),check=True)
  z.write(tmp,stem+'.mp4');tmp.unlink()
  z.writestr(stem+'.json',json.dumps(r,ensure_ascii=False))
  if skill:
   for n in range(0,len(pics),2):z.writestr(f'{stem}/frame-{n:03}.jpg',pics[n])
 def hit(r):return any(f[3]>0 for f in r['journal'])
 if '--extra' in sys.argv:
  for i in map(int,sys.argv[2:]):
   with zipfile.ZipFile(out/f'{i+1:02}.zip') as original, zipfile.ZipFile(out/f'{i+1:02}-extra.zip','w',zipfile.ZIP_STORED) as z:
    for skill in [False,True]:
     for k in range(4):
      prefix=f"{'special' if skill else 'basic'}{k+1}/"
      rows=[json.loads(original.read(n)) for n in original.namelist() if n.startswith(prefix) and n.endswith('-MK.json')]
      for expected in [True,False]:
       if any(hit(r)==expected for r in rows):continue
       kind='near' if expected else 'miss'
       choices=[{'gap':g,'target':j,'pose':p,'wall':w} for j in range(8) if j!=i for p in [None,'down','jump'] for w in [False,True] for g in [-.36,-.19,-.09,0,.13,.4]] if expected else [
        {'gap':g,'target':j,'retreat':True,'pose':p} for j in [0,2,7] if j!=i for g in [1.2,2.4,3.8] for p in [None,'jump','down']]
       for options in choices:
        args=[i,k,skill,kind,'MK',{**options,'probe':True}]
        if hit(page.evaluate('a=>trial(a)',args))!=expected:continue
        shots=[(camera,page.evaluate('a=>trial(a)',[i,k,skill,kind,camera,options])) for camera in ['MK','fixed']]
        if any(hit(r)!=expected for _,r in shots):continue
        for camera,r in shots:
         save(z,prefix+('contact-' if expected else 'evade-')+camera,r,i,skill)
        print(i,skill,k,'extra',expected,flush=True)
        break
       else: print(i,skill,k,'missing',expected,flush=True)
  sys.exit()
 if '--sole' in sys.argv:
  with zipfile.ZipFile(out/'08-sole.zip','w',zipfile.ZIP_STORED) as z:
   found=False
   for j in range(7):
    for gap in [-.45,-.3,-.15,0,.1]:
     for pose in [None,'down','jump']:
      options={'target':j,'gap':gap,'pose':pose,'reverse':True}
      args=[7,3,False,'near','MK',{**options,'probe':True}]
      if not hit(page.evaluate('a=>trial(a)',args)):continue
      shots=[(camera,page.evaluate('a=>trial(a)',[7,3,False,'near',camera,options])) for camera in ['MK','fixed']]
      if not all(hit(r) for _,r in shots):continue
      for camera,r in shots:save(z,'basic4/contact-reverse-'+camera,r,7,False)
      found=True;break
     if found:break
    if found:break
  print('Sole push hit:',found,flush=True)
  sys.exit()
 for i in map(int,sys.argv[1:] or range(8)):
  dossier=out/f'{i+1:02}.zip'
  with zipfile.ZipFile(dossier,'w',zipfile.ZIP_STORED) as z:
   z.writestr('model.json',json.dumps(models[i],ensure_ascii=False,indent=2))
   for skill in [False,True]:
    for k in range(4):
     for kind in (['near','miss','work'] if skill else ['near','miss']):
      for camera in ['MK','fixed']:
       r=page.evaluate('a=>trial(a)',[i,k,skill,kind,camera])
       stem=f"{'special' if skill else 'basic'}{k+1}/{kind}-{camera}"
       save(z,stem,r,i,skill)
      print(i,skill,k,kind,flush=True)
