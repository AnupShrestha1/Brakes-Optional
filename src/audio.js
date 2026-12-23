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
function startMusic() {
  const bpm = 112, beat = 60 / bpm;
  const bass = [45, 45, 52, 45, 48, 48, 50, 52, 43, 43, 50, 43, 47, 47, 48, 50];
  let next = ctx.currentTime + 0.1, step = 0;
  const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
  setInterval(() => {
    while (next < ctx.currentTime + 0.6) {
      const t = next;
      if (step % 2 === 0) {
        const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.value = midi(bass[(step / 2) % 16]);
        f.type = 'lowpass'; f.frequency.value = 700;
        g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + beat * 0.9);
        o.connect(f); f.connect(g); g.connect(music); o.start(t); o.stop(t + beat);
      }
      if (step % 4 === 0) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(g); g.connect(music); o.start(t); o.stop(t + 0.2); }
      if (step % 4 === 2) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = 7000; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05); s.connect(f); f.connect(g); g.connect(music); s.start(t); s.stop(t + 0.06); }
      next += beat / 2; step++;
    }
  }, 150);
}
