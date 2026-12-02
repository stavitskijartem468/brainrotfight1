from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM', '/usr/bin/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':800,'height':450});errors=[]
 page.on('pageerror',lambda e: errors.append(str(e)))
 page.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'favicon' not in m.text and '404' not in m.text else None)
 page.add_init_script('window.requestAnimationFrame=()=>0')
 page.goto(os.environ.get('GAME_URL','http://127.0.0.1:8833/'),timeout=120000);page.evaluate('loaded')
 result=page.evaluate("""()=>{
 start(1);const v=actors[1], shafts=[];v.root.traverse(o=>{if(/Propeller.*pivot/i.test(o.name)) shafts.push(o)});
 if(shafts.length!==4)throw Error('shafts '+shafts.map(o=>o.name));
 const modes=[];
 function check(label,dt=1/60){
  const before=shafts.map(o=>o.quaternion.clone());
  drawModels(800,450,305,dt,0,1/60);
  const angles=shafts.map((o,i)=>o.quaternion.angleTo(before[i]));
  if(angles.some(a=>!(a>.001))) throw Error(label+' '+angles);
  modes.push(label);
 }
 for(const clip of v.clips){if(clip.name.startsWith('Hit'))continue;verticalPose={clip:clip.name,time:.1};check(clip.name);check(clip.name+' held');}
 verticalPose={};
 for(move of [-1,1])check('walk '+move);
 for(let k=0;k<4;k++){action={skill:true,k,t:.2,pose:{}};check('skill '+k)}
 action=null;
 for(const [strength,s] of Object.entries(reactions)){hitStates[1]={pose:{clip:s.clip,time:s.impact,frozen:true}};check(strength+' stopped clock',0)}
 hitStates[1]=null;start(0);victimPose={clip:'ThrownOver',time:.3};check('opponent thrown');
 return [modes,shafts.map(o=>o.name),renderer3.info.programs.map(p=>p.diagnostics?.runnable??true)]
 }""")
 print(result,errors,flush=True)
 assert not errors and all(result[2])
