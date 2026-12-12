import {startHitReaction as startReaction} from '../hit-reaction.mjs';

export const model = new URL('./batter.glb', import.meta.url);

export function startHitReaction(strength, facing, height) {
  return startReaction(strength, facing, height, 'batter');
}
