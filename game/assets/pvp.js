// Both clients simulate the same ordered input stream. Seat 0 stays on the left at spawn.
let online=null;
function closeOnline(message,showAd=false,win){
 const session=online;
 if(!session)return;
 clearTimeout(session.timer);
 clearTimeout(session.introTimer);
 clearInterval(session.clockTimer);
 window.closeOnlineIntro?.();
 session.ws.onopen=session.ws.onmessage=session.ws.onclose=null;
 session.perf?.close();
 if(session.seat>=0)saveNetReport(session);
 session.queue.length=0;
 online=null;
 session.ws.close();
 resetPresentation();
 active=false;
 if(typeof win==='boolean'&&session.seat>=0&&duel&&window.postBattle){
   temple.reset();roofPilot.stop();combatTrails.reset();
   menu.style.display='none';
   document.body.classList.add('finishing');
   const fighters=[duel.human,duel.cpu];
   window.postBattle({human:fighters[session.seat],cpu:fighters[1-session.seat],versus:'pvp',win});
  return;
 }
 temple.reset();roofPilot.stop();
 combatTrails.reset();
 duel=null;
 window.arenaAudio?.scene('menu');
 menuScreen(message,showAd?'arena result':'network');
 menuButton('Ещё бой',()=>pickFighter('pvp')).classList.add('gold');
 menuButton('В меню',choose);
 if(showAd)showMatchResultAd();
}
async function joinOnline(fighter){
 if(online)return;
 menuScreen('Подключение…','arena pending');
 menu.append(document.createElement('progress'));
 const lab=location.hostname==='127.0.0.1'&&window.movementLab;
 const ws=lab?lab.socket():new WebSocket('wss://brainrot-arena.oldpizzeria.ru/pvp');
 const s=online={ws,fighter,seat:-1,tick:0,controls:[{},{}],axis:'',up:false};
 if(lab)Object.assign(s,lab.settings);
 prepareQueue(s);
 menuButton('Отмена',()=>{closeOnline('Поиск отменён');choose();});
 const timer=s.timer=setTimeout(()=>{if(online===s&&s.seat<0)closeOnline('Поиск завершён');},60000);
 ws.onopen=()=>{
  if(online!==s)return;
  const token=lab?null:ratingToken();
  ws.send(JSON.stringify(token?['join',118,fighter,token]:['join',118,fighter]));
 };
 ws.onclose=()=>{
  clearTimeout(timer);
  if(online===s)terminateAfterTicks(s,s.seat<0?'Сервер PvP недоступен':'Соединение прервано');
 };
 ws.onmessage=({data})=>{
  if(online!==s||s.ending)return;
  const arrived=performance.now();
  let packet;
  try{packet=JSON.parse(data);}catch{return closeOnline('Ошибка данных');}
  if(!Array.isArray(packet))return closeOnline('Ошибка данных');
  const [type,n,a,b,capabilities]=packet;
  if(type==='waiting'){
   menu.querySelector('h1').textContent='Ищем соперника…';
   if(!menu.querySelector('.pvp-search-hint')){
    const hint=document.createElement('p');
    hint.className='pvp-search-hint';
    hint.textContent='Если играете вдвоём, выберите разных бойцов на двух устройствах.';
    menu.append(hint);
    menuButton('Сменить бойца',()=>{closeOnline('Поиск отменён');pickFighter('pvp');});
   }
  }
  if(type==='match_found'){
   clearTimeout(timer);
   const [,room,seat,left,right,warn,limit]=packet;
   if(s.room||typeof room!=='string'||![0,1].includes(seat)||
      ![left,right].every(i=>Number.isInteger(i)&&fighterFiles[i])||left===right||
      [left,right][seat]!==fighter||!Number.isFinite(limit)||limit<=0)return closeOnline('Ошибка старта');
   Object.assign(s,{room,seat,pair:[left,right],phase:'loading',rtt:Infinity,offset:0});
   prepareOnlineMatch(s,limit);
   return;
  }
  if(s.room&&n===s.room)return onlineLoadingMessage(s,type,a,b,arrived);
  if(type==='end')return terminateAfterTicks(s,n==='win'?'Победа':n==='loss'?'Поражение':n==='draw'?'Ничья':'Бой прерван',n==='win'||n==='loss',n==='win'?true:n==='loss'?false:undefined);
  if(type==='tick'&&s.phase==='countdown'&&n===0){
   clearTimeout(s.timer);
   clearInterval(s.clockTimer);
   releaseFight();
   if(diagnosticsEnabled||new URLSearchParams(location.search).get('pvpPerf')==='1')s.perf=monitorPvP(s);
   s.metrics={start:arrived,frames:0,packets:0,last:0,maxGap:0,slow:0};
   inputStatus.textContent='Вы — '+names[fighter]+(s.seat?' · справа':' · слева');
  }
  if(type!=='tick'||!active||s.phase!=='fight')return;
  if(s.seat<0||!validControl(a)||!validControl(b))return closeOnline('Ошибка команды');
  queueTick(s,packet,arrived);
  if(online!==s)return;
  recordOnlinePacket(s,arrived);
  if(s.perf){s.perf.packet(arrived);s.perf.network=performance.now()-arrived;}
 };
}
function sendLoading(s,type,...args){
 if(online===s&&s.ws.readyState===1)s.ws.send(JSON.stringify([type,s.room,...args]));
}
async function prepareOnlineMatch(s,limit){
 const current=()=>online===s;
 menuScreen('Подготовка боя…','arena pending');
 const progress=document.createElement('p');
 menu.append(progress);
 s.loadingStatus=progress;
 menuButton('Отмена',()=>{sendLoading(s,'loading_cancelled');closeOnline('Подготовка отменена');});
 const probe=()=>sendLoading(s,'clock',performance.now());
 s.clockTimer=setInterval(probe,1500);
 probe();
 s.timer=setTimeout(()=>closeOnline('Время подготовки истекло'),limit*1000);
 try{
  sendLoading(s,'loading_progress',10);
  await window.prepareOnlineIntro(s.pair,current);
  if(!current())return;
  s.phase='ready';
  menu.querySelector('h1').textContent='Ожидаем готовности соперника…';
  sendLoading(s,'player_ready');
 }catch(error){
  if(current()){
   console.error(error);
   sendLoading(s,'loading_cancelled');
   closeOnline('Ошибка подготовки боя');
  }
 }
}
function onlineLoadingMessage(s,type,a,b,now){
 if(type==='loading_cancelled')return closeOnline('Подготовка боя отменена');
 if(type==='clock'&&Number.isFinite(a)&&Number.isFinite(b)&&now>=a&&now-a<s.rtt){
  s.rtt=now-a;
  s.offset=b-(now+a)/2;
 }
 if(type==='loading_progress'&&Number.isInteger(a)&&s.loadingStatus){
  s.loadingStatus.textContent='Соперник · '+a+'%';
 }
 if(type==='intro_start'&&s.phase==='ready'&&Number.isFinite(a)){
  s.phase='intro';
  clearTimeout(s.timer);
  s.timer=setTimeout(()=>closeOnline('Время начала боя истекло'),20000);
  const delay=Number.isFinite(s.rtt)?Math.max(0,a-s.offset-now):0;
  s.introTimer=setTimeout(()=>{
   if(online!==s)return;
   window.playOnlineIntro(s.pair,()=>{
    if(online!==s)return;
    s.phase='finished';
    sendLoading(s,'intro_finished');
   });
  },delay);
 }
 if(type==='fight_start'&&Number.isFinite(a)){
  if(s.phase==='finished'){
   window.closeOnlineIntro();
   clearTimeout(s.timer);
   clearInterval(s.clockTimer);
   startDuel(...s.pair);
   startCountdown(s,a-s.offset);
  }else if(s.phase==='roundReady'&&b===s.round)startCountdown(s,a-s.offset,b);
 }
}
function recordOnlinePacket(session,now){
 const metrics=session.metrics;
 if(!metrics)return;
 if(document.hidden||duel?.roundPause>0){
  Object.assign(metrics,{start:now,frames:0,packets:0,last:0,maxGap:0,slow:0});
  return;
 }
 if(metrics.last){
  const gap=now-metrics.last;
  metrics.maxGap=Math.max(gap,metrics.maxGap);
  if(gap>70)metrics.slow++;
 }
 metrics.last=now;
 metrics.packets++;
 const duration=now-metrics.start;
 if(duration>=5000&&session.ws.readyState===1){
  session.ws.send(JSON.stringify(['metrics',Math.min(60000,Math.round(duration)),
   metrics.frames,metrics.packets,Math.min(60000,Math.round(metrics.maxGap)),metrics.slow]));
  Object.assign(metrics,{start:now,frames:0,packets:0,maxGap:0,slow:0});
 }
}
function sendControl(horizontal,down,up,attack=-1){
 const s=online;
 if(!s||s.phase!=='fight'||s.ws.readyState!==1)return;
 const axis=horizontal*2+(+down);
 const jump=up&&!s.up;
 s.walk?.input(horizontal,!!(down||up));
 s.up=up;
 if(s.axis===axis&&!jump&&attack<0)return;
 s.axis=axis;
 s.current=[horizontal,down,up];
 s.trace?.("send",performance.now(),horizontal);
 s.ws.send(JSON.stringify([horizontal,+down,+jump,attack]));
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
  const movingAttack=action;
  const dir=action.dir;
  const cross=action.pairedThrow||action.roll||['SandalSlide','VineWhip'].includes(action.pose?.clip)||(id===4&&action.skill&&action.k===0);
  if(tickMove(action,attackDelta(dt)))action=null;
  if(!cross&&!movingAttack.vinePass&&!action?.pairedThrow)x=limitGround(x,dir);
 }else updateMovement(hitStates[id]?.freeStep??dt);
 c.dir=jumpDirection;c.lift=crossLift;
}
function quitOnline(){
 if(online.ws.readyState===1){
  online.ws.send('["leave"]');
  active=false;menuScreen('Подтверждаем сдачу…','arena pending');return;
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

let ratingCleanup=null;
function ratingMenu(daily){
 menuScreen(daily?'Рейтинг за сегодня':'Общий рейтинг','rating');
 const tabs=document.createElement('div');
 tabs.className='tabs';
 for(const [today,label] of [[true,'За сегодня'],[false,'За всё время']]){
  const tab=menuButton(label,()=>ratingMenu(today));
  tab.classList.toggle('gold',daily===today);
  tab.setAttribute('aria-pressed',String(daily===today));
  tabs.append(tab);
 }
 menu.append(tabs);
 menuButton('Назад',choose);
 const listing=document.createElement('section');
 listing.className='rating-list';
 menu.append(listing);
 const token=ratingToken();
 if(!token){listing.textContent='Не удалось открыть профиль рейтинга';return;}
 listing.textContent='Загрузка…';
 const socket=new WebSocket('wss://brainrot-arena.oldpizzeria.ru/pvp');
 const timer=setTimeout(()=>socket.close(),8000);
 ratingCleanup=()=>{
  clearTimeout(timer);
  socket.onmessage=socket.onopen=socket.onclose=null;
  socket.close();
  ratingCleanup=null;
 };
 socket.onclose=()=>{
  clearTimeout(timer);
  ratingCleanup=null;
  if(listing.textContent==='Загрузка…')listing.textContent='Рейтинг недоступен';
 };
 socket.onopen=()=>socket.send(JSON.stringify(['ratings',token,daily]));
 socket.onmessage=({data})=>{
  const [type,player,own,top]=JSON.parse(data);
  if(type!=='ratings')return;
  listing.replaceChildren();
  const profile=document.createElement('p');
  profile.className='me';
  profile.textContent='Боец #'+player+' · '+own[0]+' Elo · победы '+own[1]+' / поражения '+own[2]+' / ничьи '+own[3];
  listing.append(profile);
  const table=document.createElement('table');
  for(const [index,[id,elo]] of top.entries()){
   const row=table.insertRow();
   row.classList.toggle('me',id===player);
   for(const value of [index+1,'Боец #'+id,elo+' Elo'])row.insertCell().textContent=value;
  }
  listing.append(table);
  socket.close();
 };
}

let diagnosticsEnabled=false;
try{diagnosticsEnabled=localStorage.pvpPerf==='1'}catch{}
function diagnosticsButton(){
 netcodeButtons();
 const button=menuButton('',()=>{
  diagnosticsEnabled=!diagnosticsEnabled;
  try{localStorage.pvpPerf=diagnosticsEnabled?'1':'0'}catch{}
  refresh();
 });
 function refresh(){button.textContent='Диагностика PvP · '+(diagnosticsEnabled?'ВКЛ':'ВЫКЛ')}
 refresh();
}
function validControl(c){
 return Array.isArray(c)&&c.length===4&&Number.isInteger(c[0])&&Math.abs(c[0])<=1&&
 (c[1]===0||c[1]===1)&&(c[2]===0||c[2]===1)&&Number.isInteger(c[3])&&c[3]>=-1&&c[3]<=7;
}
// Fixed 30 Hz input stream. Only the existing animation frame pump consumes it.
const queueLimit=256;
function prepareQueue(s){
 s.walk=new WalkDisplay(s);
 if(bufferedPvP)s.clock=new PlaybackClock();
 s.queue=new Array(queueLimit);
 s.arrived=new Float64Array(queueLimit);
 s.head=s.size=s.received=s.peak=s.caught=s.duplicates=s.gaps=0;
 s.paint=false;
 s.inputs=[null,null];
}
function queueTick(s,packet,now){
 const n=packet[1];
 s.trace?.("arrival",now,n);
 if(n!==s.received||s.size===queueLimit){
  if(n<s.received)s.duplicates++;
  else if(n!==s.received)s.gaps++;
  return closeOnline(s.size===queueLimit?'Клиент не успевает обработать бой':'Потеря синхронизации');
 }
 const i=(s.head+s.size)%queueLimit;
 s.queue[i]=packet;s.arrived[i]=now;
 s.clock?.receive(now);
 s.received++;s.size++;
 if(s.size>s.peak)s.peak=s.size;
}
function drainTicks(s,now){
 const begin=performance.now(),d=s.perf;
 const cap=s.size>=12&&s.mode!=="original"?16:6;
 const limit=s.clock&&!s.ending?s.clock.due(begin,s.size,action||duel?.attack,cap):Math.min(s.size,cap);
 if(!limit)return;
 if(d)d.begin(begin);
 for(let i=0;i<limit&&active&&online===s;i++){
  const packet=s.queue[s.head];
  s.queue[s.head]=undefined;
  s.head=(s.head+1)%queueLimit;s.size--;
  s.inputs[0]=packet[2];s.inputs[1]=packet[3];s.tick++;
  if(s.clock)s.clock.deadline+=stepMs;
  if(i)s.caught++;
  // Decide after pose evaluation too, so expensive steps can paint immediately.
  s.paint=i+1===limit||!!s.mustPaint;
  s.mustPaint=false;
  s.budgetEnd=begin+10;
  if(d)d.tickBounds=0;
  frame(now,true);
  if(d)d.maxTickBounds=Math.max(d.maxTickBounds,d.tickBounds);
  if(s.paint)break;
  if(performance.now()>=s.budgetEnd){s.mustPaint=true;break}
 }
 if(d)d.finish(begin);
 if(online===s&&s.ending&&(!active||!s.size))closeOnline(...s.ending);
}
function terminateAfterTicks(s,...result){
 if(s.ending)return;
 if(s.size&&active)s.ending=result;
 else closeOnline(...result);
}
// Opt in with ?pvpPerf=1 or localStorage.pvpPerf='1'. No telemetry is sent.
function monitorPvP(s){
 const panel=document.createElement('pre');
 panel.style.cssText='position:fixed;top:8%;left:1%;font:10px monospace;color:#d9ffbd;background:#081324d9;padding:6px;z-index:90;pointer-events:none';
 document.body.append(panel);
 const times=new Float64Array(180),stalls=[];
 let observer,count=0,previous=0,drawn=0,first=0,lastPacket=0,refresh=0;
 const gl=renderer3.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
 let query=null;
 const d={bounds:0,tickBounds:0,maxTickBounds:0,vertices:0,hits:0,network:0,gap:0,maxGap:0,
  long:null,simulation:0,collision:0,animation:0,render:0,gpu:null,draws:0,triangles:0,loops:0,
  packet(t){
   this.gap=lastPacket?t-lastPacket:0;
   lastPacket=t;this.maxGap=Math.max(this.gap,this.maxGap);
  },
  begin(t){
   this.loops=Number(runningFrame)+Number(pendingFrame!==null);
   this.collision=this.animation=this.render=this.bounds=this.vertices=this.hits=0;
   this.painted=false;
   this.startPending=s.size;
   this.wait=s.size?t-s.arrived[s.head]:0;
  },
  gpuStart(){
   if(!ext)return;
   if(query&&gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){
    this.gpu=gl.getParameter(ext.GPU_DISJOINT_EXT)?null:gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6;
    gl.deleteQuery(query);query=null;
   }
   if(!query){
    query=gl.createQuery();
    if(query){gl.beginQuery(ext.TIME_ELAPSED_EXT,query);this.measuring=true}
   }
  },
  gpuEnd(){
   if(this.measuring){gl.endQuery(ext.TIME_ELAPSED_EXT);this.measuring=false}
  },
  snapshot(){
   const sorted=Array.from(times.subarray(0,Math.min(count,times.length))).sort((a,b)=>a-b);
   const p=q=>sorted[Math.floor((sorted.length-1)*q)]??null;
   const act=a=>a?[a.skill?'special':'normal',a.k,a.pose?.clip,a.t]:null;
   return {fps:drawn>1?1000*(drawn-1)/(previous-first):null,p50:p(.5),p95:p(.95),p99:p(.99),max:this.max??null,
    received_tick:s.received-1,processed_tick:s.tick-1,pending_ticks:s.size,batch_pending:this.startPending??0,max_pending:s.peak,catch_up:s.caught,
    oldest_ms:s.size?performance.now()-s.arrived[s.head]:0,wait_ms:this.wait,duplicates:s.duplicates,gaps:s.gaps,
    simulation_ms:this.simulation,collision_ms:this.collision,animation_ms:this.animation,render_cpu_ms:this.render,
    gpu_ms:this.gpu,handler_ms:this.network,packet_gap:this.gap,max_gap:this.maxGap,rtt:null,long_tasks:this.long,
    draw_calls:this.draws,triangles:this.triangles,active_effects:bursts.length+missiles.length+(duel?.shots.length||0)+(duel?.sparks.length||0),
    active_models:actors.reduce((n,a)=>n+Number(a.root.visible),0),loops:this.loops,bounds:this.bounds,
    max_bounds_per_tick:this.maxTickBounds,vertices:this.vertices,cache_hits:this.hits,actions:[act(action),act(duel?.attack)]};
  },
  finish(begin){
   const t=performance.now();
   this.simulation=t-begin-this.render;
   if(this.painted){
    const dt=t-previous;
    if(previous){
     times[count++%times.length]=dt;
     this.max=Math.max(this.max||0,dt);
    }else first=t;
    drawn++;previous=t;
    if(drawn>1&&dt>100){
      if(stalls.length===32)stalls.shift();
      stalls.push({event:'pvp_stall',duration_ms:dt,...this.snapshot()});
    }
   }
   if(t>=refresh){
    refresh=t+500;
    const m=this.snapshot();
    if(s.clock)Object.assign(m,{jitter_ms:s.clock.jitter,buffer:s.clock.buffer,underruns:s.clock.starved});
    panel.textContent=Object.entries(m).filter(([k])=>k!=='actions').map(([k,v],i)=>
     k+' '+(v==null?'N/A':+v.toFixed(2))+(i%3===2?'\n':'  ')).join('');
   }
  },
  close(){
   observer?.disconnect();panel.remove();this.loops=0;
   if(query)gl.deleteQuery(query);
   window.pvpReport={last:this.snapshot(),stalls};
  }
 };
 if(window.PerformanceObserver?.supportedEntryTypes?.includes('longtask')){
  d.long=0;observer=new PerformanceObserver(list=>d.long+=list.getEntries().length);
  observer.observe({type:'longtask'});
 }
 window.pvpReport={snapshot:()=>d.snapshot(),stalls};
 return d;
}

// Appended to pvp.js by integrate.py. Protocol and control encoding stay host-owned.
const stepMs = 1000 / 30;
let bufferedPvP = false;
let lastPvPText = '';
try {
  bufferedPvP = localStorage.pvpBuffered === '1';
  lastPvPText = localStorage.lastPvPText || '';
} catch {}

class PlaybackClock {
  constructor() {
    this.deadline = null;
    this.buffer = 1;
    this.jitter = 0;
    this.starved = 0;
    this.waiting = false;
    this.lastChange = 0;
  }
  receive(t) {
    if (this.deadline === null) {
      this.deadline = t + stepMs;
      this.lastChange = t;
    } else {
      this.jitter += (Math.abs(t - this.arrival - stepMs) - this.jitter) / 16;
    }
    this.arrival = t;
  }
  due(t, size, busy, cap=6) {
    if (this.deadline === null) return 0;
    if (!busy && t - this.lastChange >= 2000) {
      const target = this.jitter > 25 ? 3 : this.jitter > 10 ? 2 : 1;
      const delta = Math.sign(target - this.buffer);
      this.buffer += delta;
      this.deadline += delta * stepMs;
      this.lastChange = t;
    }
    const steps = Math.max(0, 1 + Math.floor((t - this.deadline) / stepMs));
    if (!size && steps && !this.waiting) {
      this.starved++;
      this.waiting = true;
    }
    if (size) this.waiting = false;
    return Math.min(size, steps, cap);
  }
}
function netcodeButtons(){
  const mode = menuButton('', () => {
    bufferedPvP = !bufferedPvP;
    try { localStorage.pvpBuffered = bufferedPvP ? '1' : '0' } catch {}
    label();
  });
  function label(){ mode.textContent = bufferedPvP ? 'WebSocket 2.0 · буфер' : 'Legacy PvP' }
  label();
  if (lastPvPText) menuButton('Отчёт PvP', async () => {
    try {
      await navigator.clipboard.writeText(lastPvPText);
      mode.textContent = 'Отчёт скопирован';
      setTimeout(label, 1400);
    } catch {
      const field = document.createElement('textarea');
      field.readOnly = true;
      field.value = lastPvPText;
      menu.append(field);
      field.focus();
      field.select();
    }
  });
}
function saveNetReport(s) {
  const clock = s.clock;
  const report = {
    mode: clock ? 'buffered-ws' : 'legacy',
    seat: s.seat, received: s.received, processed: s.tick, peak: s.peak,
    jitter_ms: clock?.jitter, buffer_ticks: clock?.buffer, underruns: clock?.starved,
    diagnostics: s.perf ? window.pvpReport : null
  };
  lastPvPText = JSON.stringify(report, (_,v) => typeof v==='number' ? +v.toFixed(3) : v);
  try { localStorage.lastPvPText = lastPvPText } catch {}
}
