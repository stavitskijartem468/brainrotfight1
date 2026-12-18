const el=id=>document.getElementById(id)
const engine=async id=>{
 const frame=el(id)
 await new Promise(resolve=>{frame.onload=resolve;frame.src='../index.html?doubleHitLab'})
 const w=frame.contentWindow
 w.requestAnimationFrame=()=>0
 await w.eval('Promise.all([Promise.resolve(loaded),temple.load()])')
 for(const name of ['engine','network']){
  await new Promise((resolve,reject)=>{
   const script=w.document.createElement('script')
   script.onload=resolve
   script.onerror=reject
   script.src='double-hit-lab/'+name+'.js'
   w.document.body.append(script)
  })
 }
 return w.labEngine
}
const game=await engine('stage')
let peer
for(const key of ['a','b'])game.pilot.forEach((slot,i)=>el(key).add(new Option(game.names[i]+' · '+game.skills[i][slot],i)))
el('b').value=1
for(const name of Object.keys(game.profiles))el('profile').add(new Option(name,name))
const number=id=>Number(el(id).value)
function options(){
 return {enabled:el("policy").value!=="original",symmetric:el("policy").value==="pilot",a:number('a'),b:number('b'),offset:Math.round(number('offset')),gap:number('gap'),side:number('side'),mode:el('mode').value}
}
const report=text=>el('report').textContent=text
const ms=n=>n==null?'—':Math.round(n*1000/30)+' мс'
let playing=false,elapsed=0,previous=0
function show(r){
 const [a,b]=r.times
 report('Шаг '+r.step+'    '+r.outcome+'    HP '+r.health.join(' / ')+'\nКонтакты A и B   '+ms(a)+' / '+ms(b)+'    Разница '+ms(a==null||b==null?null:Math.abs(a-b))+'\nВозврат управления, шаги    '+r.unlocked.map(n=>n??'—').join(' / '))
}
function stop(){playing=false;el('play').textContent='Пуск'}
function reset(){
 stop()
 const opts=options()
 if(opts.a===opts.b){report('Выберите разных бойцов');el('buttons').hidden=true;return}
 el('buttons').hidden=false
 game.resetProbe(opts)
 show(game.advanceProbe())
}
function step(){
 const r=game.advanceProbe()
 show(r)
 if(r.step>=75)stop()
}
function loop(t){
 if(!playing)return
 if(t-previous>=1000/number('fps')-1){
  elapsed+=(t-previous)*number('speed')
  previous=t
  while(elapsed>=1000/30&&playing){elapsed-=1000/30;step()}
 }
 requestAnimationFrame(loop)
}
el('play').onclick=()=>{
 if(playing)return stop()
 if(game.resultProbe().step>=75)reset()
 playing=true;previous=performance.now();elapsed=0
 el('play').textContent='Пауза'
 requestAnimationFrame(loop)
}
el('step').onclick=()=>{stop();step()}
el('reset').onclick=reset
el('panel').onchange=()=>{el('map').replaceChildren();reset()}
el('scan').onclick=async()=>{
 stop()
 const opts=options()
 el('map').replaceChildren()
 for(let offset=-12;offset<=12;offset++){
  const r=game.runProbe({...opts,offset})
  const button=document.createElement('button')
  button.textContent=offset+'\n'+(r.outcome==='Double Hit'?'×':r.outcome)
  button.title=ms(offset)+' · '+r.outcome
  if(r.outcome==='Double Hit')button.className='trade'
  button.onclick=()=>{el('offset').value=offset;reset()}
  el('map').append(button)
  await new Promise(requestAnimationFrame)
 }
 reset()
}
el('compare').onclick=async()=>{
 stop();report('Сравнение подтверждённых шагов…')
 peer??=await engine('peer')
 const replay=(client,seat,fps)=>client.replayLink(options(),el('profile').value,seat,fps,number('pause'))
 const a=replay(game,0,30),b=replay(peer,1,60)
 reset()
 report((JSON.stringify(a.history)===JSON.stringify(b.history)?'Совпадение':'Расхождение')+' · '+a.history.length+' шагов · '+a.outcome+' / '+b.outcome+' · Пик очереди '+a.peak+' / '+b.peak)
}
reset()
