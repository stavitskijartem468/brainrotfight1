const roll=(()=>{// Axis coordinates increase in the fighter's initial forward direction.
// All lengths use the GLB's native units. Clip time is in seconds.
const cycle = .31, radius = .43;
const rollDuration = .24, turnDistance = 1.4;
const smooth = x => x*x*(3-2*x);

function startRoll(start, facing = 1, visibleWidth = 5.2) {
  const speed = visibleWidth / (2 * rollDuration);
  let x = start, phase = 'jump', age = 0, angle = 0, fromAngle = 0;
  let passed = false, hit = false;
  function recover() {
    phase = 'brake';
    age = 0;
    fromAngle = angle;
  }
  function sample() {
    let clip = 'RollHop', time = age, yaw = 0;
    if (phase === 'roll' || phase === 'brake') {
      clip = 'RollCycle';
      time = ((angle % 1) + 1) % 1 * cycle;
    }
    if (phase === 'rise' || phase === 'done') {
      clip = 'RollStand';
      time = phase === 'done' ? .12 : age;
      yaw = passed ? Math.PI*smooth(time/.12) : 0;
    }
    return {x, clip, time, yaw, hit, passed, rolling: phase === 'roll', done: phase === 'done',
      facing: passed && phase === 'done' ? -facing : facing};
  }
  return {sample, update(dt, enemy, onHit = () => {}) {
    // enemy supplies the ground-axis center, half width and hurtbox bottom.
    while (dt > 1e-8 && phase !== 'done') {
      let limit = {jump:.22, roll:rollDuration, brake:.07, rise:.12}[phase];
      let step = Math.min(dt, limit-age);
      if (phase === 'roll') {
        const near = (enemy.x-x)*facing-enemy.halfWidth-radius;
        const far = (enemy.x-x)*facing+enemy.halfWidth+radius;
        const distance = speed*step;
        if (enemy.bottom <= .82 && far >= 0 && near <= distance) {
          step = Math.max(0,near)/speed;
          x += facing*speed*step;
          angle += speed*step/turnDistance;
          hit = true;
          onHit();
          dt -= step;
          recover();
          continue;
        }
        if (far >= 0 && far <= distance && enemy.bottom > .82) {
          x += facing*far;
          angle += far/turnDistance;
          passed = true;
          dt -= far/speed;
          recover();
          continue;
        }
        x += facing*distance;
        angle += speed*step/turnDistance;
      }
      age += step;
      dt -= step;
      if (phase === 'brake') angle = fromAngle+(Math.round(fromAngle)-fromAngle)*smooth(age/.07);
      if (age >= limit-1e-8) {
        if (phase === 'roll') recover();
        else {
          phase = {jump:'roll', brake:'rise', rise:'done'}[phase];
          age = 0;
        }
      }
    }
    return sample();
  }};
}

// Ground-level wake in arena coordinates for a line or particle renderer.
function rollWake(state, elapsed) {
  if (!state.rolling) return [];
  return Array.from({length: 7}, (_, strand) =>
    Array.from({length: 39}, (_, index) => {
      const along = index / 38;
      const phase = elapsed * 47.4 + strand * .86 + along * 5.7;
      const behind = .18 + along * .54 + Math.sin(phase) * .065 * (1-along);
      const height = .065 + along * .032 - Math.cos(phase) * (.061-.045*along);
      return {x: state.x - state.facing * behind, height, opacity: .51 * (1-along)};
    })
  );
}
;return {startRoll,rollWake}})();
const coconutThrow=(()=>{// Apply yaw relative to the fighter's initial orientation.
function ease(t) {
  const u=Math.max(0,Math.min(1,t));
  return u*u*(3-2*u);
}

function throwPose(t, start, facing) {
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

function startThrow(start,facing) {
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
;return {throwPose,startThrow}})();
const comet=(()=>{// Axis units match Coconut-walk.glb. target is the opponent's center at launch.
function cometPose(seconds, start, target, halfWidth = .12) {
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

function startComet(start, target, halfWidth = .12) {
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
;return {cometPose,startComet}})();
const bite=(()=>{const clamp = (value) => Math.min(1, Math.max(0, value));

function ramp(time, start, end) {
  const x = clamp((time - start) / (end - start));
  return x * x * (3 - 2 * x);
}

function biteHeight(feetY, targetHeight, spec) {
  return feetY + targetHeight * (0.5 - spec.hitBelowMidpoint);
}

function bitePose(time, modelHeight, strikeOffset, spec) {
  const rise = ramp(time, spec.riseStart, spec.riseEnd);
  const dive = ramp(time, spec.diveStart, spec.hit);
  const recover = ramp(time, spec.recoverStart, spec.recoverEnd);
  const prep = ramp(time, spec.riseStart, spec.preTurnEnd);
  const windup = ramp(time, spec.preTurnEnd, spec.windupEnd);
  const jaw = windup * (1 - ramp(time, spec.snapStart, spec.hit));
  const head = (windup - spec.preTurnWeight * prep * (1 - windup)) * (1 - recover);
  return {
    offset: {
      x: strikeOffset.x * dive * (1 - recover),
      y: (rise * modelHeight * spec.liftHeights * (1 - dive) + strikeOffset.y * dive) * (1 - recover),
      z: strikeOffset.z * dive * (1 - recover),
    },
    weights: [jaw, head, jaw * head],
  };
}

function createBiteAbility(spec, modelHeight, adapter) {
  let active;
  return {
    activate(target) {
      if (active || !adapter.canBite(target)) return false;
      const {x, z, feetY, height} = adapter.targetBounds(target);
      const point = {x, y: biteHeight(feetY, height, spec), z};
      const strikeOffset = adapter.strikeOffset(point, spec.hit);
      active = {target, point, strikeOffset, time: 0};
      return true;
    },
    update(deltaSeconds) {
      if (!active) return;
      if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
        throw new RangeError("deltaSeconds must be finite and nonnegative");
      }
      const {time, strikeOffset, point, target} = active;
      active.time += deltaSeconds;
      if (time < spec.hit && active.time >= spec.hit) {
        adapter.setPose(bitePose(spec.hit, modelHeight, strikeOffset, spec));
        adapter.onBite(target, point);
      }
      adapter.setPose(bitePose(active.time, modelHeight, strikeOffset, spec));
      if (active.time >= spec.recoverEnd) active = undefined;
    },
  };
}
;return {biteHeight,bitePose,createBiteAbility}})();

const rocket_ability=(()=>{const clamp = (value) => Math.min(1, Math.max(0, value));

function smoothstep(value) {
  const x = clamp(value);
  return x * x * (3 - 2 * x);
}

function liftAt(time, modelHeight, spec) {
  const rise = smoothstep((time - spec.riseStart) / spec.riseDuration);
  const fall = smoothstep((time - spec.returnStart) / spec.returnDuration);
  return modelHeight * spec.liftHeights * (rise - fall);
}

// A positive value turns from the base facing toward the camera.
function cameraYawAt(time, spec) {
  const end = spec.returnStart + spec.returnDuration;
  const turn = smoothstep((time - spec.turnStart) / spec.turnDuration);
  const unwind = smoothstep((time - spec.turnReturnStart) / (end - spec.turnReturnStart));
  return spec.cameraTurnDegrees * (turn - unwind);
}

function projectilePosition(start, end, progress, modelHeight, arcHeights = 0.32) {
  const u = clamp(progress);
  const arc = modelHeight * 4 * u * (1 - u) * arcHeights;
  return {
    x: start.x + (end.x - start.x) * u,
    y: start.y + (end.y - start.y) * u + arc,
    z: start.z + (end.z - start.z) * u,
  };
}

// The game keeps the Hover clip running on a child of the lift transform.
// The adapter supplies the two muzzle positions and nearby floor impact points.
function createRocketAbility(spec, modelHeight, adapter, applyExtraPose) {
  const end = spec.returnStart + spec.returnDuration;
  const events = spec.shots.flatMap((shot, index) => [
    {time: shot.launch, index, launch: true},
    {time: shot.launch + shot.travel, index, launch: false},
  ]).sort((a, b) => a.time - b.time);
  let active = null;

  function setPose(time) {
    adapter.setLift(liftAt(time, modelHeight, spec));
    adapter.setCameraYaw(cameraYawAt(time, spec));
    applyExtraPose?.(time);
  }

  return {
    activate(target) {
      if (active || !adapter.isInFront(target)) return false;
      active = {
        time: 0,
        nextEvent: 0,
        shots: spec.shots.map((shot) => ({...shot, projectile: null, hit: false})),
        target,
      };
      return true;
    },

    update(deltaSeconds) {
      if (!active) return;
      if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
        throw new RangeError("deltaSeconds must be finite and nonnegative");
      }
      active.time += deltaSeconds;

      while (active.nextEvent < events.length && events[active.nextEvent].time <= active.time) {
        const event = events[active.nextEvent++];
        const shot = active.shots[event.index];
        if (event.launch) {
          setPose(event.time);
          const start = {...adapter.muzzlePosition(event.index)};
          const impact = {...adapter.impactPosition(active.target, shot.impactSide)};
          shot.projectile = {start, impact, visual: adapter.launch(start, event.index, spec.rocketScale)};
        } else {
          const {impact, visual} = shot.projectile;
          adapter.explode(visual, impact);
          shot.hit = true;
        }
      }

      setPose(active.time);
      for (const shot of active.shots) {
        if (!shot.projectile || shot.hit) continue;
        const {start, impact, visual} = shot.projectile;
        const progress = (active.time - shot.launch) / shot.travel;
        const position = projectilePosition(start, impact, progress, modelHeight, spec.arcHeights);
        const ahead = projectilePosition(start, impact, progress + 0.01, modelHeight, spec.arcHeights);
        adapter.moveProjectile(visual, position, ahead);
      }

      if (active.time >= end && active.shots.every((shot) => shot.hit)) active = null;
    },
  };
}
;return {liftAt,cameraYawAt,projectilePosition,createRocketAbility}})();
const tail_strike=(()=>{function ramp(time, start, end) {
  const x = Math.min(1, Math.max(0, (time - start) / (end - start)));
  return x * x * (3 - 2 * x);
}

function tailStrikePose(time, modelHeight, distance, spec) {
  const drop = ramp(time, spec.dropStart, spec.dropEnd);
  const spin = ramp(time, spec.spinStart, spec.spinEnd);
  const lunge = ramp(time, spec.spinStart, spec.hit);
  const recover = ramp(time, spec.spinEnd, spec.recoverEnd);
  const windup = ramp(time, spec.windupStart, spec.windupEnd);
  const whip = ramp(time, spec.windupEnd, spec.hit);
  const tailSettle = ramp(time, spec.hit, spec.whipEnd);
  const bankSettle = ramp(time, spec.hit, spec.spinEnd);
  const vortexIn = ramp(time, spec.windupStart, spec.windupStart + 0.045);
  const vortexOut = ramp(time, spec.vortexEnd - 0.095, spec.vortexEnd);
  return {
    bendDegrees: spec.bendDegrees * (-0.72 * windup * (1 - whip) + whip * (1 - tailSettle)),
    bankDegrees: spec.bankDegrees * (-0.8 * windup * (1 - whip) + whip * (1 - bankSettle)),
    vortexStrength: vortexIn * (1 - vortexOut),
    heightOffset: -drop * modelHeight * spec.dropHeights * (1 - recover),
    forwardOffset: distance * lunge * (1 - spec.returnFraction * recover),
    yawDegrees: 360 * spin,
  };
}

function createTailStrike(spec, modelHeight, adapter) {
  let active;
  return {
    activate(target) {
      if (active || !adapter.canStrike(target)) return false;
      const distance = adapter.lungeDistance(target);
      active = {target, distance, time: 0};
      return true;
    },

    update(deltaSeconds) {
      if (!active) return;
      if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
        throw new RangeError("deltaSeconds must be finite and nonnegative");
      }
      const {time, distance, target} = active;
      active.time += deltaSeconds;

      if (time < spec.hit && active.time >= spec.hit) {
        adapter.setPose(tailStrikePose(spec.hit, modelHeight, distance, spec));
        adapter.onTailHit(target);
      }

      adapter.setPose(tailStrikePose(active.time, modelHeight, distance, spec));
      if (active.time >= spec.recoverEnd) {
        adapter.finish(distance * (1 - spec.returnFraction));
        active = undefined;
      }
    },
  };
}
;return {tailStrikePose,createTailStrike}})();
const basic_attack=(()=>{// Buttons use standard gamepad positions: west, north, south, east.
const gamepadButtons = [2,3,0,1];
function startBasic(moves, index) {
  const move=moves[index];
  let elapsed=0;
  return function update(seconds, gap, targetBottom, targetTop, onHit) {
    const next=Math.min(move.duration,elapsed+Math.max(0,seconds));
    if(elapsed<move.hit && next>=move.hit && gap<=move.reach && gap>=-.2 &&
       targetBottom<=move.level && targetTop>=move.level) onHit();
    elapsed=next;
    return {clip:move.clip,time:elapsed,done:elapsed>=move.duration};
  };
}
;return {gamepadButtons,startBasic}})();
const heavy_rocket=(()=>{const {liftAt}=rocket_ability;

function ramp(time, start, end) {
  const x = Math.min(1, Math.max(0, (time - start) / (end - start)));
  return x * x * (3 - 2 * x);
}

function heavyRocketPitch(time, spec) {
  const launch = spec.shots[0].launch;
  const lean = ramp(time, spec.leanStart, launch);
  const recoil = ramp(time, launch, launch + spec.recoilDuration);
  const recover = ramp(time, spec.returnStart, spec.returnStart + spec.returnDuration);
  return (spec.leanDegrees * lean + spec.recoilDegrees * recoil) * (1 - recover);
}

function createHeavyRocketAbility(spec, {height, length}, adapter) {
  const shot = spec.shots[0];
  const ignition = shot.launch + spec.dropDuration;
  const impactTime = shot.launch + shot.travel;
  const recover = spec.returnStart + spec.returnDuration;
  let active;

  function setPose(time) {
    adapter.setLift(liftAt(time, height, spec));
    adapter.setPitch(heavyRocketPitch(time, spec));
  }

  return {
    activate(target) {
      if (active || !adapter.isInFront(target)) return false;
      active = {target, time: 0};
      return true;
    },

    update(deltaSeconds) {
      if (!active) return;
      if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
        throw new RangeError("deltaSeconds must be finite and nonnegative");
      }
      active.time += deltaSeconds;
      const {time, target} = active;
      if (time >= shot.launch && !active.rocket) {
        setPose(shot.launch);
        const release = {...adapter.muzzlePosition(0)};
        const start = {...release, y: release.y - height * spec.dropHeights};
        const impact = {...adapter.impactPosition(target, shot.impactSide), y: start.y};
        const visual = adapter.launch(release, 0, length * spec.rocketLengthFraction);
        active.rocket = {release, start, impact, visual, powered: false, hit: false};
      }

      const rocket = active.rocket;
      if (rocket && !rocket.hit) {
        const {release, start, impact, visual} = rocket;
        if (time < ignition) {
          const fall = ramp(time, shot.launch, ignition);
          const position = {...release, y: release.y + (start.y - release.y) * fall};
          adapter.moveProjectile(visual, position, {...impact, y: position.y}, spec.leanDegrees * (1 - fall));
        } else {
          if (!rocket.powered) {
            adapter.moveProjectile(visual, start, impact, 0);
            adapter.setTurbine(visual, true);
            rocket.powered = true;
          }
          if (time >= impactTime) {
            adapter.moveProjectile(visual, impact, {x: 2 * impact.x - start.x, y: impact.y, z: 2 * impact.z - start.z}, 0);
            adapter.explode(visual, impact);
            rocket.hit = true;
          } else {
            const progress = (time - ignition) / (impactTime - ignition);
            const position = {
              x: start.x + (impact.x - start.x) * progress,
              y: start.y,
              z: start.z + (impact.z - start.z) * progress,
            };
            adapter.moveProjectile(visual, position, impact, 0);
          }
        }
      }

      setPose(time);
      if (time >= Math.max(impactTime, recover)) active = undefined;
    },
  };
}
;return {heavyRocketPitch,createHeavyRocketAbility}})();
const spec_bite={
  "riseStart": 0.0782,
  "preTurnEnd": 0.1311,
  "preTurnWeight": 0.36,
  "riseEnd": 0.1311,
  "liftHeights": 0.5,
  "windupEnd": 0.253,
  "diveStart": 0.1311,
  "snapStart": 0.253,
  "hit": 0.276,
  "recoverStart": 0.3036,
  "recoverEnd": 0.5428,
  "headTurnDegrees": -30,
  "jawOpenDegrees": 31,
  "hitBelowMidpoint": 0.2,
  "hoverSpeed": 2,
  "previewDuration": 1.1
}
;
const spec_heavy_rocket={
  "riseStart": 0.08,
  "riseDuration": 0.14,
  "liftHeights": 0.85,
  "leanStart": 0.16,
  "leanDegrees": 25,
  "recoilDegrees": 7,
  "recoilDuration": 0.03,
  "returnStart": 0.35,
  "returnDuration": 0.18,
  "hoverSpeed": 2,
  "shots": [
    {
      "launch": 0.29,
      "travel": 0.31,
      "impactSide": 0.65
    }
  ],
  "previewDuration": 1.5,
  "rocketLengthFraction": 0.25,
  "dropDuration": 0.12,
  "dropHeights": 1.96
}
;
const spec_rocket_ability={
  "riseStart": 0.04,
  "riseDuration": 0.09,
  "liftHeights": 1,
  "hoverSpeed": 2,
  "turnStart": 0.055,
  "turnDuration": 0.085,
  "cameraTurnDegrees": 30,
  "turnReturnStart": 0.45,
  "rocketScale": 1.5,
  "shots": [
    {
      "launch": 0.14,
      "travel": 0.16,
      "impactSide": -1.5
    },
    {
      "launch": 0.24,
      "travel": 0.16,
      "impactSide": 0.65
    },
    {
      "launch": 0.34,
      "travel": 0.16,
      "impactSide": -0.65
    },
    {
      "launch": 0.44,
      "travel": 0.16,
      "impactSide": 1.5
    }
  ],
  "returnStart": 0.45,
  "returnDuration": 0.15,
  "previewDuration": 1.1
}
;
const spec_tail_strike={
  "dropStart": 0.0756,
  "dropEnd": 0.1344,
  "dropHeights": 0.55,
  "spinStart": 0.1428,
  "hit": 0.2646,
  "spinEnd": 0.3864,
  "recoverEnd": 0.5712,
  "returnFraction": 0.5,
  "hoverSpeed": 2,
  "bendDegrees": 62,
  "bankDegrees": 24,
  "windupStart": 0.1008,
  "windupEnd": 0.1806,
  "whipEnd": 0.3192,
  "vortexEnd": 0.4956,
  "previewDuration": 1.1
}
;
const basics=[[
  {name:'Тычок носом',clip:'NoseJab',duration:.18,hit:.075,reach:.13,level:.55,advance:.045,head:.105},
  {name:'Шлепок лапой',clip:'PawTap',duration:.22,hit:.095,reach:.10,level:.35,advance:.08,paw:.36,lift:.22},
  {name:'Низкая подсечка',clip:'PawSweep',duration:.24,hit:.11,reach:.11,level:.12,advance:.10,sweep:.37},
  {name:'Толчок скорлупой',clip:'ShellCheck',duration:.27,hit:.125,reach:.14,level:.48,advance:.20,yaw:.77}
],[
  {name:'Тычок рылом',clip:'SnoutJab',duration:.18,hit:.075,reach:.13,level:.58,advance:.12},
  {name:'Щелчок челюстью',clip:'JawSnap',duration:.22,hit:.105,reach:.10,level:.52,advance:.065,jaw:.57},
  {name:'Толчок крылом',clip:'WingCheck',duration:.28,hit:.13,reach:.12,level:.45,advance:.18,yaw:1.04,bank:.15},
  {name:'Подбив рылом',clip:'SnoutLift',duration:.25,hit:.11,reach:.11,level:.76,advance:.075,pitch:.16}
]];
// Standard Gamepad mapping, with a dead zone for the left stick.
function verticalInput(pad) {
  const axis = pad?.axes?.[1] ?? 0;
  const horizontal=(pad?.buttons?.[15]?.pressed?1:0)-(pad?.buttons?.[14]?.pressed?1:0) || (Math.abs(pad?.axes?.[0]??0)>.55?Math.sign(pad.axes[0]):0);
  return {horizontal, down: !!pad?.buttons?.[13]?.pressed || axis > .55,
          up: !!pad?.buttons?.[12]?.pressed || axis < -.55};
}

function createVerticalMovement() {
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
      const arc=16*u*u*(1-u)*(1-u);
      const lift=.5*cross.height*arc;
      const result={clip:'JumpOver',travelDirection:cross.direction,time:cross.time,airborne:u>0&&u<1,
        x:cross.x+2*(cross.opponentX-cross.x)*progress,
        heightFraction:lift/cross.height,cameraLift:lift*.20,
        foregroundOffset:.65*Math.max(cross.height,cross.opponentHeight)*arc,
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

// Axis positions and both standing heights use the same arena units.
function startSideThrow(attacker, victim, attackerHeight, victimHeight, groundSweep=false) {
  const facing=Math.sign(victim-attacker);
  if (!facing || !(attackerHeight>0 && victimHeight>0)) throw new RangeError('Invalid throw placement');
  let elapsed=0;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const smooth=x=>x*x*(3-2*x);
  return function update(dt) {
    if (!Number.isFinite(dt) || dt<0) throw new RangeError('Invalid frame duration');
    elapsed=Math.min(1.04,elapsed+dt);
    const flight=clamp((elapsed-.14)/.42);
    const arc=16*flight*flight*(1-flight)*(1-flight);
    const cross=smooth(flight), turn=smooth(clamp((elapsed-.24)/.32));
    const done=elapsed>=1.04;
    const strike=smooth(clamp(elapsed/.14))*(1-smooth(clamp((elapsed-.16)/.16)));
    return {
      strike,attackerDip:(groundSweep?-.045:-.24)*attackerHeight*strike,
      victimX:victim+(attacker-victim)*cross,
      attackerX:attacker+(victim-attacker)*smooth(clamp((elapsed-.20)/.34))+facing*.22*victimHeight*strike,
      lift:.5*victimHeight*arc,
      foregroundOffset:.65*Math.max(attackerHeight,victimHeight)*arc,
      attackerYaw:Math.PI*turn,
      attackerClip:'LowTripStrike',attackerTime:Math.min(elapsed,.68),clip:'ThrownOver',time:elapsed,done,
      attackerFacing:done?-facing:facing,victimFacing:done?facing:-facing
    };
  };
}

const reactions = {
  weak:   {clip:'HitWeak',   impact:.05, hold:0,   recovery:.13, distance:0,   angles:[4,5,3]},
  medium: {clip:'HitMedium', impact:.06, hold:.10, recovery:.16, distance:.38, angles:[10,12,7]},
  strong: {clip:'HitStrong', impact:.08, hold:.20, recovery:.22, distance:.84, angles:[19,23,14]}
};

function startHitReaction(strength, facing, height, fighter) {
  const longFall=[2,4,5,7].includes(fighter);
  const strong=strength==='strong'&&fighter!==undefined;
  const spec=strong?{...reactions.strong,hold:0,recovery:longFall?.82:.60,distance:fighter===0?0:.18}:reactions[strength];
  if (!spec || ![1,-1].includes(facing) || !(height>0)) throw new RangeError('Invalid hit reaction');
  let elapsed=0;
  const end=spec.impact+spec.recovery;
  const push=t=>1-(1-Math.min(t/(strong?(longFall?.20:.26):spec.impact),1))**2;
  return function update(dt, input, move) {
    if (!Number.isFinite(dt) || dt<0) throw new RangeError('Invalid frame duration');
    const before=elapsed;
    elapsed=Math.min(end,elapsed+dt);
    move?.(input,dt);
    const clipTime=elapsed+(elapsed>=spec.impact?spec.hold:0);
    return {clip:spec.clip,time:clipTime,dx:-facing*height*spec.distance*(push(elapsed)-push(before)),
      baseAnimationDt:dt, frozen:false,done:elapsed>=end};
  };
}
