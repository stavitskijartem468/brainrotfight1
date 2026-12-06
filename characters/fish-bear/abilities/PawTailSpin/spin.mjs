// Contact positions in fighter-local units, with +X facing the opponent.
const contacts = [
  {time:12/50, x:.9120, y:.8015, radius:.055},
  {time:23/50, x:1.5017, y:.4073, radius:.085}
];

export function startPawTailSpin() {
  let time = 0;
  let next = 0;
  return (dt, targetX, bottom, top, onHit) => {
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError('Invalid frame duration');
    time = Math.min(0.8, time + dt);
    while (next < contacts.length && contacts[next].time <= time) {
      const {x,y,radius} = contacts[next++];
      if (targetX >= 0 && targetX <= x+radius && bottom <= y+radius && top >= y-radius)
        onHit(3, 'weak');
    }
    const frame = time * 50;
    const advance = (start, end) => {
      const t = Math.max(0, Math.min(1, (frame-start)/(end-start)));
      return t*t*(3-2*t);
    };
    const forwardOffset = .4267*(advance(4,12)+advance(12,23));
    return {forwardOffset,clip:'PawTailSpin',time,done:time>=0.8};
  };
}
