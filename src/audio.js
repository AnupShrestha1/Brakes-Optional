// Every sound and the music are synthesised with WebAudio: nothing to download.
// Two switches: sound (effects) and music. The CrazyGames mute setting and ad breaks silence both.

let ctx = null, master = null, sfx = null, mus = null, noiseBuf = null;
let wantSfx = true, wantMusic = true, platformMuted = false, adMuted = false;
let rollGain, rollFilter, windGain, windFilter, squealGain, squealOsc;
let tickPhase = 0, scrapeT = 0, railT = 0;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0;
  master.connect(ctx.destination);
  sfx = ctx.createGain(); sfx.connect(master);
  mus = ctx.createGain(); mus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  // tyres on dirt: low rumble that opens up with speed
  rollFilter = ctx.createBiquadFilter(); rollFilter.type = 'lowpass'; rollFilter.frequency.value = 200;
  rollGain = ctx.createGain(); rollGain.gain.value = 0;
  loopNoise().connect(rollFilter).connect(rollGain).connect(sfx);
  // wind past the helmet
  windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 500; windFilter.Q.value = 0.7;
  windGain = ctx.createGain(); windGain.gain.value = 0;
  loopNoise().connect(windFilter).connect(windGain).connect(sfx);
  // brake squeal: a rough tone with a wobble
  squealOsc = ctx.createOscillator(); squealOsc.type = 'sawtooth'; squealOsc.frequency.value = 2600;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 7; const lfoG = ctx.createGain(); lfoG.gain.value = 60;
  lfo.connect(lfoG).connect(squealOsc.frequency);
  const sqf = ctx.createBiquadFilter(); sqf.type = 'bandpass'; sqf.frequency.value = 2700; sqf.Q.value = 9;
  squealGain = ctx.createGain(); squealGain.gain.value = 0;
  squealOsc.connect(sqf).connect(squealGain).connect(sfx);
  squealOsc.start(); lfo.start();
  applyGains();
  startMusic();
  return ctx;
}

function loopNoise() { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.start(); return s; }
const now = () => ctx.currentTime;
function applyGains() {
  if (!ctx) return;
  const off = platformMuted || adMuted;
  master.gain.setTargetAtTime(off ? 0 : 0.8, now(), 0.03);
  sfx.gain.setTargetAtTime(wantSfx ? 1 : 0, now(), 0.03);
  mus.gain.setTargetAtTime(wantMusic ? 0.55 : 0, now(), 0.08);
}

function tone({ type = 'sine', f = 440, f2 = null, dur = 0.15, vol = 0.3, at = 0, attack = 0.005, out = sfx }) {
  if (!ctx || !wantSfx && out === sfx) return;
  const t = now() + at;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
}
function noise({ dur = 0.2, vol = 0.3, type = 'lowpass', f = 1000, f2 = null, q = 1, at = 0, out = sfx }) {
  if (!ctx || !wantSfx && out === sfx) return;
  const t = now() + at;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}

// ---------- music: one loop per mountain, softer on the menus, with drums while riding ----------
// chords are MIDI notes: [bass root, four arpeggio notes]; each chord lasts two bars
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const SONGS = {
  // volcano: D phrygian - E flat - D - C, a heavy low saw riff driven hard
  volcano: { bpm: 128, chords: [[38, 50, 53, 57, 62], [39, 51, 55, 58, 63], [38, 50, 53, 57, 62], [36, 48, 52, 55, 60]], voice: 'saw', oct: 1, arp: [0, 0, 1, 0, 2, 0, 1, 0, 0, 0, 3, 0, 2, 1, 0, 1], kicks: [0, 3, 6, 8, 11, 14], shaker: false },
  // sunny desert: A minor - F - C - G, plucked
  rocky: { bpm: 112, chords: [[45, 57, 60, 64, 69], [41, 53, 57, 60, 65], [48, 55, 60, 64, 67], [43, 55, 59, 62, 67]], voice: 'pluck', oct: 1, arp: [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 3, 1, 2], kicks: [0, 8, 11], shaker: false },
  // jungle: D minor - C - B flat - A, marimba with shakers and a rolling kick
  jungle: { bpm: 100, chords: [[38, 50, 53, 57, 62], [36, 48, 52, 55, 60], [34, 46, 50, 53, 58], [33, 45, 49, 52, 57]], voice: 'marimba', oct: 2, arp: [0, 2, 1, 3, 2, 0, 3, 1, 0, 2, 1, 3, 3, 2, 1, 0], kicks: [0, 6, 10], shaker: true },
  // cliffs: E minor - C - G - D, a driving bright saw riff
  cliffs: { bpm: 122, chords: [[40, 52, 55, 59, 64], [36, 48, 52, 55, 60], [43, 55, 59, 62, 67], [38, 50, 54, 57, 62]], voice: 'saw', oct: 1, arp: [0, 1, 2, 1, 3, 1, 2, 1, 0, 1, 2, 1, 3, 2, 3, 1], kicks: [0, 4, 8, 12], shaker: false },
  // snow: F - G - A minor - C, slow bells
  snow: { bpm: 92, chords: [[41, 53, 57, 60, 65], [43, 55, 59, 62, 67], [45, 57, 60, 64, 69], [36, 55, 60, 64, 67]], voice: 'bell', oct: 2, arp: [0, 2, 3, 1, 2, 3, 0, 2, 1, 3, 2, 0, 3, 1, 2, 3], kicks: [0, 10], shaker: false },
};
let SONG = SONGS.rocky, pendingSong = null, STEP16 = 60 / SONG.bpm / 4;
let musicStep = 0, nextT = 0, timer = null, drums = 0, drumsWant = 0;

function pluck(f, t, vol, dur = 0.35, voice = 'pluck') {
  if (voice === 'marimba' || voice === 'bell') {
    // a sine with a quick bright partial: wooden for the marimba, glassy and long for the bells
    const bell = voice === 'bell', d = bell ? 1.1 : 0.22;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * (bell ? 2.76 : 4);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * 1.6, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    const g2 = ctx.createGain(); g2.gain.setValueAtTime(vol * (bell ? 0.5 : 0.8), t); g2.gain.exponentialRampToValueAtTime(0.0001, t + (bell ? 0.4 : 0.05));
    o.connect(g).connect(mus); o2.connect(g2).connect(mus);
    o.start(t); o2.start(t); o.stop(t + d + 0.05); o2.stop(t + d + 0.05);
    return;
  }
  const saw = voice === 'saw';
  const o = ctx.createOscillator(); o.type = saw ? 'sawtooth' : 'triangle'; o.frequency.value = f;
  const o2 = ctx.createOscillator(); o2.type = saw ? 'square' : 'sawtooth'; o2.frequency.value = f * 1.003;
  const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(f * (saw ? 9 : 6), t); fl.frequency.exponentialRampToValueAtTime(f * 1.5, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * (saw ? 0.7 : 1), t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const g2 = ctx.createGain(); g2.gain.value = 0.25;
  o.connect(fl); o2.connect(g2).connect(fl); fl.connect(g).connect(mus);
  o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
}
function bass(f, t, dur) {
  const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(mus); o.start(t); o.stop(t + dur + 0.05);
}
function kick(t, v) {
  const o = ctx.createOscillator(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.5 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  o.connect(g).connect(mus); o.start(t); o.stop(t + 0.2);
}
function hat(t, v, open = false) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const fl = ctx.createBiquadFilter(); fl.type = 'highpass'; fl.frequency.value = 7000;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.07 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (open ? 0.12 : 0.04));
  s.connect(fl).connect(g).connect(mus); s.start(t, Math.random()); s.stop(t + 0.15);
}
function shaker(t, v) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 5200; fl.Q.value = 1.5;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05 * v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  s.connect(fl).connect(g).connect(mus); s.start(t, Math.random()); s.stop(t + 0.09);
}
function snare(t, v) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 1800; fl.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.22 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  s.connect(fl).connect(g).connect(mus); s.start(t, Math.random()); s.stop(t + 0.16);
  const o = ctx.createOscillator(); o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
  const og = ctx.createGain(); og.gain.setValueAtTime(0.12 * v, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  o.connect(og).connect(mus); o.start(t); o.stop(t + 0.1);
}
function scheduleStep(i, t) {
  // a new mountain's song starts on the next bar
  if (pendingSong && i % 16 === 0) { SONG = pendingSong; pendingSong = null; STEP16 = 60 / SONG.bpm / 4; i = 0; musicStep = 1; }
  const bar = Math.floor(i / 16), s = i % 16, S = SONG;
  const ch = S.chords[Math.floor(bar / 2) % S.chords.length];
  const note = (k) => hz(ch[1 + k]) * S.oct;
  // every other time round the loop the arpeggio runs backwards and climbs an octave, so it doesn't drone
  const loop = Math.floor(bar / (S.chords.length * 2)), alt = loop % 2 === 1;
  const step = alt ? S.arp[15 - s] : S.arp[s];
  // arpeggio on every other sixteenth, with a little lift on the second bar of each chord
  if (s % 2 === 0) pluck(note(step) * (bar % 2 && s >= 12 ? 2 : 1) * (alt && bar % 2 ? 2 : 1), t, S.voice === 'bell' ? 0.05 : 0.07, 0.35, S.voice);
  if (s === 0) bass(hz(ch[0]), t, STEP16 * 6);
  if (s === 6) bass(hz(ch[0]), t, STEP16 * 2);
  if (s === 10) bass(hz(ch[0]) * 1.5, t, STEP16 * 4);
  drums += (drumsWant - drums) * 0.25;
  if (drums > 0.05) {
    const v = drums;
    if (S.kicks.includes(s)) kick(t, v);
    if (s === 4 || s === 12) snare(t, v * (S.voice === 'bell' ? 0.6 : 1));
    // a snare fill rolls into the top of the loop
    const lastBar = bar % (S.chords.length * 2) === S.chords.length * 2 - 1;
    if (lastBar && s >= 13) snare(t, v * (0.5 + 0.15 * (s - 13)));
    if (S.shaker) shaker(t, v);
    else if (s % 2 === 0) hat(t, v, s === 14);
  }
}
function startMusic() {
  nextT = now() + 0.1;
  timer = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    if (nextT < now() - 0.5) nextT = now() + 0.05; // after a suspend, pick up from now
    while (nextT < now() + 0.15) { scheduleStep(musicStep++, nextT); nextT += STEP16; }
  }, 30);
}

export const audio = {
  // browsers only allow sound after the first tap or key press
  unlock() { if (ensure() && ctx.state === 'suspended') ctx.resume(); },
  suspend() { if (ctx && ctx.state === 'running') ctx.suspend(); },
  resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); },
  setSound(on) { wantSfx = on; applyGains(); if (!on) this.quiet(); },
  setMusic(on) { wantMusic = on; applyGains(); },
  setPlatformMuted(m) { platformMuted = m; applyGains(); },
  adMute(m) { adMuted = m; applyGains(); },
  // drums come in while riding and drop out on the menus
  // switch to a mountain's song (from the next bar)
  setSong(name) { const n = SONGS[name] || SONGS.rocky; if (n !== SONG) pendingSong = n; },
  setRiding(on) { drumsWant = on ? 1 : 0; },

  // every riding frame: tyres, wind, brakes, freewheel
  // surf (optional): { ice, powder, mud } — ice hisses thin and bright, powder whooshes soft and low, mud squelches
  ride(dt, speed, airborne, pedaling, braking, rough, surf) {
    if (!ctx || ctx.state !== 'running') return;
    const s01 = Math.min(1, speed / 30), s2 = s01 * s01;
    const ground = airborne ? 0 : 1;
    const ice = surf && surf.ice ? 1 : 0, pow = surf && surf.powder ? 1 : 0, mud = surf && surf.mud && !pow ? 1 : 0;
    const vol = (0.08 + s01 * 0.1 + rough * 0.18) * (ice ? 0.55 : 1) * (pow ? 1.5 : 1) * (mud ? 1.25 : 1);
    const freq = ice ? 2600 + s01 * 2400 : pow ? 260 + s01 * 300 : mud ? 220 + s01 * 260 : 180 + s01 * 900 + rough * 1400;
    rollGain.gain.setTargetAtTime(ground * Math.min(1, speed / 6) * vol, now(), 0.05);
    rollFilter.frequency.setTargetAtTime(freq, now(), 0.05);
    if (mud && ground && speed > 3 && Math.random() < dt * 5) noise({ dur: 0.09, vol: 0.06, type: 'bandpass', f: 380, f2: 180, q: 3 });
    // a gust on an exposed edge howls over the rush of speed
    const gust = surf && surf.gust ? Math.min(1, Math.abs(surf.gust) / 4) : 0;
    windGain.gain.setTargetAtTime(s2 * 0.14 + gust * 0.12, now(), gust ? 0.3 : 0.15);
    windFilter.frequency.setTargetAtTime(380 + s01 * 1000 + gust * 500, now(), 0.3);
    const b = braking && !airborne && speed > 2 ? Math.min(1, speed / 10) : 0;
    squealGain.gain.setTargetAtTime(b * 0.03, now(), b ? 0.03 : 0.06);
    if (!pedaling && !airborne && speed > 1.5) {
      tickPhase += dt * (6 + s01 * 24);
      if (tickPhase >= 1) { tickPhase %= 1; noise({ dur: 0.012, vol: 0.04, type: 'highpass', f: 4200 }); }
    }
    scrapeT -= dt; railT -= dt;
  },
  // silence the riding loops (menus, crash, pause)
  quiet() {
    if (!ctx) return;
    rollGain.gain.setTargetAtTime(0, now(), 0.08); windGain.gain.setTargetAtTime(0, now(), 0.2); squealGain.gain.setTargetAtTime(0, now(), 0.05);
  },

  click() { tone({ type: 'square', f: 720, f2: 520, dur: 0.05, vol: 0.06 }); },
  toggle(on) { tone({ type: 'square', f: on ? 660 : 520, dur: 0.05, vol: 0.06 }); tone({ type: 'square', f: on ? 990 : 390, dur: 0.07, vol: 0.06, at: 0.05 }); },
  coin(n = 1) { for (let i = 0; i < Math.min(n, 3); i++) { tone({ type: 'square', f: 988, dur: 0.06, vol: 0.05, at: i * 0.05 }); tone({ type: 'square', f: 1319, dur: 0.14, vol: 0.05, at: i * 0.05 + 0.06 }); } },
  launch() { noise({ dur: 0.25, vol: 0.08, type: 'bandpass', f: 600, f2: 1600, q: 1.2 }); },
  land(impact, big) {
    const h = Math.min(1, impact / 7);
    tone({ type: 'sine', f: 150, f2: 50, dur: 0.16 + h * 0.1, vol: 0.18 + h * 0.3 });
    noise({ dur: 0.12 + h * 0.08, vol: 0.1 + h * 0.2, f: 700 });
    if (big) for (let i = 0; i < 4; i++) tone({ type: 'square', f: 1300 + Math.random() * 1800, dur: 0.03, vol: 0.025, at: 0.03 + i * 0.03 });
  },
  bump() { tone({ type: 'sine', f: 170, f2: 60, dur: 0.12, vol: 0.25 }); noise({ dur: 0.08, vol: 0.12, f: 900 }); },
  root() { tone({ type: 'sine', f: 120, f2: 70, dur: 0.07, vol: 0.12 }); noise({ dur: 0.04, vol: 0.05, f: 700 }); },
  splash(speed) { const v = Math.min(1, speed / 20); noise({ dur: 0.5, vol: 0.1 + 0.12 * v, type: 'bandpass', f: 2400, f2: 900, q: 0.8 }); noise({ dur: 0.25, vol: 0.08 * v, f: 500 }); },
  scrape() { if (scrapeT > 0) return; scrapeT = 0.12; noise({ dur: 0.14, vol: 0.12, type: 'bandpass', f: 1500 + Math.random() * 800, q: 2 }); },
  rail() { if (railT > 0) return; railT = 0.18; tone({ type: 'square', f: 300, f2: 240, dur: 0.12, vol: 0.05 }); noise({ dur: 0.08, vol: 0.08, type: 'bandpass', f: 900, q: 3 }); },
  crash(kind) {
    this.quiet();
    noise({ dur: 0.45, vol: 0.45, f: 1200, f2: 200 });
    tone({ type: 'sine', f: 120, f2: 35, dur: 0.4, vol: 0.5 });
    for (let i = 0; i < 6; i++) tone({ type: 'square', f: 900 + Math.random() * 2200, dur: 0.04, vol: 0.03, at: 0.05 + i * 0.05 + Math.random() * 0.03 });
    noise({ dur: 0.25, vol: 0.2, f: 500, at: 0.35 });
    if (!ctx || !wantSfx) return;
    const t = now();
    if (kind === 'cliff' || kind === 'lost') {
      // over the edge: a cartoon slide whistle all the way down
      tone({ type: 'sine', f: 1500, f2: 260, dur: 1.1, vol: 0.09, at: 0.1 });
    } else if (Math.random() < 0.5) {
      // an 'oof': a buzzy voice through a falling vowel filter
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(190, t + 0.08); o.frequency.exponentialRampToValueAtTime(120, t + 0.32);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(800, t + 0.08); f.frequency.exponentialRampToValueAtTime(350, t + 0.32);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t + 0.08); g.gain.exponentialRampToValueAtTime(0.22, t + 0.11); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      o.connect(f).connect(g).connect(sfx); o.start(t + 0.08); o.stop(t + 0.4);
    } else {
      // a wobbly 'boing'
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(220, t + 0.12); o.frequency.exponentialRampToValueAtTime(440, t + 0.5);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 18; const lg = ctx.createGain(); lg.gain.value = 30; lfo.connect(lg).connect(o.frequency);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t + 0.12); g.gain.exponentialRampToValueAtTime(0.12, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g).connect(sfx); o.start(t + 0.12); lfo.start(t + 0.12); o.stop(t + 0.65); lfo.stop(t + 0.65);
    }
  },
  checkpoint(medal) {
    const up = medal === 'gold' ? [784, 988, 1175, 1568] : medal === 'silver' ? [784, 988, 1175] : medal === 'bronze' ? [784, 988] : [659];
    up.forEach((f, i) => tone({ type: 'triangle', f, dur: 0.22, vol: 0.12, at: i * 0.07 }));
  },
  // something new opened (a route, a mountain) or a challenge done: a rising brass-ish fanfare
  fanfare() {
    [[392, 0], [523, 0.12], [659, 0.24], [784, 0.36], [1047, 0.52]].forEach(([f, at]) => {
      tone({ type: 'sawtooth', f, dur: at > 0.5 ? 0.7 : 0.16, vol: 0.07, at });
      tone({ type: 'triangle', f: f * 2, dur: at > 0.5 ? 0.6 : 0.14, vol: 0.05, at });
    });
  },
  finish() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f, dur: 0.3, vol: 0.13, at: i * 0.09 }));
    noise({ dur: 0.8, vol: 0.08, type: 'highpass', f: 3000, at: 0.1 });
  },
};

// stop everything while the tab is hidden; carry on when it comes back
document.addEventListener('visibilitychange', () => (document.hidden ? audio.suspend() : audio.resume()));
