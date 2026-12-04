function opponentId(){return id===0?1:0;}
const names=['Кокосовая капибара','Крокодил','Боец с битой','Акула в кроссовках','Балерина'], skills=[['Укус в прыжке','Перекат','Комета','Бросок кокоса'],['Укус','Удар хвостом','Тяжёлая ракета','Ракетный залп'],['Подача','Гигантская бита','Бревно','Вращение с битой'],['Укус в прыжке','Хвост в стойке','Тройной разворот','Двойное сальто'],['Пируэт','Гран жете','Фуэте','Реверанс']], normal=basics.map(list=>list.map(move=>move.name));
const paths=['013','132','201','320'], figures='□△✕○';
const canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
let id=0,x=-2,enemy=2,hp=100,move=0,zone=-1,jump=0,crouch=false,active=false,path='',deadline=0,locked=false,action=null,impact=0,freeze=0,cx=0,scale=80,last=performance.now();
let updateVersion;
window.showUpdate=version=>{updateVersion=version;if(!active && menu.querySelector("[data-id]")) renderUpdate();};
function renderUpdate(){
 if(!updateVersion||menu.querySelector(".update"))return;
 const button=document.createElement("button");
 button.className="update";
 button.textContent="Обновить · "+updateVersion;
 button.onclick=()=>window.ArenaUpdates?.prompt();
 menu.append(button);
}
function choose(){menu.style.display='grid';menu.innerHTML='<small>BRAINROT ARENA</small><h1>Выберите бойца</h1>'+names.map((n,i)=>'<button data-id="'+i+'">'+n+'</button>').join('');menu.querySelectorAll('button').forEach(b=>b.onclick=()=>start(+b.dataset.id));renderUpdate();window.ArenaUpdates?.check()}
function bars(){p.innerHTML=names[id]+' · 100 HP<br><progress value=100 max=100>';e.innerHTML=names[opponentId()]+' · '+hp+' HP<br><progress value='+hp+' max=100>'}
function guide(){
  info.replaceChildren(...skills[id].map((name,i)=>{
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
function highlight(z){
  right.dataset.zone=String(z);
  right.querySelectorAll('span').forEach(el=>el.classList.toggle('current',el.textContent===figures[z]));
}
const fighterHeight=[.99,.48,1.10*batterScale,shark.height,1.10*1.10*batterScale];
let vertical=createVerticalMovement(), verticalPose={}, victimPose={}, jumpRequested=false, jumpDirection=0;
let contactSpacing=(capyLength+crocodileLength)/2-.08*Math.min(capyLength,crocodileLength);
let upHeld=false,crossLift=0;
function closeGap(){return Math.max(0,Math.abs(enemy-x)-contactSpacing);}
function limitGround(position,side){
 const boundary=enemy-side*contactSpacing;
 return Math.max(-8,Math.min(8,side>0?Math.min(boundary,position):Math.max(boundary,position)));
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
  if(id===2)verticalPose.heightFraction*=.70;
  verticalPose.heightFraction+=crossLift*Math.max(0,1-verticalPose.time/.22);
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
 const r=counterRoll;
 r.time+=dt;
 if(!r.hit){
  const gap=(enemy-x)*r.side-contactSpacing;
  if(gap>0)enemy-=r.side*Math.min(gap,dt*7);
  victimPose={clip:'RollCycle',time:r.time*2%.31,facing:-r.side};
  if((enemy-x)*r.side>contactSpacing+.001)return;
  r.hit=true;r.time=0;r.contact=enemy;
  beginReaction(id,'throw');
  bursts.push({receiver:id,x:x+r.side*batterLength*.35,y:.20,age:0,spark:true,strong:true});
 }
 const u=Math.min(1,r.time/.58);
 enemy=r.contact-2*r.side*contactSpacing*u*u*(3-2*u);
 victimPose=u<1?{clip:'RollCycle',time:r.time*2%.31,facing:-r.side}:{clip:'RollStand',time:r.time-.58,facing:r.side};
 if(r.time>=.82){victimPose={};counterRoll=null;}
}
let playerLocked=false;
function beginReaction(fighter,strength){
 const facing=(fighter===id?Math.sign(enemy-x):Math.sign(x-enemy))||1;
 if(strength==='throw'){
  let time=0;
  hitStates[fighter]={strength,remaining:.82,update(dt){
   time=Math.min(.82,time+dt);
   return {clip:'ThrownOver',time,facing,dx:0,done:time>=.82};
  }};
  vertical=createVerticalMovement();verticalPose={};
 }else hitStates[fighter]={update:startHitReaction(strength,facing,fighterHeight[fighter]),strength,pose:null,remaining:reactions[strength].impact+reactions[strength].hold};
 if(fighter===id&&strength!=='weak'){
  if(action?.roll)victimPose={};
  action=null;queued=null;path='';progress('');inputStatus.textContent='';
  jumpRequested=false;playerLocked=true;locked=true;
 }
}
function tickReactions(dt){
 for(let fighter=0;fighter<names.length;fighter++){
  const hit=hitStates[fighter];
  if(!hit)continue;
  const player=fighter===id;
  const pose=hit.update(dt);
  hit.pose=pose;
  hit.remaining-=dt;
  if(player){
   x=Math.max(-8,Math.min(8,x+pose.dx));
   playerLocked=hit.strength!=='weak'&&hit.remaining>0;
  }else if(!victimPose.clip)enemy=Math.max(-8,Math.min(8,enemy+pose.dx));
  if(pose.done)hitStates[fighter]=null;
 }
}
let readyAt=0;
let queued=null;
function start(i){counterRoll=null;throwTest.hidden=i!==2;view=null;hitShot=null;hitStates.fill(null);playerLocked=false;missiles=[];bursts=[];readyAt=0;highlight(-1);queued=null;inputStatus.textContent='';upHeld=false;crossLift=0;jumpDirection=0;id=i;contactSpacing=id===4?(ballerinaLength+capyLength)/2-.08*Math.min(ballerinaLength,capyLength):id===3?(shark.length+capyLength)/2-.08*Math.min(shark.length,capyLength):id===2?(batterLength+capyLength)/2-.08*batterLength:(capyLength+crocodileLength)/2-.08*capyLength;x=-2;enemy=2;vertical=createVerticalMovement();verticalPose={};victimPose={};jumpRequested=false;hp=100;cx=0;move=jump=impact=freeze=0;action=null;crouch=locked=false;zone=-1;path='';active=true;menu.style.display='none';bars();guide()}
function end(win){active=false;menu.style.display='grid';menu.innerHTML='<h1>'+(win?'Победа':'Поражение')+'</h1><button>Ещё бой</button>';menu.querySelector('button').onclick=choose}
function stick(el,events){
  const knob=el.querySelector('.knob');
  let travel;
  function layout(){
    const r=el.getBoundingClientRect();
    travel=el===right?r.width/2:.85*Math.min(58,innerWidth*.15,innerHeight*.16);
    return {x:r.left+r.width/2,y:r.top+r.height/2,radius:travel,grip:el===right?travel:knob.offsetWidth/2+4};
  }
  bindStick(el,{...events,layout,fromCenter:el===right,onSample(sample){

    knob.style.transform='translate('+sample.x*travel+'px,'+sample.y*travel+'px)';
    if(events.onSample) events.onSample(sample);
  }});
}
stick(left,{onSample(s){
 const up=s.y<-.18;
 const horizontal=Math.abs(s.x)>.16?Math.sign(s.x):0;
 if(active&&up&&!upHeld&&!action&&!playerLocked&&!verticalPose.airborne){
  jumpRequested=true;jumpDirection=horizontal||Math.sign(move);
 }
 if(horizontal&&(jumpRequested||verticalPose.clip==='HalfJump'))jumpDirection=horizontal;
 upHeld=up;
 move=horizontal?s.x:0;
 zone=s.zone;
}});
function launch(command){
  action={...command,t:0,dir:Math.sign(enemy-x)||1,origin:x,hit:false};
  verticalPose={};vertical=createVerticalMovement();jumpRequested=false;
  initializeMove(action);
  inputStatus.textContent=Array.from(command.skill?paths[command.k]:String(command.k),z=>figures[z]).join(' ')+' · '+(command.skill?skills:normal)[id][command.k];
}
function fire(skill){
  const command={k:Number(path[0]),skill};
  readyAt=performance.now()/1000+.8;path='';locked=true;
  if(action) queued=command;
  else launch(command);
}
function settle(){
  if(path.length===1) fire(false);
  else if(path){progress('');path='';inputStatus.textContent='';}
}
stick(right,{
  onZone(z){
    highlight(z);
    if(!active||playerLocked)return;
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
  onLift(){highlight(-1);if(active&&!playerLocked)settle();locked=false;},
  onCancel(){highlight(-1);if(active)progress('');path='';locked=false;inputStatus.textContent='';}
});
const crocSlowWindows=[[2,5,.65],[4,8,.65],[9,12,.65],[6,9,.60]];
function attackDelta(dt){
 if(!action?.skill||(id!==1&&id!==3))return dt;
 if(id===3&&action.k===3){
  let elapsed=0,remaining=dt;
  for(const [end,speed] of [[1/24,1.69],[2/24,.6*1.69],[6/24,1.2*1.69],[10/24,1.69],[12/24,1.3],[25/24,1],[29/24,1.6]]){
   const real=Math.min(remaining,Math.max(0,end-action.t-elapsed)/speed);
   elapsed+=real*speed;remaining-=real;
  }
  return elapsed+remaining;
 }
 const windows=id===3?[[4,9,.15],[5,8,.60],[2,4,1],[2,6,.60]]:crocSlowWindows;
 const [first,last,speed]=windows[action.k];
 const start=(first-1)/24,end=last/24;
 const before=Math.min(dt,Math.max(0,start-action.t));
 const slow=Math.min(dt-before,Math.max(0,end-Math.max(start,action.t))/speed);
 return before+slow*speed+(dt-before-slow);
}
function frame(now){let dt=Math.min(1/24,(now-last)/1000);const rotorDt=dt;last=now;
let w=innerWidth,h=innerHeight;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
const realDt=dt;
let rise=0;
if(active){if(path&&performance.now()/1000>deadline)settle();if(freeze>0){const pause=Math.min(dt,freeze);freeze-=pause;dt-=pause}
dt=attackDelta(dt);tickCounterRoll(dt);tickReactions(dt);
if(!action&&!playerLocked)updateMovement(dt);
const attackSide=action?.dir;
const controlledCross=action?.roll;
if(action && tickMove(action,dt)){action=null;if(queued&&active){launch(queued);queued=null;}}
if(attackSide && !controlledCross)x=limitGround(x,attackSide);
}
const floor=updateCamera(w,h,realDt),screen=v=>w/2+(v-cx)*scale;
let sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#142733');sky.addColorStop(.58,'#b88364');sky.addColorStop(.59,'#504244');sky.addColorStop(1,'#17272d');g.fillStyle=sky;g.fillRect(0,0,w,h);
g.fillStyle='#37404a';for(let j=-12;j<13;j++){let px=screen(j*2.6);g.beginPath();g.moveTo(px-scale*2,h*.60);g.lineTo(px,h*(.28+Math.abs(Math.sin(j))*.17));g.lineTo(px+scale*2,h*.60);g.fill()}
drawModels(w,h,floor,dt,rise,rotorDt);
effects(g,screen,floor,active?dt:0);
requestAnimationFrame(frame)}
menu.textContent='Загрузка бойцов…';
loaded.then(()=>{choose();requestAnimationFrame(frame)}).catch(e=>{menu.textContent='Ошибка загрузки бойцов: '+e.message;});
const surrender=document.createElement('button');
surrender.textContent='Сдаться';
surrender.style.cssText='position:absolute;bottom:2%;left:50%;transform:translateX(-50%);background:#26353c;color:#eedbc1;font-size:12px;padding:7px 12px';
document.body.insertBefore(surrender,menu);
surrender.onclick=()=>{if(active)end(false)};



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
