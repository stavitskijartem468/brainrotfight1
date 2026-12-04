const release = 50 / 60;
const duration = 1.65;
const origin = { x: .515751, y: .263308, z: .084398 };
const speed = 2.25;

export function startThornPitch() {
  let time = 0;
  let hit = false;
  return (dt, gap, bottom, top, onHit) => {
    const previous = time;
    time = Math.min(duration, time + Math.max(0, dt));
    const age = Math.max(0, time - release);
    const contactAge = Math.max(0, Math.min(age, (gap - origin.x) / speed));
    const height = origin.y + .29 * contactAge - .55 * contactAge ** 2;
    const previousX = origin.x + speed * Math.max(0, previous - release);
    const x = origin.x + speed * age;
    if (!hit && previous < duration && time >= release &&
        gap >= previousX - .043 && gap <= x + .043 &&
        bottom <= height + .043 && top >= height - .043) {
      hit = true;
      onHit(3, 'weak');
    }
    return { clip: 'ThornPitch', time, done: time >= duration,
      hideThorn: hit, projectileDone: hit || time >= duration };
  };
}
