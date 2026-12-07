// All sound is synthesised with WebAudio: nothing to download.
let ctx = null, master = null, noiseBuf = null;
let userMuted = false, adMuted = false;
let rollGain = null, rollFilter = null, skidGain = null, windGain = null, windFilter = null, squealGain = null, squealOsc = null;
let tickPhase = 0, rattleT = 0;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.7;
  master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  // continuous tyre roll
  const rn = loopNoise();
  rollFilter = ctx.createBiquadFilter(); rollFilter.type = 'lowpass'; rollFilter.frequency.value = 300;
  rollGain = ctx.createGain(); rollGain.gain.value = 0;
  rn.connect(rollFilter).connect(rollGain).connect(master);
  // continuous skid
  const sn = loopNoise();
  const sf = ctx.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 2400; sf.Q.value = 3;
  skidGain = ctx.createGain(); skidGain.gain.value = 0;
  sn.connect(sf).connect(skidGain).connect(master);
  // wind rushing past at speed
  const wn = loopNoise();
  windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 500; windFilter.Q.value = 0.7;
  windGain = ctx.createGain(); windGain.gain.value = 0;
  wn.connect(windFilter).connect(windGain).connect(master);
  // brake squeal: a rough tone with a wobble
  squealOsc = ctx.createOscillator(); squealOsc.type = 'sawtooth'; squealOsc.frequency.value = 2650;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 7; const lfoG = ctx.createGain(); lfoG.gain.value = 60;
  lfo.connect(lfoG).connect(squealOsc.frequency);
  const sqf = ctx.createBiquadFilter(); sqf.type = 'bandpass'; sqf.frequency.value = 2700; sqf.Q.value = 9;
  squealGain = ctx.createGain(); squealGain.gain.value = 0;
  squealOsc.connect(sqf).connect(squealGain).connect(master);
  squealOsc.start(); lfo.start();
  applyGain();
  return ctx;
}

function loopNoise() {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.start(); return s;
}
function applyGain() {
  if (!master) return;
  master.gain.setTargetAtTime(userMuted || adMuted ? 0 : 0.7, ctx.currentTime, 0.02);
}
const now = () => ctx.currentTime;

function tone({ type = 'sine', f = 440, f2 = null, dur = 0.15, vol = 0.3, at = 0, attack = 0.005 }) {
  if (!ensure()) return;
  const t = now() + at;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise({ dur = 0.2, vol = 0.3, type = 'lowpass', f = 1000, f2 = null, q = 1, at = 0 }) {
  if (!ensure()) return;
  const t = now() + at;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
// gibberish voice: a sawtooth through two formant filters with a pitch glide
function voice(syll, base, at = 0) {
  if (!ensure()) return;
  let t = now() + at;
  for (const [p1, p2, d, vow] of syll) {
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(base * p1, t); o.frequency.exponentialRampToValueAtTime(base * p2, t + d);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    const F = { a: [800, 1200], e: [500, 1900], i: [300, 2300], o: [500, 900], u: [350, 800] }[vow];
    const sum = ctx.createGain();
    for (const ff of F) { const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = ff; bp.Q.value = 6; o.connect(bp).connect(sum); }
    sum.connect(g).connect(master);
    o.start(t); o.stop(t + d + 0.05);
    t += d * 0.9;
  }
}
const pick = a => a[Math.floor(Math.random() * a.length)];

export const Audio = {
  unlock() { if (ensure() && ctx.state === 'suspended') ctx.resume(); },
  suspend() { if (ctx && ctx.state === 'running') ctx.suspend(); },
  resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); },
  setMuted(m) { userMuted = m; applyGain(); },
  adMute(m) { adMuted = m; applyGain(); },

  roll(speed01, onRoad = true) {
    if (!rollGain) return;
    rollGain.gain.setTargetAtTime(speed01 * (onRoad ? 0.09 : 0.18), now(), 0.05);
    rollFilter.frequency.setTargetAtTime(200 + speed01 * (onRoad ? 700 : 1500), now(), 0.05);
  },
  skid(amount) { if (skidGain) skidGain.gain.setTargetAtTime(Math.min(0.16, amount * 0.2), now(), 0.04); },
  // every riding frame: tyres, wind, brakes, freewheel ticking and the old bike's rattles
  ride(dt, speed01, onRoad, brake01, coasting) {
    if (!ctx || ctx.state !== 'running') return;
    this.roll(speed01, onRoad);
    const s2 = speed01 * speed01;
    windGain.gain.setTargetAtTime(s2 * 0.11, now(), 0.15);
    windFilter.frequency.setTargetAtTime(380 + speed01 * 900, now(), 0.15);
    squealGain.gain.setTargetAtTime(brake01 * 0.035, now(), brake01 ? 0.03 : 0.06);
    squealOsc.frequency.setTargetAtTime(2500 + brake01 * 400, now(), 0.1);
    if (coasting && speed01 > 0.05) {
      tickPhase += dt * (8 + speed01 * 26);
      if (tickPhase >= 1) { tickPhase %= 1; noise({ dur: 0.012, vol: 0.05, type: 'highpass', f: 4200 }); }
    }
    rattleT -= dt;
    if (speed01 > 0.45 && rattleT <= 0) {
      rattleT = 0.08 + Math.random() * (0.5 - speed01 * 0.3);
      tone({ type: 'square', f: 1800 + Math.random() * 1600, dur: 0.025, vol: 0.012 + Math.random() * 0.012 * (onRoad ? 1 : 2) });
    }
  },
  rattle(h = 1) {
    for (let i = 0; i < 3 + Math.round(h * 3); i++) tone({ type: 'square', f: 1200 + Math.random() * 2400, dur: 0.03, vol: 0.03 * h, at: i * 0.025 + Math.random() * 0.02 });
    noise({ dur: 0.1, vol: 0.12 * h, type: 'bandpass', f: 3000, q: 2 });
  },
  stopLoops() {
    this.roll(0); this.skid(0);
    if (windGain) { windGain.gain.setTargetAtTime(0, now(), 0.2); squealGain.gain.setTargetAtTime(0, now(), 0.05); }
  },

  bell() { tone({ type: 'triangle', f: 2100, dur: 0.6, vol: 0.18 }); tone({ type: 'sine', f: 3150, dur: 0.4, vol: 0.08 }); tone({ type: 'triangle', f: 2100, dur: 0.5, vol: 0.14, at: 0.14 }); },
  click() { tone({ type: 'square', f: 700, f2: 500, dur: 0.06, vol: 0.08 }); },
  coin(i = 0) { tone({ type: 'square', f: 988, dur: 0.07, vol: 0.07, at: i * 0.06 }); tone({ type: 'square', f: 1319, dur: 0.15, vol: 0.07, at: i * 0.06 + 0.07 }); },
  stamp(i = 0) { noise({ dur: 0.12, vol: 0.5, f: 400, at: i }); tone({ type: 'sine', f: 140, f2: 60, dur: 0.15, vol: 0.4, at: i }); },
  bump(h = 1) { tone({ type: 'sine', f: 160, f2: 55, dur: 0.14, vol: 0.25 * h }); noise({ dur: 0.08, vol: 0.12 * h, f: 600 }); },
  clang() { tone({ type: 'square', f: 523, dur: 0.25, vol: 0.06 }); tone({ type: 'square', f: 789, dur: 0.2, vol: 0.05 }); },
  crack() { noise({ dur: 0.07, vol: 0.4, type: 'highpass', f: 2500 }); noise({ dur: 0.18, vol: 0.2, type: 'bandpass', f: 900, q: 2, at: 0.03 }); },
  splat() { noise({ dur: 0.2, vol: 0.3, f: 700, f2: 200 }); },
  thud() { tone({ type: 'sine', f: 110, f2: 40, dur: 0.35, vol: 0.5 }); noise({ dur: 0.25, vol: 0.3, f: 500 }); },
  whoosh() { noise({ dur: 0.5, vol: 0.25, type: 'bandpass', f: 400, f2: 2000, q: 1.5 }); },
  cluck() { for (let i = 0; i < 3; i++) tone({ type: 'square', f: 900 + Math.random() * 300, f2: 600, dur: 0.07, vol: 0.06, at: i * 0.09 }); },
  squawk() { tone({ type: 'sawtooth', f: 1400, f2: 700, dur: 0.25, vol: 0.1 }); tone({ type: 'sawtooth', f: 1600, f2: 900, dur: 0.2, vol: 0.08, at: 0.22 }); },
  bark() { voice([[1.2, 0.8, 0.1, 'a'], [1.1, 0.7, 0.1, 'a']], 220); },
  bleat() { voice([[1, 1, 0.45, 'e']], 330); },
  horn() { tone({ type: 'sawtooth', f: 233, dur: 0.9, vol: 0.12 }); tone({ type: 'sawtooth', f: 294, dur: 0.9, vol: 0.1 }); },
  monkey() { voice([[1.4, 2, 0.08, 'i'], [1.4, 2, 0.08, 'i'], [1.6, 2.2, 0.1, 'a']], 400); },
  warn() { tone({ type: 'square', f: 880, dur: 0.1, vol: 0.07 }); tone({ type: 'square', f: 660, dur: 0.12, vol: 0.07, at: 0.13 }); },
  yelp() {
    const base = 210 + Math.random() * 60;
    voice(pick([
      [[1.6, 2.4, 0.18, 'a'], [2.3, 1.4, 0.32, 'i']],
      [[1, 1.8, 0.12, 'o'], [1.8, 2.6, 0.22, 'a'], [2.4, 1.2, 0.3, 'u']],
      [[2, 2.6, 0.5, 'i']],
      [[1.2, 1.2, 0.1, 'u'], [1.3, 2.2, 0.4, 'a']],
    ]), base);
  },
  hmm() { voice([[1, 0.9, 0.35, 'u']], 180); },
  cheer() {
    voice([[1.3, 1.9, 0.2, 'e'], [1.9, 1.5, 0.35, 'a']], 240);
    [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f, dur: 0.2, vol: 0.09, at: 0.1 + i * 0.08 }));
  },
  door() { tone({ type: 'sawtooth', f: 160, f2: 120, dur: 0.9, vol: 0.05 }); tone({ type: 'sine', f: 90, f2: 50, dur: 0.2, vol: 0.4, at: 1.4 }); },
  buy() { [659, 784, 988, 1319].forEach((f, i) => tone({ type: 'square', f, dur: 0.12, vol: 0.06, at: i * 0.06 })); },
};
