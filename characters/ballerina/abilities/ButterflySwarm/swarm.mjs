export const butterflySprite = new URL('./butterfly.png', import.meta.url);
export function butterflies(age) {
  return Array.from({length: 12}, (_, i) => {
    const phase = age * 11 + i * 2.4;
    const radius = (.055 + .008 * (i % 5)) * Math.min(1, age * 12);
    return { x: radius*Math.cos(phase), y: radius*Math.sin(phase),
      z: .043*(i%5-2)*Math.min(1,age*12), wing: .27+.73*Math.abs(Math.sin(age*28+i)) };
  });
}
export function startSwarm() {
  let time = 0, spent = false;
  return (dt, gap, bottom, top, onHit) => {
    const previous = time;
    time += Math.max(0,dt);
    const age = Math.max(0,time-.32);
    const z = .32 + 2.1*Math.min(age,.95);
    const oldZ = .32 + 2.1*Math.max(0,previous-.32);
    if (!spent && time>=.32 && previous<1.27 && gap>=oldZ-.13 && gap<=z+.13 && bottom<=.90 && top>=.68) {
      spent=true;
      onHit(3,'weak');
    }
    const visible = !spent && time>=.32 && age<.95;
    return {clip:'ButterflySwarm',time:Math.min(time,.70),done:time>=.70,
      projectileDone:spent || time>=1.27, projectile:visible ? {z,y:.79, butterflies:butterflies(age)} : null,
      glow:Math.max(0,Math.min(1,(time-.07)/.19,(.42-time)/.10))};
  };
}
