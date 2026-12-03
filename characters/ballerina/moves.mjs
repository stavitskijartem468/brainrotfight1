import { startBasic } from '../basic-attack.mjs';
export { gamepadButtons } from '../basic-attack.mjs';
export { createVerticalMovement, verticalInput } from '../vertical-movement.mjs';
export { startSideThrow } from '../side-throw.mjs';
export { startHitReaction, hitSpark } from '../hit-reaction.mjs';

export const height = 1.150996;
export const moves = [
  { clip:'PalmTap', duration:.22, hit:.095, reach:.14, level:.72, damage:3 },
  { clip:'PortDeBras', duration:.26, hit:.12, reach:.16, level:.72, damage:3 },
  { clip:'LowBrush', duration:.24, hit:.105, reach:.20, level:.18, damage:3 },
  { clip:'Battement', duration:.25, hit:.115, reach:.29, level:.34, damage:3 }
];
export const specials = [
  { clip:'Pirouette', combo:'□ △ ○', duration:.60, hit:.30, reach:.25, level:.37, damage:8 },
  { clip:'GrandJete', combo:'△ ○ ✕', duration:.60, hit:.30, reach:.56, level:.61, damage:10 },
  { clip:'Fouette', combo:'✕ □ △', duration:.60, hit:.39, reach:.29, level:.34, damage:10 },
  { clip:'Reverence', combo:'○ ✕ □', duration:.60, hit:.33, reach:.25, level:.24, damage:8 }
];

function attack(table,index) {
  const update = startBasic(table,index);
  return (dt,gap,bottom,top,onHit) => update(dt,gap,bottom,top,() => onHit(table[index].damage,'weak'));
}
export function startNormal(index) { return attack(moves,index); }
export function startSpecial(index) { return attack(specials,index); }
export function locomotion(axis,facing) {
  const clip = !axis ? 'Idle' : axis*facing>0 ? 'WalkForward' : 'WalkBackward';
  return { clip, speed:axis*.18/.72 };
}
