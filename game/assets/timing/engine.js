// Runs only in the timing iframe. Keep both duel controllers and the posed
// contact pass, replacing CPU decisions with a reproducible attack sequence.
window.timingReady=loaded.then(async()=>{
 // Same-fighter probes use a second copy of the GLB and an independent mixer.
 // Both use the same facing convention. Reserve the unused 0/4 slot in this iframe.
 const originals=actors.slice(),heights=fighterHeight.slice(),soles=jumpSoles24.slice();
 const twins={};
 await Promise.all([0,4].map(async i=>{
  const file=await loader.loadAsync('models/'+(i?'ballerina':'capy')+'.glb');
  const root=new THREE.Group(),pose=new THREE.Group();
  scene3.add(root);root.visible=false;root.add(pose);pose.add(file.scene);
  root.scale.copy(actors[i].root.scale);
  twins[i]={root,pose,clips:file.animations,mixer:new THREE.AnimationMixer(file.scene),
   jaws:[],parts:[],capyFlow:{},ballet:{}};
 }));
 function pair(i,j){
  for(const k of [0,4]){
   twins[k].root.visible=false;
   actors[k]=originals[k];fighterHeight[k]=heights[k];jumpSoles24[k]=soles[k];
  }
  if(i===j){
   if(!twins[i])throw Error('Для этой атаки выберите другого защитника');
   j=4-i;actors[j].root.visible=false;actors[j]=twins[i];
   fighterHeight[j]=heights[i];jumpSoles24[j]=soles[i];
  }
  startDuel(j,i);contactSpacing=bodySpacing(i,cfg.j);
 }
 window.requestAnimationFrame=()=>0;
 const draw=drawWithRecovery,render=renderer3.render,roof=drawRooftop;
 let cfg,n,cast,events,previous,armed,origin,free,step,hitIndex,defending;
 const seconds=()=>n/cfg.fps;
 function event(type,detail=''){
  events.push({type,detail,frame:n,ms:Math.round(seconds()*1000),clip:Math.round((cast?.t||0)*1000)});
 }
 function attack(k){
  launch({skill:k>=4,k:k%4});cast=action;
  event('Startup',k);
 }
 tickDuel=dt=>asOpponent(()=>{
  if(!action&&n===cfg.lead)attack(cfg.k);
  if(!action)return;
  const old=action.t,move=action;
  const phases=move.skill?balanceMoves[id*4+move.k].events:[basics[id][move.k].hit*1000];
  if(tickMove(action,attackDelta(dt))){
   action=null;event('Attacker Free');
   if(cfg.chain!=null&&!cfg.chained){cfg.chained=true;attack(cfg.chain)}
  }
  for(const time of phases){
   if(old*1000<time&&move.t*1000>=time){
    event('Active',time);
    if(time===phases.at(-1))event('Recovery');
   }
  }
  if(cfg.i===0&&cfg.k===6&&old<.25&&cast.t>=.25-1e-8&&origin==null){
   origin=n;event('Flight');
  }
  if(cast.cometTarget!==undefined&&!cast.logged){
   cast.logged=true;event('Target Lock',cast.cometTarget.toFixed(3));
  }
 });
 function reset(options,fast=false){
  cfg={fps:60,side:1,gap:.03,lead:1,offset:Infinity,interval:1,...options};
  rebalance=cfg.mode!=='Original';preparationScale=cfg.scale??.7;
  drawWithRecovery=fast?()=>{}:draw;renderer3.render=fast?()=>{}:render;drawRooftop=fast?()=>{}:roof;
  n=-1;events=[];cast=null;previous=100;origin=null;armed=false;free=true;hitIndex=0;
  pair(cfg.i,cfg.j);
  x=cfg.side*(contactSpacing+cfg.gap)/2;enemy=-x;
  if(cfg.wall){enemy+=cfg.side*7.95-x;x=cfg.side*7.95}
  last=1000;step=1000/cfg.fps;defending=false;
  advance();path='0';deadline=Infinity;
 }
 function advance(){
  n++;
  if(!armed&&n===(cfg.input??(origin==null?Infinity:origin+cfg.offset+1))){
   armed=true;const d=cfg.defense;
   if(d==='down')zone=Zone.down;
   else if(d==='walk'||d==='approach')move=cfg.side*(d==='walk'?1:-1);
   else if(d&&d!=='idle'&&!playerLocked&&!falls[id]){
    jumpRequested=true;jumpDirection=cfg.side*(d==='back'?1:d==='forward'?-1:0);
   }
   event('Input',d);
  }
  const hadCombo=!!path,prior=hitStates[id];
  const prep=verticalPose.clip==='HalfJump'||jumpRequested;
  frame(last+step);
  const state=hitStates[id],health=duel.health[id];
  if(health<previous){
   event('Contact',previous-health);hitIndex++;
   if(hadCombo&&!path)event('Combo Reset');
   if(prep&&(verticalPose.clip!=='HalfJump'||falls[id]))event('Jump Cancel');
   if(state&&state!==prior)event(state.strength==='strong'?'Knockdown':'Hitstun',state.strength);
   if(playerLocked&&state!==prior)event('Input Lock');
   if(cfg.i===4&&hitIndex===cfg.interval&&cfg.k===7)origin=n;
   if(cfg.i===4&&cfg.k===4)defending=true;
   previous=health;
  }
  const open=!playerLocked&&!falls[id]&&!action;
  if(open&&(!free||health<100&&events.at(-1)?.frame===n&&events.at(-1)?.type==='Hitstun')){
   event('Defender Free');
   if(defending&&hitIndex===cfg.interval)origin=n;
   defending=false;
  }
  free=open;
  if(!playerLocked&&!path&&cfg.probe){path='0';deadline=Infinity}
  return events;
 }
 function run(options,until=2.7){
  reset(options,true);
  while(seconds()<until)advance();
  return events;
 }
 function scan(options){
  const comet=options.i===0,jet=options.k===4;
  const defense=comet?'back':jet?'down':'jump',fps=options.fps;
  const opts={...options,defense,probe:true,lead:comet?Math.ceil(.6*fps):1};
  const base=run(opts),hits=base.filter(e=>e.type==='Contact');
  const index=comet?0:opts.interval;
  const end=hits[index]?.frame;
  const ref=comet?base.find(e=>e.type==='Flight'):jet?base.filter(e=>e.type==='Defender Free')[index-1]:hits[index-1];
  if(!ref||!end)return {error:'No baseline contact',hits};
  let map='';
  for(let f=comet?-Math.round(.6*fps):0;f<=(comet?Math.round(.5*fps):end-ref.frame);f++){
   const input=ref.frame+1+f;
   const log=run({...opts,input},(comet?end+Math.ceil(.3*fps):end+.1)/fps);
   const contacts=log.filter(e=>e.type==='Contact');
   map+=contacts[index]?'X':contacts.length===index?'o':'?';
  }
  return {map,first:comet?-Math.round(.6*fps):0,ref:ref.frame,end};
 }
 function snapshot(){
  const target=cast?.cometTarget;
  const impact=rebalance&&target!==undefined&&cast.t<=.49?
   [-1.6,cometReach(verticalPose.heightFraction||0)].map(d=>{
    const v=new THREE.Vector3(target+d*cast.dir,0,0).project(camera3);
    return [(v.x+1)*50,(1-v.y)*50];
   }):null;
  return {n,impact,hp:duel.health[id],x,enemy,path,stick:right.dataset.zone,locked:playerLocked,free,events,
   ms:Math.round(seconds()*1000),clip:Math.round((cast?.t||0)*1000),
   boxes:[id,duel.cpu].map(i=>{
    const box=posedBodyBounds(actors[i]);
    return [box.min,box.max].map(v=>{
     v.project(camera3);
     return [(1+v.x)*50,(1-v.y)*50];
    });
   })};
 }
 window.timing={names,skills,normal,reset,advance,run,scan,snapshot};
 return true;
});
