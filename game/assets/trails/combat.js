// Allocate Three.js resources before gameplay. UUID generation consumes random
// numbers, so lazy allocation on the first strike could change the AI sequence.
const combatTrails=(()=>{
 const query=new URLSearchParams(location.search);
 const profile=['low','high','ultra'].indexOf(query.get('trailProfile'));
 let enabled=query.get('trails')!=='0';
 let pool=null;
 loaded.then(()=>{
  if(document.querySelector('script[src="lab/engine.js"]'))return;
  if(!renderer3.getContext().getContextAttributes()?.stencil)return;
  pool=createAttackTrails(scene3,renderer3,actors);
  pool.options.profile=profile<0?1:profile;
  pool.reset()
 });
 function reset(){pool?.reset()}
 function draw(){
  if(active&&enabled&&pool)pool.update(last,camera3)
 }
 return {draw,reset,setEnabled(value){enabled=!!value;reset()},get pool(){return pool}}
})();
