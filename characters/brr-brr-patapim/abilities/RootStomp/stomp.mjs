const contacts = [24, 41, 58].map(frame => frame / 50);

export function startRootStomp() {
  let time = 0;
  let next = 0;
  return (dt, gap, bottom, top, onHit) => {
    time = Math.min(76 / 50, time + Math.max(0, dt));
    while (next < contacts.length && time >= contacts[next]) {
      next++;
      if (gap >= -.18 && gap <= .38 && bottom <= .14 && top >= 0) {
        onHit(3, 'weak');
      }
    }
    return {clip: 'RootStomp', time, done: time >= 76 / 50};
  };
}
