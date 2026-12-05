const width = .465249;
const height = .290984;

export function startCactusBloom() {
  let time = 0;
  const spent = new Set();
  return (dt, gap, bottom, top, onHit) => {
    const previous = time;
    time = Math.min(1.85, time + Math.max(0, dt));
    for (let i = 0; i < 3; i++) {
      const start = .57 + .26 * i;
      const left = .54 + width * i;
      if (spent.has(i) || previous >= start + .242 || time <= start ||
          gap < left || gap >= left + width || top < 0) continue;
      const u = Math.min(1, (time - start) / .13);
      const offset = gap - (left + width / 2);
      const age = time - start;
      const branchAge = Math.max(0, Math.min(1, (age - (offset < 0 ? .13 : .142)) / .10));
      const branchReach = .033 + (width / 2 - .033) * branchAge;
      const stemHit = Math.abs(offset) <= .066 && previous < start + .13 &&
        bottom <= height * u * u * (3 - 2 * u);
      const branchHeight = .074 + ((offset < 0 ? .218 : .249) - .074) * branchAge;
      const branchHit = branchAge > 0 && Math.abs(offset) <= branchReach &&
        previous < start + (offset < 0 ? .23 : .242) && bottom <= branchHeight && top >= .05;
      if (!stemHit && !branchHit) continue;
      spent.add(i);
      onHit(3, 'weak', {direction:'up', index:i});
    }
    return {clip:'CactusBloom', time, done:time >= 1.85};
  };
}
