let botMatch=null;
function opponentId(){if(duel)return id===duel.human?duel.cpu:duel.human;return botMatch?.defender??(id===0?1:0);}
function bodySpacing(a,b){
 const widths=[capyLength,crocodileLength,batterLength,shark.length,ballerinaLength,elephantLength,fishBearLength,patapimLength];
 return (widths[a]+widths[b])/2-.08*Math.min(widths[a],widths[b]);
}
async function startBotMatch(){
 const first=Math.floor(Math.random()*names.length);
 const second=(first+1+Math.floor(Math.random()*(names.length-1)))%names.length;
 await Promise.all([loadFighter(first),loadFighter(second)]);
 start(first);
 botMatch={defender:second,health:names.map(()=>100),wait:.5,elapsed:0,defense:createVerticalMovement()};
 contactSpacing=bodySpacing(first,second);
 hitTests.hidden=true;throwTest.hidden=true;bars();
}
function tickBots(dt){
 const bot=botMatch;
 bot.elapsed+=dt;
 if(bot.elapsed>=90){end(false);return;}
 const side=Math.sign(enemy-x)||1;
 const slot=action?.k??bot.attackSlot;
 const responses=[['jump','jump','back','down'],['jump','down','jump','jump'],['down','back','jump','jump'],['jump','down','jump','back'],['down','down','down','jump'],['down','jump','back','jump'],['down','down','back','back'],['jump','down','down','jump']];
 const response=bot.evade?responses[id][slot]:null;
 if(!hitStates[bot.defender]?.locked&&!falls[bot.defender]&&!['strong','throw'].includes(hitStates[bot.defender]?.strength)){
  const threat=!!action||missiles.length>0;
  let projectileNear=false;
  for(const shot of missiles)if(Math.abs(shot.x-enemy)<2.1)projectileNear=true;
  const timing=action?.t??0;
  const trigger=slot>=2&&id===1?.26:projectileNear?0:id===2&&slot===3?.18:.02;
  const jumpNow=threat&&response==='jump'&&!bot.jumped&&(projectileNear||!!action&&timing>=trigger);
  if(jumpNow)bot.jumped=true;
  victimPose=bot.defense(dt,{up:jumpNow,down:threat&&response==='down',horizontal:0},
   {x:enemy,opponentX:enemy,gap:5,height:fighterHeight[bot.defender]});
  if(threat&&response==='back')enemy=Math.max(-8,Math.min(8,enemy+side*2.7*dt));
 }
 if(action||missiles.length||falls.some(Boolean)||hitStates.some(Boolean)||victimPose.airborne)return;
 if(bot.turnComplete){
  bot.wait-=dt;if(bot.wait>0)return;
  const previous=id;id=bot.defender;bot.defender=previous;
  [x,enemy]=[enemy,x];hp=bot.health[bot.defender];
  bot.defense=createVerticalMovement();victimPose={};verticalPose={};
  bot.turnComplete=false;bars();guide();return;
 }
 if(Math.abs(enemy-x)>contactSpacing+.22){
  x=limitGround(x+side*2.9*dt,side);return;
 }
 const k=Math.floor(Math.random()*4);
 bot.attackSlot=k;bot.jumped=false;bot.evade=Math.random()<.78;
 bot.turnComplete=true;bot.wait=.25+Math.random()*.38;
 launch({skill:true,k});
}
const names=['Кокосовая капибара','Крокодил','Боец с битой','Акула в кроссовках','Балерина','Слон-кактус','Медведь-рыба','Брр Брр Патапим'], skills=[['Укус в прыжке','Перекат','Комета','Бросок кокоса'],['Укус','Удар хвостом','Тяжёлая ракета','Ракетный залп'],['Подача','Гигантская бита','Три оборота в прыжке','Вращение с битой'],['Укус в прыжке','Хвост в стойке','Тройной разворот','Двойное сальто'],ballerinaSpecials.map(move=>move.name),elephantSpecials,fishBearSkills,patapimSkills], normal=basics.map(list=>list.map(move=>move.name));
const paths=['013','132','201','320'], figures='□△✕○';
const canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
let id=0,x=-2,enemy=2,hp=100,move=0,zone=-1,jump=0,crouch=false,active=false,path='',deadline=0,locked=false,action=null,impact=0,freeze=0,cx=0,scale=80,last=performance.now();
let updateVersion;
window.showUpdate=version=>{updateVersion=version;if(!active && menu.querySelector("small")) renderUpdate();};
function renderUpdate(){
 if(!updateVersion||menu.querySelector(".update"))return;
 const button=document.createElement("button");
 button.className="update";
 button.textContent="Обновить · "+updateVersion;
 button.onclick=()=>window.ArenaUpdates?.prompt();
 menu.append(button);
}
function menuScreen(title,kind=''){
 resetPresentation();
 ratingCleanup?.();
 menu.className='arcade dialog'+(kind?' '+kind:'');
 menu.style.display='grid';
 menu.innerHTML='<small>BRAINROT ARENA</small>';
 const h=document.createElement('h1');h.textContent=title;menu.append(h);
}
function showMatchResultAd(resultScreen=menu.querySelector('h1')){
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(!active&&resultScreen?.isConnected&&resultScreen.getClientRects().length){
   window.ArenaAds?.showMatchResultAd?.();
  }
 }));
}
function menuButton(label,click){
 const button=document.createElement('button');button.textContent=label;button.onclick=click;menu.append(button);return button;
}
function choose(){
 resetPresentation();
 window.arenaAudio?.scene('menu');
 temple.reset();roofPilot.stop();
 combatTrails.reset();
 duel=null;botMatch=null;
 if(window.arcade)return arcade.home();
 menuScreen('Режим игры');
 menuButton('Игра с ботом',()=>pickFighter(true));
 menuButton('Тренировка',()=>pickFighter(false));
 menuButton('PvP · Онлайн',()=>pickFighter('pvp'));
 menuButton('Рейтинг',()=>ratingMenu(false));
 addAdsMenuButton();
 renderUpdate();window.ArenaUpdates?.check();
}
function addAdsMenuButton(){
 if(window.ArenaAds&&!adsDisabled){
  const disableAdsButton=menuButton('Отключить рекламу',()=>{
   window.ArenaAds.disableAds();
   adsDisabled=true;
   disableAdsButton.remove();
  });
 }

}
let adsDisabled=false;
function pickFighter(versus){
 window.arenaAudio?.announce('select');
 if(window.arcade)return arcade.picker(versus);
 menuScreen('Выберите бойца');
 const selectionNames=[
  'Бурбалони Лулилоли',
  'Бомбардиро Крокодило',
  'Тунг Тунг Сахур',
  'Тралалеро Тралала',
  'Балерина Капучино',
  'Лирили Ларила',
  'Триппи Троппи',
  'Брр-Брр Патапим'
 ];
 selectionNames.forEach((name,i)=>{menuButton(name,()=>versus==='pvp'?joinOnline(i):enterArena(i,versus?pickOpponent(i):i===0?1:0,versus)).dataset.id=i;});
 if(versus==='pvp')diagnosticsButton();
 menuButton('Назад',choose);
}
function bars(){
 const first=duel?.human??id,second=duel?.cpu??opponentId();
 function health(label,fighter,value){
  const score=duel?' · Раунды '+duel.score[+(fighter===second)]+'/2':'';
  label.innerHTML=(window.arcade?.names??names)[fighter]+' · '+value+' HP'+score+'<br><progress value='+value+' max=100>';
 }
 health(p,first,duel?.health[first]??botMatch?.health[first]??100);
 health(e,second,duel?.health[second]??hp);
}
function guide(){
  info.replaceChildren(...skills[online?.fighter??id].map((name,i)=>{
    const row=document.createElement('span');
    row.textContent=name+' ';
    for(const z of paths[i]){
      const cell=document.createElement('b');
      cell.textContent=figures[z];
      row.append(cell);
    }
    return row;
  }));
}
function progress(value){
  for(let i=0;i<paths.length;i++)
    Array.from(info.children[i].children).forEach((cell,j)=>{
      cell.classList.toggle('filled',Number(value[0])===i && j<value.length);
    });
}
function highlight(z,pad=right){
  pad.dataset.zone=String(z);
  const direction=['w','n','s','e'][z];
  pad.querySelectorAll('span').forEach(el=>el.classList.toggle('current',el.classList.contains(direction)));
}
const fighterHeight=[.99,.48,1.10*batterScale,shark.height,1.10*1.10*batterScale,shark.height,fishBearHeight,fishBearHeight];
let vertical=createVerticalMovement(), verticalPose={}, victimPose={}, jumpRequested=false, jumpDirection=0;
let contactSpacing=(capyLength+crocodileLength)/2-.08*Math.min(capyLength,crocodileLength);
let upHeld=false,crossLift=0;
function closeGap(){return Math.max(0,Math.abs(enemy-x)-contactSpacing);}
function limitGround(position,side){
 const boundary=enemy-side*contactSpacing;
 const contactLimited=side>0?Math.min(boundary,position):Math.max(boundary,position);
 return THREE.MathUtils.clamp(contactLimited,Math.max(-8,enemy-maxFightDistance),Math.min(8,enemy+maxFightDistance));
}
function updateMovement(dt){
 const height=fighterHeight[id], side=Math.sign(enemy-x)||1;
 const nearby={x,opponentX:enemy,gap:closeGap(),height,opponentHeight:fighterHeight[opponentId()]};
 if(Math.abs(2*enemy-x)>8)nearby.opponentX=x;
 if(verticalPose.clip==='HalfJump' && jumpDirection===side && nearby.opponentX!==x && nearby.gap<=.14*height){
  crossLift=verticalPose.heightFraction;
  vertical=createVerticalMovement();jumpRequested=true;
 }
 verticalPose=vertical(dt,{up:jumpRequested,down:zone===Zone.down,horizontal:jumpDirection},nearby);
 jumpRequested=false;
 if(verticalPose.clip==='JumpOver'){
  x=verticalPose.x;
  verticalPose.heightFraction=Math.min(.5,verticalPose.heightFraction+crossLift*Math.max(0,1-verticalPose.time/.22));
 }else{
  crossLift=0;
  if(verticalPose.clip==='HalfJump'&&jumpDirection){
   // Move only during the flight interval, including frames that cross its endpoints.
   const flightDt=Math.max(0,Math.min(verticalPose.time,.48)-Math.max(.12,verticalPose.time-dt));
   x=limitGround(x+jumpDirection*2.7*flightDt,side);
  }
  else if(!verticalPose.clip)x=limitGround(x+move*3*dt,side);
 }
 if(verticalPose.done)verticalPose={};
}
const hitStates=names.map(()=>null);
let counterRoll=null;
function tickCounterRoll(dt){
 if(!counterRoll)return;
 if(!counterRoll.update){
  enemy-=counterRoll.side*Math.min(Math.max(0,(enemy-x)*counterRoll.side-contactSpacing),dt*7);
  if((enemy-x)*counterRoll.side>contactSpacing+.001)return;
  counterRoll.update=startSideThrow(enemy,x,fighterHeight[opponentId()],fighterHeight[id],true);
  hitStates[id]={strength:'throw',pose:null};
  playerLocked=true;
 }
 const pair=counterRoll.update(dt);
 x=pair.victimX;enemy=pair.attackerX;
 verticalPose=pair.done?{facing:pair.victimFacing}:{clip:pair.clip,time:pair.time,height:pair.lift,foregroundOffset:pair.foregroundOffset,facing:pair.victimFacing};
 victimPose=pair.done?{facing:pair.attackerFacing}:{clip:pair.attackerClip,time:pair.attackerTime,height:pair.attackerDip,yaw:pair.attackerYaw,facing:pair.attackerFacing};
 if(pair.done){hitStates[id]=null;playerLocked=false;counterRoll=null;}
}
const falls=names.map(()=>null);
function interruptJump(fighter,strength){
 const player=fighter===id,pose=player?verticalPose:victimPose;
 if(!pose.airborne&&!falls[fighter])return;
 const initial=Math.max(0,posedBodyBounds(actors[fighter]).min.y-(fighter===1?.32:0));
 const duration=reactions[strength]?.distance?reactions[strength].impact:Math.max(.12,Math.sqrt(2*initial/12));
 falls[fighter]={initial,duration,time:0};
 if(player){vertical=createVerticalMovement();jumpRequested=false;jumpDirection=0;crossLift=0;}
}
function advanceFall(fighter,dt){
 const fall=falls[fighter];if(!fall)return;
 fall.time+=dt;
 const u=Math.min(1,fall.time/fall.duration);
 const pose=u<1?{airborne:true,height:fall.initial*(1-u*u)}:{};
 if(fighter===id)verticalPose=pose;else victimPose=pose;
 if(u===1)falls[fighter]=null;
}
let playerLocked=false;
function beginReaction(fighter,strength){
 if(strength!=='throw')interruptJump(fighter,strength);
 const facing=(fighter===id?Math.sign(enemy-x):Math.sign(x-enemy))||1;
 hitStates[fighter]={update:startHitReaction(strength,facing,fighterHeight[fighter],fighter),strength,pose:null};
 if(fighter===id&&strength!=='weak'){
  if(action?.roll)victimPose={};
  action=null;queued=null;path='';progress('');inputStatus.textContent='';
  jumpRequested=false;playerLocked=strength==='strong';locked=playerLocked;
 }
}
function tickReactions(dt){
 for(let fighter=0;fighter<names.length;fighter++){
  wakeTime[fighter]=Math.max(0,wakeTime[fighter]-dt);
  advanceFall(fighter,dt);
  const hit=hitStates[fighter];
  if(!hit||hit.strength==='throw')continue;
  const player=fighter===id;
  hit.freeStep=hit.locked?Math.max(0,dt-hit.releaseIn):dt;
  const pose=hit.update(dt);
  hit.pose=pose;
  if(player){
   x=Math.max(-8,Math.min(8,x+pose.dx));
   playerLocked=hit.locked??(hit.strength==='strong'&&!pose.done);
   if(hit.strength==='strong'&&pose.done)locked=false;
  }else if(!victimPose.clip||hit.pushThroughPose||hit.strength==='strong')enemy=Math.max(-8,Math.min(8,enemy+pose.dx));
  if(pose.done&&hit.experimentalFall)wakeTime[fighter]=.18;
  if(pose.done)hitStates[fighter]=null;
 }
}
let readyAt=0;
function finishImpact(){
 if(action)action.cameraFinished=true;
 if(action?.skill)cameraRig.shake(shotProfiles[id][action.k][2]);
 queued=null;path='';deadline=0;locked=false;jumpRequested=false;
 readyAt=0;progress('');inputStatus.textContent='';
}
let queued=null;
function start(i){window.arenaAudio?.scene('battle');if(temple.live)temple.load().catch(console.error);else roofPilot.start();combatTrails.reset();pendingTap=null;nextNormal=0;wakeTime.fill(0);falls.fill(null);counterRoll=null;hitTests.hidden=!!duel;throwTest.hidden=i!==2;cameraRig.reset();hitStates.fill(null);playerLocked=false;missiles=[];bursts=[];readyAt=0;highlight(-1);queued=null;inputStatus.textContent='';upHeld=false;crossLift=0;jumpDirection=0;id=i;contactSpacing=id>=5?bodySpacing(i,0):id===4?(ballerinaLength+capyLength)/2-.08*Math.min(ballerinaLength,capyLength):id===3?(shark.length+capyLength)/2-.08*Math.min(shark.length,capyLength):id===2?(batterLength+capyLength)/2-.08*batterLength:(capyLength+crocodileLength)/2-.08*capyLength;x=-2;enemy=2;vertical=createVerticalMovement();verticalPose={};victimPose={};jumpRequested=false;hp=100;cx=0;move=jump=impact=freeze=0;action=null;crouch=locked=false;zone=-1;path='';active=true;menu.style.display='none';bars();guide()}

function end(win){if(!active)return;
 combatTrails.reset();
 if(online){
  const s=online;active=false;
  if(s.ws.readyState===1)s.ws.send(JSON.stringify(['finished',win?0:1]));
  menuScreen('Проверяем результат…','arena pending');
  return;
 }
 temple.reset();roofPilot.stop();
 active=false;
 if(duel&&window.postBattle){
  document.body.classList.add('finishing');
  window.postBattle({human:duel.human,cpu:duel.cpu,versus:true,win});
  return;
 }
 const result=botMatch?(botMatch.health[id]===botMatch.health[opponentId()]?'Ничья':names[botMatch.health[id]>botMatch.health[opponentId()]?id:opponentId()]+' — победа'):(win?'Победа':'Поражение');
 menuScreen(result);
 menuButton('Ещё бой',choose);
 if(duel)showMatchResultAd();
}

function stick(el,events){
 const knob=el.querySelector('.knob');
 let radius,sample;
 function layout(){
  const r=el.getBoundingClientRect();
  radius=r.width/2;
  return {x:r.left+radius,y:r.top+r.height/2,radius,grip:radius};
 }
 bindStick(el,{layout,fromCenter:true,
  onSample(s,phase){
   sample=s;
   knob.style.transform='translate('+s.x*radius+'px,'+s.y*radius+'px)';
   if(phase==='pointermove')events.onDrag?.(s);
  },
  onZone(z){highlight(z,el);events.onZone(z,sample);},
  onLift(){highlight(-1,el);events.onLift();},
  onCancel(){highlight(-1,el);events.onCancel();}
 });
}
let pendingTap=null;
function steer(z,s){
 if(online){
  const up=z===Zone.up||(Math.abs(s.x)>.16&&s.y<-.18);
  return sendControl(z===Zone.left?-1:z===Zone.right?1:up&&Math.abs(s.x)>.16?Math.sign(s.x):0,z===Zone.down,up);
 }
 zone=z;
 move=z===Zone.left?-1:z===Zone.right?1:0;
 const up=z===Zone.up||!!(move&&s.y<-.18);
 const horizontal=move||(up&&Math.abs(s.x)>.16?Math.sign(s.x):0);
 if(active&&up&&!upHeld&&!action&&!playerLocked&&!verticalPose.airborne){
  jumpRequested=true;jumpDirection=horizontal;
 }
 if(horizontal&&(jumpRequested||verticalPose.clip==='HalfJump'))jumpDirection=horizontal;
 upHeld=up;
 pendingTap=active&&!botMatch&&!action&&!playerLocked&&!freeze&&(move||zone===Zone.down)?{move,zone}:null;
}
function releaseMovement(){if(online)return sendControl(0,false,false);move=0;zone=Zone.neutral;upHeld=false;}
stick(left,{
 onZone:steer,
 onDrag(s){if(online)steer(s.zone,s);else if(s.zone===zone)steer(zone,s);},
 onLift:releaseMovement,
 onCancel(){releaseMovement();pendingTap=null;}
});
function launch(command){
  if(!command.skill&&experiments.input&&experimentalMove(id,0)){
   const now=performance.now()/1000;
   if(now<nextNormal){queued=command;return;}
   nextNormal=now+.8;
  }
  action={...command,t:0,dir:Math.sign(enemy-x)||1,origin:x,hit:false};
  verticalPose={};vertical=createVerticalMovement();jumpRequested=false;
  initializeMove(action);
  inputStatus.textContent=Array.from(command.skill?paths[command.k]:String(command.k),z=>figures[z]).join(' ')+' · '+(command.skill?skills:normal)[id][command.k];
}
function fire(skill){
  const command={k:Number(path[0]),skill,accepted:performance.now()};
  readyAt=performance.now()/1000+.8;path='';locked=true;
  if(online){sendControl(...(online.current||[0,false,false]),command.k+(skill?4:0));return;}
  if(action) queued=command;
  else launch(command);
}
function settle(){
  if(path.length===1) fire(false);
  else if(path){progress('');path='';inputStatus.textContent='';}
}
stick(right,{
  onZone(z){

    if(!active||duel?.mutual||(online?hitStates[online.fighter]?.turnLock&&hitStates[online.fighter].locked:playerLocked)||botMatch)return;
    if(z===Zone.neutral){locked=false;return;}
    if(locked)return;
    const now=performance.now()/1000;
    if(now<readyAt)return;
    if(path && now>deadline){settle();if(locked)return;}
    if(path && paths[Number(path[0])][path.length]!==String(z))return;
    path+=z;
    progress(path);
    inputStatus.textContent=Array.from(path,k=>figures[k]).join(' ');
    if(path.length===3){fire(true);return;}
    deadline=now+(path.length===1?.60:.42);
  },
  onLift(){if(active&&(online||!playerLocked)&&!botMatch)settle();locked=false;},
  onCancel(){if(active)progress('');path='';locked=false;inputStatus.textContent='';}
});
const crocSlowWindows=[[2,5,.65],[4,8,.65],[9,12,.65],[6,9,.60]];
function attackDelta(dt){
 if(action?.pairedThrow)return dt;
 if(action?.cameraFinished||!action?.skill||(id!==1&&id!==3))return dt;
 if(id===3&&action.k===3){
  let elapsed=0,remaining=dt;
  for(const [end,speed] of [[1/24,1.69],[2/24,.92*1.69],[6/24,1.2*1.69],[10/24,1.69],[12/24,1.3],[25/24,1],[29/24,1.6]]){
   const real=Math.min(remaining,Math.max(0,end-action.t-elapsed)/speed);
   elapsed+=real*speed;remaining-=real;
  }
  return elapsed+remaining;
 }
 const windows=id===3?[[4,9,.83],[5,8,.92],[2,4,1],[2,6,.60]]:crocSlowWindows;
 const [first,last,speed]=windows[action.k];
 const start=(first-1)/24,end=last/24;
 const before=Math.min(dt,Math.max(0,start-action.t));
 const slow=Math.min(dt-before,Math.max(0,end-Math.max(start,action.t))/speed);
 return before+slow*speed+(dt-before-slow);
}
// Bake the reference plate once. Rebuild the two mannequin footprints
// from neighbouring rooftop sections at the same elevation.
const roofPlate=document.createElement('canvas');
const roofImage=new Image();
roofImage.onload=()=>{
 roofPlate.width=roofImage.width;roofPlate.height=roofImage.height;
 const ctx=roofPlate.getContext('2d');
 ctx.drawImage(roofImage,0,0);
 ctx.drawImage(roofImage,469,523,40,64,256,523,40,64);
 ctx.drawImage(roofImage,564,523,40,64,1143,523,40,64);
 for(const left of [251,1138])ctx.drawImage(roofImage,left+75,587,64,35,left,587,64,35);
};
roofImage.src='rooftop-wide.png';
function drawRooftop(w,h,floor,center=cx){
 if(temple.live){g.clearRect(0,0,w,h);return;}
 if(roofPilot.background(w,h,floor))return;
 g.fillStyle='#775943';g.fillRect(0,0,w,h);
 if(!roofPlate.width||!roofImage.complete||!roofImage.naturalWidth)return;
 const zoom=Math.max(scale/55,w/roofPlate.width,h/roofPlate.height);
 const width=roofPlate.width*zoom,height=roofPlate.height*zoom;
 const left=Math.max(w-width,Math.min(0,(w-width)/2-center*scale));
 const top=Math.max(h-height,Math.min(0,floor-615*zoom));
 g.drawImage(roofPlate,left,top,width,height);
}
let pendingFrame=null,runningFrame=false;
function scheduleFrame(){
 if(pendingFrame!==null)return;
 pendingFrame=requestAnimationFrame(runFrame);
}
function runFrame(now){
 pendingFrame=null;runningFrame=true;
 try{
  // Use the network quantum while two pilot attacks overlap or recover.
  const paired=duel&&(duel.mutual||combatHits.paired());
  if(combatHits.enabled&&!online&&active&&paired&&!window.arcade?.paused){
   const step=1000/30;
   last=Math.max(last,now-step*6);
   while(active&&last+step<=now+1e-6)frame(last+step);
   scheduleFrame();
  }else frame(now);
 }finally{runningFrame=false;}
}
function frame(now,network=false){
 if(!network&&countdown){countdownFrame(now);scheduleFrame();return;}
 if(!network&&knockout){
  drawKnockout(now);
  scheduleFrame();return;
 }
 if(!network&&online?.seat>=0){
  const s=online,previous=s.tick;
  if(active&&(s.size||s.clock&&!s.ending))drainTicks(s,now);
  else if(s.ending)closeOnline(...s.ending);
  if(active&&online===s&&previous===s.tick)s.walk?.between();
  scheduleFrame();return;
 }
 let dt=network?1/30:Math.min(1/24,(now-last)/1000);if(!network&&combatHits.paired()&&Math.abs(dt-1/30)<1e-8)dt=1/30;const rotorDt=dt;last=network?online.tick:now;
if(!active){if(!network)scheduleFrame();return;}
if(!network&&window.arcade?.paused){scheduleFrame();return;}
let w=innerWidth,h=innerHeight;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
const realDt=dt;
window.arenaAudio?.advance(dt);
let rise=0;
const previousX=x,previousEnemy=enemy;
if(duel&&(id===6||duel.cpu===6))duel.trippiGap=closeGap();
if(active){if(path&&performance.now()/1000>deadline)settle();if(freeze>0){const pause=Math.min(dt,freeze);freeze-=pause;dt-=pause}
tickCounterRoll(dt);tickReactions(dt);
if(duel?.mutual&&!hitStates[duel.human]&&!hitStates[duel.cpu])duel.mutual=false;
combatHits.begin();
if(network){
 const reverse=combatHits.paired()&&id>duel.cpu;
 if(reverse)onlineStep(dt,0);
 if(active&&duel.roundWinner===null)asOpponent(()=>onlineStep(dt,1));
 if(!reverse&&active&&duel.roundWinner===null)onlineStep(dt,0);
}else{
 if(duel&&active)tickDuel(dt);
if(botMatch)tickBots(dt);
else if(!action&&!playerLocked&&!falls[id]){
 // A down/up pair can arrive between two simulation frames.
 const tap=pendingTap&&zone===Zone.neutral;
 if(tap)({move,zone}=pendingTap);
 updateMovement(hitStates[id]?.freeStep??dt);
 if(tap){move=0;zone=Zone.neutral;}
}
pendingTap=null;
const attackSide=action?.dir;
const movingAttack=action;
const attackClip=action?.pose?.clip;
const controlledCross=action?.pairedThrow||action?.roll||attackClip==='SandalSlide';
let carry=0;
if(action && duel?.roundWinner==null && tickMove(action,attackDelta(dt))){
 carry=action.carry||0;
 action=null;
}
if(!action&&queued&&active&&!playerLocked&&duel?.roundWinner==null){
 const command=queued;
 queued=null;
 launch(command);
 if(action&&carry>0&&command.accepted!==undefined){
  const remaining=Math.min(carry,Math.max(0,(now-command.accepted)/1000));
  if(remaining>0)tickMove(action,attackDelta(remaining));
 }
}
if(attackSide && !controlledCross && !movingAttack.vinePass && !action?.pairedThrow && attackClip!=='VineWhip' && !(id===4&&action?.skill&&action.k===0))x=limitGround(x,attackSide);
}
}
if(active&&duel?.roundWinner==null){
 if(id===6&&action?.skill&&action.k===2)swimContact(action,dt)
 if(duel?.cpu===6&&duel.attack?.skill&&duel.attack.k===2)asOpponent(()=>swimContact(action,dt))
}
const separation=Math.abs(enemy-x);
if(separation>maxFightDistance){
 const direction=Math.sign(enemy-x);
 const excess=separation-maxFightDistance;
 const playerRetreat=Math.max(0,(previousX-x)*direction);
 const opponentRetreat=Math.max(0,(enemy-previousEnemy)*direction);
 const playerShare=playerRetreat+opponentRetreat>0?playerRetreat/(playerRetreat+opponentRetreat):.5;
 x+=direction*excess*playerShare;
 enemy-=direction*excess*(1-playerShare);
}
const floor=updateCamera(w,h,realDt),screen=v=>w/2+(v-cx)*scale;
window.arenaAudio?.tick();
window.arenaAudio?.characters?.frame(realDt);
const diag=network?online.perf:null;
if(network&&!online.paint&&performance.now()>=online.budgetEnd)online.paint=true;
if(!network||online.paint){
 const roofStart=diag?performance.now():0;
 if(!online?.walk||online.walk.mode==="original")drawRooftop(w,h,floor);
 if(diag)diag.render+=performance.now()-roofStart;
}
drawModels(w,h,floor,dt,rise,rotorDt);
const effectsLayer=temple.live&&temple.info().ready?sparks:g;
const paint=!network||online.paint;
effects(effectsLayer,screen,floor,active?dt:0,paint);
if(duel&&active)asOpponent(()=>effects(effectsLayer,screen,floor,dt,paint));
if(duel?.roundWinner!=null)finishRound(floor);
if(!network)scheduleFrame()}
menuScreen('Загрузка бойцов…','arena pending');
menu.append(document.createElement('progress'));
const arcadeReady=new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}));
arcadeReady.then(()=>{choose();scheduleFrame()}).catch(error=>{
 console.error(error);
 menuScreen('Не удалось загрузить бойцов','error');
 menuButton('Повторить',()=>location.reload()).classList.add('gold');
});
const surrender=document.createElement('button');
surrender.id='pauseGame';
surrender.setAttribute('aria-label','Пауза или сдача');
document.body.insertBefore(surrender,menu);
surrender.onclick=()=>{if(active)online?quitOnline():window.arcade?arcade.pause():end(false)};



const hitTests=document.createElement('div');
hitTests.id='hitTests';
for(const [strength,label] of [['weak','Слабый'],['medium','Средний'],['strong','Сильный']]){
 const button=document.createElement('button');
 button.textContent=label;
 button.onclick=()=>{if(active)beginReaction(id,strength);};
 hitTests.append(button);
}
document.body.insertBefore(hitTests,menu);

const throwTest=document.createElement('button');
throwTest.textContent='Переброс';
throwTest.hidden=true;
throwTest.onclick=()=>{if(active&&id===2&&!counterRoll&&!action&&!verticalPose.airborne){const side=Math.sign(enemy-x)||1;if(Math.abs(x-side*contactSpacing)<=8)counterRoll={side,time:0,hit:false};}};
hitTests.append(throwTest);
