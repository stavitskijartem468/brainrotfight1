import { ramp } from './poses.js'

export const contact = 4.16

export function sequence(pair, solo, time) {
  const vs = solo === null && time >= 4
  const gap = vs ? 26 * (1 - ramp(4, contact, time)) : 0
  const active = solo ?? (time < 2 ? 0 : 1)
  return pair.flatMap((id, i) =>
    vs || active === i
      ? [
          {
            id,
            side: i ? -1 : 1,
            vs,
            gap,
            t: vs ? (id === 'croc' ? time - 2 : 2) : time - (solo === null ? 2 * i : 0),
          },
        ]
      : [],
  )
}
