// Positional impulse is measured in standing fighter heights.
export const reactions = {
  weak:   {clip:'HitWeak',   impact:.05, hold:0,   recovery:.13, distance:0,   angles:[4,5,3]},
  medium: {clip:'HitMedium', impact:.06, hold:.10, recovery:.16, distance:.38, angles:[10,12,7]},
  strong: {clip:'HitStrong', impact:.08, hold:.20, recovery:.22, distance:.84, angles:[19,23,14]}
};

export const hitSpark = {
  texture: new URL('./hit-spark.png', import.meta.url),
  duration: .10,
  // Local GLB coordinates, relative to the neutral fighter origin.
  anchors: {'brr-brr-patapim':[.06,.62,.045], 'fish-bear':[.194,.35,-.065], 'cactus-elephant':[0,.34,0], ballerina:[0,.66,.06], 'sneaker-shark':[0,.32,.17], crocodile:[0,.145,.22], 'coconut-capybara':[0,.47,.29]},
  diameter: {weak:1, medium:2, strong:4},
  overlay: true
};

export function startHitReaction(strength, facing, height, fighter) {
  const sideFall=strength==='strong' && ['coconut-capybara', 'fish-bear', 'sneaker-shark', 'crocodile', 'ballerina', 'batter', 'cactus-elephant', 'brr-brr-patapim'].includes(fighter);
  const twoPhaseFall=sideFall && ['ballerina', 'batter', 'cactus-elephant', 'brr-brr-patapim'].includes(fighter);
  const spec=sideFall
    ? {...reactions.strong, hold:0, recovery:twoPhaseFall?.82:.60, distance:fighter==='coconut-capybara'?0:.18}
    : reactions[strength];
  if (!spec || ![1,-1].includes(facing) || !(height>0)) throw new RangeError('Invalid hit reaction');
  let elapsed=0;
  const release=spec.impact+spec.hold;
  const end=release+spec.recovery;
  const pushDuration=twoPhaseFall ? .20 : sideFall && spec.distance>0 ? .26 : spec.impact;
  const push=t=>1-(1-Math.min(t/pushDuration,1))**2;
  return function update(dt, input, move) {
    if (!Number.isFinite(dt) || dt<0) throw new RangeError('Invalid frame duration');
    const before=elapsed;
    elapsed=Math.min(end,elapsed+dt);
    const frozen=Math.max(0,Math.min(elapsed,release)-Math.max(before,spec.impact));
    const movementUnlock=sideFall?end:release;
    const movementDt=strength==='weak'?dt:Math.max(0,before+dt-Math.max(before,movementUnlock));
    if (movementDt>0) move?.(input,movementDt);
    return {clip:spec.clip,time:elapsed,dx:-facing*height*spec.distance*(push(elapsed)-push(before)),
      sparkScale:elapsed<hitSpark.duration?hitSpark.diameter[strength]:0, baseAnimationDt:dt-frozen, frozen:elapsed>=spec.impact && elapsed<release,done:elapsed>=end};
  };
}
