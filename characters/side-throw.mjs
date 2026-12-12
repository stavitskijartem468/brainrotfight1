// Axis positions and both standing heights use the same arena units.
export function startSideThrow(attacker, victim, attackerHeight, victimHeight, groundSweep=false) {
  const facing=Math.sign(victim-attacker);
  if (!facing || !(attackerHeight>0 && victimHeight>0)) throw new RangeError('Invalid throw placement');
  let elapsed=0;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const smooth=x=>x*x*(3-2*x);
  return function update(dt) {
    if (!Number.isFinite(dt) || dt<0) throw new RangeError('Invalid frame duration');
    elapsed=Math.min(1.04,elapsed+dt);
    const flight=clamp((elapsed-.14)/.42);
    const cross=smooth(flight), turn=smooth(clamp((elapsed-.24)/.32));
    const done=elapsed>=1.04;
    const strike=smooth(clamp(elapsed/.14))*(1-smooth(clamp((elapsed-.16)/.16)));
    return {
      strike,attackerDip:(groundSweep?-.045:-.24)*attackerHeight*strike,
      victimX:victim+(attacker-victim)*cross,
      attackerX:attacker+(victim-attacker)*smooth(clamp((elapsed-.20)/.34))+facing*.22*victimHeight*strike,
      lift:4*flight*(1-flight)*(.75*attackerHeight+.48*victimHeight),
      attackerYaw:Math.PI*turn,
      attackerClip:'LowTripStrike',attackerTime:Math.min(elapsed,.68),clip:'ThrownOver',time:elapsed,done,
      attackerFacing:done?-facing:facing,victimFacing:done?facing:-facing
    };
  };
}
