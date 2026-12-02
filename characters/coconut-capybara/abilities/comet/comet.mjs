// Axis units match Coconut-walk.glb. target is the opponent's center at launch.
export function cometPose(seconds, start, target, halfWidth = .12) {
  const facing = Math.sign(target-start) || 1;
  const retreat = start-facing*.58;
  const contact = target-facing*(halfWidth+.43);
  const clamp = x => Math.min(1,Math.max(0,x));
  const smooth = x => x*x*(3-2*x);
  const jump = clamp(seconds/.20);
  const flight = clamp((seconds-.25)/.23);
  const landing = smooth(clamp((seconds-.48)/.12));
  const travel = flight*flight;
  const lift = .786*(1-(1-jump)**2);
  const x = start+(retreat-start)*smooth(jump)+(contact-retreat)*travel;
  const height = lift*(1-travel)+.11*travel*(1-landing);
  const turns = 2*(.25*flight+.75*travel);
  const clip = seconds < .20 || seconds >= .48 ? 'RollStand' : 'RollCycle';
  const time = seconds < .20 ? .12*(1-smooth(jump)) :
    seconds >= .48 ? .12*landing : .31*(turns%1);
  const glow = smooth(clamp((seconds-.15)/.1))*(1-landing);
  return {x,height,clip,time,glow,flight,done:seconds>=.60};
}

export function startComet(start, target, halfWidth = .12) {
  let elapsed = 0;
  let struck = false;
  return function update(dt, enemy, onHit = () => {}) {
    const next = Math.min(.60, elapsed + Math.max(0,dt));
    if (!struck && next >= .25 && elapsed <= .48) {
      const first = cometPose(Math.max(.25,elapsed),start,target,halfWidth);
      const last = cometPose(Math.min(.48,next),start,target,halfWidth);
      // Sweep the shell center against the expanded opponent bounds.
      let enter = 0, exit = 1;
      const axes = [
        [first.x,last.x,enemy.x-enemy.halfWidth-.431,enemy.x+enemy.halfWidth+.431],
        [first.height+.38,last.height+.38,enemy.bottom-.34,enemy.top+.34]
      ];
      for (const [a,b,low,high] of axes) {
        if (Math.abs(b-a)<1e-8) {
          if (a<low || a>high) exit = -1;
        } else {
          const u=(low-a)/(b-a), v=(high-a)/(b-a);
          enter=Math.max(enter,Math.min(u,v));
          exit=Math.min(exit,Math.max(u,v));
        }
      }
      if (enter<=exit) { struck=true; onHit(); }
    }
    elapsed=next;
    return cometPose(elapsed,start,target,halfWidth);
  };
}
