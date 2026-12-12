import {startBasic,gamepadButtons} from '../basic-attack.mjs';
export {gamepadButtons};
export {createVerticalMovement,verticalInput} from '../vertical-movement.mjs';
import {startHitReaction as startReaction} from '../hit-reaction.mjs';

export function startHitReaction(strength, facing, height) {
  return startReaction(strength, facing, height, 'sneaker-shark');
}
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

export const tripleSpinRush = {
  clip: 'TripleSpinRush',
  duration: .60,
  stride: .54114,
  hits: [.16, .36, .56]
};

export function startTripleSpinRush() {
  let elapsed = 0;
  let nextHit = 0;
  return (dt, onStrike) => {
    elapsed = Math.min(tripleSpinRush.duration, elapsed + Math.max(0, dt));
    while (nextHit < tripleSpinRush.hits.length && tripleSpinRush.hits[nextHit] <= elapsed + 1e-8) {
      const index = nextHit++;
      onStrike({ number: index + 1, time: tripleSpinRush.hits[index], distance: (index + 1) * tripleSpinRush.stride });
    }
    return { clip: tripleSpinRush.clip, time: elapsed, done: elapsed >= tripleSpinRush.duration - 1e-8 };
  };
}

export const twistFlipKick = {
  clip: 'TwistFlipKick',
  duration: .60,
  distance: .54114,
  strikes: [
    { time: .135, paws: 'front' },
    { time: .398, paws: 'rear' }
  ]
};

export function startTwistFlipKick() {
  let elapsed = 0;
  let nextStrike = 0;
  return (dt, onStrike) => {
    elapsed = Math.min(twistFlipKick.duration, elapsed + Math.max(0, dt));
    while (nextStrike < twistFlipKick.strikes.length &&
           twistFlipKick.strikes[nextStrike].time <= elapsed + 1e-8) {
      onStrike(twistFlipKick.strikes[nextStrike++]);
    }
    return { clip: twistFlipKick.clip, time: elapsed, done: elapsed >= twistFlipKick.duration - 1e-8 };
  };
}
