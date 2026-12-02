// Apply yaw relative to the fighter's initial orientation.
function ease(t) {
  const u=Math.max(0,Math.min(1,t));
  return u*u*(3-2*u);
}

export function throwPose(t, start, facing) {
  const phase = Math.max(0,Math.min(1,t/.31));
  const yaw = 2*Math.PI*phase*phase*(3-2*phase);
  const age = Math.max(0,t-.31);
  const pawLift=.17*ease(t/.065)*(1-ease((t-.31)/.13));
  const headTuck=.39*ease(t/.105)*(1-ease((t-.14)/.052));
  const reach=.65-headTuck;
  const x = start+facing*(reach*Math.cos(yaw)+9*age);
  const height = .425-.12*headTuck+2.5*age-9*age*age;
  return {yaw, pawLift, headTuck, x, height, depth:reach*Math.sin(yaw), spin:yaw+18*age,
    released:t>=.31, visible:t>=.15 && height>.13, done:t>=.60};
}

export function startThrow(start,facing) {
  let elapsed=0, hit=false;
  return function update(dt, enemy, onHit=()=>{}) {
    const next=elapsed+Math.max(0,dt);
    // Intersect the interval inside the horizontal hurtbox with the flight arc.
    const arrival=.31+((enemy.x-start)*facing-.65)/9;
    const margin=(enemy.halfWidth+.13)/9;
    const first=Math.max(.31,elapsed,arrival-margin);
    const last=Math.min(next,arrival+margin,.31+(2.5+Math.sqrt(6.25+36*.295))/18);
    if (!hit && first<=last) {
      const heights=[first,last,Math.max(first,Math.min(last,.31+2.5/18))]
        .map(t=>throwPose(t,start,facing).height);
      if(Math.min(...heights)<=enemy.top+.13 && Math.max(...heights)>=enemy.bottom-.13) {
        hit=true;
        onHit();
      }
    }
    elapsed=next;
    const pose=throwPose(next,start,facing);
    return {...pose,visible:pose.visible&&!hit,hit};
  };
}
