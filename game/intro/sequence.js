export function sequence(pair, solo, time) {
  const vs = solo === null && time >= 4
  const active = solo ?? (time < 2 ? 0 : 1)
  return pair.flatMap((id, i) =>
    vs || active === i
      ? [{ id, side: i ? -1 : 1, vs, t: vs ? 2 : time - (solo === null ? 2 * i : 0) }]
      : [],
  )
}
