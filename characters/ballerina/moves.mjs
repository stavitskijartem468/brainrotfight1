import {startTripleJete} from './abilities/TripleJete/triple.mjs';
import {startSwarm} from './abilities/ButterflySwarm/swarm.mjs';
import { startBasic } from '../basic-attack.mjs';
export { gamepadButtons } from '../basic-attack.mjs';
export { createVerticalMovement, verticalInput } from '../vertical-movement.mjs';
export { startSideThrow } from '../side-throw.mjs';
import { startHitReaction as startReaction } from '../hit-reaction.mjs';
export { hitSpark } from '../hit-reaction.mjs';

export function startHitReaction(strength, facing, height) {
  return startReaction(strength, facing, height, 'ballerina');
}

export const height = 1.150996;
export const moves = [
  { clip:'PalmTap', duration:.22, hit:.095, reach:.14, level:.72, damage:3 },
  { clip:'Pirouette', duration:.26, hit:.12, reach:.25, level:.37, damage:3 },
  { clip:'LowBrush', duration:.24, hit:.105, reach:.20, level:.18, damage:3 },
  { clip:'Battement', duration:.25, hit:.115, reach:.29, level:.34, damage:3 }
];
export const specials = [{
  clip:'TripleJete', asset:'abilities/TripleJete/TripleJete.glb',
  duration:1.80, hits:[.315,.915,1.515], damage:3
}, {
  clip: 'CupSideLeap',
  asset: 'abilities/CupSideLeap/CupSideLeap.glb',
  duration: .7557142857,
  hits: [.4714285714],
  reach: .52,
  level: .87,
  damage: 3
}, { clip:'ButterflySwarm', asset:'abilities/ButterflySwarm/ButterflySwarm.glb', duration:.70, release:.32, damage:3
}, {
  clip: 'FiveTurnKick',
  asset: 'abilities/FiveTurnKick/FiveTurnKick.glb',
  duration: 1.60,
  hits: [.354, .614, .874, 1.134, 1.394],
  reach: .46,
  level: .46,
  damage: 3
}];

function attack(table,index) {
  const update = startBasic(table,index);
  return (dt,gap,bottom,top,onHit) => update(dt,gap,bottom,top,() => onHit(table[index].damage,'weak'));
}
export function startNormal(index) { return attack(moves,index); }
export function startSpecial(index) {
  if (index === 0) return startTripleJete();
  if (index === 2) return startSwarm();
  const move = specials[index];
  if (!move) return null;
  let time = 0;
  let nextHit = 0;
  return (dt, gap, bottom, top, onHit) => {
    time = Math.min(move.duration, time + Math.max(0, dt));
    while (nextHit < move.hits.length && move.hits[nextHit] <= time) {
      nextHit++;
      if (gap >= -.2 && gap <= move.reach && bottom <= move.level && top >= move.level)
        onHit(move.damage, 'weak');
    }
    return { clip: move.clip, time, done: time >= move.duration };
  };
}
export function locomotion(axis,facing) {
  const clip = !axis ? 'Idle' : axis*facing>0 ? 'WalkForward' : 'WalkBackward';
  return { clip, speed:axis*.18/.72 };
}
