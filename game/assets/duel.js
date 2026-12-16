// The duel runs both fighters every tick. The existing move controllers use
// attacker-relative coordinates, so run each with its own action and effects.
let duel=null;
function pickOpponent(human,previous){
 const pool=names.map((_,i)=>i).filter(i=>i!==human&&i!==previous);
 return pool[Math.floor(Math.random()*pool.length)];
}
function startDuel(human,cpu=pickOpponent(human)){
 duel={human,cpu,health:names.map(()=>100),interrupted:[],attack:null,shots:[],sparks:[],
  motion:createVerticalMovement(),intent:0,attackDelay:.12,think:0,threat:null,dodge:null};
 start(human);contactSpacing=bodySpacing(human,cpu);
}
function asOpponent(run){
 const d=duel;
 const saved={id,action,move,missiles,bursts,vertical,jumpRequested,jumpDirection,crossLift};
 vertical=d.motion;jumpRequested=false;jumpDirection=0;crossLift=0;
 id=d.cpu;[x,enemy]=[enemy,x];[verticalPose,victimPose]=[victimPose,verticalPose];
 action=d.attack;hp=d.health[d.human];move=d.intent;missiles=d.shots;bursts=d.sparks;
 try{return run();}finally{
  d.attack=action;d.shots=missiles;d.sparks=bursts;
  d.motion=vertical;
  if(d.cancelJump){
   vertical=createVerticalMovement();jumpRequested=false;jumpDirection=crossLift=0;
   d.cancelJump=false;
  }else{
   vertical=saved.vertical;jumpRequested=saved.jumpRequested;
   jumpDirection=saved.jumpDirection;crossLift=saved.crossLift;
  }
  [x,enemy]=[enemy,x];[verticalPose,victimPose]=[victimPose,verticalPose];
  id=saved.id;action=saved.action;hp=d.health[d.cpu];move=saved.move;
  missiles=saved.missiles;bursts=saved.bursts;
 }
}
const duelDefense=[
 ['jump','jump','back','down'],['jump','down','jump','jump'],
 ['down','back','jump','jump'],['jump','down','jump','back'],['down','down','down','jump'],['down','jump','back','jump'],['down','down','back','back'],['jump','down','down','jump']
];
// Effective horizontal reach beyond body contact, in arena units.
const duelReach=[[.5,2.8,2.6,6],[.7,.8,5,6],[5,.85,2,1.1],[.65,.65,2.6,.8],[1.4,.55,2.5,.5],[3,1.4,1.3,4],[2,.9,1,1.2],[1,1.6,1.8,2]];
function pickAttack(gap,targetPose){
 const options=basics[id].map((basic,k)=>({k,skill:false,reach:basic.reach??.18,
  score:3/(basic.duration||.25)}));
 duelReach[id].forEach((reach,k)=>{
  let score=skillHits[id][k].hp*(k===3&&id===1?4:1)+4;
  if(targetPose.clip==='GroundPress'&&duelDefense[id][k]==='down')score*=.12;
  if(targetPose.airborne&&duelDefense[id][k]==='jump')score*=.35;
  options.push({k,skill:true,reach,score});
 });
 let best=null,highest=0;
 for(const option of options){
  if(gap>option.reach)continue;
  const score=option.score*(.25+Math.random());
  if(score>highest){highest=score;best=option;}
 }
 return best;
}
function tickDuel(dt){
 const d=duel,humanAttack=action,threat=action??missiles[0];
 if(d.interrupted[id]){
  action=null;progress(path);jumpRequested=false;
  d.interrupted[id]=false;
 }
 asOpponent(()=>{
  const side=Math.sign(enemy-x)||1;
  if(d.interrupted[id]){action=null;vertical=createVerticalMovement();d.interrupted[id]=false;}
  d.attackDelay-=dt;d.think-=dt;
  if(action){
   if(tickMove(action,attackDelta(dt))){action=null;d.attackDelay=.06+Math.random()*.14;}
   return;
  }
  if(hitStates[id]?.locked||falls[id]||['throw','strong'].includes(hitStates[id]?.strength)||verticalPose.clip==='ThrownOver')return;
  if(threat!==d.threat){
   d.threat=threat;d.dodge=null;
   if(threat&&Math.random()<.65)d.dodge=humanAttack?.skill?duelDefense[d.human][humanAttack.k]:humanAttack?'back':'down';
  }
  const gap=closeGap(),evade=!!threat&&gap<2.4&&d.dodge;
  d.intent=evade==='back'?-side:gap>.08?side:0;
  const jump=evade==='jump'&&!verticalPose.airborne;
  verticalPose=vertical(dt,{up:jump,down:evade==='down',horizontal:0},
   {x,opponentX:enemy,gap,height:fighterHeight[id],opponentHeight:fighterHeight[d.human]});
  if(jump)d.dodge=null;
  if(verticalPose.done)verticalPose={};
  dt=hitStates[id]?.freeStep??dt;
  if(!verticalPose.airborne&&verticalPose.clip!=='GroundPress')x=limitGround(x+d.intent*3*dt,side);
  if(d.think>0||d.attackDelay>0||verticalPose.airborne||evade)return;
  d.think=.07+Math.random()*.08;
  const command=pickAttack(gap,victimPose);
  if(command){
   action={skill:command.skill,k:command.k,t:0,dir:side,origin:x,hit:false};
   verticalPose={};vertical=createVerticalMovement();initializeMove(action);d.intent=0;
  }
 });
}

