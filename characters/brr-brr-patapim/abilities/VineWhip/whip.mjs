export function startVineWhip() {
  let time = 0;
  let hit = false;
  return (dt, gap, bottom, top, onHit) => {
    const previous = time;
    time = Math.min(44 / 50, time + Math.max(0, dt));
    if (!hit && previous < 25 / 50 && time >= 22 / 50 &&
        gap >= 0 && gap <= 1.04 && bottom <= .79 && top >= .53) {
      hit = true;
      onHit(3, 'weak');
    }
    return {clip: 'VineWhip', time, done: time >= 44 / 50};
  };
}
