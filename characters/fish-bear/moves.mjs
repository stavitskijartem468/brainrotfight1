import {startBasic} from '../basic-attack.mjs';
import {createVerticalMovement} from '../vertical-movement.mjs';
export {gamepadButtons} from '../basic-attack.mjs';
export {verticalInput} from '../vertical-movement.mjs';
export {startHitReaction, hitSpark} from '../hit-reaction.mjs';
export const model = new URL('./FishBear.glb', import.meta.url);
export const height = .976;
export const moves = [
  ['TailSlap',22,11,.26,.51,'TailFin',[-.16,-.05,.05]],
  ['HeadRam',16,7,.18,.76,'Head',[.27,.14,0]],
  ['PawStrike',17,8,.20,.51,'NearPaw',[.04,-.15,.035]],
  ['BellyShove',20,9,.16,.44,'Belly',[.21,-.03,0]]
].map(([clip,end,contact,reach,level,bone,offset]) => ({
  clip,duration:end/50,hit:contact/50,reach,level,bone,offset
}));
export function startNormal(index) {
  const update=startBasic(moves,index);
  return (dt,gap,bottom,top,onHit) => update(dt,gap,bottom,top,() =>
    onHit(3,'weak',{bone:'Belly',offset:[.16,.02,0],duration:.10}));
}
export function locomotion(axis,facing) {
  if (!axis) return {clip:'Idle',speed:0};
  const forward=axis*facing>0;
  return {clip:forward?'WalkForward':'WalkBackward',speed:axis*.34/(forward?.80:.88)};
}
// Integrate the forward hop from the takeoff position; crossing uses the arena controller.
export function createJump() {
  const update=createVerticalMovement();
  let takeoffX=0, direction=0, previous=null;
  return (dt,input,nearby) => {
    const result=update(dt,input,nearby);
    if (result.clip==='HalfJump') {
      if (previous!=='HalfJump') {
        takeoffX=nearby.x;
        direction=input.horizontal===Math.sign(nearby.opponentX-nearby.x)?input.horizontal:0;
      }
      const u=Math.max(0,Math.min(1,(result.time-.12)/.36));
      result.x=takeoffX+direction*.55*nearby.height/height*u*u*(3-2*u);
    } else if (previous==='HalfJump' && result.x===undefined) {
      result.x=takeoffX+direction*.55*nearby.height/height;
    }
    previous=result.clip;
    return result;
  };
}
// Capture current arena height and horizontal recoil speed at the instant of interruption.
export function startFall(x,lift,velocity=0,fighterHeight=height) {
  const flight=Math.sqrt(2*Math.max(0,lift)/(14.8*fighterHeight));
  let elapsed=0;
  return dt => {
    elapsed+=Math.max(0,dt);
    const air=Math.min(elapsed,flight);
    const recovery=Math.max(0,elapsed-flight);
    return {clip:'Fall',time:flight && elapsed<flight?.26*air/flight:Math.min(.4,.26+recovery),
      x:x+velocity*air,lift:Math.max(0,lift-7.4*fighterHeight*air*air),done:recovery>=.14};
  };
}
