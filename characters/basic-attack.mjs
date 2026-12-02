// Buttons use standard gamepad positions: west, north, south, east.
export const gamepadButtons = [2,3,0,1];
export function startBasic(moves, index) {
  const move=moves[index];
  let elapsed=0;
  return function update(seconds, gap, targetBottom, targetTop, onHit) {
    const next=Math.min(move.duration,elapsed+Math.max(0,seconds));
    if(elapsed<move.hit && next>=move.hit && gap<=move.reach && gap>=-.2 &&
       targetBottom<=move.level && targetTop>=move.level) onHit();
    elapsed=next;
    return {clip:move.clip,time:elapsed,done:elapsed>=move.duration};
  };
}
