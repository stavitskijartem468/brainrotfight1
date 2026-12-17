const readyPanel=document.querySelector('#readyScreen')
const versusPanel=document.querySelector('#versusScreen')
let loadingSession, presentation, cachedPair
const nextPaint=()=>new Promise(resolve=>requestAnimationFrame(resolve))
function loadLocal(human,bot){
 if(loadingSession||online)return
 const cpu=bot?(human+1+Math.floor(Math.random()*7))%8:human===0?1:0
 prepareMatch({pair:[human,cpu],bot,warn:30,limit:90})
}
function sendReady(s,type,...args){
 if(s.ws?.readyState===1)s.ws.send(JSON.stringify([type,s.room,...args]))
}
function showStage(s,stage){
 if(loadingSession!==s)return
 if(stage)s.stage=stage
 const rows=readyPanel.querySelectorAll('article')
 rows[1].hidden=!s.room
 for(const [i,n] of [s.local,s.remote].entries()){
  rows[i].querySelector('em').style.transform='scaleX('+n/100+')'
  rows[i].querySelector('output').textContent=(n===100?'ГОТОВ · ':'')+n+'%'
 }
 readyPanel.querySelector('p').textContent=
  s.room&&performance.now()-s.lastReply>6000?'Проверяем соединение…':
  s.local===100?(s.remote===100||!s.room?'Начинаем представление':'Ожидание готовности соперника'):
  (s.slow?'Загрузка занимает больше времени. ':'')+(s.remote===100?'Соперник готов. ':'')+s.stage
}
function progressStage(s,n,stage){
 if(loadingSession!==s)throw Error('cancelled')
 s.local=n
 showStage(s,stage)
 const now=performance.now()
 if(n<100&&now-s.lastSent>=260){
  sendReady(s,'loading_progress',n)
  s.lastSent=now
 }
}
function disposeLoading(s){
 if(loadingSession!==s)return
 loadingSession=null
 clearTimeout(s.warning)
 clearTimeout(s.expiry)
 clearInterval(s.probe)
 clearTimeout(s.begin)
 s.animate=null
 readyPanel.querySelector('button').onclick=null
 readyPanel.hidden=versusPanel.hidden=true
 if(s.anchor)s.anchor.replaceWith(renderer3.domElement)
 if(s.phase!=='fight'){active=false;duel=null;arenaAudio.scene('menu')}
}
function abortLoading(s,reason){
 if(loadingSession!==s)return
 sendReady(s,'loading_cancelled')
 if(s.room)return closeOnline(reason)
 disposeLoading(s)
 menuScreen(reason)
 menuButton('Повторить',()=>prepareMatch({pair:s.pair,bot:s.bot,warn:30,limit:90}))
 menuButton('В меню',choose)
}
async function prepareMatch(s){
 loadingSession=s
 active=false
 Object.assign(s,{phase:'loading',local:0,remote:0,lastReply:performance.now(),lastSent:-Infinity,rtt:Infinity})
 readyPanel.hidden=false
 const cancel=readyPanel.querySelector('button')
 cancel.hidden=false
 cancel.onclick=()=>abortLoading(s,'Подготовка отменена')
 s.warning=setTimeout(()=>{s.slow=true;showStage(s)},s.warn*1000)
 s.expiry=setTimeout(()=>abortLoading(s,'Время ожидания истекло'),s.limit*1000)
 if(s.room){
  const probe=()=>{sendReady(s,'clock',performance.now());showStage(s)}
  probe()
  s.probe=setInterval(probe,1500)
 }
 try{
  progressStage(s,0,'Загрузка бойцов')
  const sound=arenaAudio.unlock()
  await nextPaint()
  if(loadingSession!==s)return
  retainFighters(s.pair)
  for(const [j,i] of s.pair.entries()){
   if(loadingSession!==s)return
   await loadFighter(i)
   progressStage(s,20*(j+1),'Подготовка моделей и текстур')
   await nextPaint()
   if(loadingSession!==s)return
   const v=actors[i]
   if(!v.contacts)prepareContacts(v)
   v.anim?.stop();v.name=null;v.stepPhase=0
  }
  await roofImage.decode()
  progressStage(s,50,'Подготовка представления')
  window.arenaRenderer=renderer3
  const [stage,art,seq]=await Promise.all([import('./intro/stage.js'),import('./intro/art.js'),import('./intro/sequence.js')])
  if(loadingSession!==s)return
  presentation={...stage,...art,...seq}
  s.keys=s.pair.map(i=>fighterFiles[i])
  if(cachedPair!==s.keys.join()){
   stage.release()
   cachedPair=s.keys.join()
  }
  for(const key of s.keys){
   await stage.prepare(key,()=>loadingSession===s)
   if(loadingSession!==s)return
  }
  progressStage(s,70,'Звуки, музыка и диктор')
  await sound
  if(!arenaAudio.prepared())throw Error('audio')
  progressStage(s,80,'Подготовка шейдеров')
  await nextPaint()
  if(loadingSession!==s)return
  actors.forEach((v,i)=>v.root.visible=s.pair.includes(i))
  if(renderer3.compileAsync)await renderer3.compileAsync(scene3,camera3)
  else renderer3.compile(scene3,camera3)
  if(loadingSession!==s)return
  if(renderer3.getContext().isContextLost())throw Error('WebGL')
  renderer3.render(scene3,camera3)
  stage.stage(seq.sequence(s.keys,null,4.3),{angle:0,fixed:false,type:true})
  progressStage(s,95,'Синхронизация')
  if(s.room&&!Number.isFinite(s.rtt))await new Promise(resolve=>s.synced=resolve)
  if(loadingSession!==s)return
  if(renderer3.getContext().isContextLost())throw Error('WebGL')
  if(s.room||s.bot)startDuel(...s.pair)
  else start(s.pair[0])
  active=false
  progressStage(s,100)
  s.phase='ready'
  if(s.room)sendReady(s,'player_ready')
  else if(s.bot)startPresentation(s)
  else beginMatch(s)
 }catch(error){
  if(loadingSession===s){console.error(error);abortLoading(s,'Ошибка подготовки боя')}
 }
}
function loadingMessage(s,type,a,b,now){
 if(loadingSession!==s)return
 if(type==='loading_cancelled')return abortLoading(s,'Матч отменён. Попробуйте новый поиск')
 if(type==='clock'){
  s.lastReply=now
  if(now-a<s.rtt){
   s.rtt=now-a
   s.offset=b-(now+a)/2
   s.synced?.()
  }
 }
 if(type==='loading_progress'&&Number.isInteger(a)&&a>s.remote&&a<=100)s.remote=a
 if(type==='intro_start'&&s.phase==='ready'&&Number.isFinite(a)){
  s.remote=100
  s.phase='scheduled'
  clearTimeout(s.expiry)
  s.expiry=setTimeout(()=>abortLoading(s,'Истекло время запуска'),(s.limit+2)*1000)
  s.begin=setTimeout(()=>startPresentation(s),Math.max(0,a-s.offset-performance.now()))
 }
 if(type==='fight_start'&&s.phase==='finished'&&Number.isFinite(a)){
  // Tick zero is the release signal. Keep VS visible until it arrives.
  s.phase='armed'
 }
 showStage(s)
}
function startPresentation(s){
 if(loadingSession!==s)return
 s.phase='intro'
 readyPanel.hidden=true
 versusPanel.hidden=false
 const surface=renderer3.domElement
 s.anchor=document.createComment('combat')
 surface.before(s.anchor)
 document.querySelector('#titles').before(surface)
 const w=Math.min(1600,versusPanel.firstElementChild.clientWidth)
 renderer3.setSize(w,Math.round(w*9/16),false)
 arenaAudio.scene('intro')
 const startTime=performance.now()
 function animate(){
  if(loadingSession!==s)return
  try{
   const t=Math.min(4.5,(performance.now()-startTime)/1000)
   const shots=presentation.sequence(s.keys,null,t)
   presentation.stage(shots,{type:true,fixed:false,angle:0})
   presentation.paint(shots,{type:true,fx:true},t)
   arenaAudio.intro(t,...s.pair)
   if(t<4.5)return
   s.animate=null
   if(s.room){s.phase='finished';sendReady(s,'intro_finished')}
   else beginMatch(s)
  }catch(error){console.error(error);abortLoading(s,'Ошибка представления')}
 }
 s.animate=animate
 animate()
}
function beginMatch(s){
 s.phase='fight'
 disposeLoading(s)
 pendingTap=null;queued=null;path='';move=0;upHeld=false;jumpRequested=false
 if(s.room){
  if(new URLSearchParams(location.search).get('pvpPerf')==='1'||diagnosticsEnabled)s.perf=monitorPvP(s)
  inputStatus.textContent='Вы — '+names[s.fighter]+(s.seat?' · справа':' · слева')
 }
 last=performance.now()
 active=true
 arenaAudio.scene('battle')
}
