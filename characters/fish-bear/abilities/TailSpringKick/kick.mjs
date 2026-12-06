// Foot bounds from frames 24–45: right, left, then right.
const foot = [
  [0.4595, 0.6749, 0.2854, 0.3985],
  [0.5282, 0.7438, 0.2996, 0.4222],
  [0.5829, 0.8008, 0.3389, 0.4656],
  [0.6302, 0.8521, 0.4159, 0.5432],
  [0.6799, 0.9044, 0.4896, 0.6176],
  [0.7338, 0.9574, 0.4956, 0.6233],
  [0.7908, 1.0107, 0.431, 0.5578],
  [0.8475, 1.0639, 0.3389, 0.4656],
  [0.9012, 1.1169, 0.3279, 0.4546],
  [0.9573, 1.1751, 0.3278, 0.4488],
  [0.9836, 1.1967, 0.3541, 0.4815],
  [1.1299, 1.3103, 0.5056, 0.6036],
  [1.1961, 1.3781, 0.5429, 0.6395],
  [1.2443, 1.4265, 0.5482, 0.6445],
  [1.276, 1.4569, 0.5225, 0.62],
  [1.2817, 1.4618, 0.4661, 0.5644],
  [1.2788, 1.4948, 0.267, 0.3934],
  [1.332, 1.5501, 0.2113, 0.3369],
  [1.366, 1.5841, 0.1864, 0.3119],
  [1.3823, 1.5991, 0.1765, 0.3023],
  [1.3745, 1.5872, 0.1843, 0.3104],
  [1.3283, 1.5418, 0.1131, 0.2188]
];
export function startTailSpringKick() {
  let time = 0;
  let next = 0;
  let lastHit = -1;
  return (dt,targetX,bottom,top,onHit) => {
    if (!Number.isFinite(dt) || dt<0) throw new RangeError('Invalid frame duration');
    time=Math.min(64/50,time+dt);
    const frame=time*50;
    while (next<foot.length && (24+next)/50<=time) {
      const strike = next < 11 ? 0 : next < 16 ? 1 : 2;
      const [left,right,low,high]=foot[next++];
      if (lastHit!==strike && targetX>=left-.02 && targetX<=right+.02 && bottom<=high && top>=low) {
        lastHit=strike;
        onHit(3,'weak');
      }
    }
    const ease=(a,b) => {
      const u=Math.max(0,Math.min(1,(frame-a)/(b-a)));
      return u*u*(3-2*u);
    };
    const forwardOffset=1.2801*ease(12,48)-.055*ease(0,7)*(1-ease(11,15));
    return {clip:'TailSpringKick',time,forwardOffset,done:time>=64/50};
  };
}
