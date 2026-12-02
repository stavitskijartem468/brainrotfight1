// Axis coordinates increase in the fighter's initial forward direction.
// All lengths use the GLB's native units. Clip time is in seconds.
const speed = 7.4, cycle = .31, radius = .43;
const smooth = x => x*x*(3-2*x);

export function startRoll(start, facing = 1) {
  let x = start, phase = 'jump', age = 0, angle = 0, fromAngle = 0;
  let passed = false, hit = false;
  function recover() {
    phase = 'brake';
    age = 0;
    fromAngle = angle;
  }
  function sample() {
    let clip = 'RollHop', time = age, yaw = 0;
    if (phase === 'roll' || phase === 'brake') {
      clip = 'RollCycle';
      time = ((angle % 1) + 1) % 1 * cycle;
    }
    if (phase === 'rise' || phase === 'done') {
      clip = 'RollStand';
      time = phase === 'done' ? .12 : age;
      yaw = passed ? Math.PI*smooth(time/.12) : 0;
    }
    return {x, clip, time, yaw, hit, passed, done: phase === 'done',
      facing: passed && phase === 'done' ? -facing : facing};
  }
  return {sample, update(dt, enemy, onHit = () => {}) {
    // enemy supplies the ground-axis center, half width and hurtbox bottom.
    while (dt > 1e-8 && phase !== 'done') {
      let limit = {jump:.22, roll:.42, brake:.07, rise:.12}[phase];
      let step = Math.min(dt, limit-age);
      if (phase === 'roll') {
        const near = (enemy.x-x)*facing-enemy.halfWidth-radius;
        const far = (enemy.x-x)*facing+enemy.halfWidth+radius;
        const distance = speed*step;
        if (enemy.bottom <= .82 && far >= 0 && near <= distance) {
          step = Math.max(0,near)/speed;
          x += facing*speed*step;
          angle += step/cycle;
          hit = true;
          onHit();
          dt -= step;
          recover();
          continue;
        }
        if (far >= 0 && far <= distance && enemy.bottom > .82) {
          x += facing*far;
          angle += far/speed/cycle;
          passed = true;
          dt -= far/speed;
          recover();
          continue;
        }
        x += facing*distance;
        angle += step/cycle;
      }
      age += step;
      dt -= step;
      if (phase === 'brake') angle = fromAngle+(Math.round(fromAngle)-fromAngle)*smooth(age/.07);
      if (age >= limit-1e-8) {
        if (phase === 'roll') recover();
        else {
          phase = {jump:'roll', brake:'rise', rise:'done'}[phase];
          age = 0;
        }
      }
    }
    return sample();
  }};
}
