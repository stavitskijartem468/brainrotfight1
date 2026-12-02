// Standard Gamepad mapping, with a dead zone for the left stick.
export function verticalInput(pad) {
  const axis = pad?.axes?.[1] ?? 0;
  return {down: !!pad?.buttons?.[13]?.pressed || axis > .55,
          up: !!pad?.buttons?.[12]?.pressed || axis < -.55};
}

export function createVerticalMovement() {
  let crouch = 0, jump = null, previousUp = false;
  return function update(dt, {up, down}) {
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError('Invalid frame duration');
    if (jump === null && up && !previousUp && !down) jump = 0;
    previousUp = up;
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
