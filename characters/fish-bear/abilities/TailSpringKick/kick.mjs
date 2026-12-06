// Bounds of the striking foot in the starting coordinate system, frames 30–42.
const foot = [
  [0.3934, 0.4626, 0.4006, 0.5981],
  [0.4473, 0.5129, 0.42, 0.6171],
  [0.4967, 0.5637, 0.428, 0.6237],
  [0.5438, 0.6137, 0.4331, 0.6276],
  [0.5913, 0.6623, 0.4383, 0.6331],
  [0.6369, 0.7114, 0.4395, 0.635],
  [0.6832, 0.7605, 0.437, 0.6331],
  [0.7328, 0.8091, 0.4317, 0.6276],
  [0.784, 0.8565, 0.4234, 0.6184],
  [0.8319, 0.9021, 0.411, 0.6056],
  [0.8692, 0.9487, 0.384, 0.5751],
  [0.8881, 0.9933, 0.3369, 0.5165],
  [0.8842, 1.0251, 0.2778, 0.437]
];
export function startTailSpringKick() {
  let time = 0;
  let next = 0;
  let hit = false;
  return (dt,targetX,bottom,top,onHit) => {
    if (!Number.isFinite(dt) || dt<0) throw new RangeError('Invalid frame duration');
    time=Math.min(64/50,time+dt);
    const frame=time*50;
    while (!hit && next<foot.length && (30+next)/50<=time) {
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
    const forwardOffset=.8534*ease(22,48)-.095*ease(0,17)*(1-ease(20,33));
    return {clip:'TailSpringKick',time,forwardOffset,done:time>=64/50};
  };
}
