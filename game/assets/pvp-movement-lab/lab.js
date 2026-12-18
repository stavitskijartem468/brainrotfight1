const form=document.querySelector('form')
const names=['Капибара','Крокодил','Сахур','Акула','Балерина','Лирили','Триппи','Патапим']
function field(key,title,values,index=0){
 const label=document.createElement('label'),select=document.createElement('select')
 label.textContent=title;select.name=key
 values.forEach((v,i)=>select.add(new Option(v,i)))
 select.selectedIndex=index;label.append(select);form.append(label)
}
field('mode','Версия',['fixed','original','local','camera','noFollow','prediction','interpolation'])
field('a','Боец A',names,6);field('b','Боец B',names,7)
field('scenario','Сценарий',cases.map((v,i)=>'M'+String(i+1).padStart(2,'0')+' '+v))
field('slot','Атака',[0,1,2,3,4,5,6,7])
field('profile','Сеть',Object.keys(profiles),3)
field('loss','Повтор, %',[0,1,3,5]);field('pause','Пауза, мс',[0,70,100,170,300,1000])
field('fps','Лимит FPS',[60,30]);field('correction','Коррекция, мс',[33.3,66.7,100],1)
field('interpolation','Интерполяция, мс',[33.3,66.7,100],1)
form.insertAdjacentHTML('beforeend','<button>Запуск</button><button type="button" id="save">JSON</button>')
let run
form.onsubmit=e=>{
 e.preventDefault()
 if(location.hostname!=='127.0.0.1'){statusLine.textContent='Откройте через 127.0.0.1';return}
 const cfg={}
 for(const el of form.querySelectorAll('select'))cfg[el.name]=el.selectedOptions[0].text
 cfg.scenario=1+form.elements.scenario.selectedIndex
 cfg.pair=[form.elements.a.selectedIndex,form.elements.b.selectedIndex]
 if(cfg.pair[0]===cfg.pair[1]){statusLine.textContent='Выберите разных бойцов';return}
 views.replaceChildren()
 const r=run={cfg,clients:[],states:new Map(),compared:0,errors:0}
 for(const i of cfg.mode==='local'?[0]:[0,1]){
  const panel=document.createElement('section')
  panel.innerHTML='<iframe title="Бой"></iframe><pre>Загрузка…</pre><canvas width="640" height="120"></canvas><small>Белый · Simulation X　<b>Голубой · Render X</b></small>'
  const frame=panel.firstChild
  const client={i,panel,events:[],samples:[],frames:[],phase:'Загрузка',record(...row){
   if(run!==r)return
   this.events.push(row)
   const [kind,t,n]=row
   if(kind==='stick')this.input=n?t:null
   if(kind==='simulation'){
    const state=JSON.stringify(row.slice(3))
    if(r.states.has(n)){r.compared++;if(state!==r.states.get(n))r.errors++;r.states.delete(n)}
    else r.states.set(n,state)
    this.tick=n;this.x=row[3+this.seat]
   }
   if(kind==='render'){
    const pos=row[2+this.seat]
    if(this.input!=null&&pos!==this.pos&&this.pos!=null){this.latency=t-this.input;this.input=null}
    if(this.time)this.frames.push(t-this.time)
    this.time=t;this.pos=pos
    this.samples.push([t,this.x,pos])
   }
  }}
  r.clients.push(client)
  frame.onload=()=>{
   if(run!==r)return
   const doc=frame.contentDocument
   frame.contentWindow.labClient=client;frame.contentWindow.labConfig=cfg
   const script=doc.createElement('script')
   script.src='pvp-movement-lab/client.js'
   doc.body.append(script)
  }
  frame.src='../index.html';views.append(panel)
 }
}
save.onclick=()=>{
 if(!run)return
 const url=URL.createObjectURL(new Blob([JSON.stringify({config:run.cfg,traces:run.clients.map(c=>c.events)})],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='movement.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
const num=n=>Number.isFinite(n)?n.toFixed(2):'—'
setInterval(()=>{
 if(!run)return
 statusLine.textContent='Сравнено тиков '+run.compared+' · State mismatch '+(run.compared?run.errors:'—')
 for(const c of run.clients){
  const frames=c.frames.slice(-300).sort((a,b)=>a-b)
  const data=c.samples.slice(-180)
  const fps=1000*frames.length/frames.reduce((a,b)=>a+b,0)
  c.panel.querySelector('pre').textContent=c.phase+' · FPS '+num(fps)+' · P99 '+num(frames[Math.ceil(.99*frames.length)-1])+' ms\nRTT ready '+num(c.rtt)+' ms · Tick '+num(c.hz)+' Hz · Backlog '+(c.queue??'—')+'\nInput → motion '+num(c.latency)+' ms · Error '+num(Math.abs(c.pos-c.x))
  const g=c.panel.lastElementChild.previousElementSibling.getContext('2d')
  g.clearRect(0,0,640,120)
  for(const k of [1,2]){
   g.strokeStyle=k===1?'white':'#55ebff';g.beginPath()
   for(const v of data)g.lineTo(640+(v[0]-data.at(-1)[0])*.15,60-v[k]*7)
   g.stroke()
  }
 }
},300)
