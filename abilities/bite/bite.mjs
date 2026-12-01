const clamp = (value) => Math.min(1, Math.max(0, value));

function ramp(time, start, end) {
  const x = clamp((time - start) / (end - start));
  return x * x * (3 - 2 * x);
}

export function biteHeight(feetY, targetHeight, spec) {
  return feetY + targetHeight * (0.5 - spec.hitBelowMidpoint);
}

export function bitePose(time, modelHeight, strikeOffset, spec) {
  const rise = ramp(time, spec.riseStart, spec.riseEnd);
  const dive = ramp(time, spec.diveStart, spec.hit);
  const recover = ramp(time, spec.recoverStart, spec.recoverEnd);
  const prep = ramp(time, spec.riseStart, spec.preTurnEnd);
  const windup = ramp(time, spec.preTurnEnd, spec.windupEnd);
  const jaw = windup * (1 - ramp(time, spec.snapStart, spec.hit));
  const head = (windup - spec.preTurnWeight * prep * (1 - windup)) * (1 - recover);
  return {
    offset: {
      x: strikeOffset.x * dive * (1 - recover),
      y: (rise * modelHeight * spec.liftHeights * (1 - dive) + strikeOffset.y * dive) * (1 - recover),
      z: strikeOffset.z * dive * (1 - recover),
    },
    weights: [jaw, head, jaw * head],
  };
}

export function createBiteAbility(spec, modelHeight, adapter) {
  let active;
  return {
    activate(target) {
      if (active || !adapter.canBite(target)) return false;
      const {x, z, feetY, height} = adapter.targetBounds(target);
      const point = {x, y: biteHeight(feetY, height, spec), z};
      const strikeOffset = adapter.strikeOffset(point, spec.hit);
      active = {target, point, strikeOffset, time: 0};
      return true;
    },
    update(deltaSeconds) {
      if (!active) return;
      if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
        throw new RangeError("deltaSeconds must be finite and nonnegative");
      }
      const {time, strikeOffset, point, target} = active;
      active.time += deltaSeconds;
      if (time < spec.hit && active.time >= spec.hit) {
        adapter.setPose(bitePose(spec.hit, modelHeight, strikeOffset, spec));
        adapter.onBite(target, point);
      }
      adapter.setPose(bitePose(active.time, modelHeight, strikeOffset, spec));
      if (active.time >= spec.recoverEnd) active = undefined;
    },
  };
}
