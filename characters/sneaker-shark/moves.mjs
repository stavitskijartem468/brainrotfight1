import {startBasic,gamepadButtons} from '../basic-attack.mjs';
export {gamepadButtons};
export {createVerticalMovement,verticalInput} from '../vertical-movement.mjs';
export {startHitReaction} from '../hit-reaction.mjs';
export {startSideThrow} from '../side-throw.mjs';
export const height=.57111037;
export const moves=[
  {name:'Тычок носом',clip:'SnoutJab',duration:.22,hit:.0946,reach:.12,level:.58},
  {name:'Удар хвостом',clip:'TailSlap',duration:.26,hit:.1118,reach:.13,level:.52},
  {name:'Низкая подсечка',clip:'SneakerSweep',duration:.24,hit:.1032,reach:.11,level:.16},
  {name:'Удар кроссовком',clip:'FrontKick',duration:.25,hit:.1075,reach:.12,level:.36}
];
export function startNormal(index) {
  const update=startBasic(moves,index);
  return (dt,gap,bottom,top,onHit)=>update(dt,gap,bottom,top,()=>onHit(3,'weak'));
}
export function locomotion(axis,facing) {
  if(!axis) return {clip:'Idle',speed:0};
  return {clip:axis*facing>0?'WalkForward':'WalkBackward',speed:axis*(axis*facing>0?.224:.160)/.72};
}

export const leapBite = {
  clip:'LeapBite', duration:.60, hit:.32, distance:.54114, reach:.60, level:.45
};

// Gap is measured between the neutral fighter position and the target before the baked lunge.
export function startLeapBite() {
  return startBasic([leapBite],0);
}

export const handstandTailStrike = {
  clip:'HandstandTailStrike', duration:.60, hit:.33, distance:.54114, reach:.65, level:.33
};

export function startHandstandTailStrike() {
  return startBasic([handstandTailStrike], 0);
}
