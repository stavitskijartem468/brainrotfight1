// Standard Gamepad mapping, with a dead zone for the left stick.
export function verticalInput(pad) {
  const axis = pad?.axes?.[1] ?? 0;
  const horizontal=(pad?.buttons?.[15]?.pressed?1:0)-(pad?.buttons?.[14]?.pressed?1:0) || (Math.abs(pad?.axes?.[0]??0)>.55?Math.sign(pad.axes[0]):0);
  return {horizontal, down: !!pad?.buttons?.[13]?.pressed || axis > .55,
          up: !!pad?.buttons?.[12]?.pressed || axis < -.55};
}

export function createVerticalMovement() {
  let cross=null;
  let crouch = 0, jump = null, previousUp = false;
  return function update(dt, {up, down, horizontal=0}, nearby) {
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError('Invalid frame duration');
    if (!cross && jump === null && up && !previousUp && !down) {
      const direction=nearby && Math.sign(nearby.opponentX-nearby.x);
      if (direction && direction===horizontal && nearby.gap<=.14*nearby.height) {
        cross={...nearby,time:0,direction};
      } else jump=0;
    }
    previousUp = up;
    if (cross) {
      cross.time=Math.min(.68,cross.time+dt);
      const u=Math.min(1,Math.max(0,(cross.time-.04)/.48));
      const done=cross.time>=.68;
      const progress=u*u*u*(10+u*(-15+6*u));
      const arc=Math.sin(Math.PI*u)**2;
      const lift=.5*cross.opponentHeight*arc;
      const foregroundOffset=(cross.foregroundClearance ?? .45*Math.max(cross.height,cross.opponentHeight))*arc;
      const result={clip:'JumpOver',time:cross.time,airborne:u>0&&u<1,
        x:cross.x+2*(cross.opponentX-cross.x)*progress,
        lift,heightFraction:lift/cross.height,foregroundOffset,
        cameraLift:lift*.20,
        facing:done?-cross.direction:cross.direction,done,crouchBlend:0,hoverWeight:1};
      if(done){cross=null;crouch=0;}
      return result;
    }
    if (jump !== null) {
      jump += dt;
      if (jump < .60) {
        const flight = Math.max(0,Math.min(1,(jump-.12)/.36));
        return {clip:'HalfJump', time:jump, heightFraction:2*flight*(1-flight),
                hoverWeight:1-4*flight*(1-flight), airborne:flight>0 && flight<1, crouchBlend:crouch*Math.max(0,1-jump/.12)};
      }
      dt=jump-.60;
      jump=null;
      crouch=0;
    }
    crouch=Math.max(0,Math.min(1,crouch+(down?1:-1)*dt/.16));
    return {clip:crouch?'GroundPress':null,time:crouch*.16,
            heightFraction:0,hoverWeight:1-crouch*crouch*(3-2*crouch),airborne:false,crouchBlend:0};
  };
}
