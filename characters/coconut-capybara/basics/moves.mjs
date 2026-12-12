export const moves = [
  {name:'Тычок носом',clip:'NoseJab',duration:.18,hit:.075,reach:.13,level:.55,advance:.045,head:.105},
  {name:'Шлепок лапой',clip:'PawTap',duration:.22,hit:.095,reach:.10,level:.35,advance:.08,paw:.36,lift:.22},
  {name:'Низкая подсечка',clip:'PawSweep',duration:.24,hit:.11,reach:.11,level:.12,advance:.10,sweep:.37},
  {name:'Толчок скорлупой',clip:'ShellCheck',duration:.27,hit:.125,reach:.14,level:.48,advance:.20,yaw:.77}
];

import {startHitReaction as startReaction} from '../../hit-reaction.mjs';

export function startHitReaction(strength, facing, height) {
  return startReaction(strength, facing, height, 'coconut-capybara');
}
