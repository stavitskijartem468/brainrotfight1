// Appended to pvp.js by integrate.py. Protocol and control encoding stay host-owned.
const stepMs = 1000 / 30;
let bufferedPvP = false;
let lastPvPText = '';
try {
  bufferedPvP = localStorage.pvpBuffered === '1';
  lastPvPText = localStorage.lastPvPText || '';
} catch {}

class PlaybackClock {
  constructor() {
    this.deadline = null;
    this.buffer = 1;
    this.jitter = 0;
    this.starved = 0;
    this.waiting = false;
    this.lastChange = 0;
  }
  receive(t) {
    if (this.deadline === null) {
      this.deadline = t + stepMs;
      this.lastChange = t;
    } else {
      this.jitter += (Math.abs(t - this.arrival - stepMs) - this.jitter) / 16;
    }
    this.arrival = t;
  }
  due(t, size, busy, cap=6) {
    if (this.deadline === null) return 0;
    if (!busy && t - this.lastChange >= 2000) {
      const target = this.jitter > 25 ? 3 : this.jitter > 10 ? 2 : 1;
      const delta = Math.sign(target - this.buffer);
      this.buffer += delta;
      this.deadline += delta * stepMs;
      this.lastChange = t;
    }
    const steps = Math.max(0, 1 + Math.floor((t - this.deadline) / stepMs));
    if (!size && steps && !this.waiting) {
      this.starved++;
      this.waiting = true;
    }
    if (size) this.waiting = false;
    return Math.min(size, steps, cap);
  }
}
function netcodeButtons(){
  const mode = menuButton('', () => {
    bufferedPvP = !bufferedPvP;
    try { localStorage.pvpBuffered = bufferedPvP ? '1' : '0' } catch {}
    label();
  });
  function label(){ mode.textContent = bufferedPvP ? 'WebSocket 2.0 · буфер' : 'Legacy PvP' }
  label();
  if (lastPvPText) menuButton('Отчёт PvP', async () => {
    try {
      await navigator.clipboard.writeText(lastPvPText);
      mode.textContent = 'Отчёт скопирован';
      setTimeout(label, 1400);
    } catch {
      const field = document.createElement('textarea');
      field.readOnly = true;
      field.value = lastPvPText;
      menu.append(field);
      field.focus();
      field.select();
    }
  });
}
function saveNetReport(s) {
  const clock = s.clock;
  const report = {
    mode: clock ? 'buffered-ws' : 'legacy',
    seat: s.seat, received: s.received, processed: s.tick, peak: s.peak,
    jitter_ms: clock?.jitter, buffer_ticks: clock?.buffer, underruns: clock?.starved,
    diagnostics: s.perf ? window.pvpReport : null
  };
  lastPvPText = JSON.stringify(report, (_,v) => typeof v==='number' ? +v.toFixed(3) : v);
  try { localStorage.lastPvPText = lastPvPText } catch {}
}
