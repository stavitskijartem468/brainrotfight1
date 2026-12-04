const length = .930498;
const landing = .46;
const stop = 1.22;
const duration = 1.52;
const clamp = x => Math.max(0, Math.min(1, x));

export function slideDistance(time) {
  const jump = clamp((time - .12) / (landing - .12));
  const skid = clamp((time - landing) / (stop - landing));
  return length * (.5 * jump + skid * (2 - skid));
}

export function startSandalSlide() {
  let time = 0;
  let hit = false;
  return (dt, gap, bottom, top, onHit) => {
    const previous = time;
    time = Math.min(duration, time + Math.max(0, dt));
    const dx = slideDistance(time) - slideDistance(previous);
    if (!hit && time >= landing && previous < stop && bottom <= .15 && top >= .02) {
      const first = slideDistance(Math.max(previous, landing)) - slideDistance(previous);
      if (gap >= first - .04 && gap <= dx + .27) {
        hit = true;
        onHit(3, 'weak');
      }
    }
    return {clip:'SandalSlide', time, dx, done:time >= duration};
  };
}
