import {createRocketAbility} from "../rocket-salvo/rocket-ability.mjs";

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

export function createHeavyRocketAbility(spec, modelHeight, adapter) {
  return createRocketAbility(
    {...spec, cameraTurnDegrees: 0, turnStart: 0, turnDuration: 1, turnReturnStart: 0},
    modelHeight,
    adapter,
    time => adapter.setPitch(heavyRocketPitch(time, spec)),
  );
}
