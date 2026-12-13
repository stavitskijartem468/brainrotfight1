// Both clients simulate the same ordered input stream. Seat 0 stays on the left at spawn.
let online=null;
function closeOnline(message){
 const session=online;
 if(!session)return;
 online=null;
 session.ws.close();
 active=false;
 duel=null;
 menuScreen(message);
 menuButton('Ещё бой',()=>pickFighter('pvp'));
 menuButton('В меню',choose);
}
function joinOnline(fighter){
 menuScreen('Подключение…');
 const ws=new WebSocket('wss://brainrot-arena.oldpizzeria.ru/pvp');
 const s=online={ws,fighter,seat:-1,tick:0,controls:[{},{}],axis:'',up:false};
 menuButton('Отмена',()=>{closeOnline('Поиск отменён');choose();});
 const timer=setTimeout(()=>{if(online===s&&s.seat<0)closeOnline('Поиск завершён');},60000);
 ws.onopen=()=>{
  if(online!==s)return;
  const token=ratingToken();
  s.rated=!!token;
  ws.send(JSON.stringify(token?['join',114,fighter,token]:['join',113,fighter]));
 };
 ws.onclose=()=>{
  clearTimeout(timer);
  if(online===s)closeOnline(s.seat<0?'Сервер PvP недоступен':'Соединение прервано');
 };
 ws.onmessage=({data})=>{
  if(online!==s)return;
  const [type,n,a,b]=JSON.parse(data);
  if(type==='waiting')menu.querySelector('h1').textContent='Ищем другого бойца…';
  if(type==='start'){
   clearTimeout(timer);
   s.seat=n;
   for(const i of [a,b]){
    const v=actors[i];
    v.anim?.stop();v.name=null;v.stepPhase=0;
   }
   startDuel(a,b);
   guide();
   inputStatus.textContent='Вы — '+names[fighter]+(n?' · справа':' · слева');
  }
  if(type==='end')return closeOnline(n==='win'?'Победа':n==='loss'?'Поражение':n==='draw'?'Ничья':n==='finished'?'Бой завершён':'Бой прерван');
  if(type!=='tick'||!active)return;
  if(n!==s.tick++)return closeOnline('Потеря синхронизации');
  s.inputs=[a,b];
  frame(performance.now(),true);
 };
}
function sendControl(horizontal,down,up,attack=-1){
 const s=online;
 if(!s||s.seat<0||s.ws.readyState!==1)return;
 const axis=[horizontal,+down];
 const jump=up&&!s.up;
 s.up=up;
 if(s.axis===axis.join()&&!jump&&attack<0)return;
 s.axis=axis.join();
 s.current=[horizontal,down,up];
 s.ws.send(JSON.stringify([...axis,+jump,attack]));
}
function onlineStep(dt,seat){
 const s=online,c=s.controls[seat];
 const [horizontal,down,jump,attack]=s.inputs[seat];
 if(duel.interrupted[id]){
  action=null;c.queue=null;duel.interrupted[id]=false;
  if(s.seat===seat){path='';progress('');inputStatus.textContent='';}
 }
 const blocked=hitStates[id]?.locked||falls[id]||hitStates[id]?.strength==='throw'||verticalPose.clip==='ThrownOver';
 move=blocked?0:horizontal;
 if(seat)duel.intent=move;
 if(blocked)return;
 zone=down?Zone.down:Zone.neutral;
 jumpDirection=c.dir||0;crossLift=c.lift||0;
 jumpRequested=!!jump&&!verticalPose.airborne&&!action;
 if(jumpRequested||horizontal&&verticalPose.clip==='HalfJump')jumpDirection=horizontal;
 if(attack>=0&&s.tick>=(c.ready||0)){
  c.ready=s.tick+24;
  c.queue={k:attack%4,skill:attack>=4};
 }
 if(!action&&c.queue){
  const cmd=c.queue;c.queue=null;
  action={...cmd,t:0,dir:Math.sign(enemy-x)||1,origin:x,hit:false};
  verticalPose={};vertical=createVerticalMovement();jumpRequested=false;
  initializeMove(action);
 }
 if(action){
  const dir=action.dir;
  const cross=action.pairedThrow||action.roll||['SandalSlide','VineWhip'].includes(action.pose?.clip)||(id===4&&action.skill&&action.k===0);
  if(tickMove(action,attackDelta(dt)))action=null;
  if(!cross&&!action?.pairedThrow)x=limitGround(x,dir);
 }else updateMovement(hitStates[id]?.freeStep??dt);
 c.dir=jumpDirection;c.lift=crossLift;
}
function quitOnline(){
 if(online.ws.readyState===1){
  online.ws.send('["leave"]');
  if(online.rated){active=false;menuScreen('Подтверждаем сдачу…');return;}
 }
 closeOnline('Поражение');
}

function ratingToken(){
 try {
  let token=localStorage.getItem('brainrot-profile');
  if(!/^[a-f0-9]{64}$/.test(token||'')){
   token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
   localStorage.setItem('brainrot-profile',token);
  }
  return token;
 }catch{return null;}
}

function ratingMenu(daily){
 menuScreen(daily?'Рейтинг за сегодня':'Общий рейтинг');
 menuButton(daily?'За всё время':'За сегодня',()=>ratingMenu(!daily));
 menuButton('Назад',choose);
 const listing=document.createElement('section');
 listing.style.cssText='max-height:48vh;overflow:auto;touch-action:pan-y';
 menu.append(listing);
 const token=ratingToken();
 if(!token){listing.textContent='Для рейтинга установите APK 114.';return;}
 listing.textContent='Загрузка…';
 const socket=new WebSocket('wss://brainrot-arena.oldpizzeria.ru/pvp');
 const timer=setTimeout(()=>socket.close(),8000);
 socket.onclose=()=>{
  clearTimeout(timer);
  if(listing.textContent==='Загрузка…')listing.textContent='Рейтинг недоступен';
 };
 socket.onopen=()=>socket.send(JSON.stringify(['ratings',token,daily]));
 socket.onmessage=({data})=>{
  const [type,player,own,top]=JSON.parse(data);
  if(type!=='ratings')return;
  function line(text){
   const row=document.createElement('div');
   row.textContent=text;
   listing.append(row);
  }
  listing.replaceChildren();
  line('Боец #'+player+' · '+own[0]+' Elo · победы '+own[1]+' / поражения '+own[2]+' / ничьи '+own[3]);
  top.forEach(([id,elo],index)=>line((index+1)+'. Боец #'+id+' · '+elo+' Elo'));
  socket.close();
 };
}
