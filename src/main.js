// Brakes Optional — slice build: one route, checkpoints, per-stretch medals, crashes.

import * as THREE from '../vendor/three.module.min.js';
import { ROUTE, ROUTES, MOUNTAINS, setRoute } from './route.js';
import * as T from './terrain.js';
import { Bike, P } from './bike.js';
import { BikeModel, setPaint } from './bikeModel.js';
import { Rider, J, setOutfit } from './rider.js';
import { Input } from './input.js';
import { Hud } from './hud.js';
import { Coins } from './coins.js';
import { platform } from './platform.js';
import { audio } from './audio.js';
import { Hub, whenFontsReady } from './hub.js';
import { themeOf } from './themes.js';
import { Spray, Weather, Tracks, Birds } from './fx.js';
import { Ghosts } from './ghost.js';
import { BADGES, earned } from './badges.js';
import { Rivals, RIVALS } from './rivals.js';
import { STATS, MAX_LEVEL, PRICES, BIKES, OUTFITS, bikeById, outfitById, garageOf, effectiveLevels, applyStats, statValue } from './garage.js';

// CrazyGames: wait for the SDK (it preloads cloud saves), then report loading while the world builds
await platform.init();
platform.loadingStart();

const STEP = 1 / 120;
let CPS = ROUTE.checkpoints;   // the current route's start, checkpoints and finish
let LAST = CPS.length - 1;

// ---------- renderer & scene ----------
const canvas = document.getElementById('c');
// phones and tablets: no antialiasing (their pixel density hides the edges), a smaller shadow map and a lower
// resolution cap; adaptive resolution below still adjusts from there
const LOW_POWER = matchMedia('(pointer: coarse)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW_POWER, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, LOW_POWER ? 1.5 : 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const HAZE = new THREE.Color('#EBC29C');
scene.background = HAZE;
scene.fog = new THREE.Fog(HAZE, 110, 380);
const camera = new THREE.PerspectiveCamera(46, 1, 0.5, 1600);

const hemi = new THREE.HemisphereLight('#FFE9CF', '#A3552E', 1.55);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#FFD9AE', 2.35);
sun.castShadow = true;
sun.shadow.mapSize.set(LOW_POWER ? 1024 : 2048, LOW_POWER ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 160 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);
const SUN_DIR = new THREE.Vector3(-0.55, 0.75, 0.35).normalize();

// start on the route you last rode (the title screen sits at its top), so the world is only built once
{
  let last = null;
  try { last = JSON.parse(platform.load('bo-slice-v1') || '{}').lastRoute; } catch { /* no save yet */ }
  if (last && ROUTES[last] && last !== ROUTE.id) { setRoute(last); T.loadRoute(ROUTE); CPS = ROUTE.checkpoints; LAST = CPS.length - 1; }
}
const sky = T.buildSky(scene);
T.buildWorld(scene);
// the mountain being played: the one the current route is on
const mountainOf = (route) => MOUNTAINS.find((m) => m.routes && m.routes.includes(route.id));
let MTN = mountainOf(ROUTE);
const hub = new Hub(scene, MTN, themeOf(ROUTE));
const bike = new Bike();
const model = new BikeModel(scene);
const rider = new Rider(scene);
const coins = new Coins(scene);
const spray = new Spray(scene);
const weather = new Weather(scene);
const tracks = new Tracks(scene);
const birds = new Birds(scene);
const rivals = new Rivals(scene, (b, cfg) => botInput(b, cfg));
const RACE_BONUS = [150, 75, 30, 0]; // coins for 1st, 2nd, 3rd, last
birds.set(themeOf(ROUTE).birds);
const ghosts = new Ghosts(scene);
const ghostKey = (i) => Ghosts.key(ROUTE.id, CPS.join(','), i);
// a gold 'pace' run for stretch i: the stock bike ridden by the fast test bot, simulated once and kept
// for this session (about a tenth of a second of work, done while the stretch starts)
const paceCache = new Map();
// one continuous pace run from checkpoint `from` (a standing start) to the finish: the first stretch is kept
// as its standing-start pace, the later ones as rolling paces, the way you ride them after a spawn
function paceFrom(from) {
  if (paceCache.has(`${ghostKey(from)}|stand`)) return;
  const b = new Bike();
  b.spawn(CPS[from] + 1.5);
  applyStats(P, b, { speed: 0, control: 0, stability: 0 });
  const cfg = { corner: 3, top: 30, max: 40, alt: false };
  let k = from, out = [], t = 0, next = 0;
  const close = () => { const key = `${ghostKey(k)}|${k === from ? 'stand' : 'roll'}`; if (!paceCache.has(key)) paceCache.set(key, out); };
  for (let n = 0; n < 120 * 600 && !b.crashed && k < LAST; n++) {
    if (t >= next) { out.push([b.pos.x, b.pos.y, b.pos.z, b.psi, b.pitch, b.lean]); next += 0.1; }
    b.step(STEP, botInput(b, cfg)); b.events.length = 0; t += STEP;
    if (b.s >= CPS[k + 1]) { close(); k++; out = []; t = 0; next = 0; }
  }
  if (b.crashed) for (let j = k; j < LAST; j++) paceCache.set(`${ghostKey(j)}|${j === from ? 'stand' : 'roll'}`, null);
  applyGarage();
}
// the pace run for stretch i, from a standing start or rolling in from the stretch before
function paceRun(i, rolling = false) {
  const key = `${ghostKey(i)}|${rolling ? 'roll' : 'stand'}`;
  if (!paceCache.has(key)) paceFrom(rolling ? Math.max(0, i - 1) : i);
  return paceCache.get(key) || null;
}
// on-screen controls follow the device type the platform reports (touch detection only as a fallback)
const touchDevice = platform.device ? platform.device !== 'desktop' : matchMedia('(pointer: coarse)').matches;
const input = new Input();
const hud = new Hud(touchDevice);
input.bindTouch(document.getElementById('hud'));

let baseFov = 46, fovKick = 0;
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = baseFov = w / h < 1.2 ? 58 : 46;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// options: Low graphics turns the shadows off and keeps the resolution at 1x
function applyQuality() {
  sun.castShadow = !save.low;
  renderer.shadowMap.enabled = !save.low;
  scene.traverse((o) => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; });
  perf.pr = Math.min(save.low ? 1 : PR_MAX, perf.pr); renderer.setPixelRatio(perf.pr); resize();
  setFog(G.state === 'hub' ? FOG_SUMMIT : FOG_RIDE);
}
// adaptive resolution: if the game can't hold about 45 fps, render at a lower pixel ratio (and climb back
// up when there is headroom). Checked every 2 s of riding; slow machines settle within a few seconds.
const PR_MAX = Math.min(devicePixelRatio, LOW_POWER ? 1.5 : 1.75), PR_MIN = Math.min(PR_MAX, 0.7);
const perf = { pr: PR_MAX, t: 0, n: 0, sum: 0, good: 0 };
function watchFrameRate(dt) {
  if (document.hidden) return;
  perf.t += dt; perf.sum += dt; perf.n++;
  if (perf.t < 2) return;
  const avg = perf.sum / perf.n;
  perf.t = 0; perf.sum = 0; perf.n = 0;
  let pr = perf.pr;
  if (avg > 1 / 45) { pr = Math.max(PR_MIN, pr - 0.2); perf.good = 0; }
  else if (avg < 1 / 57 && ++perf.good >= 3) { pr = Math.min(save.low ? 1 : PR_MAX, pr + 0.15); perf.good = 0; }
  if (pr !== perf.pr) { perf.pr = pr; renderer.setPixelRatio(pr); resize(); }
}

// ---------- save ----------
const SAVE_KEY = 'bo-slice-v1';
// a damaged save (cut off mid-write, edited by hand) must never stop the game from starting: start fresh instead
let loaded = {};
try { loaded = JSON.parse(platform.load(SAVE_KEY) || '{}') || {}; } catch { loaded = {}; }
if (typeof loaded !== 'object' || Array.isArray(loaded)) loaded = {};
const save = Object.assign({ best: [], unlocked: 0, rides: 0, coins: 0 }, loaded);
if (typeof save.coins !== 'number' || !isFinite(save.coins)) save.coins = 0;
if (save.routes && typeof save.routes !== 'object') delete save.routes;
const persist = () => platform.store(SAVE_KEY, JSON.stringify(save));
// the garage: upgrades and the bike you ride set the physics and the paint
const GAR = garageOf(save);
const P0 = { ...P }; // the stock bike's physics, for the garage's numbers
const P_KEEP = {}; // scratch: your bike's physics while the rivals step
function applyGarage() {
  applyStats(P, bike, effectiveLevels(GAR));
  setPaint(...bikeById(GAR.bike).paint);
  model.setTyres(bikeById(GAR.bike).tyre || 1);
  setOutfit(outfitById(GAR.outfit));
}
applyGarage();
ghosts.enabled = save.ghost !== false; // the pause menu can switch the ghost off
// lifetime records for the Stats screen
const LIFE = save.life = Object.assign({ dist: 0, top: 0, air: 0, jumps: 0, crashes: 0, finishes: 0, coins: 0 }, save.life);
// best times are kept per stretch: when the checkpoints move, the old ones no longer fit (coins stay)
// progress is kept per route: best time per stretch, furthest checkpoint reached, and whether it was finished
if (!save.routes) {
  // older saves only had Route 1: carry it over (a best time on the last stretch means it was finished)
  save.routes = {};
  if (save.best) save.routes['rocky-1'] = { best: save.best, unlocked: save.unlocked || 0, layout: save.layout, done: !!save.best[5] };
  delete save.best; delete save.unlocked; delete save.layout;
}
function routeSave(id) {
  const r = ROUTES[id], layout = r.checkpoints.join(',');
  let rs = save.routes[id];
  if (!rs) rs = save.routes[id] = { best: [], unlocked: 0, layout, done: false };
  if (!Array.isArray(rs.best)) rs.best = [];
  if (typeof rs.unlocked !== 'number') rs.unlocked = 0;
  // best times are kept per stretch: when the checkpoints move, the old ones no longer fit (coins stay)
  if (rs.layout !== layout) { rs.best = []; rs.unlocked = 0; rs.layout = layout; }
  return rs;
}
let RS = routeSave(ROUTE.id);   // the current route's progress
// testing shortcut, never on the live site: open the game with ?unlock to open every route's gate
// only on your own machine: anywhere public (CrazyGames, a shared link) progress has to be earned
const LOCAL = ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname);
if (LOCAL && new URLSearchParams(location.search).has('unlock')) {
  for (const m of MOUNTAINS) for (const id of m.routes || []) routeSave(id).done = true;
  save.unlockAll = true; // bonus routes too, without their medals
  persist();
  history.replaceState(null, '', location.pathname);
}
// a route's gate opens once the route before it on the mountain is finished
// a mountain's main routes (its bonus route, if any, sits outside the unlock chain)
const mainRoutes = (m) => m.routes.filter((id) => !ROUTES[id].bonus);
// silver-or-better medals held on a mountain's main routes (what opens its bonus route)
const goodMedals = (m) => mainRoutes(m).reduce((a, id) => a + routeSave(id).best.filter((b) => b && (b.medal === 'gold' || b.medal === 'silver')).length, 0);
const routeOpen = (m, i) => {
  const R = ROUTES[m.routes[i]];
  if (R.bonus) return mainRoutes(m).every((id) => routeSave(id).done) && (goodMedals(m) >= R.bonus.medals || !!save.unlockAll);
  return i === 0 || routeSave(m.routes[i - 1]).done;
};
const hubProgress = () => hub.setProgress(MTN.routes.map((id, i) => ({ open: routeOpen(MTN, i), best: routeSave(id).best, run: routeSave(id).run })));
// a mountain opens once every route on the one before it is finished
const mountainOpen = (i) => !!MOUNTAINS[i].routes && (i === 0 || mainRoutes(MOUNTAINS[i - 1]).every((id) => routeSave(id).done));

// switch the world to another route (rebuilds the trail, its props and coins)
function selectRoute(id) {
  if (ROUTE.id === id) return;
  const was = themeOf(ROUTE);
  setRoute(id);
  T.loadRoute(ROUTE);
  T.buildWorld(scene);
  if (themeOf(ROUTE) !== was) applyTheme(themeOf(ROUTE));
  const m = mountainOf(ROUTE);
  if (m !== MTN) { MTN = m; hub.setMountain(scene, MTN, themeOf(ROUTE)); hubProgress(); }
  coins.build();
  CPS = ROUTE.checkpoints; LAST = CPS.length - 1;
  RS = routeSave(id);
  G.run = []; G.runCoins = [];
}
addEventListener('pagehide', persist);
hubProgress();
whenFontsReady(hubProgress);

// ---------- sound ----------
if (save.sound === undefined) save.sound = true;
if (save.music === undefined) save.music = true;
audio.setSound(save.sound); audio.setMusic(save.music);
audio.setPlatformMuted(platform.muted);
platform.onMute = (m) => audio.setPlatformMuted(m); // the CrazyGames mute setting, and silence during ads
// browsers only allow sound after the player's first tap or key press
for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, () => audio.unlock(), { capture: true });
// a click for every menu button (the sound and music switches make their own)
document.getElementById('overlay').addEventListener('click', (e) => { if (e.target.closest('button:not(.switch)')) audio.click(); });

// ---------- game state ----------
const G = {
  state: 'menu',        // menu | hub | leaving | ride | crashing | crashed | finished | results | paused
  t: 0,                  // ride clock
  stretch: 0,            // stretch being ridden (from CPS[stretch] to CPS[stretch+1])
  stretchStart: null,    // clock time the stretch timer started; null = waiting for first input
  run: [],               // this run's result per stretch {time, medal, coins, mult, earned}
  runCoins: [],          // coins picked up per stretch this run (already banked)
  finishBonus: 0,
  pops: [],              // coins grabbed since the last frame, for the "+1" pop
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
  setFog(FOG_RIDE);
  bike.spawn(CPS[cp] + 1.5);
  G.stretch = cp; G.stretchStart = null; G.state = 'ride';
  ghosts.stop();
  hud.setGap(null);
  // a race: rivals line up behind you at the start gate (respawning at a checkpoint keeps the race going)
  if (cp === 0) { if (save.rivals && !input.override) { rivals.start(CPS, 0.8 + 0.05 * Math.max(0, MOUNTAINS.indexOf(mountainOf(ROUTE)))); G.raceClock = 0; } else rivals.stop(); }
  // work out the pace runs now, while you're standing still, so nothing hitches mid-ride
  if (!input.override) paceFrom(cp);
  if (cp === 0) G.run = [];
  G.fullRun = cp === 0;
  if (!input.override) { save.last = { id: ROUTE.id, cp }; save.lastRoute = ROUTE.id; } // a full run: from the start gate to the finish without a crash or restart
  for (let i = cp; i < LAST; i++) G.runCoins[i] = 0;
  coins.reset();
  spray.clear();
  tracks.clear();
  hud.setCoins(save.coins);
  rider.rag = null; model.rag = null;
  model.updateRiding(bike, 0);
  rider.poseFromBike(bike, model, 1);
  camState.init = false; camState.glide = false;
  save.rides++; persist();
  audio.setRiding(true);
  hud.showRide(save.rides <= 2);
  platform.gameplayStart();
  hud.setProgress(G.stretch, 0, medalsOfRun());
}

const medalsOfRun = () => G.run.map((r) => (r ? r.medal : undefined));

function reachCheckpoint() {
  const i = G.stretch;
  const time = G.t - (G.stretchStart ?? G.t);
  const medal = medalFor(i, time);
  // the medal multiplies the coins picked up on this stretch; the base coins are already banked
  const got = G.runCoins[i] || 0, mult = ROUTE.coinMult[medal || 'none'], earned = Math.round(got * mult);
  save.coins += earned - got;
  hud.setCoins(save.coins);
  G.run[i] = { time, medal, coins: got, mult, earned };
  checkDaily(i, time);
  const b = RS.best[i];
  const isBest = !b || time < b.time;
  if (isBest) RS.best[i] = { time, medal };
  ghosts.finish(time, isBest && !input.override); // the test bots never overwrite your ghosts
  G.stretch++;
  if (!input.override && G.stretch < LAST) save.last = { id: ROUTE.id, cp: Math.min(G.stretch, RS.unlocked) };
  G.stretchStart = G.t;  // rolling through keeps your speed: the head start is yours
  if (G.stretch < LAST) ghosts.begin(ghostKey(G.stretch), () => paceRun(G.stretch, true)); else ghosts.stop(); // rolled in: the rolling pace
  if (G.stretch < LAST) RS.unlocked = Math.max(RS.unlocked, G.stretch);
  persist();
  const RANK = { gold: 3, silver: 2, bronze: 1 };
  const up = b && (RANK[medal] || 0) > (RANK[b.medal] || 0), beat = b && time < b.time;
  hud.toast(G.stretch, medal, time, mult, up ? 'up' : beat ? 'new' : '', beat ? b.time - time : 0);
  if (G.stretch === LAST) finish();
  else audio.checkpoint(medal);
  checkBadges();
  checkBonus();
}
// a bonus route opens on medals: say so the moment it does
function checkBonus() {
  if (input.override) return;
  const seen = save.bonusSeen || (save.bonusSeen = []);
  for (const m of MOUNTAINS) {
    if (!m.routes) continue;
    m.routes.forEach((id, i) => {
      if (!ROUTES[id].bonus || seen.includes(id) || !routeOpen(m, i)) return;
      seen.push(id); persist();
      hud.card(`Bonus route unlocked`, `${m.name} · ${ROUTES[id].name}: ${ROUTES[id].blurb} Find its gate on the ${m.name} summit.`, 7000);
      audio.fanfare();
    });
  }
}

function finish() {
  G.state = 'finished';
  G.finishT = 0;
  delete save.last; // nothing to continue once the route is done
  // what a first finish opens: the next route on this mountain, or the next mountain
  G.unlock = null;
  if (!RS.done) {
    RS.done = true;
    const main = mainRoutes(MTN), i = main.indexOf(ROUTE.id), mi = MOUNTAINS.indexOf(MTN);
    if (i < 0) { /* a bonus route: nothing further to open */ } else
    if (i < main.length - 1) G.unlock = { text: `${ROUTES[main[i + 1]].name} unlocked`, label: `Ride ${ROUTES[main[i + 1]].name}`, route: main[i + 1] };
    else if (mi < MOUNTAINS.length - 1 && mountainOpen(mi + 1)) G.unlock = { text: `${MOUNTAINS[mi + 1].name} unlocked`, label: `To ${MOUNTAINS[mi + 1].name}`, mountain: MOUNTAINS[mi + 1] };
    else if (mi === MOUNTAINS.length - 1 && main.every((id) => routeSave(id).done)) G.unlock = { text: 'Every mountain conquered' };
  }
  // finishing the route multiplies what the ridden stretches earned
  const sum = G.run.reduce((a, r) => a + (r ? r.earned : 0), 0);
  G.finishBonus = Math.round(sum * (ROUTE.finishMult - 1));
  save.coins += G.finishBonus;
  // a race: your place against the rivals, and coins for it
  G.racePlace = null; G.raceBonus = 0;
  if (rivals.active) {
    G.racePlace = rivals.place(bike.s, G.raceClock);
    G.raceBonus = RACE_BONUS[G.racePlace - 1] || 0;
    save.coins += G.raceBonus;
    if (G.racePlace === 1 && !input.override) save.raceWins = (save.raceWins || 0) + 1;
  }
  // full-run time: the whole descent in one go
  G.runTime = null; G.runRecord = false;
  if (G.fullRun && G.run.length === LAST && G.run.every(Boolean)) {
    G.runTime = G.run.reduce((a, r) => a + r.time, 0);
    G.runPrev = RS.run || null;
    if (!input.override && (!RS.run || G.runTime < RS.run)) { RS.run = G.runTime; G.runRecord = true; }
  }
  if (!input.override) { LIFE.finishes++; LIFE.coins += sum + G.finishBonus; }
  persist();
  platform.gameplayStop();
  audio.finish(); audio.setRiding(false);
  // confetti over the finish line
  for (const c of ['#F08A3C', '#FFC83D', '#F6EBDD', '#2F62D6', '#5FA83A']) {
    spray.burst(bike.pos.x + bike.fwdX() * 4, bike.pos.y + 3, bike.pos.z + bike.fwdZ() * 4, bike.vel.x * 0.5, 5, bike.vel.z * 0.5, 30, c, 7, 1.6);
  }
  // gold on every stretch of a full run is rare enough to celebrate
  if (G.run.length === LAST && G.run.every((r) => r && r.medal === 'gold')) platform.happytime();
}

// the race result: everyone in finishing order, with their race time (a rival still riding has none)
function raceTable() {
  const rows = rivals.list.map((r) => ({ name: r.name, color: r.color, time: r.done, s: r.bike.s }));
  rows.push({ name: 'You', you: true, color: '#F08A3C', time: G.raceClock, s: bike.s });
  return rows.sort((a, b) => (a.time ?? 1e9) - (b.time ?? 1e9) || b.s - a.s);
}

function startCrash() {
  G.state = 'crashing'; G.crashT = 0; G.stats.crashes++;
  G.fullRun = false;
  buzz([60, 40, 120]);
  if (!input.override) {
    LIFE.crashes++;
    // where you crash, to the nearest 50 m: the Stats screen names your nemesis
    const spots = save.crashSpots || (save.crashSpots = {}), k = `${ROUTE.id}|${Math.round(bike.s / 50) * 50}`;
    spots[k] = (spots[k] || 0) + 1;
  }
  ghosts.stop();
  platform.gameplayStop();
  audio.crash(bike.crashed && bike.crashed.kind); audio.setRiding(false);
  persist();
  const kind = bike.crashed.kind;
  model.startRagdoll(bike, kind, STEP);
  rider.startRagdoll(bike, kind, STEP);
}

const CAUSES = { log: 'log vs. front wheel', rock: 'rock vs. front wheel', wall: 'canyon wall vs. face', overBars: 'ground vs. front wheel', landing: 'ground vs. tailbone', lost: 'gravity, mostly', cliff: 'gravity vs. everything' };
function crashReport() {
  const items = rider.injuries();
  if (!items.length) items.push({ bone: 'Pride', damage: 'Bruised', cost: 90 });
  const th = themeOf(ROUTE);
  let cause = CAUSES[bike.crashed.kind] || 'physics';
  if (bike.crashed.kind === 'wall' && th.wallWord) cause = `${th.wallWord} vs. face`;
  const kind = bike.crashed.kind;
  const tip = kind === 'wall' ? 'Brake before the chevron boards: the berm only holds you up to a point.'
    : kind === 'rock' ? 'Boulders sit to one side: look ahead and pick the open line early.'
    : kind === 'log' ? 'Logs flip you above about 30 km/h: slow down for them or jump them off a kicker.'
    : kind === 'cliff' ? (th.song === 'cliffs' || th.song === 'snow' ? 'Steer against the gusts and keep to the middle of the ridge.' : 'No berm on a cliff edge: stay off the outside of the bend.')
    : kind === 'lost' ? 'Way off the trail: follow the chevron boards back.' : 'Steer against the stagger as you land.';
  return { items, total: items.reduce((a, b) => a + b.cost, 0), cause, tip, hospital: th.hospital, bill: String(1000 + Math.floor(Math.random() * 9000)).padStart(5, '0') };
}

function showCrashScreen() {
  G.state = 'crashed';
  const unlocked = []; for (let i = 0; i <= RS.unlocked; i++) unlocked.push(i);
  const def = Math.min(G.stretch, RS.unlocked);
  hud.showCrash(crashReport(), unlocked, def, { go: (cp) => afterBreak(() => spawnAt(cp)), menu: showMenu });
}

// a midgame ad at a natural break (riding again after a crash or a finished run), never on the menu button;
// the first few rides are ad-free. CrazyGames itself spaces midgame ads at least 3 minutes apart.
const AD_FREE_RIDES = 5;
const MIDGAME_ADS = false; // switched off for now: set to true to bring the midgame ads back
function afterBreak(go) {
  if (!MIDGAME_ADS || save.rides < AD_FREE_RIDES) { go(); return; }
  platform.midgame(go);
}

// the summit of a mountain: ride around the plain and through a route's gate to start it
// from the summit you see far down the mountain: the haze sits further out up there
let FOG_RIDE = [scene.fog.near, scene.fog.far], FOG_SUMMIT = [260, 1100];

// nothing past the fog can be seen, so the camera stops drawing there too (the sky dome shrinks to fit)
const setFog = ([n, f]) => {
  // Low graphics pulls the fog (and with it the draw distance) in by a quarter
  if (save.low) { n *= 0.75; f *= 0.75; }
  scene.fog.near = n; scene.fog.far = f;
  camera.far = Math.min(1600, f * 1.2 + 40); camera.updateProjectionMatrix();
  sky.scale.setScalar(Math.min(1, (camera.far * 0.92) / 800));
};
// light, haze, fog and sky for a mountain's theme
function applyTheme(th) {
  HAZE.set(th.haze); scene.fog.color.copy(HAZE);
  hemi.color.set(th.hemi[0]); hemi.groundColor.set(th.hemi[1]); hemi.intensity = th.hemi[2];
  sun.color.set(th.sun[0]); sun.intensity = th.sun[1];
  T.paintSky(sky, th);
  weather.on = !!th.weather; if (th.weather) weather.mode = th.weather;
  birds.set(th.birds);
  tracks.clear();
  audio.setSong(th.song);
  FOG_RIDE = th.fog; FOG_SUMMIT = th.summitFog || [260, 1100];
  setFog(G.state === 'hub' ? FOG_SUMMIT : FOG_RIDE);
}
setFog(FOG_RIDE);
function enterHub() {
  G.state = 'hub';
  ghosts.stop();
  rivals.stop();
  setFog(FOG_SUMMIT);
  hubProgress();           // open gates first: you start facing the newest one
  bike.spawnHub(hub);
  rider.rag = null; model.rag = null;
  model.updateRiding(bike, 0);
  rider.poseFromBike(bike, model, 1);
  camState.init = false; camState.glide = false;
  hud.setCoins(save.coins);
  audio.setRiding(false);
  hud.showHub(ROUTE.mountain, save.rides < 2);
  // the first time you reach a new mountain, what's different here
  const seen = save.seenMtn || (save.seenMtn = []), th = themeOf(ROUTE);
  if (!seen.includes(MTN.name)) { seen.push(MTN.name); persist(); if (th.intro) hud.card(`Welcome to ${MTN.name}`, th.intro, 7000); }
  // once you've finished a route, tell them about racing the rivals (once)
  else if (!save.rivalsHint && !save.rivals && Object.keys(ROUTES).some((id) => routeSave(id).done)) {
    save.rivalsHint = true; persist();
    hud.card('Race rivals', 'Pip, Rex and Juno want a race. Switch on Race rivals in the pause menu and every run from the start gate is a race, with coins for a podium.', 7000);
  }
  platform.gameplayStart();
}
function stepHub(h) {
  bike.step(h, input.read());
  for (const e of bike.events) {
    if (e.type === 'scrape') audio.scrape();
    if (e.type === 'gate' && G.state === 'hub') {
      G.state = 'leaving';
      audio.launch();
      hud.fadeThrough(() => { selectRoute(e.gate.id); spawnAt(0); });
    }
  }
  bike.events.length = 0;
}
function showGarage(back = showMenu) {
  G.state = 'menu';
  if (!save.seenGarage) { save.seenGarage = true; persist(); }
  garageBack = back;
  const ridden = bikeById(GAR.bike);
  hud.showGarage({
    coins: save.coins,
    bikes: BIKES.map((b) => {
      const mi = MOUNTAINS.findIndex((m) => m.name === b.mountain);
      const state = GAR.bike === b.id ? 'riding' : GAR.bikes.includes(b.id) ? 'owned' : (!b.mountain || mountainOpen(mi)) ? 'sale' : 'locked';
      return { ...b, state, need: `Open ${b.mountain}` };
    }),
    stats: STATS.map((t) => {
      const eff = GAR.levels[t.key] + ridden.base, maxed = GAR.levels[t.key] >= MAX_LEVEL;
      return { ...t, level: GAR.levels[t.key], base: ridden.base, max: MAX_LEVEL, price: PRICES[GAR.levels[t.key]],
        now: statValue(t.key, eff, P0), next: maxed ? null : statValue(t.key, eff + 1, P0) };
    }),
    outfits: OUTFITS.map((f) => ({ ...f, state: GAR.outfit === f.id ? 'worn' : GAR.outfits.includes(f.id) ? 'owned' : 'sale' })),
  }, {
    outfit: (id) => {
      const f = outfitById(id);
      if (!GAR.outfits.includes(id)) {
        if (save.coins < f.price) return;
        save.coins -= f.price; GAR.outfits.push(id); audio.coin(3);
      }
      GAR.outfit = id; applyGarage(); persist(); showGarage(garageBack);
    },
    bike: (id) => {
      const b = bikeById(id);
      if (!GAR.bikes.includes(id)) {
        if (save.coins < b.price) return;
        save.coins -= b.price; GAR.bikes.push(id); audio.finish();
      }
      GAR.bike = id; applyGarage(); persist(); showGarage(garageBack);
    },
    upgrade: (k) => {
      const lv = GAR.levels[k], price = PRICES[lv];
      if (lv >= MAX_LEVEL || save.coins < price) return;
      save.coins -= price; GAR.levels[k] = lv + 1; audio.coin(3); checkBadges();
      applyGarage(); persist(); showGarage(garageBack);
    },
    back: () => garageBack(),
  });
}
let garageBack = showMenu;
// ---------- daily challenge ----------
// one stretch a day from the routes you have opened (only stretches you can start from): beat its silver time
// for a one-off coin bonus. The pick depends only on the date and your progress, so it holds all day.
const DAILY_BONUS = 300;
function dailyToday() {
  const d = new Date(), date = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  if (!save.daily || save.daily.date !== date) save.daily = { date, done: false };
  const opts = [];
  MOUNTAINS.forEach((m, mi) => {
    if (!mountainOpen(mi)) return;
    m.routes.forEach((id, i) => {
      if (!routeOpen(m, i)) return;
      for (let k = 0; k <= Math.min(routeSave(id).unlocked, ROUTES[id].medals.length - 1); k++) opts.push({ id, k });
    });
  });
  if (!opts.length) return null;
  let h = 0; for (const c of date) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const pick = opts[h % opts.length], R = ROUTES[pick.id];
  // the streak: days in a row with the challenge done; each adds 50 to the bonus, up to 600
  const st = save.dailyStreak || { n: 0, last: '' };
  const y = new Date(d.getTime() - 864e5), yesterday = `${y.getFullYear()}-${y.getMonth() + 1}-${y.getDate()}`;
  const streak = st.last === date ? st.n : st.last === yesterday ? st.n : 0;
  const bonus = Math.min(600, DAILY_BONUS + 50 * (save.daily.done ? Math.max(0, streak - 1) : streak));
  return { ...pick, route: R, target: R.medals[pick.k][1], done: save.daily.done, streak, bonus };
}
function checkDaily(i, time) {
  const d = dailyToday();
  if (!d || d.done || d.id !== ROUTE.id || d.k !== i || time > d.target || input.override) return;
  save.daily.done = true; save.coins += d.bonus; hud.setCoins(save.coins);
  save.dailyStreak = { n: d.streak + 1, last: save.daily.date };
  checkBadges();
  hud.flash(`Daily challenge done! +${d.bonus}${d.streak ? ` · ${d.streak + 1} days in a row` : ''}`, 2800);
  audio.fanfare();
}

// ---------- badges ----------
function badgeCtx() {
  const ids = Object.keys(ROUTES);
  return {
    life: LIFE,
    routesDone: ids.filter((id) => routeSave(id).done).length,
    golds: ids.reduce((a, id) => a + routeSave(id).best.filter((b) => b && b.medal === 'gold').length, 0),
    goldRoute: ids.some((id) => ROUTES[id].medals.every((_, i) => (routeSave(id).best[i] || {}).medal === 'gold')),
    mtnDone: MOUNTAINS.map((m) => !!m.routes && mainRoutes(m).every((id) => routeSave(id).done)),
    maxedStat: Object.values(GAR.levels).some((l) => l >= MAX_LEVEL),
    streak: (save.dailyStreak || {}).n || 0,
    flewLine: !!save.flewLine,
    raceWins: save.raceWins || 0,
    bonusDone: ids.some((id) => ROUTES[id].bonus && routeSave(id).done),
  };
}
// announce any badge reached since the last check
function checkBadges() {
  if (input.override) return;
  const have = save.badges || (save.badges = []);
  for (const id of earned(badgeCtx())) {
    if (have.includes(id)) continue;
    have.push(id);
    const b = BADGES.find((x) => x.id === id);
    hud.flash(`Badge: ${b.name}`, 2800);
    audio.fanfare();
  }
  persist();
}

function showStats() {
  G.state = 'menu';
  const medals = { gold: 0, silver: 0, bronze: 0 }, total = Object.values(ROUTES).reduce((a, r) => a + r.medals.length, 0);
  for (const id of Object.keys(ROUTES)) for (const b of routeSave(id).best) if (b && b.medal) medals[b.medal]++;
  const routesDone = Object.keys(ROUTES).filter((id) => routeSave(id).done).length;
  hud.showStats({
    rows: [
      ['Distance ridden', `${(LIFE.dist / 1000).toFixed(1)} km`],
      ['Top speed', `${Math.round(LIFE.top * 3.6)} km/h`],
      ['Airtime', `${Math.round(LIFE.air)} s over ${LIFE.jumps.toLocaleString()} jumps`],
      ['Routes finished', `${routesDone} of ${Object.keys(ROUTES).length} · ${LIFE.finishes} full descents`],
      ['Medals', `${medals.gold} gold · ${medals.silver} silver · ${medals.bronze} bronze (of ${total} stretches)`],
      ['Crashes', LIFE.crashes.toLocaleString()],
      ...(() => {
        const e = Object.entries(save.crashSpots || {}).sort((a, b) => b[1] - a[1])[0];
        if (!e || e[1] < 2) return [];
        const [id, at] = e[0].split('|'), R = ROUTES[id];
        return R ? [['Nemesis', `${R.mountain} ${R.name} at ${(at / 1000).toFixed(2)} km · ${e[1]} crashes`]] : [];
      })(),
      ['Coins earned on descents', LIFE.coins.toLocaleString()],
    ],
    badges: BADGES.map((b) => ({ ...b, got: (save.badges || []).includes(b.id) })),
  }, showMenu);
}
function showMountains() {
  G.state = 'menu';
  hud.showMountains(MOUNTAINS, save.coins, {
    pick: (i) => hud.fadeThrough(() => {
      const m = MOUNTAINS[i];
      // drop onto that mountain's summit: load its newest open route underneath it
      if (m !== MTN) selectRoute([...m.routes].reverse().find((id, j, a) => routeOpen(m, a.length - 1 - j)) || m.routes[0]);
      enterHub();
    }),
    back: showMenu,
    garage: () => showGarage(showMountains),
    daily: dailyToday(),
    rideDaily: (d) => hud.fadeThrough(() => { selectRoute(d.id); spawnAt(d.k); }),
  }, MOUNTAINS.map((m, i) => mountainOpen(i)), MOUNTAINS.map((m) => m.routes && {
    done: mainRoutes(m).filter((id) => routeSave(id).done).length, total: mainRoutes(m).length,
    bonus: m.routes.some((id, i) => ROUTES[id].bonus && routeOpen(m, i)),
    golds: m.routes.reduce((a, id) => a + routeSave(id).best.filter((b) => b && b.medal === 'gold').length, 0),
    stretches: m.routes.reduce((a, id) => a + ROUTES[id].medals.length, 0),
  }));
}

function showMenu() {
  G.state = 'menu';
  ghosts.stop();
  rivals.stop();
  platform.gameplayStop();
  audio.quiet(); audio.setRiding(false);
  // the title screen sits at the top of the trail
  if (bike.hub || bike.crashed || bike.s > 3) { setFog(FOG_RIDE); bike.spawn(1.5); model.rag = null; rider.rag = null; model.updateRiding(bike, 0); rider.poseFromBike(bike, model, 1); camState.init = false; camState.glide = false; }
  hud.showMain({
    // until a second mountain opens there is nothing to pick: Play goes straight to the summit
    play: () => (mountainOpen(1) ? showMountains() : hud.fadeThrough(enterHub)),
    garage: () => showGarage(showMenu),
    stats: showStats,
    dailyReady: (() => { const d = dailyToday(); return !!d && !d.done && mountainOpen(1); })(),
    // pick up where you left off last time: that route, from the last checkpoint you reached
    cont: save.last && ROUTES[save.last.id] ? {
      label: `${ROUTES[save.last.id].mountain} · ${ROUTES[save.last.id].name}${save.last.cp ? ` · CP ${save.last.cp}` : ''}`,
      go: () => hud.fadeThrough(() => { selectRoute(save.last.id); spawnAt(Math.min(save.last.cp, RS.unlocked)); }),
    } : null,
    controls: () => hud.showControls(showMenu, { shake: save.shake !== false, low: !!save.low, set: (k, on) => { save[k] = on; applyQuality(); persist(); } }),
    sound: (on) => { save.sound = on; audio.setSound(on); audio.toggle(on); persist(); },
    music: (on) => { save.music = on; audio.setMusic(on); audio.toggle(on); persist(); },
  }, { sound: save.sound, music: save.music });
}

// switching tab or app mid-ride pauses the game (the pause menu is waiting when you come back)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (G.state === 'ride' || G.state === 'crashing' || G.state === 'hub') && !input.override) input.onPause();
});
// a short buzz on phones that support it: crashes and staggered landings
const buzz = (ms) => { if (touchDevice && navigator.vibrate) try { navigator.vibrate(ms); } catch { /* not allowed */ } };

input.onPause = () => {
  if (G.state === 'hub') {
    G.prevState = G.state; G.state = 'paused';
    platform.gameplayStop();
    audio.quiet();
    hud.showPause({
      resume: () => { G.state = 'hub'; hud.showHub(ROUTE.mountain, false); platform.gameplayStart(); },
      restartLabel: 'Mountains', restart: showMountains,
      garage: () => showGarage(() => hud.fadeThrough(enterHub)),
      menu: showMenu,
      rivalsOn: !!save.rivals,
      rivals: (on) => { save.rivals = on; persist(); },
    });
  } else if (G.state === 'ride' || G.state === 'crashing') {
    G.prevState = G.state; G.state = 'paused';
    platform.gameplayStop();
    audio.quiet();
    hud.showPause({
      resume: () => { G.state = G.prevState; hud.showRide(false); if (G.state === 'ride') platform.gameplayStart(); },
      restart: () => spawnAt(Math.min(G.stretch, RS.unlocked)),
      // from the start gate: the way to a full-run time
      fromStart: G.stretch > 0 ? () => spawnAt(0) : null,
      menu: showMenu,
      ghostOn: ghosts.enabled,
      ghost: (on) => { ghosts.enabled = on; save.ghost = on; persist(); },
      rivalsOn: !!save.rivals,
      rivals: (on) => { save.rivals = on; persist(); },
    });
  } else if (G.state === 'paused') {
    G.state = G.prevState;
    if (G.state === 'hub') hud.showHub(ROUTE.mountain, false); else hud.showRide(false);
    if (G.state === 'ride' || G.state === 'hub') platform.gameplayStart();
  } else if (G.state === 'menu') {
    // Esc on a menu screen goes back, like its Back button
    document.querySelector('#overlay:not([hidden]) .back')?.click();
  }
};
hud.pauseBtn.onclick = () => input.onPause();
// instant retry: back to the checkpoint of the stretch you're on (from a ride or a wipeout)
input.onRetry = () => { if (G.state === 'ride' || G.state === 'crashing' || G.state === 'crashed') spawnAt(Math.min(G.stretch, RS.unlocked)); };

// ---------- simulation ----------
function stepRide(h) {
  const inp = input.read();
  if (G.stretchStart === null && (inp.pedal || inp.steer || bike.speed > 0.5)) { G.stretchStart = G.t; ghosts.begin(ghostKey(G.stretch), () => paceRun(G.stretch)); if (save.rides > 2) hud.hideHint(); }
  bike.step(h, inp);
  G.t += h;
  if (!input.override) { LIFE.dist += bike.speed * h; if (bike.speed > LIFE.top) LIFE.top = bike.speed; if (bike.airborne) LIFE.air += h; }
  if (G.stretchStart !== null) ghosts.record(G.t - G.stretchStart, bike);
  // the rivals ride the stock bike: your upgrades are your edge in a race
  if (rivals.active && G.stretchStart !== null) { G.raceClock += h; Object.assign(P_KEEP, P); Object.assign(P, P0); rivals.step(G.raceClock); Object.assign(P, P_KEEP); }
  const got = coins.collect(bike);
  if (got.length) {
    save.coins += got.length;
    G.runCoins[G.stretch] = (G.runCoins[G.stretch] || 0) + got.length;
    hud.setCoins(save.coins);
    for (const c of got) { G.pops.push(c); spray.burst(c.x, c.y, c.z, bike.vel.x * 0.6, 1.5, bike.vel.z * 0.6, 7, '#FFD54A', 3, 0.35); }
    audio.coin(got.length);
  }
  for (const e of bike.events) {
    if (e.type === 'land' || e.type === 'twist') { if (!input.override) LIFE.jumps++; G.stats.landings.push(bike.lastLanding); audio.land(bike.lastLanding.impact, e.type === 'twist'); }
    if (e.type === 'twist') { G.stats.twists++; hud.flash('Stagger!'); buzz(35); }
    if (e.type === 'launch') { audio.launch(); G.launchS = bike.s; }
    // landed well past a jump line's rough band after taking off from its kicker: you flew it
    if ((e.type === 'land' || e.type === 'twist') && !input.override && !save.flewLine
      && ROUTE.features.some((f) => f.type === 'kicker' && f.d0 !== undefined && Math.abs((G.launchS ?? -99) - f.s) < 3 && bike.s > f.s + 19)) {
      save.flewLine = true; checkBadges();
    }
    else if (e.type === 'bump') audio.bump();
    else if (e.type === 'rail') audio.rail();
    else if (e.type === 'scrape') audio.scrape();
    else if (e.type === 'root') audio.root();
    else if (e.type === 'splash') { audio.splash(e.speed); splashBurst(e.speed); }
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
const camState = { init: false, glide: false, yaw: 0, target: new THREE.Vector3(), pos: new THREE.Vector3(), look: new THREE.Vector3() };
const CAM_AHEAD = 4;  // the camera aims this far ahead of the rider, m
const CAM_GLIDE = 8;  // how quickly the camera catches up with where it wants to be, 1/s
const CAM_DIST = 11.5, CAM_ELEV = 0.5;
const CAM_LOOK_UP = 1.9; // the camera looks this far above the rider, tilting the view up toward the trail ahead
const _tgt = new THREE.Vector3(), _look = new THREE.Vector3();
function updateCamera(dt) {
  // the view widens a little with speed, so going fast feels fast
  const kick = G.state === 'ride' && save.shake !== false ? Math.min(6, Math.max(0, bike.speed - 12) * 0.3) : 0; // off with Camera shake
  fovKick += (kick - fovKick) * Math.min(1, dt * 2.5);
  if (Math.abs(camera.fov - (baseFov + fovKick)) > 0.01) { camera.fov = baseFov + fovKick; camera.updateProjectionMatrix(); }
  if (G.state === 'crashing' || G.state === 'crashed') _tgt.copy(rider.pts[J.pelvis]);
  else _tgt.copy(bike.pos);
  _tgt.y += 1.0;
  let yawT = camState.yaw;
  if (G.state === 'ride' || G.state === 'finished' || G.state === 'paused' || G.state === 'hub' || G.state === 'leaving') {
    const hs = Math.hypot(bike.vel.x, bike.vel.z);
    yawT = hs > 3 ? Math.atan2(bike.vel.x, -bike.vel.z) : bike.psi;
  }
  // a wipeout gets a slow orbit round the tumbling rider, a little closer in
  const crash = G.state === 'crashing' || G.state === 'crashed';
  if (crash && G.crashT > 0.35) yawT = camState.yaw + 0.5;
  camState.zoom = (camState.zoom ?? 1) + ((crash ? 0.72 : 1) - (camState.zoom ?? 1)) * Math.min(1, dt * 1.5);
  if (!camState.init) { camState.yaw = yawT; camState.target.copy(_tgt); camState.init = true; }
  let dy = yawT - camState.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  camState.yaw += dy * Math.min(1, dt * (crash ? 0.5 : 2.6));
  camState.target.x = _tgt.x; camState.target.z = _tgt.z;
  camState.target.y += (_tgt.y - camState.target.y) * Math.min(1, dt * 7);
  const back = CAM_DIST * camState.zoom * Math.cos(CAM_ELEV), up = CAM_DIST * camState.zoom * Math.sin(CAM_ELEV);
  const cx = camState.target.x - Math.sin(camState.yaw) * back;
  const cz = camState.target.z + Math.cos(camState.yaw) * back;
  let cy = camState.target.y + up;
  cy = Math.max(cy, T.groundH(cx, cz) + 2.5);
  // aim a little way down the trail, not at the rider, and glide after both: small heading
  // wobbles then barely move the view
  _look.copy(camState.target).setY(camState.target.y + CAM_LOOK_UP);
  _look.x += Math.sin(camState.yaw) * CAM_AHEAD; _look.z -= Math.cos(camState.yaw) * CAM_AHEAD;
  // on the title screen, aim left of the rider so they stand clear of the menu on the right
  if (G.state === 'menu' && innerWidth > innerHeight * 0.9) { _look.x -= Math.cos(camState.yaw) * 3.2; _look.z -= Math.sin(camState.yaw) * 3.2; }
  if (!camState.glide) { camState.pos.set(cx, cy, cz); camState.look.copy(_look); camState.glide = true; }
  const k = Math.min(1, dt * CAM_GLIDE);
  camState.pos.x += (cx - camState.pos.x) * k; camState.pos.z += (cz - camState.pos.z) * k;
  camState.pos.y += (cy - camState.pos.y) * k;
  camState.pos.y = Math.max(camState.pos.y, T.groundH(camState.pos.x, camState.pos.z) + 2.5);
  camState.look.lerp(_look, k);
  camera.position.copy(camState.pos);
  camera.lookAt(camState.look);
  // a jolt as you hit the ground
  if (G.state === 'crashing' && G.crashT < 0.35 && save.shake !== false) {
    const k = 0.25 * (1 - G.crashT / 0.35);
    camera.position.x += (Math.random() - 0.5) * k; camera.position.y += (Math.random() - 0.5) * k;
  }
  // rattle through rock gardens
  if (G.state === 'ride' && bike.rough && save.shake !== false) {
    const k = 0.05 * Math.min(1, bike.speed / 8);
    camera.position.x += (Math.random() - 0.5) * k; camera.position.y += (Math.random() - 0.5) * k;
  }
  sun.position.copy(camState.target).addScaledVector(SUN_DIR, 80);
  sun.target.position.copy(camState.target);
  sky.position.copy(camera.position);
}

// ---------- loop ----------
let last = performance.now(), acc = 0;
const _pop = new THREE.Vector3();
// spray off the wheels: a sheet of water when you hit a stream, a trail of drops through it, mud flicked off the tyres
function splashBurst(speed) {
  const fx = bike.fwdX(), fz = bike.fwdZ(), v = Math.min(1, speed / 20);
  for (const side of [-1, 1]) {
    spray.burst(bike.pos.x + fz * side * 0.4, bike.pos.y + 0.2, bike.pos.z - fx * side * 0.4,
      fx * speed * 0.35 - fz * side * 4 * v, 3 + 4 * v, fz * speed * 0.35 + fx * side * 4 * v, Math.round(26 + 30 * v), '#DDF1F4', 2.4, 0.8);
  }
}
let fxAcc = 0;
function surfaceFx(dt) {
  if (bike.airborne || bike.speed < 4) return;
  fxAcc += dt;
  if (fxAcc < 1 / 30) return;
  fxAcc = 0;
  const fx = bike.fwdX(), fz = bike.fwdZ(), sp = bike.speed;
  const rx = bike.pos.x - fx * 0.55, rz = bike.pos.z - fz * 0.55; // the back wheel
  if (bike.water) spray.burst(rx, bike.pos.y + 0.15, rz, fx * sp * 0.2, 1.5 + sp * 0.12, fz * sp * 0.2, 6, '#D4ECF0', 1.6, 0.5);
  else if (bike.powder && sp > 4) spray.burst(rx, bike.pos.y + 0.3, rz, -fx * sp * 0.1, 2.5 + sp * 0.12, -fz * sp * 0.1, 6, '#FFFFFF', 2.2, 0.6);
  else if (bike.mud && sp > 6) spray.burst(rx, bike.pos.y + 0.3, rz, -fx * sp * 0.15, 2 + sp * 0.1, -fz * sp * 0.15, 3, '#3E2A1C', 1.2, 0.55);
  else if (sp > 11 && themeOf(ROUTE).dust && Math.random() < 0.6) spray.burst(rx, bike.pos.y + 0.1, rz, -fx * sp * 0.08, 0.7, -fz * sp * 0.08, 1, themeOf(ROUTE).dust, 1.2, 0.5);
  // wind: pale streaks blowing across the trail ahead
  if (Math.abs(bike.gust) > 1) {
    const g = bike.gust, ax = bike.pos.x + fx * 6 - fz * -Math.sign(g) * 5, az = bike.pos.z + fz * 6 + fx * -Math.sign(g) * 5;
    spray.burst(ax, bike.pos.y + 1 + Math.random() * 2, az, fx * sp * 0.9 - fz * g * 3, 0.5, fz * sp * 0.9 + fx * g * 3, 2, '#F4F7FA', 0.6, 0.6);
  }
  // the first time you meet each jungle surface, a quick word about it
  const hints = save.hints || (save.hints = {});
  for (const [k, on, text] of [['roots', bike.roots, 'Roots! Stay on the clean line'], ROUTE.theme === 'volcano' ? ['ash', bike.mud && !bike.powder, 'Loose ash! It slides and slows you down'] : ['mud', bike.mud && !bike.powder, 'Mud slows you down'], ['powder', bike.powder, 'Deep powder slows you down'], ['ice', bike.ice, 'Ice! You slide wide in the bends'], ['water', bike.water, 'Splash! Streams cost speed'], ['wind', Math.abs(bike.gust) > 1.2, 'Wind! Steer against the gusts']]) {
    if (on && !hints[k]) { hints[k] = 1; hud.flash(text, 2600); persist(); }
  }
  // and the first time a tight bend, a kicker or a platform line comes up ahead
  const ahead = (a, b) => (x) => x > bike.s + a && x < bike.s + b;
  const near = ahead(15, 45);
  for (const [k, on, text] of [
    ['bend', ROUTE.turns.some((t) => t.tight && near(t.s)), 'Tight bend: brake before the chevrons'],
    ['jump', ROUTE.features.some((f) => f.type === 'kicker' && near(f.s)), 'Kicker ahead: steer against the stagger when you land'],
    ['line', ROUTE.platforms.some((p) => near(p.s)), 'Platform line on the right: lined with gold'],
    ['jumpline', ROUTE.features.some((f) => f.type === 'kicker' && f.d0 !== undefined && ahead(20, 60)(f.s)), 'Jump line on the right: hit it at 70 km/h or more to fly the rough'],
  ]) {
    if (on && !hints[k]) { hints[k] = 1; hud.flash(text, 2800); persist(); break; }
  }
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  { const ov = document.getElementById('overlay'); input.poll(ov && !ov.hidden && ov.children.length ? ov : null); }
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
      hud.setTilt(bike.pitch, bike.groundPitch(), bike.airborne);
      hud.setSpeed(bike.speed);
      audio.ride(dt, bike.speed, bike.airborne, bike.pedaling, bike.braking, bike.rough || 0, bike);
      surfaceFx(dt);
      // tyre tracks behind the back wheel: everywhere in the snow, in mud and powder elsewhere
      const th = themeOf(ROUTE), soft = !!th.tracks || bike.mud > 0;
      if (soft) tracks.setColor(...(bike.mud > 0 && !th.tracks ? ['#1E140C', 0.4] : th.tracks));
      tracks.add(bike.pos.x - bike.fwdX() * 0.55, T.groundH(bike.pos.x - bike.fwdX() * 0.55, bike.pos.z - bike.fwdZ() * 0.55), bike.pos.z - bike.fwdZ() * 0.55, bike.psi, soft && !bike.airborne && bike.speed > 0.5);
      ghosts.update(G.stretchStart === null ? null : G.t - G.stretchStart);
      hud.setPlace(rivals.active ? rivals.place(bike.s, null) : null, RIVALS.length + 1);
      // how far ahead of or behind your best you are, once the ghost has been riding a second
      const gt = G.stretchStart === null ? null : ghosts.timeAt(bike.s), rt = G.t - (G.stretchStart ?? G.t);
      hud.setGap(gt === null || rt < 1 ? null : rt - gt, ghosts.pace ? 'pace' : 'best');
    }
  } else if (G.state === 'hub' || G.state === 'leaving') {
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 8) { if (G.state === 'hub') stepHub(STEP); else bike.step(STEP, { steer: 0, pedal: false, brake: false, pitch: 0 }); bike.events.length = 0; acc -= STEP; n++; }
    if (acc > STEP) acc = 0;
    model.updateRiding(bike, dt);
    rider.poseFromBike(bike, model, dt);
    audio.ride(dt, bike.speed, false, bike.pedaling, bike.braking, 0);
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
    if (G.finishT < 1.6) audio.ride(dt, bike.speed, bike.airborne, false, true, 0); else audio.quiet();
    if (!bike.crashed) { model.updateRiding(bike, dt); rider.poseFromBike(bike, model, dt); }
    if (G.finishT > 1.6) { G.state = 'results'; if (G.unlock) audio.fanfare(); hud.showResults(G.run, RS.best, G.finishBonus, save.coins, {
      again: () => afterBreak(() => spawnAt(0)), summit: () => hud.fadeThrough(enterHub), menu: showMenu,
      unlock: G.unlock,
      runTime: G.runTime, runPrev: G.runPrev, runRecord: G.runRecord,
      race: G.racePlace ? { place: G.racePlace, of: RIVALS.length + 1, bonus: G.raceBonus, table: raceTable() } : null,
      raceRivals: !save.rivals ? () => { save.rivals = true; persist(); afterBreak(() => spawnAt(0)); } : null,
      garage: !save.seenGarage && save.coins >= Math.min(...STATS.map((t) => PRICES[GAR.levels[t.key]] ?? Infinity)) ? () => showGarage(showMenu) : null,
      next: G.unlock && (G.unlock.route ? () => hud.fadeThrough(() => { selectRoute(G.unlock.route); spawnAt(0); })
        : G.unlock.mountain ? () => hud.fadeThrough(() => { selectRoute(G.unlock.mountain.routes[0]); enterHub(); }) : null),
    }); }
  }
  coins.update(dt);
  spray.update(dt);
  rivals.update(camera.position);
  updateCamera(dt);
  weather.update(dt, camera.position);
  birds.update(dt, bike.pos.x + bike.fwdX() * 35, bike.pos.y - 6, bike.pos.z + bike.fwdZ() * 35);
  if (G.pops.length) {
    _pop.copy(bike.pos); _pop.y += 1.4; _pop.project(camera);
    hud.coinPop((_pop.x * 0.5 + 0.5) * innerWidth, (-_pop.y * 0.5 + 0.5) * innerHeight, G.pops.length);
    G.pops.length = 0;
  }
  if (G.state === 'ride' || G.state === 'hub') watchFrameRate(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// pose the rider at the start for the menu backdrop
bike.spawn(1.5);
model.updateRiding(bike, 0);
rider.poseFromBike(bike, model, 1);
platform.loadingStop();
// badges already earned before badges existed are filed quietly; only new ones get announced
if (!save.badges) save.badges = earned(badgeCtx());
if (save.low) applyQuality(); // Low graphics, saved from last time
// the world was built on the route you last rode: give it its mountain's light, sky and music
if (themeOf(ROUTE) !== themeOf(ROUTES['rocky-1'])) applyTheme(themeOf(ROUTE));
showMenu();
requestAnimationFrame(frame);
// the loading splash fades away now the title screen is up
{ const b = document.getElementById('boot'); if (b) { b.classList.add('gone'); setTimeout(() => b.remove(), 600); } }

// ---------- test harness ----------
// the line the bot aims for: around boulders, through log gaps, along a rock garden's clean line
// (s = where the bike is, la = look-ahead; the bot holds a line until it is past the obstacle)
function botLine(s, la, alt = window.__bo && window.__bo.botAlt) {
  const sa = s + la;
  if (alt) {
    const p = ROUTE.platforms.find((q) => sa > q.s - 30 && s < q.s + q.ramp + q.decks.reduce((a, [l, g]) => a + l + g, 0) + 12);
    if (p) return p.d;
    // a jump line: the lane kicker and on over the rough band after it
    const k = ROUTE.features.find((f) => f.type === 'kicker' && f.d0 !== undefined && sa > f.s - f.len - 30 && s < f.s + 30);
    if (k) return (k.d0 + k.d1) / 2;
  }
  for (const f of ROUTE.features) {
    if ((f.type === 'garden' || f.type === 'roots') && s + la >= f.s - 3 && s <= f.s + f.len) return T.gardenLine(f, Math.min(f.s + f.len, Math.max(f.s, s + la * 0.4)));
    if (f.type === 'mud' && f.d0 !== undefined && s + la >= f.s - 6 && s <= f.s + f.len) {
      const hw = T.hwAt(f.s);
      return f.d0 > -hw + 0.5 ? (-hw + f.d0) / 2 : (f.d1 + hw) / 2; // the dry strip beside the mud
    }
    if (f.type === 'boulder' && s > f.s - f.r - la - 20 && s < f.s + f.r + 1) return f.d + (f.d > 0 ? -1 : 1) * (f.r + 2.2);
    if (f.type === 'log' && !f.full && s > f.s - la - 12 && s < f.s + 1) return f.side > 0 ? -T.hwAt(f.s) + 1.3 : T.hwAt(f.s) - 1.3;
  }
  // splits: the main line on the left, or the platform line on the right when __bo.botAlt is set
  if (T.splitAt(sa) > 0.05 || T.splitAt(s) > 0.05) {
    return -T.hwAt(sa) * 0.5 * Math.min(1, T.splitAt(sa) * 2);
  }
  return 0;
}
// the bot's controls for bike b; cfg = { corner, top, max, alt } (the test harness's settings by default)
function botInput(b = bike, cfg = null) {
  const H = window.__bo || {};
  const corner = cfg ? cfg.corner : H.botCorner ?? 0.85, top = cfg ? cfg.top : H.botTop ?? 14, max = cfg ? cfg.max : H.botMax ?? 24;
  const bike = b;
  const s = bike.s, la = 8 + bike.speed * 0.5;
  const lim = T.hwAt(s + la) - 1.2;
  const sl = T.pathSlope(s + la), d = Math.max(-lim, Math.min(lim, botLine(s, la, cfg ? cfg.alt : H.botAlt) + (cfg && cfg.lane || 0)));
  const tx = T.pathX(s + la) + d * Math.sqrt(1 + sl * sl), tz = -(s + la);
  const want = Math.atan2(tx - bike.pos.x, -(tz - bike.pos.z));
  // steer from where the bike is actually going, not where it points, and lead the slow bars
  const travel = Math.atan2(bike.vel.x, -bike.vel.z);
  let err = want - travel; err = Math.atan2(Math.sin(err), Math.cos(err));
  const sp = bike.speed;
  // corner speed: the fastest the bike can still turn through the tightest bend coming up
  let kmax = 0;
  for (let a = 0; a < 8 + sp * 1.1; a += 2) kmax = Math.max(kmax, Math.abs(T.pathKappa(s + a)));
  let vc = 40;
  const cf = corner; // how close to the limit the bot corners (1 = full lock, >1 leans on the berm)
  while (vc > 6 && vc * kmax > cf * P.turn / (1 + vc * P.turnFall)) vc -= 0.5;
  const vmax = Math.min(max, vc);
  const pedal = sp < Math.min(top, vmax);
  const steer = Math.max(-1, Math.min(1, err * 5 - bike.yawRate * 0.6));
  return { steer: bike.airborne ? Math.max(-1, Math.min(1, err * 2)) : steer, pedal, brake: sp > vmax + 0.5, pitch: 0 };
}
window.__bo = {
  G, bike, rider, save, T, get ROUTE() { return ROUTE; }, renderer, scene, camera, coins, platform, spray, splashBurst, perf, ghosts, rivals, pace: (i, rolling) => paceRun(i, rolling), botInput: (cfg) => botInput(bike, cfg), daily: { today: () => dailyToday(), check: (i, t) => checkDaily(i, t) },
  botTop: 14, botMax: 24,
  // the bots always ride the stock bike, so medal times are set for it
  bot(on = true) { input.override = on ? () => botInput() : null; if (on) applyStats(P, bike, { speed: 0, control: 0, stability: 0 }); else applyGarage(); },
  drive(fn) { input.override = fn; }, // custom test driver: fn() returns { steer, pedal, brake }
  start(cp = 0) { spawnAt(cp); },
  hub, summit() { enterHub(); }, mountains() { showMountains(); },
  route(id) { selectRoute(id); }, ROUTES,
  // run the summit headless for `secs` (with the current input override), then draw one frame
  hubSim(secs) {
    for (let i = 0; i < Math.round(secs / STEP) && G.state === 'hub'; i++) stepHub(STEP);
    model.updateRiding(bike, STEP); rider.poseFromBike(bike, model, STEP);
    for (let i = 0; i < 60; i++) updateCamera(1 / 60);
    renderer.render(scene, camera);
    return G.state;
  },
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
    G.pops.length = 0;
    return this.summary();
  },
  summary() {
    const ls = G.stats.landings;
    return {
      state: G.state, s: +bike.s.toFixed(1), speed: +bike.speed.toFixed(1), t: +G.t.toFixed(1), stretch: G.stretch,
      run: G.run.map((r) => r && `${r.time.toFixed(1)}s ${r.medal || '-'}`),
      landings: ls.length, hardest: ls.length ? +Math.max(...ls.map((l) => l.impact)).toFixed(1) : 0,
      twists: G.stats.twists, crashes: G.stats.crashes, crash: bike.crashed && bike.crashed.kind,
      coins: save.coins, runCoins: G.runCoins.slice(), finishBonus: G.finishBonus,
    };
  },
};

// the test harness is for local testing only: keep it off any public host
if (!LOCAL) delete window.__bo;
