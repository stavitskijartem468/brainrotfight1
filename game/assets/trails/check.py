import os,json,csv,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parent
os.chdir(base)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-webgl'])
 p=b.new_page(viewport=dict(width=800,height=450));p.add_init_script('window.requestAnimationFrame=()=>0')
 p.on('pageerror',lambda e:print(e,flush=True))
 game=(base.parent/'game.js').read_text().replace('function stick(el,events){','function stick(el,events){if(el===right)window.pad=events;')
 p.route('**/game.js',lambda route:route.fulfill(body=game,content_type='application/javascript'))
 p.goto('http://127.0.0.1:8765/index.html?trails=0');p.evaluate('loaded.then(()=>true)')
 if not p.evaluate('typeof trailConfig!=="undefined"'):
  for f in ['anchors','config','attack-trails']:p.add_script_tag(path=f+'.js')
 p.evaluate("""()=>{
 const fx=createAttackTrails(scene3,renderer3,actors);
 let tracks,second,enabled,vis,tri,ms,peak,dirty,stamp,span,lanes;
 tickDuel=()=>{};
 renderer3.render=()=>{
 if(!enabled)return;
 const t=performance.now();fx.update(last,camera3);ms+=performance.now()-t;
 for(const l of fx.lanes){
  if(!l.track||!l.n)continue;
  const h=l.history[l.index];
  const key=l.track.source+'@'+l.track.start;
  const record=tracks[key]??={max:0,first:null,last:null};
  if(h.speed>record.max){record.max=h.speed;record.at=action?.t}
  if(h.speed>=h.threshold*.32){record.first??=action?.t;record.last=action?.t}
 }
 let count=0;for(const l of fx.lanes)if(l.mesh.visible){
 count++;tri+=l.mesh.geometry.drawRange.count/3;
 for(let j=0;j<l.mesh.geometry.drawRange.count;j++){
 const z=l.mesh.geometry.index.getX(j);
 if(!Number.isFinite(l.pos.getX(z)+l.pos.getY(z)+l.pos.getZ(z)))throw Error('NaN');
 peak=Math.max(peak,Math.abs(l.fade.getX(z)))
 }
 }
 if(count){vis++;if(!action&&!hitStates[id]?.strength)dirty++;lanes=Math.max(lanes,count);span.push(Math.round(action?.t*1000))}
 };
 function run(code,fps,tag,on){
 const i=+code[0]-1,k=+code[2]-1,skill=code[1]==='s';
 tracks={};second=false;enabled=on;fx.reset();vis=tri=ms=peak=dirty=lanes=0;span=[];
 const before=fx.breaks;
 for(const v of actors){v.mixer.stopAllAction();v.anim=v.name=v.reaction=v.reactionName=null;v.spineClock=v.stepPhase=v.waveTime=0;v.rotors?.setTime(0)}
 startDuel(i);duel.cpu=tag.startsWith('opp')?Number(tag[3]):i===0?1:0;start(i);last=10000;
 contactSpacing=bodySpacing(i,duel.cpu);const gap=tag==='far'?5:tag==='dodge'?2:tag==='wall'?0:.01;
 x=-(contactSpacing+gap)/2;enemy=-x;
 if(tag==='wall'){enemy=8;x=8-contactSpacing}
 if(tag==='left'){x=-x;enemy=-enemy}
 if(tag==='far')victimPose={clip:'HalfJump',time:.28,airborne:true,heightFraction:.55};
 if(tag==='dodge')victimPose={clip:'GroundPress',time:.25};
 const tick=()=>frame(last+1000/fps);
 tick();tick();launch({k,skill});let repeats=0,idle=0,pair=false,cross=false;const journal=[];
 for(let n=0;n<fps*6;n++){
 if(tag==='dodge')enemy=Math.min(8,enemy+3.5/fps);
 if(tag==='interrupt'&&n===Math.round(.09*fps))beginReaction(id,'medium');
 if(tag.startsWith('chain')&&action?.k===k&&!queued&&n>=2){
  pad.onZone(-1);
  for(const z of paths[Number(tag[5])])pad.onZone(+z);
  pad.onLift()
 }
 if(action?.skill&&action.k!==k)second=true;
 if(tag==='repeat'&&!action&&!repeats){repeats++;launch({k,skill})}
 tick();
 pair||=!!action?.pairedThrow;cross||=(tag==='left'?x<enemy:x>enemy);journal.push([x,enemy,hp,action?.t,action?.hit,action?.pose?.clip,action?.pose?.time,action?.pairedThrow,playerLocked,freeze,queued?.k,action?.k,action?.resting,action?.pairTime,action?.recovery?.remaining,closeGap(),...duel.health]);
 if(!action&&!missiles.length&&++idle>10)break
 }
 return {journal,pair,cross,vis,tri,ms,peak,dirty,lanes,breaks:fx.breaks-before,hits:100-hp,span:[span[0],span.at(-1)]}
 }
 window.check=(code,fps,tag)=>{
 const a=run(code,fps,tag,false),b=run(code,fps,tag,true);
 return [a.journal.length,JSON.stringify(a.journal)!==JSON.stringify(b.journal)?1:0,b.hits,b.vis,b.tri,b.ms,b.peak,b.dirty,b.lanes,b.breaks,...b.span,+b.pair,+b.cross,+second,JSON.stringify(tracks)]
 }
}""")
 pilot='pilot' in sys.argv
 with open('pilot.csv' if pilot else 'roster/tests.csv','w') as stream:
  w=csv.writer(stream,lineterminator='\n');w.writerow('attack fps scenario frames mismatch damage visibleFrames trianglesTotal cpuTotalMs peak idleLeaks maxSources breaks firstMs lastMs paired crossed second tracks'.split())
  for code in p.evaluate('Object.keys(trailConfig)'):
   if pilot and code not in ['3s2','5s4','4b2','8s2','6b1','1s2']:continue
   for fps in [60,30]:
    for tag in (['near','far'] if pilot else ['near','far','left','interrupt','repeat','wall','dodge']+(['opp'+str(j) for j in [1,2,3,4,5,6,7] if j!=int(code[0])-1] if code[1]=='b' else ['chain'+str(j) for j in range(4) if j!=int(code[2])-1 and code[0]!='5'])):
     r=p.evaluate('a=>check(...a)',[code,fps,tag]);w.writerow([code,fps,tag,*r]);stream.flush()
     if tag=='near' or r[1]:print(code,fps,tag,r,flush=True)
