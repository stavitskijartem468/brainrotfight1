// Apply yaw relative to the fighter's initial orientation.
function ease(t) {
  const u=Math.max(0,Math.min(1,t));
  return u*u*(3-2*u);
}

export function throwPose(t, start, facing) {
  const yaw = .32*ease(t/.13)+ (2*Math.PI-.32)*ease((t-.21)/.23);
  const age = Math.max(0,t-.44);
  const pawLift=.10*ease(t/.08)*(1-ease((t-.44)/.13));
  const rearAngle=.56*ease(t/.10)*(1-ease((t-.43)/.14));
  const headTuck=.46*ease(t/.09)*(1-ease((t-.135)/.045));
  // Rotate the muzzle around the planted hind feet.
  const forward=.65-headTuck+.25, up=.425-.12*headTuck-.05;
  const reach=forward*Math.cos(rearAngle)-up*Math.sin(rearAngle)-.25;
  const muzzleHeight=.05+forward*Math.sin(rearAngle)+up*Math.cos(rearAngle);
  const releaseAngle=.56*(1-ease(.01/.14));
  const releaseReach=.90*Math.cos(releaseAngle)-.375*Math.sin(releaseAngle)-.25;
  const releaseHeight=.05+.90*Math.sin(releaseAngle)+.375*Math.cos(releaseAngle);
  const x = start+facing*((age>0?releaseReach:reach*Math.cos(yaw))+9*age);
  const height = (age>0?releaseHeight:muzzleHeight)+2.5*age-9*age*age;
  const step = (from,to) => Math.sin(Math.PI*Math.max(0,Math.min(1,(t-from)/(to-from))));
  const hindLeft=.10*(step(.19,.28)+step(.35,.43));
  const hindRight=.10*(step(.275,.36)+step(.425,.51));
  const swirl=ease((t-.18)/.044)*(1-ease((t-.392)/.048));
  return {hindLeft,hindRight,swirl,yaw, rearAngle, pawLift, headTuck, x, height, depth:reach*Math.sin(yaw), spin:yaw+18*age,
    released:t>=.44, visible:t>=.16 && height>.13, done:t>=.60};
}

export function startThrow(start,facing) {
  let elapsed=0, hit=false;
  return function update(dt, enemy, onHit=()=>{}) {
    const next=elapsed+Math.max(0,dt);
    // Intersect the interval inside the horizontal hurtbox with the flight arc.
    const release=throwPose(.44,start,facing);
    const arrival=.44+(enemy.x-release.x)*facing/9;
    const margin=(enemy.halfWidth+.13)/9;
    const first=Math.max(.44,elapsed,arrival-margin);
    const last=Math.min(next,arrival+margin,.44+(2.5+Math.sqrt(6.25+36*(release.height-.13)))/18);
    if (!hit && first<=last) {
      const heights=[first,last,Math.max(first,Math.min(last,.44+2.5/18))]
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
