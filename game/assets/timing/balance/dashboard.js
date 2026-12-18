const $=q=>document.querySelector(q), fighters=['Капибара','Крокодило','Сахур','Акула','Балерина','Слон','Триппи','Патапим']
const styles=['Агрессия','Защита','Серия','Дистанция','Контратака','С задержкой']
const code=i=>(1+(i>>3))+(i%8<4?'b':'s')+(1+i%4)
const ms=n=>n==null?'—':Math.round(n*1000/30)
const fmt=n=>n==null?'—':+n.toFixed(2)
const pct=(n,d)=>d?fmt(100*n/d)+'%':'—'
const opt=(id,items)=>'<select id="'+id+'">'+items.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select>'
function show(headers,rows,note){
 $('#note').textContent=note
 $('article').innerHTML='<table><thead><tr>'+headers.split('|').map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
const load=async file=>{const r=await fetch(file);if(!r.ok)throw Error(file);return r.json()}
async function start(){
 const [P,C,S,D,L,E,I,F]=await Promise.all(['passports','clashes','cycles','responseGrid','localTiming','escapes','interrupts','movingFoot'].map(n=>load(n+'.json')))
 const rounds=(await (await fetch('rounds.ndjson')).text()).trim().split('\n').flatMap(line=>JSON.parse(line))
 const names=P.map((r,i)=>code(i)+' · '+r.name)
 $('#status').innerHTML='<b>64</b> атаки　 /　 <b>1 792</b> пары атак　 /　 <b>'+rounds.length.toLocaleString('ru')+'</b> из 28 000 раундов'
 function choose(html,fn){
  $('section').innerHTML=html
  $('section').oninput=fn
  fn()
 }
 const tabs={
 'Атаки'(){
 choose(opt('f',['Весь состав',...fighters]),()=>{
 const rows=[]
 P.forEach((r,i)=>{
  if(+$('#f').value&&+$('#f').value!==r.a+1)return
  const foot=i===59?F.find(v=>v.damage):null
  const h=foot?{...r.hit,b:foot.b,hits:[[foot.hit,foot.damage]],free:foot.f,damage:foot.damage,lock:foot.block,release:foot.unlock,fall:null,advance:null}:r.hit,t=h.hits,good=r.tests.filter(z=>z.damage)
  const miss=r.miss?.free??D[i].find(z=>z[4]===0&&z[0]===h.b)?.[5]??E.find(z=>z[0]===i&&z[1]===h.b&&z[5]===0)?.[6]
  rows.push([names[i],fighters[h.b]+(foot?' · навстречу с прыжком':''),t.length?ms(t[0][0]+1):'—',r.events.map(Math.round).join(' / '),fmt(h.damage),good.length?Math.max(...good.map(z=>z.g)):'—',h.advance??'—',
    t.length?ms(Math.max(0,h.free-1-t.at(-1)[0])):'—',ms(miss),ms(h.lock),ms(h.fall),h.release==null?'—':ms(h.release+1-h.free),r.pilot?'Пилот':'—',good.length+'/56',I.filter(z=>z[0]===i&&z[5]).length+'/56'])
 })
 show('Атака|Цель|Первый урон|Маркеры|HP|Зазор ≥|Сближение|После удара|Промах целиком|Блокировка|Сильная реакция|Δ свободы|Double Hit|Стоя|Прервано',rows,
 'Время в мс. Для 8b4 указана движущаяся цель. Прерывания проверены первым обычным ударом и пилотным приёмом семи бойцов с четырьмя сдвигами. Маркеры взяты из конфигурации. Дальность — наибольший успешный зазор в сетке по всем соперникам. Положительная Δ означает более раннее окончание движения атакующего. Ограничение повторного ввода учитывается отдельно.')
 })
 },
 'Локальный бой'(){
 choose(opt('attack',names)+opt('fps',['30 Гц','60 Гц']),()=>{
 const i=+$('#attack').value, fps=+$('#fps').value?60:30
 const rows=L[i].filter(v=>v.fps===fps).flatMap(v=>v.events.map(e=>[fighters[v.j],e.frame,e.ms,e.clip,e.type,typeof e.detail==='number'?fmt(e.detail):e.detail]))
 show('Цель|Кадр|Стенд, мс|Клип, мс|Событие|Значение',rows,'Журнал Combat Timing Lab. Первый ввод на кадре 1. В локальной пробе атакующий занимает второй слот. Событие Active обозначает пересечение авторского маркера, Contact — снижение HP.')
 })
 },
 'Столкновения'(){
 choose(opt('attack',names)+opt('mode',['Обычный бой','Пилот Double Hit'])+opt('gap',['Оба зазора','0,02','0,65']),()=>{
 const i=+$('#attack').value,stats=new Map()
 for(const [a,b,g,t,p,q,x,y,z,trade] of C){
  if(i!==a&&i!==b||+$('#gap').value&&g!==[0,.02,.65][+$('#gap').value])continue
  const rev=i===b,j=rev?a:b
  const [u,v,,,dh]=+$('#mode').value&&trade?trade:[p,q,x,y,z]
  const line=stats.get(j)||[names[j],0,0,0,0,0,0,0]
  line[(rev?v:u)>0?(rev?u:v)>0?3:1:(rev?u:v)>0?2:4]++
  line[5]+=dh;line[6]+=rev?v:u;line[7]+=rev?u:v;stats.set(j,line)
 }
 show('Противник|Только мы|Только соперник|Оба|Никто|Из них Double Hit|Σ нанесли|Σ получили',[...stats.values()].map(l=>l.map(x=>typeof x==='number'?fmt(x):x)),
 'Сдвиги запуска −100, 0, +100 мс. Урон обоих за весь обмен может прийти в разные тики. Double Hit учитывается только по событию движка. Вне восьми пилотных приёмов показан базовый результат.')
 })
 },
 'Связки'(){
 choose(opt('attack',names)+opt('def',['Стоит','Присед','Прыжок','Ответ первым ударом']),()=>{
 const i=+$('#attack').value,r=P[i], rows=[]
 for(const [a,b,k,l,d,starts,hits,end,reply,lock,back,gap] of S){
  if(a*8+k!==i||d!==+$('#def').value)continue
  const first=hits.filter(z=>z[0]<(starts[2]?.[0]??Infinity))
  rows.push([fighters[b]+' · '+names[a*8+l],starts.map(z=>code(8*a+z[1]-4)).join(' → '),fmt(first.reduce((v,z)=>v+z[1],0)),fmt(hits.reduce((v,z)=>v+z[1],0)),ms(starts[2]?.[0]??end),ms(lock),reply==null?'—':ms(reply-hits[0][0]),fmt(back),gap])
 }
 if(rows.length)show('Цель · второй приём|Запуски|HP до 3-го|Σ HP|Первый цикл, мс|Макс. блок|До ответа|Получено|Зазор',rows,'Две попытки цикла без ручного сближения. Защита реагирует после первого урона. «До ответа» означает первую возможность подать команду. Задержанный снаряд учитывается в момент попадания.')
 else show('Продолжение|Запуск, мс|Σ HP|Конец, мс|Зазор',r.chains.map((v,k)=>[names[r.a*8+k],ms(v.second),fmt(v.damage),ms(v.end),v.gap]),'Два действия против '+fighters[r.hit.b]+'. Все восемь продолжений на неподвижной цели. Переключатель защиты применяется к разным спецприёмам.')
 $('#more').innerHTML='<details><summary>Все восемь продолжений на неподвижной цели</summary>'+r.chains.map((v,k)=>names[r.a*8+k]+' · '+fmt(v.damage)+' HP · старт '+ms(v.second)+' мс').join('<br>')+'</details>'
 })
 },
 'Преимущество'(){
 const inputs=['До свободы атакующего','До свободы цели','Подготовка','Ввод','До разрешения команды'].map((s,i)=>'<label>'+s+'<input type="number" min="0" value="'+[300,680,250,100,0][i]+'"></label>').join('')
 choose(inputs,()=>{
 const [a,b,c,d,e]=[...document.querySelectorAll('input')].map(i=>Math.max(0,+i.value))
 const plain=Math.max(a+d,e)+c,buffer=Math.max(a,d,e)+c
 show('Сценарий|Δ, мс|Следующий контакт, мс|Окно ответа, мс|Запас, мс',[['После восстановления',plain],['С буфером',buffer]].map(([s,v])=>[s,b-a,v,Math.max(0,v-b),Math.max(0,b-v)]),'Все интервалы в мс от общего отсчёта. Вариант с буфером предполагает допустимый ввод во время восстановления. Нулевое окно ещё не гарантирует контакт. Учитывайте дистанцию, очередность тика и защиту при подъёме.')
 })
 },
 'Противостояния'(){
 choose(opt('style',['Все стили',...styles])+opt('distance',['Все дистанции','0,1','0,85','2,4']),()=>{
 const groups=rounds.filter(r=>(!+$('#style').value||r[3]===+$('#style').value-1&&r[4]===r[3])&&(!+$('#distance').value||r[5]===[0,.1,.85,2.4][+$('#distance').value]))
 const results=fighters.map((name,i)=>[name,...fighters.map((_,j)=>{
 if(i===j)return '·'
 const games=groups.filter(r=>r[0]===Math.min(i,j)&&r[1]===Math.max(i,j))
 const wins=games.filter(r=>r[11]===((r[0]===i?0:1)^(r[2]%2))).length
 const dec=games.filter(r=>r[11]===0||r[11]===1).length
 return dec?pct(wins,dec)+' · '+wins+'/'+dec:'—'
 })])
 show('Победы строки|'+fighters.join('|'),results,'Автоматические раунды с 100 HP. Доля побед среди решённых. В фильтре стиля оба бота используют одну стратегию. Без результата или ничья — '+groups.filter(r=>r[11]==null||r[11]===2).length+' из '+groups.length+', включая ошибки броска — '+groups.filter(r=>r[12]).length+'. Повторяющиеся политики не дают независимой выборки игроков.')
 })
 },
 'Слоты и стороны'(){
 choose(opt('pair',['Все бойцы',...fighters]),()=>{
 const f=+$('#pair').value-1
 const subset=rounds.filter(r=>f===-1||r[0]===f||r[1]===f)
 const rows=[]
 function add(label,accept){
  const trials=subset.filter(r=>accept(r,f<0||r[r[2]%2]===f?0:1))
  const valid=trials.filter(r=>r[11]===0||r[11]===1)
  const wins=valid.filter(r=>f<0?r[11]===0:r[r[11]^(r[2]%2)]===f)
  rows.push([label,trials.length,wins.length,pct(wins.length,valid.length),trials.filter(r=>r[12]).length,trials.filter(r=>r[11]==null&&!r[12]).length])
 }
 add('Все',()=>true)
 if(f>=0)for(let i=0;i<2;i++)add('Слот '+(i+1),(_,m)=>m===i)
 for(const dir of [1,-1])add(dir===1?'Старт слева':'Старт справа',(r,m)=>r[6]*(m?-1:1)===dir)
 for(const g of [.1,.85,2.4])add('Зазор '+g,r=>r[5]===g)
 styles.forEach((s,i)=>add(s,(r,m)=>r[3+(m^(r[2]%2))]===i))
 show('Условие|Раундов|Побед|Доля решённых боёв с победой|Ошибки|Лимит времени',rows,
 f===-1?'В общей сводке измеряется победа первого слота независимо от бойца. Направление старта и стиль относятся к первому слоту.':'Показаны победы выбранного бойца с учётом перестановки слотов. Дистанция, стиль и направление менялись по расписанию и могут зависеть друг от друга.')
 })
 },
 'Защита и PvP'(){
 choose(opt('def',['Присед','Прыжок'])+opt('lag',['0 мс','23 мс','50 мс','66 мс','172 мс']),()=>{
 const lag=[0,23,50,66,172][+$('#lag').value],delta=Math.ceil(lag*.03)
 const rows=D.map((list,i)=>{
 const items=list.filter(r=>r[1]===+$('#def').value)
 const success=items.filter(r=>r[4]===0)
 const after=success.filter(r=>items.some(v=>v[0]===r[0]&&v[2]===r[2]+delta&&v[4]===0))
 return [names[i],items.length,success.length,after.length,pct(success.length-after.length,success.length),[...new Set(success.map(r=>ms(r[6]-r[2])))].sort((a,b)=>a-b).join(', ')||'—']
 })
 show('Атака|Проб|Уходов без урона|Сохранилось|Потеря|Успешное опережение, мс',rows,'Модель задержки команды на '+delta+' тиков. Проверка уже измеренных позиций ввода с округлением вверх. Показаны успешные времена хотя бы против одного бойца. Сценарий 172 мс моделирует паузу клиента. RTT не измерялся.')
 })
 },
 'Профили'(){
 const rows=fighters.map((f,a)=>{
 const T=P.slice(a*8,a*8+8),probes=T.flatMap(r=>r.tests),success=probes.filter(z=>z.damage)
 const M=C.filter(r=>r[0]>>3===a||r[1]>>3===a)
 const dealt=M.filter(r=>r[r[0]>>3===a?4:5]>0)
 const miss=probes.filter(z=>!z.damage)
 const best=Math.max(...T.flatMap(r=>r.chains.map(c=>c.damage)))
 const far=probes.filter(z=>z.g>=2)
 const replies=T.flatMap(r=>r.defenses.map(d=>d[3]))
 return [f,fmt(probes.reduce((s,z)=>s+z.damage,0)/probes.length),
 pct(dealt.filter(r=>!r[r[0]>>3===a?5:4]).length,M.length),ms(miss.reduce((s,z)=>s+z.free,0)/miss.length),fmt(best),pct(far.filter(r=>r.damage).length,far.length),ms(success.reduce((s,z)=>s+z.lock,0)/success.length),pct(replies.filter(v=>v[1]).length,replies.length),pct(success.length,probes.length)]
 })
 show('Боец|HP / проба · 20|Односторонне · 15|Промах, мс · 15|Макс. 2 атак · 15|Издали · 10|Блок, мс · 10|Ответ цели · 10|Попадания · 5',rows,'Числа в заголовках — предложенные веса. Ответ цели показывает уязвимость к первой обычной контратаке. Частота попаданий на сетке характеризует требовательность к дистанции. Для оценки навыка и времени жеста нужны данные людей. Итоговый балл не вычисляется.')
 }
 }
 for(const [name,view] of Object.entries(tabs)){
 const el=document.createElement('button');el.textContent=name;el.onclick=()=>{
 document.querySelectorAll('nav button').forEach(e=>e.classList.toggle('active',e===el))
 $('#more').replaceChildren();view()
 };$('nav').append(el)
 }
 $('nav button').click()
}
start().catch(e=>{$('#status').textContent='Ошибка загрузки. Откройте через HTTP. '+e;console.error(e)})
