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
      if (spent.has(i) || previous >= start + .13 || time <= start ||
          gap < left || gap >= left + width || top < 0) continue;
      const u = Math.min(1, (time - start) / .13);
      if (bottom > height * u * u * (3 - 2 * u)) continue;
      spent.add(i);
      onHit(3, 'weak', {direction:'up', index:i});
    }
    return {clip:'CactusBloom', time, done:time >= 1.85};
  };
}
