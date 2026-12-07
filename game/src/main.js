// Brakes Optional — slice build: one route, checkpoints, per-stretch medals, crashes.

import * as THREE from '../../vendor/three.module.min.js';
import { ROUTE } from './route.js';
import * as T from './terrain.js';
import { Bike } from './bike.js';
import { BikeModel } from './bikeModel.js';
import { Rider, J } from './rider.js';
import { Input } from './input.js';
import { Hud } from './hud.js';

const STEP = 1 / 120;
const CPS = ROUTE.checkpoints;
const LAST = CPS.length - 1;

// ---------- renderer & scene ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const HAZE = new THREE.Color('#EBC29C');
scene.background = HAZE;
scene.fog = new THREE.Fog(HAZE, 110, 380);
const camera = new THREE.PerspectiveCamera(46, 1, 0.5, 1200);

scene.add(new THREE.HemisphereLight('#FFE9CF', '#A3552E', 1.55));
const sun = new THREE.DirectionalLight('#FFD9AE', 2.35);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 160 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);
const SUN_DIR = new THREE.Vector3(-0.55, 0.75, 0.35).normalize();

const world = T.buildWorld(scene);
const bike = new Bike();
const model = new BikeModel(scene);
const rider = new Rider(scene);
const touchDevice = matchMedia('(pointer: coarse)').matches;
const input = new Input();
const hud = new Hud(touchDevice);
input.bindTouch(document.getElementById('hud'));

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 1.2 ? 58 : 46;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- save ----------
const SAVE_KEY = 'bo-slice-v1';
const save = Object.assign({ best: [], unlocked: 0, rides: 0 }, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'));
const persist = () => localStorage.setItem(SAVE_KEY, JSON.stringify(save));

// ---------- game state ----------
const G = {
  state: 'menu',        // menu | ride | crashing | crashed | finished | paused
  t: 0,                  // ride clock
  stretch: 0,            // stretch being ridden (from CPS[stretch] to CPS[stretch+1])
  stretchStart: null,    // clock time the stretch timer started; null = waiting for first input
  run: [],               // this run's result per stretch {time, medal}
  crashT: 0,
  slow: 1,
  prevState: null,
  stats: { landings: [], twists: 0, crashes: 0 },
};

function medalFor(i, t) {
  const m = ROUTE.medals[i];
  return t <= m[0] ? 'gold' : t <= m[1] ? 'silver' : t <= m[2] ? 'bronze' : null;
}

function spawnAt(cp) {
  bike.spawn(CPS[cp] + 1.5);
  G.stretch = cp; G.stretchStart = null; G.state = 'ride';
  if (cp === 0) G.run = [];
  rider.rag = null; model.rag = null;
  model.updateRiding(bike, 0);
  rider.poseFromBike(bike, model, 1);
  camState.init = false;
  save.rides++; persist();
  hud.showRide(save.rides <= 2);
  hud.setProgress(G.stretch, 0, medalsOfRun());
}

const medalsOfRun = () => G.run.map((r) => (r ? r.medal : undefined));

function reachCheckpoint() {
  const i = G.stretch;
  const time = G.t - (G.stretchStart ?? G.t);
  const medal = medalFor(i, time);
  G.run[i] = { time, medal };
  const b = save.best[i];
  if (!b || time < b.time) save.best[i] = { time, medal };
  G.stretch++;
  G.stretchStart = G.t;  // rolling through keeps your speed: the head start is yours
  if (G.stretch < LAST) save.unlocked = Math.max(save.unlocked, G.stretch);
  persist();
  hud.toast(G.stretch, medal, time);
  if (G.stretch === LAST) finish();
}

function finish() {
  G.state = 'finished';
  G.finishT = 0;
}

function startCrash() {
  G.state = 'crashing'; G.crashT = 0; G.stats.crashes++;
  const kind = bike.crashed.kind;
  model.startRagdoll(bike, kind, STEP);
  rider.startRagdoll(bike, kind, STEP);
}

const CAUSES = { rock: 'rock vs. front wheel', wall: 'canyon wall vs. face', overBars: 'ground vs. front wheel', landing: 'ground vs. tailbone', lost: 'gravity, mostly' };
function crashReport() {
  const items = rider.injuries();
  if (!items.length) items.push({ bone: 'Pride', damage: 'Bruised', cost: 90 });
  return { items, total: items.reduce((a, b) => a + b.cost, 0), cause: CAUSES[bike.crashed.kind] || 'physics', bill: String(1000 + Math.floor(Math.random() * 9000)).padStart(5, '0') };
}

function showCrashScreen() {
  G.state = 'crashed';
  const unlocked = []; for (let i = 0; i <= save.unlocked; i++) unlocked.push(i);
  const def = Math.min(G.stretch, save.unlocked);
  hud.showCrash(crashReport(), unlocked, def, { go: (cp) => spawnAt(cp), menu: showMenu });
}

function showMenu() {
  G.state = 'menu';
  hud.showMenu(save.best, () => spawnAt(0));
}

input.onPause = () => {
  if (G.state === 'ride' || G.state === 'crashing') {
    G.prevState = G.state; G.state = 'paused';
    hud.showPause({
      resume: () => { G.state = G.prevState; hud.showRide(false); },
      restart: () => spawnAt(Math.min(G.stretch, save.unlocked)),
      menu: showMenu,
    });
  } else if (G.state === 'paused') { G.state = G.prevState; hud.showRide(false); }
};
hud.pauseBtn.onclick = () => input.onPause();

// ---------- simulation ----------
function stepRide(h) {
  const inp = input.read();
  if (G.stretchStart === null && (inp.pedal || inp.steer || bike.speed > 0.5)) { G.stretchStart = G.t; if (save.rides > 2) hud.hideHint(); }
  bike.step(h, inp);
  G.t += h;
  for (const e of bike.events) {
    if (e.type === 'land' || e.type === 'twist') G.stats.landings.push(bike.lastLanding);
    if (e.type === 'twist') { G.stats.twists++; hud.flash('Wheel knocked!'); }
  }
  bike.events.length = 0;
  if (bike.crashed) { startCrash(); return; }
  if (bike.s >= CPS[G.stretch + 1]) reachCheckpoint();
}

function stepCrash(h) {
  G.crashT += h;
  model.stepRagdoll(h);
  rider.stepRagdoll(h);
  const settled = G.crashT > 1.6 && rider.rag.energy < 0.6;
  if (G.crashT > 3.6 || settled) showCrashScreen();
}

// ---------- camera ----------
const camState = { init: false, yaw: 0, target: new THREE.Vector3(), pos: new THREE.Vector3() };
const CAM_DIST = 11, CAM_ELEV = 0.6;
const _tgt = new THREE.Vector3();
function updateCamera(dt) {
  if (G.state === 'crashing' || G.state === 'crashed') _tgt.copy(rider.pts[J.pelvis]);
  else _tgt.copy(bike.pos);
  _tgt.y += 1.0;
  let yawT = camState.yaw;
  if (G.state === 'ride' || G.state === 'finished' || G.state === 'paused') {
    const hs = Math.hypot(bike.vel.x, bike.vel.z);
    yawT = hs > 3 ? Math.atan2(bike.vel.x, -bike.vel.z) : bike.psi;
  }
  if (!camState.init) { camState.yaw = yawT; camState.target.copy(_tgt); camState.init = true; }
  let dy = yawT - camState.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  camState.yaw += dy * Math.min(1, dt * 2.6);
  camState.target.x = _tgt.x; camState.target.z = _tgt.z;
  camState.target.y += (_tgt.y - camState.target.y) * Math.min(1, dt * 7);
  const back = CAM_DIST * Math.cos(CAM_ELEV), up = CAM_DIST * Math.sin(CAM_ELEV);
  const cx = camState.target.x - Math.sin(camState.yaw) * back;
  const cz = camState.target.z + Math.cos(camState.yaw) * back;
  let cy = camState.target.y + up;
  cy = Math.max(cy, T.groundH(cx, cz) + 2.5);
  camera.position.set(cx, cy, cz);
  camera.lookAt(camState.target);
  sun.position.copy(camState.target).addScaledVector(SUN_DIR, 80);
  sun.target.position.copy(camState.target);
  world.sky.position.copy(camera.position);
}

// ---------- loop ----------
let last = performance.now(), acc = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (G.state === 'ride') {
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 8 && G.state === 'ride') { stepRide(STEP); acc -= STEP; n++; }
    if (acc > STEP) acc = 0;
    if (G.state === 'ride') {
      model.updateRiding(bike, dt);
      rider.poseFromBike(bike, model, dt);
      const a = CPS[G.stretch], b = CPS[G.stretch + 1];
      hud.setProgress(G.stretch, Math.min(1, Math.max(0, (bike.s - a) / (b - a))), medalsOfRun());
      hud.setTimer(G.stretch, G.stretchStart === null ? 0 : G.t - G.stretchStart, ROUTE.medals[G.stretch]);
    }
  } else if (G.state === 'crashing') {
    // a moment of slow motion, then real time
    G.slow = G.crashT < 0.5 ? 0.35 : Math.min(1, 0.35 + (G.crashT - 0.5) * 1.3);
    acc += dt * G.slow;
    while (acc >= STEP && G.state === 'crashing') { stepCrash(STEP); acc -= STEP; }
  } else if (G.state === 'finished') {
    // coast and brake to a stop past the line, then show results
    G.finishT += dt;
    acc += dt;
    while (acc >= STEP) { bike.step(STEP, { steer: 0, pedal: false, brake: true, pitch: 0 }); bike.events.length = 0; acc -= STEP; }
    if (!bike.crashed) { model.updateRiding(bike, dt); rider.poseFromBike(bike, model, dt); }
    if (G.finishT > 1.6) { G.state = 'results'; hud.showResults(G.run, save.best, { again: () => spawnAt(0), menu: showMenu }); }
  }
  updateCamera(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// pose the rider at the start for the menu backdrop
bike.spawn(1.5);
model.updateRiding(bike, 0);
rider.poseFromBike(bike, model, 1);
showMenu();
requestAnimationFrame(frame);

// ---------- test harness ----------
function botInput() {
  const s = bike.s, la = 8 + bike.speed * 0.5;
  const tx = T.pathX(s + la), tz = -(s + la);
  const want = Math.atan2(tx - bike.pos.x, -(tz - bike.pos.z));
  // steer from where the bike is actually going, not where it points, and lead the slow bars
  const travel = Math.atan2(bike.vel.x, -bike.vel.z);
  let err = want - travel; err = Math.atan2(Math.sin(err), Math.cos(err));
  const sp = bike.speed;
  const pedal = sp < (window.__bo.botTop ?? 14);
  const steer = Math.max(-1, Math.min(1, err * 5 - bike.yawRate * 0.6));
  return { steer: bike.airborne ? Math.max(-1, Math.min(1, err * 2)) : steer, pedal, brake: sp > (window.__bo.botMax ?? 24), pitch: 0 };
}
window.__bo = {
  G, bike, rider, save, T, ROUTE, renderer, scene, camera,
  botTop: 14, botMax: 24,
  bot(on = true) { input.override = on ? botInput : null; },
  start(cp = 0) { spawnAt(cp); },
  // run the simulation headless for `secs` of game time; returns a summary
  sim(secs, useBot = true) {
    if (useBot) this.bot(true);
    const steps = Math.round(secs / STEP);
    for (let i = 0; i < steps; i++) {
      if (G.state === 'ride') stepRide(STEP);
      else if (G.state === 'crashing') stepCrash(STEP);
      else break;
    }
    if (G.state === 'ride') { model.updateRiding(bike, STEP); rider.poseFromBike(bike, model, STEP); }
    return this.summary();
  },
  summary() {
    const ls = G.stats.landings;
    return {
      state: G.state, s: +bike.s.toFixed(1), speed: +bike.speed.toFixed(1), t: +G.t.toFixed(1), stretch: G.stretch,
      run: G.run.map((r) => r && `${r.time.toFixed(1)}s ${r.medal || '-'}`),
      landings: ls.length, worst: ls.length ? +Math.max(...ls.map((l) => l.score)).toFixed(2) : 0,
      twists: G.stats.twists, crashes: G.stats.crashes, crash: bike.crashed && bike.crashed.kind,
    };
  },
};
