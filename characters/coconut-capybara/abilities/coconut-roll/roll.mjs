// Axis coordinates increase in the fighter's initial forward direction.
// All lengths use the GLB's native units. Clip time is in seconds.
const cycle = .31, radius = .43;
const rollDuration = .24, turnDistance = 1.4;
const smooth = x => x*x*(3-2*x);

export function startRoll(start, facing = 1, visibleWidth = 5.2) {
  const speed = visibleWidth / (2 * rollDuration);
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
    return {x, clip, time, yaw, hit, passed, rolling: phase === 'roll', done: phase === 'done',
      facing: passed && phase === 'done' ? -facing : facing};
  }
  return {sample, update(dt, enemy, onHit = () => {}) {
    // enemy supplies the ground-axis center, half width and hurtbox bottom.
    while (dt > 1e-8 && phase !== 'done') {
      let limit = {jump:.22, roll:rollDuration, brake:.07, rise:.12}[phase];
      let step = Math.min(dt, limit-age);
      if (phase === 'roll') {
        const near = (enemy.x-x)*facing-enemy.halfWidth-radius;
        const far = (enemy.x-x)*facing+enemy.halfWidth+radius;
        const distance = speed*step;
        if (enemy.bottom <= .82 && far >= 0 && near <= distance) {
          step = Math.max(0,near)/speed;
          x += facing*speed*step;
          angle += speed*step/turnDistance;
          hit = true;
          onHit();
          dt -= step;
          recover();
          continue;
        }
        if (far >= 0 && far <= distance && enemy.bottom > .82) {
          x += facing*far;
          angle += far/turnDistance;
          passed = true;
          dt -= far/speed;
          recover();
          continue;
        }
        x += facing*distance;
        angle += speed*step/turnDistance;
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

// Ground-level wake in arena coordinates for a line or particle renderer.
export function rollWake(state, elapsed) {
  if (!state.rolling) return [];
  return Array.from({length: 7}, (_, strand) =>
    Array.from({length: 39}, (_, index) => {
      const along = index / 38;
      const phase = elapsed * 47.4 + strand * .86 + along * 5.7;
      const behind = .18 + along * .54 + Math.sin(phase) * .065 * (1-along);
      const height = .065 + along * .032 - Math.cos(phase) * (.061-.045*along);
      return {x: state.x - state.facing * behind, height, opacity: .51 * (1-along)};
    })
  );
}
