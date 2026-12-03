const stride = 1.150996;
function ease(v) {
  const x = Math.max(0, Math.min(1, v));
  return x*x*(3-2*x);
}
export function startTripleJete() {
  let time = 0, returnDirection = -1;
  function position(t) {
    const step = Math.min(2, Math.floor(t/.60));
    const progress = ease((t-step*.60-.13)/.37);
    if (step === 0) return stride * progress;
    if (step === 1) return stride * (1 + returnDirection * progress);
    return stride * (1 + returnDirection + progress);
  }
  return (dt,gap,bottom,top,onHit) => {
    const previous = time;
    const origin = position(previous);
    time = Math.min(1.80,time+Math.max(0,dt));
    const opponent = origin+gap;
    if (previous < .50 && time >= .50)
      returnDirection = opponent >= stride ? -1 : 1;
    for (const [i,contact] of [.315,.915,1.515].entries()) {
      if (previous < contact && time >= contact) {
        const distance = (opponent-position(contact))*(i === 1 ? returnDirection : 1);
        if (distance >= -.10 && distance <= .52 && bottom <= 1.05 && top >= .82)
          onHit(3,'weak');
      }
    }
    const yaw = returnDirection < 0 ? Math.PI*(ease((time-.50)/.22) - ease((time-1.10)/.22)) : 0;
    return {clip:'TripleJete',time,done:time>=1.80,deltaZ:position(time)-origin,yaw};
  };
}
