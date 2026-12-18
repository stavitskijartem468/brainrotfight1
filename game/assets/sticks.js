const Zone = Object.freeze({ neutral: -1, left: 0, up: 1, down: 2, right: 3 });

function sampleStick(dx, dy, radius, deadZone = 0.11) {
  const x = dx / radius, y = dy / radius;
  const length = Math.hypot(x, y);
  const zone = length <= deadZone ? Zone.neutral :
    Math.abs(x) > Math.abs(y) ? (x < 0 ? Zone.left : Zone.right) :
      (y < 0 ? Zone.up : Zone.down);
  return { x: x / Math.max(1, length), y: y / Math.max(1, length), zone };
}

function bindStick(element, { layout, fromCenter = false, deadZone = 0.11, onSample, onZone, onLift, onCancel }) {
  let pointer = null, origin, previous, radius;
  const handlers = {
    pointerdown(event) {
      if(typeof active!=='undefined'&&!active)return;
      const geometry=layout();
      const {x,y,grip}=geometry;
      radius=geometry.radius;
      if (pointer !== null || Math.hypot(event.clientX - x, event.clientY - y) > grip) return;
      pointer = event.pointerId;
      origin = fromCenter ? [x,y] : [event.clientX,event.clientY];
      previous = undefined;
      element.setPointerCapture(pointer);
      handlers.pointermove(event);
    },
    pointermove(event) {
      if (event.pointerId !== pointer) return;
      for (const point of [...(event.getCoalescedEvents?.() || []), event]) {
        const sample = sampleStick(point.clientX - origin[0], point.clientY - origin[1], radius, deadZone);
        onSample?.(sample,event.type);
        if (sample.zone !== previous) {
          previous = sample.zone;
          onZone?.(sample.zone);
        }
      }
    },
    pointerup(event) {
      if (event.pointerId !== pointer) return;
      if(event.type==="pointerup") handlers.pointermove(event);
      pointer = null;
      onSample?.({ x: 0, y: 0, zone: Zone.neutral }, "release");
      if(event.type==="pointerup") onLift?.();
      else onCancel?.();
    }
  };
  handlers.pointercancel = handlers.lostpointercapture = handlers.pointerup;
  element.resetStick=()=>{
    if(pointer===null)return;
    const token=pointer;
    handlers.pointerup({pointerId:token,type:'pointercancel'});
    if(element.hasPointerCapture(token))element.releasePointerCapture(token);
  };
  for (const [type, handler] of Object.entries(handlers)) element.addEventListener(type, handler);
  return () => {
    for (const [type, handler] of Object.entries(handlers)) element.removeEventListener(type, handler);
    if (pointer !== null && element.hasPointerCapture(pointer)) element.releasePointerCapture(pointer);
    pointer = null;
  };
}

function createCast({ abilities, onRelease, onProgress, windows = [0.60, 0.42, 0.38], cooldown = 0.8 }) {
  let active = null, last = Zone.neutral, held = false, needsCenter = false, readyAt = -Infinity;
  function finish(now, reason) {
    const cast = active;
    active = null;
    readyAt = now + cooldown;
    needsCenter = held;
    if (cast.count >= 2) onRelease({ ...cast, reason });
    onProgress?.(null);
  }
  return {
    zone(zone, now) {
      held = true;
      const previous = last;
      last = zone;
      if (zone === Zone.neutral) {
        if (!active) needsCenter = false;
        return;
      }
      if (zone === previous || needsCenter) return;
      if (active && now > active.deadline) {
        finish(now, 'timeout');
        return;
      }
      if (!active) {
        const ability = abilities.find(item => item.sequence[0] === zone);
        if (!ability) return;
        if (now < readyAt) {
          needsCenter = true;
          return;
        }
        active = { ability, count: 0 };
      }
      const { sequence } = active.ability;
      if (sequence[active.count] !== zone || (active.count === 3 && previous !== sequence[2])) return;
      active.count++;
      onProgress?.({ ability: active.ability, count: active.count });
      if (active.count === sequence.length) finish(now, 'complete');
      else active.deadline = now + windows[active.count - 1];
    },
    advance(now) {
      if (active && now >= active.deadline) finish(now, 'timeout');
    },
    lift(now) {
      held = false;
      if (active) finish(now, 'lift');
      last = Zone.neutral;
      needsCenter = false;
    }
  };
}

function createDodge({ onDodge, onProgress }) {
  let sequence, step, last, side;
  return {
    reset() {
      sequence = null;
      step = 0;
      last = Zone.neutral;
    },
    zone(zone) {
      if (zone === last || step === 3) return;
      last = zone;
      if (zone === Zone.neutral) return;
      if (!step) {
        if (zone !== Zone.left && zone !== Zone.right) return;
        side = zone === Zone.right ? 'left' : 'right';
        sequence = [zone, Zone.down, side === 'left' ? Zone.left : Zone.right];
      }
      if (zone !== sequence[step]) {
        if (step === 1) {
          step = 0;
          onProgress?.(0, side);
        }
        return;
      }
      step = (step || 0) + 1;
      onProgress?.(step, side);
      if (step === 3) onDodge(side);
    }
  };
}

