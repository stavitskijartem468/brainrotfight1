const landing = .46;
const length = .930498;

export function startSideDrop() {
  let time = 0;
  let distance = 0;
  return (dt, gap, bottom, top, onHit) => {
    const previous = time;
    time = Math.min(1.78, time + Math.max(0, dt));
    const u = Math.max(0, Math.min(1, (time - .12) / (landing - .12)));
    const traveled = length * u * u * (3 - 2 * u);
    const dx = traveled - distance;
    if (previous < landing && time >= landing &&
        Math.abs(gap - dx) <= .24 && bottom <= .29 && top >= 0) {
      onHit(3, 'weak');
    }
    distance = traveled;
    return {clip:'SideDrop', time, dx, done:time >= 1.78};
  };
}
