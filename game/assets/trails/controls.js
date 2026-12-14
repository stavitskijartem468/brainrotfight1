(()=>{
 const fighters=['Капибара','Крокодило','Сахур','Тралалеро','Балерина','Лирили','Триппи','Патапим'];
 for(const key of ['fighter','target']){
  const current=$(key).value;
  $(key).replaceChildren(...fighters.map((t,i)=>new Option(t,i)));$(key).value=current
 }
 $('layout').value='pair';
 $('stage').insertAdjacentHTML('beforebegin',`<div class="row">
 <label><input id="enabled" type="checkbox" checked> Дымка</label>
 <select id="arena"><option value="base">Крыша</option><option value="light">Светлая</option><option value="dark">Тёмная</option></select>
 <select id="rate"><option>60</option><option>30</option></select> FPS
 <select id="slow"><option value="1">1×</option><option value=".5">½×</option><option value=".25">¼×</option></select>
 <label><input id="fixed" type="checkbox"> Фикс. камера</label>
 <label><input id="miss" type="checkbox"> Дальняя цель</label>
 <label><input id="left" type="checkbox"> Слева цель</label>
 <select id="debug"><option value="off">Чистый кадр</option><option value="anchors">Опоры</option><option value="history">История</option><option value="wire">Сетка</option></select>
 </div><div style="display:flex;justify-content:space-between;margin:6px;color:#bed1da"><span id="legend">Исходная поза → дымка</span><output id="readout"></output></div>`);
 $('stage').nextElementSibling.insertAdjacentHTML('afterend','<details open><summary>Параметры дымки · только для просмотра</summary><div id="sliders" class="row"></div></details>');
 const values={};
 const fx=()=>$('game').contentWindow.fx;
 const redraw=()=>api()?.redraw();
 for(const [key,title,min,max,step,v] of [
  ['opacity','Плотность',0,16,1,16],['life','Время, мс',50,230,5,130],['width','Ширина',10,75,1,35],
  ['softness','Мягкость',.35,2,.05,1],['speed','Порог ×',.25,3,.05,1],['fade','Спад ×',.6,2,.05,1],
  ['count','Точки',0,16,1,0],['noise','Фактура',0,1,.05,1]
 ]){
  values[key]=v;
  $('sliders').insertAdjacentHTML('beforeend',`<label>${title} <input id="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${v}"><output id="v${key}"></output></label>`)
 }
 $('sliders').insertAdjacentHTML('beforeend','<label>Цвет <input type="color" id="ink" value="#e4e6e5"></label><button id="defaults">Вернуть стандарт</button>');
 function sync(){
  const o=fx()?.options;
  for(const key in values){
   const n=+$(key).value,percent=key==='opacity'||key==='width';
   $('v'+key).textContent=key==='count'?(n?Math.max(3,n):'авто'):n+(percent?'%':'');
   if(o)o[key]=percent?n/100:key==='count'&&n?Math.max(3,n):n
  }
  if(!o)return;
  o.enabled=$('enabled').checked;o.color=$('ink').value;o.debug=$('debug').value;
  fx().material.wireframe=o.debug==='wire';redraw()
 }
 $('defaults').onclick=()=>{for(const k in values)$(k).value=values[k];$('ink').value='#e4e6e5';$('enabled').checked=true;$('debug').value='off';sync()};
 $('sliders').oninput=$('debug').oninput=$('enabled').oninput=sync;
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
 window.advance=t=>{
  if(!api())return;
  const rate=+$('rate').value;
  if(playing&&t-stamp>=1000/rate/+$('slow').value-.6&&api().state().ready){api().tick(1/rate);stamp=t}
  const s=api().state();
  $('readout').textContent=(s.active?Math.round(s.t*1000)+' мс':'Стойка')+' · урон '+s.damage;
 };
 sync()
})();
