import {liftAt} from "../rocket-salvo/rocket-ability.mjs";

function ramp(time, start, end) {
  const x = Math.min(1, Math.max(0, (time - start) / (end - start)));
  return x * x * (3 - 2 * x);
}

export function heavyRocketPitch(time, spec) {
  const launch = spec.shots[0].launch;
  const lean = ramp(time, spec.leanStart, launch);
  const recoil = ramp(time, launch, launch + spec.recoilDuration);
  const recover = ramp(time, spec.returnStart, spec.returnStart + spec.returnDuration);
  return (spec.leanDegrees * lean + spec.recoilDegrees * recoil) * (1 - recover);
}

export function createHeavyRocketAbility(spec, {height, length}, adapter) {
  const shot = spec.shots[0];
  const ignition = shot.launch + spec.dropDuration;
  const impactTime = shot.launch + shot.travel;
  const recover = spec.returnStart + spec.returnDuration;
  let active;

  function setPose(time) {
    adapter.setLift(liftAt(time, height, spec));
    adapter.setPitch(heavyRocketPitch(time, spec));
  }

  return {
    activate(target) {
      if (active || !adapter.isInFront(target)) return false;
      active = {target, time: 0};
      return true;
    },

    update(deltaSeconds) {
      if (!active) return;
      if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
        throw new RangeError("deltaSeconds must be finite and nonnegative");
      }
      active.time += deltaSeconds;
      const {time, target} = active;
      if (time >= shot.launch && !active.rocket) {
        setPose(shot.launch);
        const release = {...adapter.muzzlePosition(0)};
        const start = {...release, y: release.y - height * spec.dropHeights};
        const impact = {...adapter.impactPosition(target, shot.impactSide), y: start.y};
        const visual = adapter.launch(release, 0, length * spec.rocketLengthFraction);
        active.rocket = {release, start, impact, visual, powered: false, hit: false};
      }

      const rocket = active.rocket;
      if (rocket && !rocket.hit) {
        const {release, start, impact, visual} = rocket;
        if (time < ignition) {
          const fall = ramp(time, shot.launch, ignition);
          const position = {...release, y: release.y + (start.y - release.y) * fall};
          adapter.moveProjectile(visual, position, {...impact, y: position.y}, spec.leanDegrees * (1 - fall));
        } else {
          if (!rocket.powered) {
            adapter.moveProjectile(visual, start, impact, 0);
            adapter.setTurbine(visual, true);
            rocket.powered = true;
          }
          if (time >= impactTime) {
            adapter.moveProjectile(visual, impact, {x: 2 * impact.x - start.x, y: impact.y, z: 2 * impact.z - start.z}, 0);
            adapter.explode(visual, impact);
            rocket.hit = true;
          } else {
            const progress = (time - ignition) / (impactTime - ignition);
            const position = {
              x: start.x + (impact.x - start.x) * progress,
              y: start.y,
              z: start.z + (impact.z - start.z) * progress,
            };
            adapter.moveProjectile(visual, position, impact, 0);
          }
        }
      }

      setPose(time);
      if (time >= Math.max(impactTime, recover)) active = undefined;
    },
  };
}
