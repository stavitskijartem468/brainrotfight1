// Contact positions in fighter-local units, with +X facing the opponent.
const contacts = [
  {time:17/50, x:.6553, y:.5970, radius:.055},
  {time:32/50, x:.7843, y:.4517, radius:.085}
];

export function startPawTailSpin() {
  let time = 0;
  let next = 0;
  return (dt, targetX, bottom, top, onHit) => {
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError('Invalid frame duration');
    time = Math.min(1.2, time + dt);
    while (next < contacts.length && contacts[next].time <= time) {
      const {x,y,radius} = contacts[next++];
      if (targetX >= 0 && targetX <= x+radius && bottom <= y+radius && top >= y-radius)
        onHit(3, 'weak');
    }
    return {clip:'PawTailSpin',time,done:time>=1.2};
  };
}
