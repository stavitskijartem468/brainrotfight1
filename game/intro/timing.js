// Absolute time in seconds. Smooth ramps have zero velocity at each end.
export function ramp(a, b, t) {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return x * x * (3 - 2 * x)
}
