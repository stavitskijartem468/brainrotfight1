import {kickPath} from './feet.mjs';

function distance(frame) {
  const u = Math.max(0, Math.min(1, (frame - 12) / 36));
  return 1.92696 * u * u * (3 - 2 * u);
}

export function startVineSwing() {
  let time = 0;
  let hit = false;
  return (dt, gap, bottom, top, onHit) => {
    const from = time * 50;
    time = Math.min(62 / 50, time + Math.max(0, dt));
    const to = time * 50;
    const startX = distance(from);
    for (let frame = Math.max(23, Math.floor(from)); !hit && frame < Math.min(to, 44); frame++) {
      const [x, y] = kickPath[frame - 23];
      const [nextX, nextY] = kickPath[frame - 22];
      const low = Math.max(from, frame) - frame;
      const high = Math.min(to, frame + 1) - frame;
      const footX = t => distance(frame + t) - startX + x + (nextX - x) * t;
      const footY = t => y + (nextY - y) * t;
      if (gap >= Math.min(footX(low),footX(high)) - .18 &&
          gap <= Math.max(footX(low),footX(high)) + .07 &&
          bottom <= Math.max(footY(low),footY(high)) + .10 &&
          top >= Math.min(footY(low),footY(high)) - .07) {
        hit = true;
        onHit(3, 'weak');
      }
    }
    return {clip:'VineSwing', time, dx:distance(to) - startX, done:to >= 62};
  };
}
