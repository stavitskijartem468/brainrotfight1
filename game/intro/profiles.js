// Heights, positions and silhouette margins use viewport height as the unit.
// bounds = projected reach from the root [away from VS, toward VS].
function profile(colors, solo, vs, yaw, shadow, motif, bounds, extra = {}) {
  return {
    colors: colors.split(' ').map((c) => '#' + c),
    solo,
    vs,
    yaw,
    shadow,
    motif,
    bounds,
    center: 0.45,
    soloCenter: 0.207,
    floor: 0,
    soloFloor: 0,
    origin: 0,
    nameWidth: 526,
    nameHeight: 72,
    nameX: 420,
    ...extra,
  }
}
export const profiles = {
  shark: profile('061537 075afd 42eeff', 0.78, 0.475, 0.63, 275, 'spray', [0.35, 0.3]),
  patapim: profile('102516 518711 ccff36', 0.79, 0.625, 0.79, 275, 'leaves', [0.24, 0.3], {
    origin: -Math.PI / 2,
  }),
  batter: profile('9c2600 ff8a00 ffcb45', 0.78, 0.625, 0.55, 167, 'chips', [0.18, 0.19]),
  ballerina: profile('a01c68 f78bc5 ffd9ed', 0.76, 0.62, 0.97, 158, 'ribbons', [0.24, 0.22]),
  croc: profile('293c30 778b55 d6e5a1', 0.885, 0.71, 0.76, 245, 'flight', [0.33, 0.26], {
    floor: 0.188,
    soloFloor: 0.275,
    nameWidth: 561,
  }),
  elephant: profile('007b68 39d9a1 fff07a', 0.655, 0.452, 0.68, 249, 'flowers', [0.24, 0.355], {
    origin: -Math.PI / 2,
    soloCenter: 0.35,
    center: 0.51,
  }),
  'fish-bear': profile('302183 7863ef bfcaff', 0.685, 0.535, 0.66, 207, 'bubbles', [0.38, 0.29], {
    origin: -2.26,
    center: 0.423,
  }),
  capy: profile('915022 e9b86b fff0bb', 0.64, 0.45, 0.73, 218, 'coconut', [0.26, 0.28], {
    nameWidth: 550,
  }),
}
export function placement(profile, vs, gap, type) {
  if (!vs) return type ? profile.soloCenter : 0
  const [back, front] = profile.bounds
  return Math.min(8 / 9 - back - 0.03, Math.max(front + 0.135, profile.center) + gap / 900)
}
