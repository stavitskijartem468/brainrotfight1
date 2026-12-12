import {startHitReaction as startReaction} from '../../hit-reaction.mjs';

export const moves = [
  {name:'Тычок рылом',clip:'SnoutJab',duration:.18,hit:.075,reach:.13,level:.58,advance:.12},
  {name:'Щелчок челюстью',clip:'JawSnap',duration:.22,hit:.105,reach:.10,level:.52,advance:.065,jaw:.57},
  {name:'Толчок крылом',clip:'WingCheck',duration:.28,hit:.13,reach:.12,level:.45,advance:.18,yaw:1.04,bank:.15},
  {name:'Подбив рылом',clip:'SnoutLift',duration:.25,hit:.11,reach:.11,level:.76,advance:.075,pitch:.16}
];

export function startHitReaction(strength, facing, height) {
  return startReaction(strength, facing, height, 'crocodile');
}
