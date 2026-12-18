(()=>{
 const fighters=['Капибара','Крокодило','Сахур','Тралалеро','Балерина','Лирили','Триппи','Патапим'];
 for(const key of ['fighter','target']){
  const current=$(key).value;
  $(key).replaceChildren(...fighters.map((t,i)=>new Option(t,i)));$(key).value=current
 }
 $('layout').value='one';
 $('stage').insertAdjacentHTML('beforebegin',`<div class="row">
 <label><input id="enabled" type="checkbox" checked> Дымка</label>
 <select id="arena"><option value="base">Крыша</option><option value="light">Светлая</option><option value="dark">Тёмная</option></select>
 <select id="rate"><option>60</option><option>30</option></select> FPS
 <select id="slow"><option value="1">1×</option><option value=".5">½×</option><option value=".25">¼×</option></select>
 <label><input id="fixed" type="checkbox"> Фикс. камера</label>
 <label><input id="miss" type="checkbox"> Дальняя цель</label>
 <label><input id="left" type="checkbox"> Слева цель</label>
 <select id="debug"><option value="off">Чистый кадр</option><option value="solid">100% · опоры</option><option value="anchors">Опоры</option><option value="history">История</option><option value="wire">Сетка</option></select>
 </div><div style="display:flex;justify-content:space-between;margin:6px;color:#bed1da"><span id="legend">Текущий режим</span><output id="readout"></output></div>`);
 $('stage').insertAdjacentHTML('beforebegin',`<div class="row">
 <button id="sequence">8 атак</button><button id="roster">Весь ростер</button>
 <button id="stopDemo">Стоп</button><button id="interrupt">Прервать удар</button>
 <button id="large">Крупно</button><button id="screen">На весь экран</button>
 <output id="demoLabel">24% · 75% · 180 мс</output></div>`);
 $('screen').onclick=()=>$('view').requestFullscreen();
 $('large').onclick=()=>{
  $('zoom').value=+$('zoom').value===1?1.6:1;
  $('large').textContent=+$('zoom').value===1?'Крупно':'Игровой масштаб';
  redraw()
 };
 const fx=()=>$('game').contentWindow.fx;
 const redraw=()=>api()?.redraw();
 function sync(){
  if(!fx())return;
  fx().options.enabled=$('enabled').checked;
  fx().options.debug=$('debug').value;
  fx().material.wireframe=$('debug').value==='wire';
  redraw()
 }
 $('debug').oninput=$('enabled').oninput=sync;
 $('arena').oninput=redraw;
 function pause(){playing=false;$('play').textContent='▶ Пуск'}
 function rewind(){
  pause();if(!api())return;
  const k=$('attack').selectedIndex;api().reset();$('attack').selectedIndex=Math.max(k,0);redraw()
 }
 $('miss').onchange=$('left').onchange=$('fixed').onchange=$('reset').onclick=rewind;
 $('cast').textContent='↻ Повторить удар';
 $('cast').onclick=()=>{if(!api())return;rewind();api().attack();$('play').click()};
 $('step').onclick=()=>{pause();if(!api())return;if(!api().state().active)api().attack();api().tick(1/+$('rate').value)};
 $('layout').oninput=()=>{$('legend').textContent=$('layout').value==='one'?'Текущий режим':'Слева без следа · справа с дымкой';refresh()};
 let demo=null;
 function stop(){
  demo=null;
  pause();
  $('demoLabel').textContent='24% · 75% · 180 мс'
 }
 async function nextTake(){
  const current=demo;
  if(!current||current.index>=current.end){stop();return}
  current.loading=true;
  const number=current.index++;
  const fighter=Math.floor(number/16);
  const attack=Math.floor(number/2)%8;
  const enabled=number%2===1;
  $('fighter').value=fighter;
  $('target').value=fighter===0?3:0;
  $('enabled').checked=enabled;
  fx().options.enabled=enabled;
  api().reset();
  if(current.loaded!==fighter){
   await refresh();
   if(current!==demo)return;
   current.loaded=fighter;
  }
  $('attack').value=attack;
  $('demoLabel').textContent=fighters[fighter]+' · '+$('attack').selectedOptions[0].text+(enabled?' · 24%':' · Без дымки');
  api().attack();
  current.loading=false;
  current.tail=0;
  playing=true;
  $('play').textContent='Ⅱ Пауза'
 }
 function sequence(first,count){
  if(!api()?.state().ready)return;
  pause();
  $('layout').value='one';
  demo={index:first*16,end:(first+count)*16};
  nextTake()
 }
 $('sequence').onclick=()=>sequence(+$('fighter').value,1);
 $('roster').onclick=()=>sequence(0,8);
 $('stopDemo').onclick=stop;
 $('interrupt').onclick=()=>{api()?.interrupt();redraw()};
 for(const key of ['cast','step','reset','attack','fighter','target','miss','left']){
  $(key).addEventListener($(key).tagName==='BUTTON'?'click':'input',()=>{if(demo)stop()},true)
 }
 const request=new URLSearchParams(location.search).get('demo');
 let initial=request!==null;
 window.advance=t=>{
  if(!api())return;
  if(initial&&api().state().ready){
   initial=false;
   if(request==='all')sequence(0,8);
   else if(/^[1-8]$/.test(request))sequence(Number(request)-1,1);
  }
  if(demo?.loading)return;
  const rate=+$('rate').value;
  if(playing&&t-stamp>=1000/rate/+$('slow').value-.6&&api().state().ready){api().tick(1/rate);stamp=t;
   if(demo&&!api().state().active&&++demo.tail>=rate*.45)nextTake()
  }
  const s=api().state();
  $('readout').textContent=(s.active?Math.round(s.t*1000)+' мс':'Стойка')+' · урон '+s.damage;
 };
 sync()
})();
