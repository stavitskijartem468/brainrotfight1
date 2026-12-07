const height = .96348;
const radius = .225;
export function startRootBind() {
  let time = 0;
  let caught = false;
  return (dt, gap, bottom, top, onHit) => {
    const previous = time;
    time = Math.min(62 / 50, time + Math.max(0, dt));
    const u = Math.max(0, Math.min(1, (time * 50 - 14) / 25));
    const growth = u * u * (3 - 2 * u);
    const vine = Math.max(0, Math.min(1, (growth - .13) / .87));
    if (!caught && time > previous && time > 14 / 50 && previous < 47 / 50 &&
        Math.abs(gap - height) <= radius && top >= 0 &&
        bottom <= Math.max(.34 * growth ** 1.25, height * .5 * vine ** 1.25)) {
      caught = true;
      onHit(3, 'weak', {clip:'RootBind', x:height});
    }
    return {clip:'RootBind', time, done: time >= 62 / 50};
  };
}
