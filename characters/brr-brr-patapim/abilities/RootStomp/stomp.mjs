const contacts = [24, 41, 58].map(frame => frame / 50);

const zoneWidth = .465249;
const firstZoneStart = .54;

export function startRootStomp() {
  let time = 0;
  let next = 0;
  return (dt, gap, bottom, top, onHit) => {
    time = Math.min(76 / 50, time + Math.max(0, dt));
    while (next < contacts.length && time >= contacts[next]) {
      const left = firstZoneStart + next * zoneWidth;
      next++;
      if (gap >= left && gap < left + zoneWidth && bottom <= .14 && top >= 0) {
        onHit(3, 'weak');
      }
    }
    return {clip: 'RootStomp', time, done: time >= 76 / 50};
  };
}
