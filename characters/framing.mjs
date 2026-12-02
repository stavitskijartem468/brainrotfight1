// Orthographic side view. Measure the neutral silhouette along the arena and up.
export const arenaHeight = 4.36;
export function fighterScale(width, height) {
  return Math.sqrt((1.04 * .786) / (width * height));
}
export function arenaWidth(aspect) {
  return arenaHeight * aspect;
}
