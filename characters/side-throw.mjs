// Axis positions and both standing heights use the same arena units.
export function startSideThrow(attacker, victim, attackerHeight, victimHeight) {
  const facing=Math.sign(victim-attacker);
  if (!facing || !(attackerHeight>0 && victimHeight>0)) throw new RangeError('Invalid throw placement');
  let elapsed=0;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const smooth=x=>x*x*(3-2*x);
  return function update(dt) {
    if (!Number.isFinite(dt) || dt<0) throw new RangeError('Invalid frame duration');
    elapsed=Math.min(.68,elapsed+dt);
    const flight=clamp((elapsed-.04)/.48);
    const cross=smooth(flight), turn=smooth(clamp((elapsed-.18)/.37));
    const done=elapsed>=.68;
    return {
      victimX:victim+(attacker-victim)*cross,
      attackerX:attacker+(victim-attacker)*smooth(clamp((elapsed-.10)/.37)),
      lift:4*flight*(1-flight)*(attackerHeight+.38*victimHeight),
      attackerYaw:Math.PI*turn,
      clip:'ThrownOver',time:elapsed,done,
      attackerFacing:done?-facing:facing,victimFacing:done?facing:-facing
    };
  };
}
