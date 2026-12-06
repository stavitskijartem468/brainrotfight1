// Distances are local to the pose at takeoff, positive toward the opponent.
export function startSwimDive() {
  let time = 0;
  let hit = false;
  return (dt, targetX, bottom, top, onHit) => {
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError('Invalid frame duration');
    const before = time;
    time = Math.min(1.36,time+dt);
    const progress = t => Math.max(0,Math.min(1,(50*t-11)/31));
    const distance = u => .8534*u*u*(3-2*u);
    const forwardOffset = distance(progress(time));
    // Sweep the leading paws through the flight interval, including skipped frames.
    if (!hit && before < .84 && time >= .36) {
      const first = Math.max(18,Math.floor(before*50));
      const last = Math.min(42,Math.ceil(time*50));
      for (let frame=first;frame<=last;frame++) {
        const u=progress(Math.min(time,Math.max(before,frame/50)));
        const handX=distance(u)+.53;
        const handY=.14+.36*4*u*(1-u);
        if (targetX>=handX-.13 && targetX<=handX+.13 && bottom<=handY+.12 && top>=handY-.12) {
          hit=true;
          onHit(3,'weak');
          break;
        }
      }
    }
    return {clip:'SwimDive',time,forwardOffset,done:time>=1.36};
  };
}
