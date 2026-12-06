// Bounds of the striking foot in the starting coordinate system, frames 24–42.
const foot = [
  [0.3489, 0.5643, 0.2854, 0.3985],
  [0.4015, 0.617, 0.2996, 0.4222],
  [0.4395, 0.6574, 0.3389, 0.4656],
  [0.4697, 0.6916, 0.4159, 0.5432],
  [0.502, 0.7265, 0.4896, 0.6176],
  [0.5382, 0.7618, 0.4956, 0.6233],
  [0.5774, 0.7973, 0.431, 0.5578],
  [0.6164, 0.8328, 0.3389, 0.4656],
  [0.6525, 0.8681, 0.3279, 0.4546],
  [0.6851, 0.903, 0.3456, 0.4723],
  [0.7153, 0.9372, 0.4092, 0.5365],
  [0.746, 0.9705, 0.4695, 0.5975],
  [0.7791, 1.0028, 0.4621, 0.5898],
  [0.8138, 1.0337, 0.3841, 0.511],
  [0.8397, 1.056, 0.2623, 0.3848],
  [0.8478, 1.0625, 0.2422, 0.3554],
  [0.8387, 1.0525, 0.2164, 0.3166],
  [0.8155, 1.0276, 0.1942, 0.2793],
  [0.7875, 0.9948, 0.1722, 0.2423]
];
export function startTailSpringKick() {
  let time = 0;
  let next = 0;
  let hit = false;
  return (dt,targetX,bottom,top,onHit) => {
    if (!Number.isFinite(dt) || dt<0) throw new RangeError('Invalid frame duration');
    time=Math.min(64/50,time+dt);
    const frame=time*50;
    while (!hit && next<foot.length && (24+next)/50<=time) {
      const [left,right,low,high]=foot[next++];
      if (targetX>=left-.02 && targetX<=right+.02 && bottom<=high && top>=low) {
        hit=true;
        onHit(3,'weak');
      }
    }
    const ease=(a,b) => {
      const u=Math.max(0,Math.min(1,(frame-a)/(b-a)));
      return u*u*(3-2*u);
    };
    const forwardOffset=.8534*ease(12,48)-.055*ease(0,7)*(1-ease(11,15));
    return {clip:'TailSpringKick',time,forwardOffset,done:time>=64/50};
  };
}
