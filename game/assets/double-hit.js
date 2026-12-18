// Slots match balanceMoves. Only real controller contacts can enter this queue.
const doubleHitRules = [
 ['physical','grab','physical','projectile'],
 ['physical','physical','projectile','projectile'],
 ['projectile','physical','grab','series'],
 ['physical','physical','series','series'],
 ['series','physical','projectile','series'],
 ['projectile','grab','physical','physical'],
 ['projectile','series','series','series'],
 ['series','physical','physical','physical']
].map((row, fighter) => row.map((type, slot) => ({
 type, enabled: slot === [0,0,1,0,1,2,1,1][fighter],
 windowMs: 0, reaction: 'mutualKnockdown'
})))

const combatHits = {
 // Both peers must opt into the same experimental simulation.
 enabled: new URLSearchParams(location.search).get('doubleHit')==='pilot',
 symmetric: true,
 collecting: false,
 pending: new Map(),
 begin() {
  this.pending.clear()
  this.collecting = this.enabled && !!duel && !duel.mutual && active
 },
 paired(){
  return this.enabled && duel && this.eligible(id,action) && this.eligible(duel.cpu,duel.attack)
 },
 eligible(fighter, move) {
  return move?.skill && doubleHitRules[fighter][move.k].enabled && !move.pairedThrow
 },
 capture(slot, contactId, amount, apply) {
  if (!this.collecting || action?.k !== slot || !this.eligible(id,action)) return false
  const other = id === duel.human ? duel.attack : duel.humanMove
  if (!this.eligible(opponentId(),other) || action.guarded || wakeTime[opponentId()]>0) return false
  if (!this.pending.has(id)) this.pending.set(id,{fighter:id,slot,contactId,amount,apply})
  return true
 },
 resolve() {
  this.collecting = false
  if (!this.pending.size) return
  const a = this.pending.get(duel.human), b = this.pending.get(duel.cpu)
  this.pending.clear()
  if (a && b && duel.roundWinner == null) return mutualImpact(a,b)
  if (a) a.apply()
  if (b) asOpponent(b.apply)
 }
}

function mutualFall(fighter) {
 const state = hitStates[fighter]
 const original = state.update
 const clip = [2,4,5,7].includes(fighter) ? .90 : .68
 let elapsed = 0
 state.experimentalFall = state.locked = true
 state.releaseIn = .68
 state.update = dt => {
  elapsed = Math.min(.68,elapsed+dt)
  const pose = original(dt*clip/.68)
  pose.time = clip*.5*(Math.min(1,elapsed/.32)+Math.max(0,(elapsed-.42)/.26))
  state.releaseIn = .68-elapsed
  state.locked = state.releaseIn>1e-8
  pose.done = !state.locked
  return pose
 }
}

function mutualImpact(a,b) {
 const d = duel
 const after = (hp,hit) => Math.max(0,Math.round((hp-contactPower(hit.fighter,hit.amount))*10)/10)
 const leftHP = after(d.health[d.human],b)
 const rightHP = after(d.health[d.cpu],a)
 d.health[d.human] = leftHP
 hp = d.health[d.cpu] = rightHP
 d.mutual = true
 d.lastTrade = [a.contactId,b.contactId]
 if(a.fighter===7||b.fighter===7){
  const sparksForWhip=a.fighter===7?bursts:d.sparks
  sparksForWhip.push({x:(x+enemy)/2,y:arenaGridHeight*.58,age:0,spark:true})
 }
 if (!leftHP || !rightHP) d.roundWinner = leftHP ? 0 : rightHP ? 1 : 2
 window.arenaAudio?.hit(a.slot,'strong',!rightHP)
 asOpponent(()=>window.arenaAudio?.hit(b.slot,'strong',!leftHP))
 action = d.attack = queued = pendingTap = null
 if(online) move = 0
 d.intent = 0
 vertical = createVerticalMovement()
 d.motion = createVerticalMovement()
 jumpRequested = upHeld = false
 jumpDirection = crossLift = 0
 verticalPose = {}
 victimPose = {}
 path = ''
 progress('')
 inputStatus.textContent = ''
 readyAt = deadline = 0
 playerLocked = locked = true
 if(online){
  for(const control of online.controls){
   control.queue=null
   control.dir=control.lift=0
  }
  if(online.walk)online.walk.allowed=false
 }
 for(const fighter of [d.human,d.cpu]){
  beginReaction(fighter,'strong')
  mutualFall(fighter)
 }
 cameraRig.reset()
 cameraRig.shake(.01)
 bars()
}
