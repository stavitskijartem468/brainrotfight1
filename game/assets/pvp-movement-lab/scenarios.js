const profiles={LAN:[0,0],Excellent:[30,5],Good:[60,10],Real:[100,20],Weak:[150,40],Stress:[200,80]}
const cases=['Вперёд','Назад','Развороты','Касания','Стоп','Сближение','Отход','В упор','Граница','Прыжок','Присед','Удар','Спецприём','Урон','Нокдаун','Захват','Recovery','Задержка разворота','Задержка стопа','5 минут']
function command(m,t,seat,attack){
 const side=seat?-1:1
 let axis=1,down=false,up=false,key=-1
 if(m===20){
  axis=Math.floor(t/1500)%2?-1:1
  // A movement soak must not end early with a KO.
  up=t%9000<70
  down=t%9000>=4400&&t%9000<4700
 }else if(m>=14&&m<=17){
  if(seat&&t>=1300&&t<1340)key=m===14?0:m===16?attack:3
 }else if(m===9)axis=side
 else if(seat&&![6,7].includes(m))axis=0
 else if(m===2||m===7)axis=-1
 else if(m===3)axis=Math.floor(t/180)%2?-1:1
 else if(m===4)axis=t%400<80?1:0
 else if(m===5||m===19)axis=t<600?1:0
 else if(m===18)axis=t<600?1:-1
 else if(m>=10&&m<=13&&t>=600){
  axis=0;up=m===10&&t<760;down=m===11&&t<1600
  if(t<640&&m>=12)key=m===12?attack%4:4+attack%4
 }
 return [axis*side,down,up,key]
}
// Ordered delivery. A retransmission holds later messages behind the delayed one.
function link(profile,loss,pause,seed){
 const [rtt,jitter]=profiles[profile]
 let tail=0,stalled=false
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 return (now,elapsed)=>{
  let due=now+Math.max(0,rtt/2+jitter*(2*random()-1))
  if(random()*100<loss)due+=Math.max(100,rtt)
  if(!stalled&&elapsed>=560){stalled=true;due+=pause}
  return tail=Math.max(tail,due)
 }
}
