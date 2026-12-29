// Sound, all synthesised: thuds and crunches for hits (louder for harder hits), cracks for broken bones,
// clangs for metal, booms for TNT, a jingle for coins, and a light background beat.

let ctx = null, master = null, sfx = null, music = null, noiseBuf = null, roll = null, wind = null;
export const audio = {
  sound: true, music: true, muted: false,
  unlock() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
      master = ctx.createGain();
      // a limiter, so a pile-up of hits is loud rather than crackly
      const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.12;
      master.connect(lim); lim.connect(ctx.destination);
      sfx = ctx.createGain(); sfx.connect(master);
      music = ctx.createGain(); music.gain.value = 0.32; music.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      roll = loop('lowpass', 180); wind = loop('bandpass', 500);
      this.apply();
      startMusic();
    }
    if (ctx.state === 'suspended') ctx.resume();
  },
  // on hold (menus and forms), or the band at full tilt (a run)
  band(on) { if (on === live) return; live = on; if (line) phoneLine(); },
  pause(on) { if (ctx) { if (on) ctx.suspend(); else ctx.resume(); } },
  apply() {
    if (!ctx) return;
    master.gain.value = this.muted ? 0 : 1;
    sfx.gain.value = this.sound ? 0.8 : 0;
    music.gain.value = this.music ? 0.32 : 0;
  },
  // the ride itself: wheels rumbling on the ground and wind rushing past, by speed (m/s); 0, false for silence
  ride(speed, rolling) {
    if (!ctx) return;
    const t = ctx.currentTime, k = Math.min(1, speed / 28);
    roll.g.gain.setTargetAtTime(rolling ? Math.min(0.5, 0.06 + k * 0.7) * Math.min(1, speed / 2) : 0, t, 0.05);
    roll.f.frequency.setTargetAtTime(120 + k * 520, t, 0.08);
    wind.g.gain.setTargetAtTime(k * k * 0.42, t, 0.12);
    wind.f.frequency.setTargetAtTime(350 + k * 1100, t, 0.12);
  },
  // Buckle has opinions: a short "oof" for a good hit, a long "aaah" on the way down (cut off by whatever he lands on)
  oof(k) {
    if (!ctx || ctx.currentTime - this.oofAt < 0.45) return;
    this.hush(); this.oofAt = ctx.currentTime;
    voice(ctx.currentTime, 0.16 + k * 0.12, 210 + Math.random() * 70 + k * 90, 120, 480, 900, 0.3 + k * 0.25);
  },
  oofAt: -9, cry: null,
  aah() { if (ctx && !this.cry) { const f = 330 + Math.random() * 90; this.cry = voice(ctx.currentTime, 2.6, f, f * 0.62, 780, 1250, 0.2, 6.5); } },
  hush() { if (!this.cry) return; const g = this.cry.gain, t = ctx.currentTime; this.cry = null; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.02); },
  // a car horn, or a lower one for a bus
  horn(low) {
    if (!ctx) return;
    const t = ctx.currentTime, g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.02); g.gain.setValueAtTime(0.09, t + 0.38); g.gain.exponentialRampToValueAtTime(0.001, t + 0.48); g.connect(sfx);
    for (const f of low ? [185, 233] : [349, 440]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + 0.5); }
  },
  // a rubber stamp on a desk
  stamp() {
    if (!ctx) return;
    const t = ctx.currentTime;
    noise(t, 0.06, 1200, 0.6, 'lowpass'); tone(t, 130, 55, 0.12, 0.7, 'sine');
  },
  // a press coming down: a heavy clunk and a breath of air
  press() {
    if (!ctx) return;
    const t = ctx.currentTime;
    tone(t, 74, 38, 0.2, 0.5, 'sine'); tone(t, 410, 380, 0.12, 0.06, 'triangle'); noise(t, 0.05, 900, 0.4, 'lowpass'); noise(t + 0.12, 0.3, 5200, 0.09, 'highpass');
  },
  // a body hit: k = 0..1 how hard
  thud(k) {
    if (!ctx) return;
    const t = ctx.currentTime;
    noise(t, 0.12 + k * 0.15, 900 + k * 1400, 0.25 + k * 0.6, 'lowpass');
    tone(t, 90 + Math.random() * 30, 40, 0.18, 0.35 + k * 0.5, 'sine');
  },
  crack() {
    if (!ctx) return;
    const t = ctx.currentTime;
    noise(t, 0.05, 4000, 0.7, 'highpass');
    noise(t + 0.03, 0.08, 2500, 0.5, 'bandpass');
    tone(t, 320, 120, 0.08, 0.3, 'square');
  },
  clang(k) {
    if (!ctx) return;
    const t = ctx.currentTime, f = 300 + Math.random() * 400;
    tone(t, f, f * 0.97, 0.35, 0.12 + k * 0.2, 'triangle');
    tone(t, f * 2.7, f * 2.6, 0.2, 0.06 + k * 0.1, 'sine');
  },
  wood(k) {
    if (!ctx) return;
    const t = ctx.currentTime;
    noise(t, 0.07, 1800, 0.3 + k * 0.4, 'bandpass');
    tone(t, 180 + Math.random() * 60, 120, 0.08, 0.2 + k * 0.3, 'triangle');
  },
  // a bowling pin: hollow hard maple, high and short, each a little different
  pin(k) {
    if (!ctx) return;
    const t = ctx.currentTime, f = 620 + Math.random() * 380;
    noise(t, 0.035, 3200, 0.2 + k * 0.4, 'bandpass');
    tone(t, f, f * 0.86, 0.09, 0.22 + k * 0.3, 'triangle');
    tone(t, f * 2.32, f * 2.1, 0.05, 0.08 + k * 0.12, 'sine');
  },
  glass() {
    if (!ctx) return;
    const t = ctx.currentTime;
    noise(t, 0.25, 4500, 0.5, 'highpass');
    for (let k = 0; k < 5; k++) { const f = 2400 + Math.random() * 3200; tone(t + Math.random() * 0.12, f, f * 0.9, 0.12, 0.05, 'sine'); }
  },
  boom() {
    if (!ctx) return;
    const t = ctx.currentTime;
    noise(t, 1.2, 600, 1.2, 'lowpass');
    tone(t, 70, 25, 0.9, 1, 'sine');
  },
  boing() {
    if (!ctx) return;
    const t = ctx.currentTime;
    tone(t, 180, 520, 0.25, 0.4, 'sine');
  },
  // an airbag: a bang, a rush of gas and a bounce
  airbag() {
    if (!ctx) return;
    const t = ctx.currentTime;
    noise(t, 0.09, 1800, 1, 'lowpass'); noise(t + 0.03, 0.5, 900, 0.5, 'bandpass', 3200); tone(t, 120, 420, 0.3, 0.6, 'sine');
  },
  // every key at once, and the frame groaning after
  piano() {
    if (!ctx) return;
    const t = ctx.currentTime;
    noise(t, 0.12, 900, 0.5, 'bandpass');
    for (const f of [65, 98, 131, 185, 233, 311, 415, 494]) { const g = f * (0.99 + Math.random() * 0.02); tone(t + Math.random() * 0.03, g, g * 0.995, 1.6, 0.075, 'triangle'); }
  },
  // a drum full of Buckle: water, a motor winding up, and a rattle
  zap(sec) {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let k = 0; k < 6; k++) { tone(t + k * sec / 6, 110, 95, sec / 8, 0.2, 'sawtooth'); noise(t + k * sec / 6, sec / 9, 5200, 0.25, 'highpass'); }
  },
  bees(sec) {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let k = 0; k < sec * 9; k++) { const f = 190 + Math.random() * 90, v = 0.07 * Math.min(1, k / 4 + 0.3) * Math.min(1, (sec * 9 - k) / 6); tone(t + k / 9, f, f * (0.85 + Math.random() * 0.4), 0.2, v, 'sawtooth'); }
  },
  wash(sec) {
    if (!ctx) return;
    const t = ctx.currentTime;
    noise(t, sec, 500, 0.4, 'lowpass');
    tone(t, 55, 150, sec, 0.22, 'sawtooth');
    for (let k = 0; k < 6; k++) noise(t + k * sec / 6, 0.2, 1200, 0.2, 'bandpass', 500);
  },
  // a balloon
  pop() {
    if (!ctx) return;
    const t = ctx.currentTime;
    noise(t, 0.05, 1500, 0.7, 'highpass'); tone(t, 900, 140, 0.06, 0.35, 'square');
  },
  whoosh() {
    if (!ctx) return;
    const t = ctx.currentTime;
    noise(t, 0.6, 700, 0.25, 'bandpass', 2600);
  },
  coin(n = 1) {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let i = 0; i < Math.min(n, 8); i++) { tone(t + i * 0.07, 988, 988, 0.08, 0.15, 'square'); tone(t + i * 0.07 + 0.05, 1319, 1319, 0.16, 0.15, 'square'); }
  },
  click() { if (ctx) tone(ctx.currentTime, 660, 660, 0.04, 0.12, 'square'); },
  buy() { if (!ctx) return; const t = ctx.currentTime; [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.08, f, f, 0.14, 0.18, 'square')); },
};

// a buzz through two mouth-shaped filters is near enough a voice; wob is vibrato in Hz
function voice(t, dur, f0, f1, m1, m2, vol, wob = 0) {
  const o = ctx.createOscillator(), out = ctx.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  if (wob) { const l = ctx.createOscillator(), a = ctx.createGain(); l.frequency.value = wob; a.gain.value = f0 * 0.05; l.connect(a); a.connect(o.frequency); l.start(t); l.stop(t + dur); }
  for (const [m, q] of [[m1, 5], [m2, 8]]) { const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = m; f.Q.value = q; o.connect(f); f.connect(out); }
  out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(vol, t + 0.03); out.gain.exponentialRampToValueAtTime(0.001, t + dur);
  out.connect(sfx); o.start(t); o.stop(t + dur + 0.02);
  return out;
}
// endless noise through a filter, silent until its gain is raised
function loop(type, freq) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; g.gain.value = 0;
  s.connect(f); f.connect(g); g.connect(sfx); s.start();
  return { f, g };
}
function tone(t, f0, f1, dur, vol, type) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(sfx); o.start(t); o.stop(t + dur + 0.02);
}
function noise(t, dur, freq, vol, type, freq2) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.setValueAtTime(freq, t);
  if (freq2) f.frequency.exponentialRampToValueAtTime(freq2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(sfx); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}

// background: a bouncy bass line with a kick and hat, scheduled a bar ahead

// The music is the insurer's hold music: a bossa nova down a phone line while you fill in the form, and the
// same tune with the whole band, much faster, while Buckle is moving. One step is an eighth note, eight to a bar.
const CHORD = { C: [48, 64, 67, 71], A: [45, 61, 64, 67], D: [50, 65, 69, 72], G: [43, 65, 71, 74], E: [52, 62, 67, 71], F: [53, 64, 69, 72], Fm: [53, 63, 68, 74] };
const BARS = ['C', 'A', 'D', 'G', 'E', 'A', 'D', 'G', 'F', 'Fm', 'E', 'A', 'D', 'G', 'C', 'G'];
const TUNE = [
  79, 0, 0, 76, 0, 74, 0, 72, 73, 0, 76, 0, 79, 0, 0, 0, 77, 0, 0, 74, 0, 72, 0, 69, 71, 0, 74, 0, 77, 0, 0, 0,
  76, 0, 79, 0, 78, 79, 0, 83, 81, 0, 0, 79, 0, 76, 0, 73, 74, 0, 77, 0, 81, 0, 79, 77, 74, 0, 71, 0, 67, 0, 0, 0,
  81, 0, 0, 84, 0, 81, 0, 77, 80, 0, 0, 77, 0, 74, 0, 0, 79, 0, 76, 0, 71, 0, 74, 0, 76, 0, 73, 0, 69, 0, 0, 0,
  77, 76, 77, 0, 81, 0, 0, 77, 79, 0, 77, 0, 74, 0, 71, 0, 72, 0, 0, 0, 76, 0, 79, 0, 72, 0, 0, 0, 0, 0, 0, 0,
];
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
let line = null, live = false;
// one note: type, pitch, start, length, loudness
function note(type, m, t, len, vol) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = midi(m);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0006, t + len);
  o.connect(g); g.connect(line.hp); o.start(t); o.stop(t + len + 0.02);
}
function brush(t, len, vol, freq) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0006, t + len); s.connect(f); f.connect(g); g.connect(line.hp); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02);
}
function phoneLine() {
  const t = ctx.currentTime;
  line.hp.frequency.setTargetAtTime(live ? 30 : 420, t, 0.05); line.lp.frequency.setTargetAtTime(live ? 12000 : 2500, t, 0.05); line.g.gain.setTargetAtTime(live ? 1 : 1.15, t, 0.05);
}
function startMusic() {
  line = { hp: ctx.createBiquadFilter(), lp: ctx.createBiquadFilter(), g: ctx.createGain() };
  line.hp.type = 'highpass'; line.lp.type = 'lowpass'; line.hp.connect(line.lp); line.lp.connect(line.g); line.g.connect(music); phoneLine();
  let next = ctx.currentTime + 0.1, step = 0;
  setInterval(() => {
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05;   // after a long pause, carry on from now
    while (next < ctx.currentTime + 0.3) {
      const t = next, e = 60 / (live ? 176 : 118) / 2, k = step % 8, [root, ...ch] = CHORD[BARS[(step >> 3) % 16]], m = TUNE[step % 128];
      // vibraphone on hold, brass with the band
      if (m) { if (live) { note('square', m, t, e * 1.5, 0.075); note('sawtooth', m - 12, t, e * 1.4, 0.06); } else { note('sine', m, t, 0.9, 0.2); note('sine', m + 24, t, 0.25, 0.04); } }
      if (live) {   // oom-pah, kick, snare and hats
        if (k % 4 === 0) { note('triangle', k ? root - 5 : root, t, e * 1.8, 0.42); note('sine', 33, t, 0.12, 0.55); }
        if (k % 4 === 2) { for (const c of ch) note('triangle', c, t, e * 0.9, 0.09); brush(t, 0.1, 0.2, 1800); }
        brush(t, 0.03, k % 2 ? 0.05 : 0.09, 8000);
      } else {      // the bossa: bass on one and the and-of-two, chords between
        if (k === 0 || k === 3 || k === 4 || k === 7) note('triangle', (k === 3 || k === 4 ? root + 7 : root) + 12, t, e * 1.7, 0.2);
        if ((step >> 3) % 2 ? k === 1 || k === 4 || k === 6 : k === 0 || k === 3 || k === 6) for (const c of ch) note('triangle', c, t, 0.35, 0.07);
        brush(t, 0.04, k % 2 ? 0.05 : 0.1, 5000);
      }
      next += e; step++;
    }
  }, 90);
}
