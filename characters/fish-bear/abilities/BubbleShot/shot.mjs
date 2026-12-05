// Target bounds are in fighter-local units, with +X toward the opponent.
const release = 24 / 50;
const end = 80 / 50;
const mouthX = .18681545;
const mouthY = .73025038;
const speed = 1.62;

export function startBubbleShot() {
  let time = 0;
  let hit = false;
  return (dt, targetX, bottom, top, onHit) => {
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError('Invalid frame duration');
    const before = time;
    time = Math.min(end, time + dt);
    if (!hit && time >= release && before < end) {
      const first = Math.max(0, before - release);
      const last = time - release;
      const age = Math.max(first, Math.min(last, (targetX - mouthX) / speed));
      const frame = (release + age) * 50;
      const smooth = t => { t = Math.max(0, Math.min(1, t)); return t*t*(3-2*t); };
      const radius = .087*(.35+.65*smooth((frame-24)/5))*(1-smooth((frame-76)/4));
      const y = mouthY + .026*Math.sin(age*Math.PI);
      if (radius > 0 && Math.abs(targetX-mouthX-speed*age) <= radius &&
          bottom <= y+radius && top >= y-radius) {
        hit = true;
        onHit(3, 'weak');
      }
    }
    return {clip:'BubbleShot',time,hideBubble:hit,done:time>=end};
  };
}
