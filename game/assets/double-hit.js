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
 enabled: true,
 collecting: false,
 pending: new Map(),
 begin() {
  this.pending.clear()
  this.collecting = this.enabled && !!duel && !duel.mutual && active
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
