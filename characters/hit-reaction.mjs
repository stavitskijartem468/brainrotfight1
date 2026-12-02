// Positional impulse is measured in standing fighter heights.
export const reactions = {
  weak:   {clip:'HitWeak',   impact:.05, hold:0,   recovery:.13, distance:0,   angles:[4,5,3]},
  medium: {clip:'HitMedium', impact:.06, hold:.10, recovery:.16, distance:.38, angles:[10,12,7]},
  strong: {clip:'HitStrong', impact:.08, hold:.20, recovery:.22, distance:.84, angles:[19,23,14]}
};

export function startHitReaction(strength, facing, height) {
  const spec=reactions[strength];
  if (!spec || ![1,-1].includes(facing) || !(height>0)) throw new RangeError('Invalid hit reaction');
  let elapsed=0;
  const release=spec.impact+spec.hold;
  const end=release+spec.recovery;
  const push=t=>1-(1-Math.min(t/spec.impact,1))**2;
  return function update(dt, input, move) {
    if (!Number.isFinite(dt) || dt<0) throw new RangeError('Invalid frame duration');
    const before=elapsed;
    elapsed=Math.min(end,elapsed+dt);
    const frozen=Math.max(0,Math.min(elapsed,release)-Math.max(before,spec.impact));
    const movementDt=strength==='weak'?dt:Math.max(0,before+dt-Math.max(before,release));
    if (movementDt>0) move?.(input,movementDt);
    return {clip:spec.clip,time:elapsed,dx:-facing*height*spec.distance*(push(elapsed)-push(before)),
      baseAnimationDt:dt-frozen, frozen:elapsed>=spec.impact && elapsed<release,done:elapsed>=end};
  };
}
