function ramp(time, start, end) {
  const x = Math.min(1, Math.max(0, (time - start) / (end - start)));
  return x * x * (3 - 2 * x);
}

export function tailStrikePose(time, modelHeight, distance, spec) {
  const drop = ramp(time, spec.dropStart, spec.dropEnd);
  const spin = ramp(time, spec.spinStart, spec.spinEnd);
  const lunge = ramp(time, spec.spinStart, spec.hit);
  const recover = ramp(time, spec.spinEnd, spec.recoverEnd);
  return {
    heightOffset: -drop * modelHeight * spec.dropHeights * (1 - recover),
    forwardOffset: distance * lunge * (1 - spec.returnFraction * recover),
    yawDegrees: 360 * spin,
  };
}

export function createTailStrike(spec, modelHeight, adapter) {
  let active;
  return {
    activate(target) {
      if (active || !adapter.canStrike(target)) return false;
      const distance = adapter.lungeDistance(target);
      active = {target, distance, time: 0};
      return true;
    },

    update(deltaSeconds) {
      if (!active) return;
      if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
        throw new RangeError("deltaSeconds must be finite and nonnegative");
      }
      const {time, distance, target} = active;
      active.time += deltaSeconds;

      if (time < spec.hit && active.time >= spec.hit) {
        adapter.setPose(tailStrikePose(spec.hit, modelHeight, distance, spec));
        adapter.onTailHit(target);
      }

      adapter.setPose(tailStrikePose(active.time, modelHeight, distance, spec));
      if (active.time >= spec.recoverEnd) {
        adapter.finish(distance * (1 - spec.returnFraction));
        active = undefined;
      }
    },
  };
}
