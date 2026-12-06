// Bounds of the striking foot in the starting coordinate system, frames 24–42.
const foot = [
  [0.489, 0.5757, 0.3941, 0.5819],
  [0.5359, 0.6008, 0.4273, 0.6229],
  [0.5736, 0.6316, 0.444, 0.642],
  [0.6075, 0.6658, 0.4507, 0.6487],
  [0.6412, 0.7007, 0.4552, 0.6535],
  [0.677, 0.736, 0.4582, 0.6563],
  [0.7136, 0.7715, 0.4594, 0.6573],
  [0.7486, 0.807, 0.4583, 0.6563],
  [0.7835, 0.8423, 0.4553, 0.6535],
  [0.8191, 0.8772, 0.4507, 0.6487],
  [0.8531, 0.9114, 0.444, 0.642],
  [0.8852, 0.9447, 0.4351, 0.6334],
  [0.918, 0.9769, 0.4247, 0.6228],
  [0.9499, 1.0078, 0.4125, 0.6104],
  [0.9752, 1.0397, 0.3901, 0.5856],
  [0.9898, 1.0768, 0.3528, 0.5406],
  [0.991, 1.1059, 0.3065, 0.4774],
  [0.9737, 1.1187, 0.2515, 0.4008],
  [0.9389, 1.11, 0.2002, 0.3232]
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
