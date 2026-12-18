// Allocate Three.js resources before gameplay. UUID generation consumes random
// numbers, so lazy allocation on the first strike could change the AI sequence.
const combatTrails=(()=>{
 const query=new URLSearchParams(location.search);
 const profile=['low','high','ultra'].indexOf(query.get('trailProfile'));
 let enabled=query.get('trails')!=='0';
 let pool=null;
 function reset(){
  if(active&&!pool&&!document.querySelector('script[src="lab/engine.js"]')&&
     renderer3.getContext().getContextAttributes()?.stencil){
   pool=createAttackTrails(scene3,renderer3,actors);
   pool.options.profile=profile<0?1:profile;
  }
  pool?.reset();
 }
 function draw(){
  if(active&&enabled){
   if(!pool)reset();
   pool?.update(last,camera3);
  }
 }
 return {draw,reset,setEnabled(value){enabled=!!value;reset()},get pool(){return pool}}
})();
