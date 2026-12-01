const clamp = (value) => Math.min(1, Math.max(0, value));

function smoothstep(value) {
  const x = clamp(value);
  return x * x * (3 - 2 * x);
}

export function liftAt(time, modelHeight, spec) {
  const rise = smoothstep((time - spec.riseStart) / spec.riseDuration);
  const fall = smoothstep((time - spec.returnStart) / spec.returnDuration);
  return modelHeight * spec.liftHeights * (rise - fall);
}

export function projectilePosition(start, end, progress, modelHeight) {
  const u = clamp(progress);
  const arc = modelHeight * 4 * u * (1 - u) * 0.32;
  return {
    x: start.x + (end.x - start.x) * u,
    y: start.y + (end.y - start.y) * u + arc,
    z: start.z + (end.z - start.z) * u,
  };
}

// The game keeps the Hover clip running on a child of the lift transform.
// The adapter supplies the two muzzle positions and nearby floor impact points.
export function createRocketAbility(spec, modelHeight, adapter) {
  const end = spec.returnStart + spec.returnDuration;
  const events = spec.shots.flatMap((shot, index) => [
    {time: shot.launch, index, launch: true},
    {time: shot.launch + shot.travel, index, launch: false},
  ]).sort((a, b) => a.time - b.time);
  let active = null;

  return {
    activate(target) {
      if (active || !adapter.isInFront(target)) return false;
      active = {
        time: 0,
        nextEvent: 0,
        shots: spec.shots.map((shot) => ({...shot, projectile: null, hit: false})),
        target,
      };
      return true;
    },

    update(deltaSeconds) {
      if (!active) return;
      if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
        throw new RangeError("deltaSeconds must be finite and nonnegative");
      }
      active.time += deltaSeconds;

      while (active.nextEvent < events.length && events[active.nextEvent].time <= active.time) {
        const event = events[active.nextEvent++];
        const shot = active.shots[event.index];
        if (event.launch) {
          adapter.setLift(liftAt(event.time, modelHeight, spec));
          const start = {...adapter.muzzlePosition(event.index)};
          const impact = {...adapter.impactPosition(active.target, shot.impactSide)};
          shot.projectile = {start, impact, visual: adapter.launch(start, event.index)};
        } else {
          const {impact, visual} = shot.projectile;
          adapter.explode(visual, impact);
          shot.hit = true;
        }
      }

      adapter.setLift(liftAt(active.time, modelHeight, spec));
      for (const shot of active.shots) {
        if (!shot.projectile || shot.hit) continue;
        const {start, impact, visual} = shot.projectile;
        const progress = (active.time - shot.launch) / shot.travel;
        const position = projectilePosition(start, impact, progress, modelHeight);
        const ahead = projectilePosition(start, impact, progress + 0.01, modelHeight);
        adapter.moveProjectile(visual, position, ahead);
      }

      if (active.time >= end && active.shots.every((shot) => shot.hit)) active = null;
    },
  };
}
