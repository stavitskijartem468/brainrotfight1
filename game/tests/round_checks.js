()=>{
 const current={...roundRules},results=[]
 for(const fps of [30,60])for(const changed of [false,true]){
  Object.assign(roundRules,changed?current:{capyDamage:1,capyTime:1,sharkFall:false,firstTurn:0})
  for(const [i,k] of [[0,5],[0,6],[3,5],[3,7],[4,7]]){
   for(const side of [-1,1])for(const variant of ['near','far','wall','repeat','chain']){
    if(variant==='chain'&&k!==6)continue
    const cfg={fps,i,k,side,j:i===4?2:6,gap:variant==='far'?3.4:variant==='chain'?2:.03,probe:true,wall:variant==='wall'}
    if(variant==='repeat')cfg.chain=k
    if(variant==='chain')cfg.chain=5
    const events=timing.run(cfg,4).filter(e=>['Contact','Attacker Free','Defender Free','Knockdown','Input Lock','Flight','Target Lock','Combo Reset'].includes(e.type))
    results.push({fps,changed,i,k,side,variant,events})
   }
  }
  for(const [i,k] of [[4,7],[3,7]]){
   for(const j of [0,1,2,3,4,5,6,7]){
    if(i===j&&i===3)continue
    for(const side of [1,-1]){
     const opts={i,j,k,fps,side,gap:0,interval:1,probe:true}
     const events=timing.run(opts)
     const hits=events.filter(e=>e.type==='Contact')
     if(hits.length){
      const scan=i===4&&hits.length>=2?timing.scan(opts):null
      results.push({...opts,changed,variant:'contact',events,window:scan})
     }
    }
   }
  }
  for(const [i,k,j,gap] of [[0,6,6,0],[0,6,6,2],[4,7,2,.03],[4,7,6,.03],[4,7,0,.03]]){
   results.push({fps,changed,i,k,j,gap,scan:timing.scan({fps,i,k,j,gap,interval:1})})
  }
 }
 Object.assign(roundRules,current)
 function check(ok,label){if(!ok)throw Error(label)}
 // Verify real pose contacts before probing individual reaction boundaries.
 for(const fps of [30,60])for(const side of [-1,1]){
  const at=results.filter(r=>r.fps===fps&&r.side===side)
  for(const changed of [false,true]){
   const turns=at.find(r=>r.i===4&&r.j===0&&r.changed===changed)
   check(turns?.events.filter(e=>e.type==='Contact').length===5,'five posed kicks')
   check(turns.events.filter(e=>e.type==='Input Lock').length===Number(changed),'first beat lock')
   check(turns.window.map.includes('o')===!changed,'first jump window')
  }
  const salto=at.find(r=>r.i===3&&r.j===0&&r.changed)
  const hits=salto.events.filter(e=>e.type==='Contact')
  const falls=salto.events.filter(e=>e.type==='Knockdown')
  check(hits.length===2&&falls.length===1&&hits[1].frame===falls[0].frame,'flip timing')
  const chain=at.find(r=>r.variant==='chain'&&r.changed).events
  const damage=chain.filter(e=>e.type==='Contact')
  check(damage.length===2&&Math.abs(damage[0].detail+damage[1].detail-15.2)<1e-8,'chain damage')
  check(damage[1].frame<chain.find(e=>e.type==='Defender Free').frame,'chain gap')
 }
 startDuel(3,6)
 const flip={t:.2}
 registerImpact(flip,3,4,'weak',true,0)
 check(hp===96&&hitStates[6].strength==='weak','first flip')
 registerImpact(flip,3,4,'weak',true,1)
 check(hp===92&&hitStates[6].strength==='strong'&&hitStates[6].releaseIn===.68,'final flip')
 startDuel(3,6)
 registerImpact({t:.33},1,12,'medium')
 check(hp===92&&hitStates[6].strength==='strong','tail')
 startDuel(0,6)
 registerImpact({t:.48},2,14,'strong')
 check(hp===95.2&&Math.abs(hitStates[6].releaseIn-.612)<1e-8,'comet')
 startDuel(0,6)
 const roll={skill:true,k:1,t:.25,dir:1,origin:x}
 startPairedThrow(roll)
 registerImpact(roll,1,12,null)
 check(hp===89.6,'roll')
 tickPairedThrow(roll,.56)
 const landed=enemy
 tickPairedThrow(roll,.375)
 check(hitStates[6]?.strength==='throw'&&enemy===landed,'roll released early')
 tickPairedThrow(roll,.001)
 check(!hitStates[6]&&enemy===landed,'roll release')
 enemy+=.05
 const moved=enemy
 check(!tickPairedThrow(roll,.05)&&enemy===moved,'released body dragged')
 check(tickPairedThrow(roll,.055)&&enemy===moved,'roll animation incomplete')
 startDuel(6,4)
 asOpponent(()=>fiveTurnImpact(3,true))
 check(!hitStates[6]?.locked,'late first hit')
 startDuel(6,4)
 for(let beat=0;beat<5;beat++){
  path='1'
  asOpponent(()=>fiveTurnImpact(3,beat>0))
  check(!path&&!!hitStates[6]?.locked===(beat===0),'turn '+beat)
  if(!beat){
   tickReactions(.119);check(playerLocked,'premature unlock')
   tickReactions(.001);check(!playerLocked,'late unlock')
  }
 }
 check(duel.health[6]===85,'five kick damage')
 return results
}
