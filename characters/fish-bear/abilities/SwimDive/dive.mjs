// Distances are local to the pose at takeoff, positive toward the opponent.
const fps = 65;
const duration = 68 / fps;

export function startSwimDive() {
  let time = 0;
  let hit = false;
  return (dt, targetX, bottom, top, onHit) => {
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError('Invalid frame duration');
    const before = time;
    time = Math.min(duration,time+dt);
    const progress = t => Math.max(0,Math.min(1,(fps*t-11)/31));
    const distance = u => .8534*u*u*(3-2*u);
    const forwardOffset = distance(progress(time));
    // Sweep the leading paws through the flight interval, including skipped frames.
    if (!hit && before < 42/fps && time >= 18/fps) {
      const first = Math.max(18,Math.floor(before*fps));
      const last = Math.min(42,Math.ceil(time*fps));
      for (let frame=first;frame<=last;frame++) {
        const u=progress(Math.min(time,Math.max(before,frame/fps)));
        const handX=distance(u)+.53;
        const handY=.14+.36*4*u*(1-u);
        if (targetX>=handX-.13 && targetX<=handX+.13 && bottom<=handY+.12 && top>=handY-.12) {
          hit=true;
          onHit(3,'weak');
          break;
        }
      }
    }
    return {clip:'SwimDive',time,forwardOffset,done:time>=duration};
  };
}
