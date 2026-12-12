import {startBasic} from '../basic-attack.mjs';
export {gamepadButtons} from '../basic-attack.mjs';
export {verticalInput, createVerticalMovement} from '../vertical-movement.mjs';
export {startSideThrow} from '../side-throw.mjs';
import {startHitReaction as startReaction} from '../hit-reaction.mjs';
export {hitSpark} from '../hit-reaction.mjs';

export function startHitReaction(strength, facing, height) {
  return startReaction(strength, facing, height, 'cactus-elephant');
}

export const height = .581968;
export const model = new URL('./abilities/WalkForward/CactusElephant.glb', import.meta.url);
export const moves = [
  {clip:'TrunkJab', duration:.22, hit:.09, reach:.16, level:.29, damage:3},
  {clip:'TuskLift', duration:.25, hit:.12, reach:.16, level:.39, damage:3},
  {clip:'SandalSweep', duration:.24, hit:.11, reach:.17, level:.09, damage:3},
  {clip:'CactusCheck', duration:.26, hit:.13, reach:.13, level:.34, damage:3}
];
export function startNormal(index) {
  const update = startBasic(moves,index);
  return (dt,gap,bottom,top,onHit) => update(dt,gap,bottom,top,() => onHit(moves[index].damage,'weak'));
}
export function locomotion(axis,facing) {
  return {clip:axis===0?'Idle':axis*facing>0?'WalkForward':'WalkBackward',speed:axis*.40625};
}

export {startThornPitch} from './abilities/ThornPitch/throw.mjs';

export {startSandalSlide} from './abilities/SandalSlide/slide.mjs';

export {startSideDrop} from './abilities/SideDrop/drop.mjs';

export {startCactusBloom} from './abilities/CactusBloom/bloom.mjs';
