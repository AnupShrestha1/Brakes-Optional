// Brakes Optional: a crash-for-cash ragdoll game.
// Pick a map and a vehicle, place props and obstacles, set the launch power, and send Buckle down.
// Every hit hurts; the more damage, the more coins; coins unlock maps, vehicles, props and upgrades.

import { INCIDENTS, incidentOf, incidentsAfter } from './incidents.js';
import { claimCard } from './card.js';
import * as THREE from '../vendor/three.module.min.js';
import { World, rot } from './physics.js';
import { Rider, RIDER_BODY, PARTS } from './rider.js';
import { Vehicle, VEHICLES, vehicleById, VEHICLE_BODY, gild, goldPrice, GOLD_PAY, GOLD_RANK } from './vehicles.js';
import { PROPS, propById, spawnProp, updateProp, removeProp, wake, discard, zonePush, stretch } from './props.js';
import { MAPS, mapById, goalText } from './maps.js';
import * as scraps from './scraps.js';
import { collect } from './milestones.js';
import { pack, fromAddress } from './challenge.js';
import { dailyFor, dailyPay, dayKey, streak } from './daily.js';
import { sceneThumb, thumb } from './thumbs.js';
import { swarm, sting, drawBees, BEES_FOR } from './bees.js';
import { award, medalsFor, medalTargets, MEDALS } from './medals.js';
import { fillJobs, jobText, makeJob, workJobs } from './jobs.js';
import { RANKS, rankAt, prizeAt, promote } from './licence.js';
import { drawBag, KICK, SHOVE, LOCK } from './airbag.js';
import { bullHit, bullSpot, drawBullseye, moveOn, onTarget, paint } from './bullseye.js';
import { lay, pickUp, taken, drawTrail } from './trail.js';
import * as machines from './machines.js';
import { audio } from './audio.js';
import { OUTFITS, outfitById } from './outfits.js';
import { UI } from './ui.js';
import { platform } from './platform.js';

// test hooks and cheats only ever work on a local dev server
const LOCAL = ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname);
// ?test (local only) runs against its own save, so test runs never touch the player's progress
const TEST = LOCAL && new URLSearchParams(location.search).has('test');

// ---------- save ----------
const SAVE_KEY = TEST ? 'brakes-crash-test' : 'brakes-crash-v1';
const UPGRADES = {
  power: { name: 'Launch Power', levels: [40, 60, 80, 110, 150], prices: [0, 500, 1800, 5000, 18000], unit: 'km/h', blurb: 'How fast you can send it' },
  slots: { name: 'Prop Slots', levels: [4, 6, 9, 13, 18], prices: [0, 400, 1500, 4000, 10000], unit: 'props', blurb: 'How many props a map can hold' },
  bags: { name: 'Airbags', levels: [1, 2, 3, 4], prices: [0, 900, 6000, 30000], unit: 'per run', blurb: 'Once you have bailed, press again to be fired back up' },
  cash: { name: 'Insurance Payout', levels: [1, 1.25, 1.5, 2, 2.5], prices: [0, 1000, 3500, 11000, 45000], unit: 'x coins', blurb: 'More coins for the same damage' },
};
function loadSave() {
  let s = null;
  try { s = JSON.parse(platform.load(SAVE_KEY) || 'null'); } catch { s = null; }
  if (TEST && new URLSearchParams(location.search).has('fresh')) s = null;   // ?test&fresh: play as someone new
  if (!s || typeof s !== 'object') s = {};
  s.coins = Number.isFinite(s.coins) ? s.coins : 0;
  s.own = Object.assign({ maps: ['stairs'], vehicles: ['cart'], props: ['crate', 'cone'], outfits: ['jumpsuit'] }, s.own || {});
  for (const k of ['maps', 'vehicles', 'props', 'outfits']) if (!Array.isArray(s.own[k])) s.own[k] = [];
  if (!s.own.maps.includes('stairs')) s.own.maps.push('stairs');
  if (!s.own.vehicles.includes('cart')) s.own.vehicles.push('cart');
  if (!s.own.outfits.includes('jumpsuit')) s.own.outfits.push('jumpsuit');
  if (!s.own.outfits.includes(s.outfit)) s.outfit = 'jumpsuit';
  s.upg = Object.assign({ power: 0, slots: 0, cash: 0, bags: 0 }, s.upg || {});
  s.best = s.best || {};
  s.stats = Object.assign({ runs: 0, damage: 0, bestHit: 0, bones: 0, coins: 0 }, s.stats || {});
  s.setups = s.setups || {};
  s.rank = Number.isFinite(s.rank) ? s.rank : 1;   // last licence rank paid out
  s.goals = s.goals && typeof s.goals === 'object' ? s.goals : {};
  s.log = Array.isArray(s.log) ? s.log.filter((id) => INCIDENTS.some((q) => q.id === id)) : [];   // the incident log
  s.miles = s.miles && typeof s.miles === 'object' ? s.miles : {};   // milestone steps already paid
  s.daily = s.daily && typeof s.daily === 'object' ? s.daily : {};   // {day, streak} of the last one beaten
  s.map = mapById(s.map).id;
  s.gold = Array.isArray(s.gold) ? s.gold : [];   // rides that have been gold-plated
  s.medals = s.medals && typeof s.medals === 'object' ? s.medals : {};   // medals already paid, per map
  s.jobs = Array.isArray(s.jobs) ? s.jobs.filter((j) => j && j.t && j.n > 0 && (!j.map || s.own.maps.includes(j.map)) && (!j.ride || s.own.vehicles.includes(j.ride))).slice(0, 3) : [];
  s.sound = s.sound !== false; s.music = s.music !== false;
  return s;
}
// filled in again once the platform SDK is up (its saves can live in the player's account)
const save = loadSave();
const persist = () => platform.store(SAVE_KEY, JSON.stringify(save));
const upg = (k) => UPGRADES[k].levels[save.upg[k]];
const skill = (c) => Math.round(c * map.pay * upg('cash'));   // what a feat pays: like damage, more with better insurance
// in the daily challenge the map and ride are lent, and the setup is its own
const mapNow = () => (G.daily ? G.daily.map : save.map);
function setupFor(mapId) {
  if (G.daily && G.daily.friend) return G.daily.st;   // everything in a friend's course is lent
  if (G.daily) { G.daily.st.props = G.daily.st.props.filter((p) => save.own.props.includes(p.id)); return G.daily.st; }
  const st = save.setups[mapId] || (save.setups[mapId] = { vehicle: (save.setups[save.last] || {}).vehicle || 'cart', props: [], power: (save.setups[save.last] || {}).power || 0.6 });
  if (!save.own.vehicles.includes(st.vehicle)) st.vehicle = 'cart';
  st.props = (st.props || []).filter((p) => save.own.props.includes(p.id) && propById(p.id));
  return st;
}

// ---------- renderer ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const TOUCH = matchMedia('(pointer: coarse)').matches;   // phones and tablets start lighter
const baseRatio = Math.min(TOUCH ? 1.5 : 2, window.devicePixelRatio || 1);
renderer.setPixelRatio(baseRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 600);
const hemi = new THREE.HemisphereLight('#FFFFFF', '#7A6A55', 1.6); scene.add(hemi);
const sun = new THREE.DirectionalLight('#FFF4E0', 2.4);
sun.castShadow = true; sun.shadow.mapSize.setScalar(TOUCH ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 140 });
scene.add(sun, sun.target);
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.fov = w < h ? 70 : 55; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();
// a phone turned on its side needs a fresh view of the map (a browser bar sliding away doesn't)
let wide = window.innerWidth;
window.addEventListener('resize', () => { if (window.innerWidth === wide) return; wide = window.innerWidth; if (G.state === 'setup') resetOrbit(); });

// ---------- the map: static meshes and scenery ----------
let mapGroup = null, placeMeshes = [], staticMeshes = [];
function buildMapScene(map) {
  if (mapGroup) { scene.remove(mapGroup); mapGroup.traverse((o) => o.geometry && o.geometry.dispose()); }
  const built = buildMapGroup(map);
  mapGroup = built.group; placeMeshes = built.place; staticMeshes = built.statics;
  scene.add(mapGroup);
  if (scene.background && scene.background.dispose) scene.background.dispose();
  scene.background = skyTexture(map.sky);
  scene.fog = new THREE.Fog(map.fog[0], map.fog[1], map.fog[2]);
}
// every static box, merged into a few meshes (surfaces you can place on, ones you can't, and the
// huge ground slabs that only receive shadows), plus the scenery merged into one: a few draw calls
function buildMapGroup(map) {
  const group = new THREE.Group(), place = [], statics = [];
  const parts = { place: [], solid: [], ground: [] };
  for (const st of map.statics) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...st.s), new THREE.MeshLambertMaterial({ color: st.c }));
    m.position.set(...st.p); m.rotation.set(...st.r.map((d) => d * Math.PI / 180), 'ZYX');
    m.updateMatrixWorld(true);
    (Math.max(...st.s) >= 60 ? parts.ground : st.place ? parts.place : parts.solid).push(m);
  }
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1000, 0.1, 1000), new THREE.MeshLambertMaterial({ color: map.ground })); floor.position.set(40, -0.1 - (map.deep || 0), 0); group.add(floor);
  for (const [k, list] of Object.entries(parts)) {
    if (!list.length) continue;
    const merged = mergeMeshes(list);
    merged.receiveShadow = true; merged.castShadow = k !== 'ground';
    group.add(merged);
    if (k !== 'solid') place.push(merged);
    statics.push(merged);
  }
  const deco = new THREE.Group();
  decorate(map, deco);
  deco.updateMatrixWorld(true);
  const dm = [];
  deco.traverse((o) => { if (o.isMesh) dm.push(o); });
  if (dm.length) { const merged = mergeMeshes(dm); merged.castShadow = true; merged.receiveShadow = true; group.add(merged); }
  return { group, place, statics };
}
// a picture of a map from its own setup view, for the shop
// the shop and setup pictures, drawn one at a time while nothing's moving, what's owned first; drawn all at
// once they'd hold up the first screen that shows them for half a second
function drawAhead() {
  const own = (k) => (a, b) => save.own[k].includes(b.id) - save.own[k].includes(a.id);
  const jobs = [...[...VEHICLES].sort(own('vehicles')).map((v) => () => thumb('vehicle', v)), ...PROPS.filter((p) => !p.hidden).sort(own('props')).map((p) => () => thumb('prop', p)),
    ...MAPS.map((m) => () => mapThumb(m)), ...OUTFITS.map((o) => () => thumb('outfit', o))];
  const next = () => {
    if (!jobs.length) return;
    if (G.state !== 'run' && G.state !== 'replay' && !document.hidden) jobs.shift()();
    setTimeout(next, 90);
  };
  setTimeout(next, 700);
}
const mapThumbs = new Map();
function mapThumb(map) {
  if (mapThumbs.has(map.id)) return mapThumbs.get(map.id);
  const sc = new THREE.Scene(), { group } = buildMapGroup(map); if (map.presses) group.add(machines.dress(map, mergeMeshes).group);
  sc.add(group, new THREE.HemisphereLight('#FFFFFF', '#7A6A55', 1.6));
  const d = new THREE.DirectionalLight('#FFF4E0', 2.4); d.position.set(-30, 60, 40); sc.add(d);
  sc.background = skyTexture(map.sky); sc.fog = new THREE.Fog(map.fog[0], map.fog[1], map.fog[2]);
  const cam = new THREE.PerspectiveCamera(50, 4 / 3, 0.5, 600);
  const f = new THREE.Vector3(...map.focus), v = new THREE.Vector3(...map.view).sub(f).multiplyScalar(0.8);
  cam.position.copy(f).add(v); cam.lookAt(f);
  const url = sceneThumb(sc, cam);
  group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  mapThumbs.set(map.id, url);
  return url;
}
// one flat-shaded mesh from many: geometry baked into world space, each part's colour as vertex colour
function mergeMeshes(meshes) {
  let count = 0;
  const geos = meshes.map((m) => {
    const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld);
    count += g.attributes.position.count;
    return [g, m.material.color];
  });
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  let o = 0;
  for (const [g, c] of geos) {
    const p = g.attributes.position.array;
    pos.set(p, o * 3);
    for (let i = 0; i < g.attributes.position.count; i++) { col[(o + i) * 3] = c.r; col[(o + i) * 3 + 1] = c.g; col[(o + i) * 3 + 2] = c.b; }
    o += g.attributes.position.count;
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
}
function skyTexture([top, bottom]) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'), grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, top); grd.addColorStop(1, bottom); g.fillStyle = grd; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function decorate(map, g) {
  const rnd = mulberry(7);
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
  if (map.decor === 'city') {
    const cols = ['#D9CBB4', '#C7B299', '#B8C4CC', '#E0D6C2', '#A9B6BF'];
    for (let i = 0; i < 40; i++) {
      const side = i % 2 ? 1 : -1, x = -30 + rnd() * 110, z = side * (side > 0 ? 100 + rnd() * 30 : 26 + rnd() * 30), h = 8 + rnd() * 26;
      const b = new THREE.Mesh(new THREE.BoxGeometry(6 + rnd() * 6, h, 6 + rnd() * 6), lam(cols[i % cols.length]));
      b.position.set(x, h / 2, z); g.add(b);
    }
    for (let i = 0; i < 30; i++) {
      const x = 18 + rnd() * 30, z = (rnd() < 0.5 ? -1 : 1) * (9 + rnd() * 10);
      const t = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.2, 6), lam('#4F8F3A')); t.position.set(x, 1.9 + 0.3, z); t.castShadow = true; g.add(t);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.8, 5), lam('#6B4A2A')); tr.position.set(x, 0.4, z); g.add(tr);
    }
  } else if (map.decor === 'quarry') {
    // terraced pit walls far off, a conveyor, gravel heaps
    for (let i = 0; i < 6; i++) {
      const h = 10 + i * 7, m = new THREE.Mesh(new THREE.BoxGeometry(200, h, 12), lam(i % 2 ? '#9A8F80' : '#A89C8A'));
      m.position.set(50, h / 2, -60 - i * 12); g.add(m);
    }
    for (let i = 0; i < 12; i++) {
      const r = 3 + rnd() * 5, m = new THREE.Mesh(new THREE.ConeGeometry(r, r * 0.8, 7), lam(i % 3 ? '#C2B49C' : '#8C8478'));
      m.position.set(60 + rnd() * 70, r * 0.4, (rnd() < 0.5 ? -1 : 1) * (14 + rnd() * 30)); g.add(m);
    }
    const belt = new THREE.Mesh(new THREE.BoxGeometry(40, 0.6, 1.4), lam('#3A3A44')); belt.position.set(80, 8, -24); belt.rotation.z = 0.35; g.add(belt);
  } else if (map.decor === 'street') {
    // the shop across the junction: windows, a door, flats above
    const bx = (x, y, z, w, h, d, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(c)); m.position.set(x, y, z); g.add(m); };
    for (const z of [-15, -9.4, -4.6, 4.6, 9.4, 15]) { bx(97.95, 10, z, 0.14, 2.7, 4.2, '#F7FAFC'); bx(97.9, 10, z, 0.16, 2.3, 3.8, '#8FC4DE'); }
    bx(97.95, 9.4, 0, 0.14, 3.2, 2.2, '#1F3FB5'); bx(97.85, 9.3, 0.7, 0.16, 0.5, 0.12, '#FFD21F');
    for (let z = -16; z <= 16; z += 5.3) { bx(97.95, 16.6, z, 0.14, 2.5, 2, '#F7FAFC'); bx(97.9, 16.6, z, 0.16, 2.1, 1.6, '#33507A'); }
    for (const q of [-7.2, -4.8, -2.4, 0, 2.4, 4.8, 7.2]) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.34, 1.2), lam('#F7FAFC')); m.position.set(97.6, 13.2, q); m.rotation.z = 24 * Math.PI / 180; g.add(m); }
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) bx(79.8 + k * 2.6, 13.4, s * 27.9, 1.3, 0.8, 0.2, k % 2 ? '#F7FAFC' : '#D6202C');
    for (let z = -26; z <= 26; z += 5) bx(86, 7.84, z, 0.25, 0.04, 2.4, '#F7FAFC');
    const cols = ['#D9B48F', '#C98F6A', '#B8C4CC', '#E0D6C2', '#9AA6B4', '#C7A0A0'];
    // terraced houses stepping down the hill on both sides
    // houses on the far side only, so the camera (on the near side) always sees the street
    for (let i = 0; i < 18; i++) {
      const side = -1, x = -4 + i * 6, base = Math.max(6, 25 - Math.max(0, x + 2) * Math.tan(14 * Math.PI / 180)), h = 6 + rnd() * 6;
      // near side: an embankment wall up to the street with a hedge on top
      const bank = new THREE.Mesh(new THREE.BoxGeometry(6, base, 2), lam('#8A8F98')); bank.position.set(x, base / 2, 9); g.add(bank);
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.9, 1), lam('#4F7F3A')); hedge.position.set(x, base + 0.45, 9.4); g.add(hedge);
      const b = new THREE.Mesh(new THREE.BoxGeometry(5.6, base + h, 7), lam(cols[(i * 2 + side + 2) % cols.length]));
      b.position.set(x, (base + h) / 2, side * 12.5); b.castShadow = true; g.add(b);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.4, 7.4), lam('#5A4A44')); roof.position.set(x, base + h + 0.2, side * 12.5); g.add(roof);
    }
    for (let i = 0; i < 10; i++) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4, 6), lam('#3A3A44'));
      const x = 4 + i * 9, y = Math.max(6, 25 - Math.max(0, x + 2) * Math.tan(14 * Math.PI / 180));
      pole.position.set(x, y + 2, (i % 2 ? 1 : -1) * 8.3); g.add(pole);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.3), lam('#F4E8C8')); lamp.position.set(x, y + 4, (i % 2 ? 1 : -1) * 7.9); g.add(lamp);
    }
  } else if (map.decor === 'site') {
    // a tower crane, a site hut and fencing
    const yel = lam('#E8B020');
    const mast = new THREE.Mesh(new THREE.BoxGeometry(1.2, 30, 1.2), yel); mast.position.set(42, 15, -14); g.add(mast);
    const jib = new THREE.Mesh(new THREE.BoxGeometry(36, 0.9, 0.9), yel); jib.position.set(36, 30, -14); g.add(jib);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2, 1.6, 1.6), lam('#E8E4DC')); cab.position.set(42, 28.8, -12.6); g.add(cab);
    const hut = new THREE.Mesh(new THREE.BoxGeometry(6, 2.8, 3), lam('#3F8FD8')); hut.position.set(18, 1.4, -10); g.add(hut);
    for (let i = 0; i < 26; i++) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2, 0.06), lam(i % 2 ? '#E8E4DC' : '#F28A2E'));
      f.position.set(-12 + i * 4, 1, 13); g.add(f);
    }
    for (let i = 0; i < 14; i++) {
      const h = 10 + rnd() * 30, b = new THREE.Mesh(new THREE.BoxGeometry(10, h, 10), lam(i % 2 ? '#B8C4CC' : '#D9CBB4'));
      b.position.set(-30 + i * 11, h / 2, -40 - rnd() * 20); g.add(b);
    }
  } else if (map.decor === 'snow') {
    // white-capped peaks all round, pines in the valley, a judges' box by the takeoff
    for (let i = 0; i < 12; i++) {
      const h = 40 + rnd() * 60, r = h * (0.7 + rnd() * 0.3), x = -60 + i * 26 + rnd() * 10, z = -130 - rnd() * 60;
      const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), lam(i % 2 ? '#5E6E82' : '#6A7A8E')); m.position.set(x, h / 2, z); g.add(m);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.38, h * 0.38, 6), lam('#F4F8FC')); cap.position.set(x, h * 0.81 + 0.2, z); g.add(cap);
    }
    for (let i = 0; i < 70; i++) {
      const x = -30 + rnd() * 230, z = (rnd() < 0.5 ? -1 : 1) * (18 + rnd() * 45);
      if (x > 45 && x < 115 && Math.abs(z) < 22) continue;
      const s = 0.8 + rnd() * 0.8;
      const t = new THREE.Mesh(new THREE.ConeGeometry(1.4 * s, 4.5 * s, 6), lam('#2F5A3A')); t.position.set(x, 2.6 * s, z); g.add(t);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.7 * s, 1.6 * s, 6), lam('#F4F8FC')); tip.position.set(x, 4.3 * s, z); g.add(tip);
    }
    const judge = new THREE.Mesh(new THREE.BoxGeometry(4, 34, 4), lam('#8A8F98')); judge.position.set(46, 17, -18); g.add(judge);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 5), lam('#C8372B')); cab.position.set(46, 35.5, -18); g.add(cab);
    for (let i = 0; i < 8; i++) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.2, 0.1), lam(i % 2 ? '#2F6FD8' : '#C8372B'));
      f.position.set(118 + i * 6, 0.6, 15.5); g.add(f);
    }
  } else if (map.decor === 'arcade') {
    // arcade cabinets in rows, a back glass with lights behind the start, legs under the table
    const cab = ['#E0387A', '#38B8E0', '#F2C230', '#6ACB5A', '#8A5AE0'];
    for (let i = 0; i < 24; i++) {
      const x = -24 + i * 6.5, h = 14 + rnd() * 6, z = -34 - (i % 2) * 7;
      const b = new THREE.Mesh(new THREE.BoxGeometry(5, h, 5), lam('#33254F')); b.position.set(x, h / 2, z); g.add(b);
      const scr = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.2, 0.3), lam(cab[i % 5])); scr.position.set(x, h * 0.66, z + 2.6); g.add(scr);
      const top = new THREE.Mesh(new THREE.BoxGeometry(5, 1.4, 0.4), lam(cab[(i + 2) % 5])); top.position.set(x, h - 0.9, z + 2.6); g.add(top);
    }
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 14, 18), lam('#4A3A78')); back.position.set(-13, 33, 0); g.add(back);
    for (let i = 0; i < 9; i++) for (const y of [27.5, 39]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.8, 0.8), lam(i % 2 ? '#FFE27A' : '#E0387A')); l.position.set(-12.1, y, -8 + i * 2); g.add(l); }
    for (const [x, h] of [[8, 22], [52, 10]]) for (const z of [-7, 7]) { const l = new THREE.Mesh(new THREE.BoxGeometry(1, h, 1), lam('#8A8F98')); l.position.set(x, h / 2, z); g.add(l); }
  } else if (map.decor === 'kitchen') {
    const bx = (x, y, z, w, h, d, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(c)); m.position.set(x, y, z); g.add(m); return m; };
    // floor tiles, the back wall with a tiled strip, cupboards over the worktop, a window
    for (let i = 0; i < 18; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2) bx(-30 + i * 12, -0.02, -34 + j * 12, 12, 0.1, 12, '#B9563F');
    bx(60, 45, -42, 300, 90, 2, '#F2D58A');
    for (let i = 0; i < 26; i++) for (let j = 0; j < 3; j++) bx(-18 + i * 6, 23 + j * 6, -40.8, 5.6, 5.6, 0.4, (i * 3 + j) % 4 ? '#FFF8E6' : '#5FA8A0');
    for (const x of [6, 26, 106, 126]) { bx(x, 54, -36, 19, 22, 10, '#5FA8A0'); bx(x, 54, -30.8, 16.5, 19.5, 0.4, '#7CC0B6'); bx(x + 7, 47, -30.3, 0.8, 4, 0.8, '#E0B040'); }
    bx(66, 56, -40.8, 44, 30, 0.6, '#FFFFFF'); bx(66, 56, -40.4, 40, 26, 0.6, '#9AD4F2'); bx(66, 56, -40, 1.2, 26, 0.8, '#FFFFFF'); bx(66, 56, -40, 40, 1.2, 0.8, '#FFFFFF');
    for (const s of [-1, 1]) bx(66 + s * 25, 56, -39.6, 9, 33, 1.4, '#D6426A');
    // unit doors on the near side
    for (let i = 0; i < 4; i++) { bx(32 + i * 9.4, 8.6, 8.4, 8.6, 14, 0.3, '#7CC0B6'); bx(35 + i * 9.4, 13, 8.8, 0.6, 2.6, 0.5, '#E0B040'); }
    // a cat, far too interested
    const cat = new THREE.Group(), fur = lam('#4A4652'), pale = lam('#F7F3E4'), eye = lam('#B8E04A'), ink = lam('#1B2333');
    const add = (geo, m, x, y, z, rz = 0, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); cat.add(o); };
    add(new THREE.CylinderGeometry(4, 6.5, 15, 9), fur, 0, 7.5, 0); add(new THREE.IcosahedronGeometry(5, 1), fur, 0, 17.5, 1);
    for (const s of [-1, 1]) { add(new THREE.ConeGeometry(1.7, 4, 4), fur, s * 3, 22.6, 1, -s * 0.2); add(new THREE.IcosahedronGeometry(1, 1), eye, s * 1.9, 18.4, 5.1); add(new THREE.BoxGeometry(0.4, 1.4, 0.4), ink, s * 1.9, 18.4, 6); add(new THREE.CylinderGeometry(1.3, 1.6, 8, 7), fur, s * 2.6, 4, 5); add(new THREE.IcosahedronGeometry(1.7, 0), pale, s * 2.6, 0.9, 6); }
    add(new THREE.IcosahedronGeometry(1.5, 0), pale, 0, 16.4, 5.4); add(new THREE.ConeGeometry(0.5, 0.7, 3), lam('#D6426A'), 0, 17.2, 6.6, Math.PI);
    add(new THREE.CylinderGeometry(0.9, 1.1, 12, 6), fur, 8, 1.2, 0, Math.PI / 2);
    cat.position.set(112, 0, -24); cat.rotation.y = -0.5; g.add(cat);
  } else if (map.decor === 'fair') {
    const add = (geo, m, x, y, z, p = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); p.add(o); return o; };
    const cols = ['#E0387A', '#3FA7E0', '#FFD21F', '#5FC06A', '#8A5AE0'], white = lam('#F7FAFC');
    // the big wheel, straight behind the gap in the track
    const wheel = new THREE.Group(); wheel.position.set(70, 27, -44); g.add(wheel);
    for (const z of [-1.5, 1.5]) add(new THREE.TorusGeometry(21, 0.5, 5, 32), lam('#D6202C'), 0, 0, z, wheel);
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6, sp = add(new THREE.BoxGeometry(0.35, 42, 0.35), white, 0, 0, 0, wheel); if (k < 6) sp.rotation.z = a; else wheel.remove(sp);
      add(new THREE.BoxGeometry(3.4, 2.4, 3), lam(cols[k % 5]), Math.cos(a) * 21, Math.sin(a) * 21 - 1.8, 0, wheel); add(new THREE.ConeGeometry(2.6, 1.4, 6), white, Math.cos(a) * 21, Math.sin(a) * 21 + 0.6, 0, wheel);
    }
    for (const s of [-1, 1]) { const l = add(new THREE.BoxGeometry(0.9, 31, 0.9), lam('#3F6FB8'), 70 + s * 7, 13, -41); l.rotation.z = s * 0.5; }
    // striped tents and stalls
    for (let i = 0; i < 13; i++) {
      const x = -30 + i * 18 + rnd() * 6, z = -30 - rnd() * 6 - (Math.abs(x - 70) < 26 ? 30 : 0), c = cols[i % 5], r = 5 + rnd() * 3;
      add(new THREE.CylinderGeometry(r, r, 5, 10), white, x, 2.5, z);
      for (let k = 0; k < 5; k++) { const b = add(new THREE.BoxGeometry(r * 0.42, 5, r * 2 + 0.1), lam(c), x, 2.5, z); b.rotation.y = k * Math.PI / 5; }
      add(new THREE.ConeGeometry(r * 1.25, 5, 10), lam(c), x, 7.5, z); add(new THREE.BoxGeometry(1.8, 0.9, 0.1), lam('#FFD21F'), x + 0.9, 10.6, z);
    }
    // bunting along the front, and loose balloons
    for (let i = 0; i < 60; i++) { const f = add(new THREE.ConeGeometry(0.5, 1.1, 3), lam(cols[i % 5]), 96 + i * 1.5, 9 - Math.sin((i % 12) / 12 * Math.PI) * 1.6, -13); f.rotation.x = Math.PI; }
    for (let i = 0; i <= 5; i++) add(new THREE.BoxGeometry(0.3, 9.4, 0.3), white, 96 + i * 18, 4.7, -13);
    for (let i = 0; i < 16; i++) add(new THREE.IcosahedronGeometry(0.9, 1), lam(cols[i % 5]), 10 + rnd() * 150, 12 + rnd() * 34, -16 - rnd() * 12);
    for (let i = 0; i < 22; i++) { const x = -30 + rnd() * 230, z = -58 - rnd() * 30; add(new THREE.CylinderGeometry(0.4, 0.5, 3, 5), lam('#7A5A3A'), x, 1.5, z); add(new THREE.IcosahedronGeometry(3 + rnd() * 1.5, 0), lam('#4E9A48'), x, 5, z); }
  } else if (map.decor === 'airport') {
    const put = (w, h, d, c, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(c)); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
    // painted lines, a control tower, the terminal, and planes waiting their turn
    for (let i = 0; i < 9; i++) put(0.35, 0.03, 5, '#FFD21F', 56.5, 0.02, -36 + i * 9);
    for (const s of [-1, 1]) for (let i = 0; i < 14; i++) put(5, 0.03, 0.8, '#F7FAFC', -40 + i * 12, 0.02, s * 52);
    put(4, 26, 4, '#D9DEE4', 20, 13, -34); const cab = new THREE.Mesh(new THREE.CylinderGeometry(5, 3.6, 4, 8), lam('#3A5A78')); cab.position.set(20, 28, -34); g.add(cab);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.4, 0.8, 8), lam('#F7FAFC')); roof.position.set(20, 30.4, -34); g.add(roof); put(0.2, 5, 0.2, '#D6202C', 20, 33, -34);
    put(26, 14, 24, '#C6CED6', -24, 7, -24); put(26.2, 4, 24.2, '#3A5A78', -24, 9, -24); put(26, 14, 24, '#C6CED6', -24, 7, 24); put(26.2, 4, 24.2, '#3A5A78', -24, 9, 24);
    for (const [x, z, r, c] of [[-4, -66, 0.3, '#1F3FB5'], [44, -70, 0.1, '#2E9C5A'], [96, -62, -0.3, '#F7B955'], [10, 62, 2.8, '#D6202C']]) {
      const q = new THREE.Group(); q.position.set(x, 0, z); q.rotation.y = r; g.add(q);
      const bit = (w, h, d, k, px, py, pz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(k)); m.position.set(px, py, pz); q.add(m); };
      bit(26, 3.4, 3.4, '#F7FAFC', 0, 4, 0); bit(26.1, 0.6, 3.5, c, 0, 3.6, 0); bit(3, 2, 2.8, '#1B2333', 12.2, 4.8, 0); bit(5, 0.4, 28, '#C6CED6', 0, 3, 0); bit(3.4, 6, 0.4, c, -11.6, 8, 0); bit(2.4, 0.3, 9, '#C6CED6', -12, 5, 0);
      for (const [px, pz] of [[9, 0], [-1, 2], [-1, -2]]) bit(0.6, 2.4, 0.6, '#5A6470', px, 1.2, pz);
      for (const pz of [-7, 7]) bit(3.4, 1.4, 1.4, '#5A6470', 1, 2.2, pz);
    }
  } else if (map.decor === 'bowl') {
    const bx = (x, y, z, w, h, d, c, glow) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glow ? new THREE.MeshBasicMaterial({ color: c }) : lam(c)); m.position.set(x, y, z); g.add(m); return m; };
    const end = map.props[0].x - 3, top = map.props[0].y;
    // the lanes next door, their pins still standing
    const pinShape = new THREE.LatheGeometry([[0.02, 0], [0.42, 0], [0.72, 0.9], [0.7, 1.4], [0.36, 2.45], [0.3, 2.8], [0.46, 3.3], [0.36, 3.65], [0.02, 3.8]].map((q) => new THREE.Vector2(...q)), 8), white = lam('#F7FAFC');
    for (const z of [-46, -30, 30]) {
      bx(end - 22, top - 0.4, z, 68, 0.8, 9, '#D29A58'); bx(end - 22, top / 2 - 0.4, z, 68, top - 0.8, 8, '#214A55');
      for (const s of [-1, 1]) bx(end - 22, top + 0.1, z + s * 5.2, 68, 0.5, 1, '#1B2333');
      for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) { const m = new THREE.Mesh(pinShape, white); m.position.set(end + 3 + r * 2, top, z + (k - r / 2) * 2.3); g.add(m); }
      const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(2, 2), lam(z < -40 ? '#1F3FB5' : z < 0 ? '#D6202C' : '#2E9C5A')); ball.position.set(end - (z < -40 ? 12 : z < 0 ? 26 : 34), top + 2, z); g.add(ball);
    }
    // the back wall, with stripes and stars, and the score up on a screen
    bx(end + 40, 24, 0, 1, 48, 150, '#17404B'); for (let k = 0; k < 5; k++) bx(end + 39.3, 22 + k * 3, 0, 0.4, 1.2, 150, ['#E0387A', '#F7B955', '#3FA7E0', '#F7B955', '#E0387A'][k]);
    bx(end + 14, 26, 0, 1, 10, 15, '#1B2333'); bx(end + 13.4, 26, 0, 0.2, 8.6, 13.4, '#0F2A33');
    for (let k = 0; k < 5; k++) { bx(end + 13.2, 27.6, -5 + k * 2.5, 0.1, 2, 2, '#FFD21F', true); bx(end + 13.1, 27.6, -5 + k * 2.5, 0.1, 1.5, 1.5, '#0F2A33'); bx(end + 13.2, 24, -5 + k * 2.5, 0.1, 0.4, 1.6, '#3FA7E0', true); }
    // the pit: a padded floor, and stripes on the curtain at the back, so whoever lands in it can be seen
    bx(end + 18.7, 0.02, 0, 13.4, 0.04, 13, '#8FB9C4'); for (let k = 0; k < 4; k++) bx(end + 25.46, 2.2 + k * 4.4, 0, 0.1, 2.2, 13, '#D6202C');
    // arrows on the lane, lamps overhead
    for (const [d, z] of [[0, 0], [-1.2, 1.5], [-1.2, -1.5], [-2.4, 3], [-2.4, -3]]) for (const s of [-1, 1]) bx(end - 12 + d, top + 0.02, z + s * 0.22, 1, 0.03, 0.2, '#D6202C').rotation.y = s * 0.45;
    for (let k = 0; k < 6; k++) for (const z of [-38, -14, 14]) { bx(-10 + k * 14, 44, z, 6, 0.4, 1.2, '#FFE8B0', true); bx(-10 + k * 14, 47, z, 0.15, 6, 0.15, '#1B2333'); }
  } else if (map.decor === 'house') {
    const bx = (x, y, z, w, h, d, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(c)); m.position.set(x, y, z); g.add(m); };
    // the back half of the roof, a chimney, windows, the neighbours, and a garden nobody has kept up
    for (let k = 0; k < 7; k++) { const x = 5 + k * 3; bx(x, 29.4, -4.2, 0.2, 5, 0.2, '#6E4A2C'); }
    bx(14.1, 31.9, -4.3, 20.8, 0.3, 0.9, '#8A4A3A'); bx(21, 33, -4.4, 1.6, 4, 1.2, '#A85A44'); bx(21, 35.2, -4.4, 1.9, 0.4, 1.5, '#5A4A44');
    for (const y of [2.2, 8.2, 14.2, 20.2]) for (const x of [9, 19]) { bx(x, y + 1, -4.05, 2.2, 2.4, 0.1, '#F7F1E4'); bx(x, y + 1, -4, 1.9, 2.1, 0.1, '#8FC4DE'); bx(x, y + 1, -3.96, 0.1, 2.1, 0.1, '#F7F1E4'); }
    for (const [x, y, c] of [[14, 9.6, '#D6202C'], [14, 15.4, '#1F3FB5'], [13.2, 21.4, '#2E9C5A'], [15, 21.8, '#F7B955']]) { bx(x, y, -4.04, 1.3, 1, 0.08, '#6E4A2C'); bx(x, y, -3.99, 1.05, 0.76, 0.08, c); }
    for (let k = 0; k < 14; k++) for (const z of [-14, 24]) { bx(-18 + k * 5, 0.7, z, 0.2, 1.4, 0.2, '#F7F1E4'); bx(-15.5 + k * 5, 0.9, z, 5, 0.18, 0.1, '#F7F1E4'); bx(-15.5 + k * 5, 0.45, z, 5, 0.18, 0.1, '#F7F1E4'); }
    for (const [x, z, h, c, r] of [[40, -24, 16, '#E8D8B8', '#7A4A3E'], [60, -26, 14, '#B8C8C0', '#5A6470'], [-34, -26, 15, '#D8B8A0', '#6E4A2C'], [80, -20, 17, '#E0C8A8', '#8A4A3A']]) {
      bx(x, h / 2, z, 13, h, 11, c); const f = new THREE.Mesh(new THREE.ConeGeometry(10.6, 6, 4), lam(r)); f.position.set(x, h + 3, z); f.rotation.y = Math.PI / 4; g.add(f);
      for (const dx of [-3.4, 3.4]) for (let y = 3; y < h; y += 5) bx(x + dx, y, z + 5.55, 2, 2.4, 0.1, '#5F87A8');
    }
    bx(30, 2, 9, 0.2, 4, 0.2, '#6E4A2C'); bx(30, 3.6, 9.1, 5, 1.8, 0.15, '#FFD21F'); bx(30, 3.6, 9.2, 4.2, 0.25, 0.1, '#1B2333'); bx(30, 3.1, 9.2, 3, 0.2, 0.1, '#1B2333'); bx(30, 4.1, 9.2, 3.6, 0.2, 0.1, '#1B2333');
  } else if (map.decor === 'tower') {
    const bx = (x, y, z, w, h, d, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(c)); m.position.set(x, y, z); g.add(m); return m; };
    for (const q of map.paint) bx(...q.p, ...q.s, q.c).rotation.z = q.r[2] * Math.PI / 180;
    // a band of windows on every floor, and pillars over them
    for (let y = 5; y < 88; y += 5) bx(-9, y, 0, 18.16, 2.3, 13.16, y % 3 ? '#33507A' : '#F7D58A');
    for (let y = 5; y < 114; y += 4) bx(26, y, 0, 18.16, 2.6, 19.16, y % 7 ? '#A9D3EC' : '#FFF1C2');
    for (let y = 5; y < 82; y += 5) for (let k = 0; k < 4; k++) bx(2.4 + k * 4.07, y, -9, 2.1, 2.5, 0.16, (y + k) % 4 ? '#5E7690' : '#FFF1C2');
    for (const s of [-1, 1]) { for (let k = 0; k < 5; k++) bx(-17 + k * 4, 45, s * 6.5, 0.9, 90, 0.5, '#C9785A'); for (let k = 0; k < 4; k++) bx(-0.05, 45, -5.4 + k * 3.6, 0.5, 90, 0.9, '#C9785A'); }
    // the roof behind the start: a water tank and a mast
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 3.4, 9), lam('#8A6A4A')); tank.position.set(-15.4, 93.6, -4); tank.castShadow = true; g.add(tank);
    const lid = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.4, 9), lam('#5A4A44')); lid.position.set(-15.4, 96, -4); g.add(lid);
    for (const s of [-1, 1]) for (const t of [-1, 1]) bx(-15.4 + s, 91, -4 + t, 0.2, 2, 0.2, '#3A3A44');
    // the city behind, and lines on the road
    const cols = ['#B8C4CC', '#D9B48F', '#9AA6B4', '#C7A0A0', '#7F97AE'];
    for (let i = 0; i < 34; i++) {
      const w = 12 + rnd() * 8, h = 22 + rnd() * 62, x = -100 + (i % 17) * 14, z = -34 - Math.floor(i / 17) * 26 - rnd() * 8, c = cols[i % 5];
      bx(x, h / 2, z, w, h, 14, c); for (let y = 6; y < h - 3; y += 9) bx(x, y, z, w + 0.1, 2.4, 14.1, '#5E7690');
    }
    for (let i = 0; i < 6; i++) bx(8.5, 0.03, -5 + i * 7, 0.3, 0.06, 3.2, '#F7FAFC');
  } else if (map.decor === 'factory') {
    const bx = (x, y, z, w, h, d, c, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(c)); m.position.set(x, y, z); m.rotation.z = rz; g.add(m); return m; };
    const cy = (x, y, z, r, h, c, rx = 0, rz = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), lam(c)); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); g.add(m); return m; };
    // the back wall: brick below, big windows above, columns between
    bx(29.5, 6, -17, 111, 12, 1, '#B5593F'); bx(29.5, 29, -17.2, 111, 34, 1, '#E3D3B4'); bx(29.5, 12.4, -16.6, 111, 0.8, 1.2, '#F7FAFC');
    for (let i = 0; i < 8; i++) { const x = -18 + i * 13.5; bx(x, 23, -16, 1.4, 46, 1.6, '#5A6470'); if (i < 7) { bx(x + 6.75, 28, -16.6, 9.4, 21, 0.5, '#8ED0E8'); for (const k of [-1, 0, 1]) bx(x + 6.75 + k * 3.1, 28, -16.3, 0.35, 21, 0.4, '#F7FAFC'); for (const k of [-1, 0, 1]) bx(x + 6.75, 28 + k * 6, -16.3, 9.4, 0.35, 0.4, '#F7FAFC'); } }
    // the roof's saw teeth, and chimneys behind
    for (let i = 0; i < 6; i++) bx(-15 + i * 17.5, 50, -26, 18.5, 1, 20, '#7C8794', 0.32);
    for (const [x, h] of [[4, 78], [22, 70], [76, 84]]) { cy(x, h / 2, -40, 3, h, '#B5593F'); cy(x, h - 4, -40, 3.2, 3, '#F7FAFC'); cy(x, h - 10, -40, 3.2, 3, '#D6202C'); }
    // pipes along the wall, hanging lamps, a gantry over every row of presses
    for (const [y, c] of [[15, '#D6202C'], [16.6, '#2E9C5A'], [18.2, '#F2C230']]) cy(29.5, y, -14.8, 0.55, 106, c, 0, Math.PI / 2);
    for (const [a, b, y] of [[26, 45, 29.6], [38, 50, 18.6], [33, 58, 10.4]]) for (const z of [-3.9, 3.9]) bx((a + b) / 2, y, z, b - a, 0.5, 0.4, '#F2C230');
    for (const q of map.presses) bx(q.x, q.y + map.press.lift + 3.1, 0, 0.6, 0.6, 7.8, '#F2C230');
    // rollers at the ends of the belts, crates of finished goods, a sign
    for (const s of map.statics) if (s.belt) for (const k of [-1, 1]) cy(s.p[0] + k * s.s[0] / 2, s.p[1], 0, 0.36, 6.4, '#C6CED6', Math.PI / 2);
    for (let i = 0; i < 22; i++) { const x = -14 + rnd() * 90, z = -8 - rnd() * 6; for (let k = 0; k <= i % 3; k++) bx(x, 1 + k * 2, z, 2.2, 2, 2.2, ['#C98F55', '#B8834A', '#D9A86A'][(i + k) % 3]); }
    bx(16, 41, -16, 30, 6, 0.6, '#1B2333'); for (let i = 0; i < 11; i++) bx(3.6 + i * 2.5, 41, -15.6, 1.5, 3 - (i % 3) * 0.6, 0.2, i % 4 === 3 ? '#D6202C' : '#FFD21F');
    // the yard outside: fence, lorries waiting, hills
    for (let i = 0; i < 9; i++) { bx(88 + i * 7, 1.5, -20, 0.3, 3, 0.3, '#5A6470'); bx(91.5 + i * 7, 1.6, -20, 7, 2, 0.1, '#B9C4CE'); }
    for (const [x, c] of [[90, '#2F6FB8'], [108, '#2E9C5A']]) { bx(x, 3.2, -15, 11, 4.4, 4, c); bx(x + 7.4, 2.2, -15, 3, 3.4, 3.8, '#F7FAFC'); bx(x + 8.95, 2.8, -15, 0.1, 1.2, 3, '#1B2333'); for (const d of [-3.5, 0, 7]) for (const z of [-17, -13]) cy(x + d, 0.8, z, 0.8, 0.5, '#1B2333', Math.PI / 2); }
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(26 + rnd() * 16, 16 + rnd() * 16, 7), lam(i % 2 ? '#8FB27A' : '#7FA36C')); m.position.set(-60 + i * 26, 2, -110 - rnd() * 40); g.add(m); }
  } else if (map.decor === 'moon') {
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
    const glow = (c) => new THREE.MeshBasicMaterial({ color: c, fog: false }), dust = lam('#9296A4'), rim = lam('#B4B8C4'), white = lam('#F7FAFC');
    // stars, and home a long way off
    for (let i = 0; i < 130; i++) { const a = rnd() * Math.PI * 2, h = 30 + rnd() * 190; add(new THREE.BoxGeometry(0.9, 0.9, 0.9), glow(i % 6 ? '#FFFFFF' : '#FFE27D'), 60 + Math.cos(a) * 250, h, Math.sin(a) * 250); }
    add(new THREE.IcosahedronGeometry(19, 2), glow('#3F8FD8'), 96, 74, -170);
    for (const [x, y, r] of [[-7, 6, 9], [6, -5, 8], [5, 9, 5]]) add(new THREE.IcosahedronGeometry(r, 1), glow('#6AC06A'), 96 + x, 74 + y, -170 + 19 - r * 0.78);
    // craters, hills and boulders
    for (let i = 0; i < 26; i++) {
      const x = -20 + rnd() * 230, z = (rnd() < 0.72 ? -1 : 1) * (20 + rnd() * 60), r = 3 + rnd() * 6;
      const t = add(new THREE.TorusGeometry(r, r * 0.22, 5, 14), rim, x, 0, z); t.rotation.x = Math.PI / 2; add(new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.1, 14), dust, x, 0.05, z);
    }
    for (let i = 0; i < 12; i++) add(new THREE.ConeGeometry(18 + rnd() * 16, 14 + rnd() * 20, 7), dust, -40 + i * 24, 5, -110 - rnd() * 40);
    // domes with a tunnel between them, solar panels, a flag that never quite stands still
    for (const [x, r] of [[8, 8], [30, 11], [54, 7]]) { add(new THREE.IcosahedronGeometry(r, 2), white, x, 0, -30); add(new THREE.TorusGeometry(r, 0.4, 5, 24), lam('#D6202C'), x, 1, -30).rotation.x = Math.PI / 2; add(new THREE.BoxGeometry(2.4, 3.4, 1), lam('#1B2333'), x, 1.7, -30 + r); }
    add(new THREE.CylinderGeometry(2, 2, 40, 8), white, 30, 1, -30).rotation.z = Math.PI / 2;
    for (let i = 0; i < 5; i++) { add(new THREE.CylinderGeometry(0.2, 0.2, 4, 5), rim, 76 + i * 9, 2, -24); add(new THREE.BoxGeometry(7, 0.2, 4), lam('#2F55C8'), 76 + i * 9, 4.4, -24).rotation.x = 0.6; }
    add(new THREE.CylinderGeometry(0.12, 0.12, 8, 5), white, 66, 4, 10); add(new THREE.BoxGeometry(3.4, 2.2, 0.1), lam('#FFD21F'), 67.7, 6.8, 10); add(new THREE.BoxGeometry(1.7, 1.1, 0.14), lam('#1B2333'), 66.9, 7.3, 10); add(new THREE.BoxGeometry(1.7, 1.1, 0.14), lam('#1B2333'), 68.6, 6.2, 10);
  } else if (map.decor === 'desert') {
    for (let i = 0; i < 26; i++) {
      const x = -20 + rnd() * 160, z = (rnd() < 0.5 ? -1 : 1) * (14 + rnd() * 40);
      const c = new THREE.Group(), m = lam('#4E8A4A');
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 4, 7), m); trunk.position.y = 2; c.add(trunk);
      for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 1.6, 6), m); arm.position.set(s * 0.6, 2.4 + rnd(), 0); c.add(arm); }
      c.position.set(x, 0, z); g.add(c);
    }
    for (let i = 0; i < 10; i++) {
      const h = 14 + rnd() * 22, m = new THREE.Mesh(new THREE.CylinderGeometry(10 + rnd() * 8, 14 + rnd() * 8, h, 7), lam(i % 2 ? '#B8623A' : '#C8784A'));
      m.position.set(-40 + rnd() * 220, h / 2, (rnd() < 0.5 ? -1 : 1) * (70 + rnd() * 40)); g.add(m);
    }
  }
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- a run: world, props, vehicle, rider ----------
const rider = new Rider(scene); rider.setOutfit(outfitById(save.outfit));
let world = null, vehicle = null, props = [], map = null;
const G = { state: 'menu', t: 0, slow: 0, timeScale: 1, still: 0, hits: [], frameHits: [], best: 0, shake: 0, booms: [], runs: 0, tip: [], pins: 0, cones: 0, bees: [], fired: [], bags: 0, chain: 0 };

function buildWorld() {
  map = mapById(mapNow());
  const st = setupFor(map.id);
  if (vehicle) { scraps.restore(); vehicle.dispose(scene); }
  for (const P of props) removeProp(scene, P);
  for (const b of G.booms) discard(scene, b.fire);
  G.booms = []; G.pendingBoom = null; G.tnt = 0; G.bees = []; clearDebris(); IP.ok = false;
  world = new World(); if (map.g) world.g = map.g;
  // the ground goes on far beyond the map, so nobody steers off the edge of the world
  world.addStatic([40, -5.05 - (map.deep || 0), 0], [500, 5, 500], rot(0, 0, 0), { fr: 0.6 });
  for (const s of map.statics) Object.assign(world.addStatic(s.p, s.s.map((v) => v / 2), rot(...s.r), { fr: s.fr, bounce: s.bounce }), { kick: s.kick, track: s.fr <= 0.12 && !s.kick });
  machines.setUp(scene, world, map, mergeMeshes);
  // the map's own scenery first (dropped onto the ground where no height is given), then the player's
  const fixed = (map.props || []).map((p) => {
    const g = p.y === undefined ? surfaceAt(p.x, p.z) : { y: p.y, tilt: p.tilt || 0 };
    const P = spawnProp(scene, world, propById(p.id), p.x, g ? g.y : 0, p.z, p.drive ? (p.drive > 0 ? -90 : 90) : p.yaw || 0, g ? g.tilt : 0);
    // traffic: drives along z at a steady speed and comes round again
    if (p.drive) wake(P, world);
    if (p.drive) P.drive = { v: p.drive, z: p.z, z0: p.z, loop: p.loop, honk: -9, at: P.boxes[0].ids.map((i) => [world.x[i], world.y[i], world.z[i] - p.z]) };
    return P;
  });
  props = [...fixed, ...st.props.map((p) => spawnProp(scene, world, propById(p.id), p.x, p.y, p.z, p.yaw, p.tilt || 0))];
  const tilt = (map.tilt || 0) * Math.PI / 180;
  vehicle = new Vehicle(scene, world, vehicleById(st.vehicle), map.start, tilt, rider); if (save.gold.includes(st.vehicle)) gild(vehicle.group); scraps.fit(scene, vehicle); G.rideV = null;
  world.onHit = onHit;
  lay(scene, map, surfaceAt); paint(scene, G.daily ? null : map.id);
  rider.update(); vehicle.update(0); for (const P of props) updateProp(P, world, 0);
  renderer.compile(scene, camera);   // everything, seen yet or not: otherwise it stalls the run on first sight
}

// every contact at speed: rider parts take damage, other things make noise
let lastSound = 0;
function onHit(i, sp, kind, other) {
  // a pinball bumper: noted here, fired once the step is over
  if (kind === 'static' && other.kick && G.state === 'run' && (world.body[i] === RIDER_BODY || (world.body[i] === VEHICLE_BODY && vehicle.attached))) G.bump = other;
  // glass shatters: a tinkle and a spray of shards whenever a pane takes a real knock
  if (sp > 3 && G.state === 'run') {
    const gp = kind === 'box' && other.data && other.data.glass ? other.data : world.body[i] >= 100 ? props.find((q) => q.glass && q.boxes.some((b) => b.ids.includes(i))) : null;
    const now = performance.now();
    if (gp && now - (gp.lastShatter || 0) > 90) {
      gp.lastShatter = now; audio.glass();
      spray(world.x[i], world.y[i], world.z[i], 10, 3, ['#C8ECFC', '#A8DCF4', '#FFFFFF'], 0.08);
    }
  }
  if (sp > 3 && kind === 'box' && other.data && other.data.def.id === 'bigpin' && !other.data.tipped && world.body[i] < 100) G.tip.push([other.data, i]);
  if (world.body[i] === RIDER_BODY) {
    if (kind === 'box' && other.data && other.data.tnt && sp > 3.5 && G.state === 'run') G.pendingBoom = other.data;
    // light things hurt less: scale by how heavy the other object is next to this body part
    const wo = kind === 'box' ? world.w[other.ids[0]] / 8 : kind === 'sphere' ? world.w[other] : 0;
    if (wo > 0) { const mo = 1 / wo, mi = 1 / world.w[i]; sp *= mo / (mo + mi); }
    if (kind === 'static' && other.sharp) sp = 4 + Math.max(0, sp - 4) * Math.pow(other.sharp, 2 / 3);   // spikes: damage goes by speed^1.5
    sp = Math.min(sp, 34);   // a safety cap: nothing in the game should hit harder than this
    // a bowling pin gets one go at Buckle, or ten of them turn into a juggling act down the lane
    if (kind === 'box' && other.data && other.data.def.id === 'bigpin') { const P = other.data; P.struck ??= G.t; if (G.t - P.struck > 0.12) { world.noCollide(other.body, 1); return; } sp *= 0.7; }
    const h = rider.hit(i, sp, G.t);
    if (h) { G.frameHits.push({ ...h, i, kind, other, stamp: kind === 'static' && other.press && other.v[1] < 0 }); if (h.dmg > 45 && vehicle.attached && !vehicle.padded) G.eject = true; }
    return;
  }
  // knock a TNT crate hard enough and it goes off (after this substep)
  if (kind === 'box' && other.data && other.data.tnt && sp > 3.5 && G.state === 'run') G.pendingBoom = other.data;
  if (world.body[i] >= 100 && sp > 5 && G.state === 'run') { const P = props.find((q) => q.tnt && q.boxes[0].ids.includes(i)); if (P) G.pendingBoom = P; }
  // cones are there to be hit
  if (sp > 1.5 && kind === 'box' && other.data && other.data.def.id === 'cone' && world.body[i] < 100 && !other.data.down && G.state === 'run') { other.data.down = true; G.cones++; audio.coin(1); }
  // a beehive only needs a nudge
  if (sp > 3 && G.state === 'run') {
    const P = kind === 'box' && other.data && other.data.def.bees ? other.data : world.body[i] >= 100 ? props.find((q) => q.def.bees && q.boxes[0].ids.includes(i)) : null;
    if (P && !P.cross) { P.cross = true; G.bees.push(swarm(G.t, P.boxes[0].c)); audio.bees(BEES_FOR); G.log.add('bees'); ui.banner('Bees!', 'trick'); }
  }
  // a vending machine pays out once when something hits it properly
  if (sp > 5 && G.state === 'run') { const P = kind === 'box' && other.data && other.data.def.id === 'vending' ? other.data : world.body[i] >= 100 ? props.find((q) => q.def.id === 'vending' && q.boxes[0].ids.includes(i)) : null; if (P && !P.paid) { P.paid = true; G.snack = P; } }
  // jumped off with the ride about to smash: that's the way to do it
  if (sp > 7 && G.state === 'run' && G.t > G.bailAt && G.t - G.bailAt < 0.5 && (world.body[i] === VEHICLE_BODY || (kind === 'box' && other.body === VEHICLE_BODY))) { G.bailAt = -9; G.nick = true; }
  // the vehicle slamming into something throws the rider off
  // at once, not at the end of the step: otherwise the straps bring the rider to a gentle stop with the vehicle
  if ((world.body[i] === VEHICLE_BODY || (kind === 'box' && other.body === VEHICLE_BODY)) && sp > (kind === 'static' && other.track && vehicle.box.R[4] > 0.55 ? 13 : 8.5) && G.t > 0.25 && vehicle.attached && !vehicle.padded && !(kind === 'box' && other.data && flimsy(other.data.def)) && !(world.body[i] >= 100 && props.some((q) => flimsy(q.def) && q.boxes[0] && q.boxes[0].body === world.body[i]))) { vehicle.eject(); audio.whoosh(); }
  const now = performance.now();
  const pin = map.id === 'bowl' && (world.body[i] >= 100 || (kind === 'box' && other.data && other.data.def.id === 'bigpin'));
  if (sp > (pin ? 3 : 6) && now - lastSound > (pin ? 35 : 60)) {
    lastSound = now;
    const k = Math.min(1, sp / 25);
    if (pin) audio.pin(k); else if (world.body[i] === VEHICLE_BODY) audio.clang(k); else if (kind === 'static' && other && other.bounce > 1) audio.boing(); else audio.wood(k);
  }
}

const launchKmh = () => (G.daily && G.daily.kmh) || upg('power') * (0.35 + 0.65 * setupFor(map.id).power);
function launch() {
  const speed = launchKmh() / 3.6;
  const tilt = (map.tilt || 0) * Math.PI / 180;
  const vx = Math.cos(tilt) * speed, vy = Math.sin(tilt) * speed;
  if (vehicle.def.cannon) {
    // fire: the rider leaves the barrel at half again the launch speed, the cannon stays put
    const a = tilt + vehicle.def.aim * Math.PI / 180, v = speed * 1.5;
    for (const i of rider.ids) world.setVel(i, Math.cos(a) * v, Math.sin(a) * v, 0);
    G.shake = 0.8; audio.boom();
  } else for (const i of [...vehicle.ids, ...rider.ids]) world.setVel(i, vx, vy, 0);
  G.bags = upg('bags'); G.fired = []; G.offAt = -9; G.chain = 0; G.chainAt = -9; G.bestChain = 0;
  G.pins = 0; G.cones = 0; G.tip = []; G.bees = []; G.bailAt = -9; G.fell = -9; G.zapAt = -9; G.nick = false; G.snack = null; G.photo = G.say = false;
  for (const P of props) if (P.drive) { P.drive.z = P.drive.z0; P.drive.honk = -9; }   // every run meets the same traffic
  machines.start(); G.stamps = 0; G.stampAt = -9; G.rejected = false;
  G.gasAt = undefined; G.gasShown = false; G.lands = [];
  G.state = 'run'; G.juice = STEER_TIME; G.air = 0; G.spin = 0; G.ang = null; G.tricks = []; G.maxAir = 0; G.maxFlips = 0; G.airSum = 0; G.flipSum = 0; G.top = 0; G.bump = null; G.bumpT = 0; G.gusts = 0; G.waited = 0; G.log = new Set(); drag.x = drag.y = 0; G.eject = false; G.vPrev = null; REC.frames = []; G.t = 0; G.still = 0; G.idle = 0; G.hitAt = 0; G.slowAt = -9; G.hits = []; G.best = 0; G.slow = 0; G.timeScale = 1; G.lift = 0; G.camPos = null; G.camV = null;
  ui.showRun();
  audio.whoosh();
  platform.gameplayStart();
}

// ---------- results ----------
const JOBS_FROM = 3;   // crashes before the first jobs turn up: one thing at a time
function finishRun() {
  if (G.state !== 'run') return;
  landTrick(); endChain(); audio.hush(); G.verdictAt = -9;
  if (G.pins && G.pins < 10) G.tricks.push({ name: G.pins > 1 ? `${G.pins} pins` : 'One pin', coins: Math.round(12 * G.pins * map.pay) });
  const found = map.trail ? taken()[0] : 0;
  if (found) G.tricks.push({ name: found > 1 ? `${found} coins on the way` : 'One coin on the way', coins: Math.round(5 * found * map.pay) });
  if (G.cones) G.tricks.push({ name: G.cones > 1 ? `${G.cones} cones` : 'One cone', coins: 10 * G.cones });
  G.state = 'results';
  if (!G.daily) { moveOn(map.id, G.lands, surfaceAt, bullHit()); if (bullSpot()) { const st = save.stats; st.bullRow = bullHit() ? (st.bullRow || 0) + 1 : 0; if (bullHit()) st.bulls = (st.bulls || 0) + 1; } }
  platform.gameplayStop();
  const total = Math.round(rider.total);
  const bones = Object.keys(rider.broken).length;
  // on a friend's map you're paid at the rate of your own best one
  const rate = G.daily && G.daily.friend ? Math.min(map.pay, Math.max(...save.own.maps.map((m) => mapById(m).pay))) : map.pay;
  const plated = save.gold.includes(vehicle.def.id) ? GOLD_PAY : 1;
  const coins = Math.round((total / 10 + bones * 30) * upg('cash') * rate * plated);
  const prevBest = save.best[map.id] || 0;
  // goals: each pays once
  const D = G.daily, done = D ? [] : save.goals[map.id] || (save.goals[map.id] = []);
  const got = { dmg: total, bones, hit: Math.round(G.best), head: Math.round(rider.dmg.head), tnt: G.tnt || 0, air: G.maxAir, flip: G.maxFlips, top: G.top, pins: G.pins || 0, cones: G.cones, chain: G.bestChain, bags: G.fired.length, bull: bullHit() ? 1 : 0, stamp: G.stamps || 0, reject: G.rejected ? 1 : 0 };
  const newGoals = [];
  if (!D) (map.goals || []).forEach((g, k) => { if (!done[k] && got[g.t] >= g.n) { done[k] = true; newGoals.push({ text: goalText(g), pay: g.pay }); } });
  // the unfinished goal this run came closest to
  let near = D ? null : (map.goals || []).filter((g, k) => !done[k]).map((g) => ({ text: goalText(g), k: got[g.t] / g.n, got: g.t === 'air' ? got.air.toFixed(1) : Math.floor(got[g.t]).toLocaleString('en-US') })).sort((a, b) => b.k - a.k)[0] || null;
  // anything new for the incident log
  for (const id of [...G.log, ...incidentsAfter({ total, gusts: G.gusts, head: got.head, air: G.maxAir, flips: G.maxFlips, tnt: got.tnt })]) {
    const q = INCIDENTS.find((x) => x.id === id);
    if (q && !save.log.includes(id)) { save.log.push(id); newGoals.push({ text: `New incident: ${q.text.charAt(0).toLowerCase()}${q.text.slice(1)}`, pay: q.pay }); }
  }
  const trickCoins = G.tricks.reduce((a, t) => a + t.coins, 0);
  let daily = null;
  if (D) {
    const won = D.friend ? total > D.target : total >= D.target, first = won && !D.friend && save.daily.day !== D.day;
    if (first) {
      const st = streak(save.daily, D.day) + 1;
      newGoals.push({ text: st > 1 ? `Daily challenge, ${st} days in a row` : 'Daily challenge', pay: dailyPay(D, st - 1) });
      save.daily = { day: D.day, streak: st };
    }
    if (won) D.beaten = true;
    daily = { target: D.target, won, friend: !!D.friend };
  }
  let medal = -1;
  if (!D) {
    save.best[map.id] = Math.max(prevBest, total);
    const won = award(save, map); newGoals.push(...won); if (won.length) medal = won[won.length - 1].medal;
    if (save.stats.runs >= JOBS_FROM) { fillJobs(save); newGoals.push(...workJobs(save, got, { map: map.id, ride: vehicle.def.id })); save.swaps = 1; }
    // every goal done: the next medal is what's left
    const k = medalsFor(map.id, save.best[map.id]);
    if (!near && k < 4) near = { text: `${MEDALS[k][0]} medal at ${medalTargets(map.id)[k].toLocaleString('en-US')}`, k: total / medalTargets(map.id)[k], got: total.toLocaleString('en-US') };
  }
  Object.assign(save.stats, { runs: save.stats.runs + 1, damage: save.stats.damage + total, bestHit: Math.max(save.stats.bestHit, Math.round(G.best)), bones: save.stats.bones + bones });
  const s = save.stats;
  s.tnt = (s.tnt || 0) + (G.tnt || 0); s.air = (s.air || 0) + G.airSum; s.flips = (s.flips || 0) + G.flipSum;
  if (!D) save.last = map.id;
  const miles = collect(save);
  // the licence: where it stood before this run and where it stands now
  const wasAt = s.damage - total, licence = { was: rankAt(wasAt), now: rankAt(s.damage), damage: s.damage, before: wasAt, up: promote(save, PROPS) };
  if (licence.up) {
    const u = licence.up;
    newGoals.push({ text: `Licence upgraded: ${u.name}`, pay: u.pay });
    if (u.wear) { save.outfit = u.wear; rider.setOutfit(outfitById(u.wear)); }
  }
  // a long-time player's first claim under the new rules can bring a pile of them: sum those up
  newGoals.push(...(miles.length > 3 ? [{ text: `${miles.length} milestones reached`, pay: miles.reduce((a, m) => a + m.pay, 0) }] : miles));
  const bonus = newGoals.reduce((a, g) => a + g.pay, 0) + trickCoins;
  save.coins += coins + bonus; s.coins += coins + bonus;
  persist();
  if (!D && total > prevBest && prevBest > 0) platform.happytime();
  audio.coin(Math.ceil(coins / 50));
  G.lastResult = {
    map: map.name, ride: vehicle.def.name, kmh: Math.round(launchKmh()),
    total, coins, bones, best: Math.round(G.best), record: !D && total > prevBest, prevBest, daily, tricks: G.tricks,
    parts: PARTS.map((p) => ({ id: p.id, name: p.name, dmg: Math.round(rider.dmg[p.id]), broken: !!rider.broken[p.id] })),
    mult: upg('cash'), plated, mapPay: rate, wallet: save.coins, goals: newGoals, near, licence, medal, next: nextUnlock(), photo: G.photo ? photo : null, replay: REC.frames.length > 30,
  };
  ui.showResults(G.lastResult);
  setTimeout(() => { if (G.state === 'results') audio.stamp(); }, 560);   // as the stamp comes down
  // a second look shouldn't replay the goal pop-ups
  G.lastResult = { ...G.lastResult, goals: [], licence: { ...licence, seen: true } };
}

// what to dangle in front of the player: the best map or ride they can afford now, or else the next one up.
// Props only once there are no maps or rides left.
function nextUnlock() {
  const left = (list, k) => list.filter((x) => !x.hidden && !save.own[k].includes(x.id)).map((x) => ({ name: x.name, price: x.price, kind: k }));
  let all = [...left(MAPS, 'maps'), ...left(VEHICLES, 'vehicles')];
  if (!all.length) all = left(PROPS, 'props');
  all.sort((a, b) => a.price - b.price);
  return all.filter((x) => x.price <= save.coins).pop() || all[0] || null;
}

// over once Buckle lies still, or has only been sliding along unhurt for a while, or time is up, or he's off the map
function runOver(dt) {
  const m = world.motion(rider.ids);
  G.still = m < 0.35 ? G.still + dt : 0;
  G.idle = m < (vehicle.attached ? 1 : 2.5) ? G.idle + dt : 0;
  // lying in the road with something coming: wait for it
  if (G.still > 0.4 || G.idle > 1) { const p = rider.id.pelvis; for (const P of props) { const d = P.drive; if (!d) continue; const gap = (world.z[p] - d.z) * Math.sign(d.v); if (gap > 0 && gap < 32 && G.waited < 3 && Math.abs(world.x[p] - P.x) < P.def.h[2] + 0.35 && Math.abs(world.y[p] - P.y) < 2) { G.waited += dt; G.still = Math.min(G.still, 0.4); G.idle = Math.min(G.idle, 1); } } }
  // still being chased
  if (G.bees.some((s) => G.t < s.end)) G.still = G.idle = 0;
  // nothing much happened: a gust picks everyone up and sends them on, twice at most
  if (G.t > 1.5 && G.t < 14 && G.gusts < 2 && rider.total < 800 && (G.still > 0.25 || G.idle > 0.6 || (G.t > 7 && m < 3 && vehicle.attached && !G.gusts))) {
    G.gusts++; G.still = G.idle = 0; G.vPrev = null;
    for (const i of vehicle.attached ? [...vehicle.ids, ...rider.ids] : rider.ids) world.addVel(i, 7, 5, 0);
    const p = riderPos(); audio.whoosh(); spray(p[0] - 1, p[1], p[2], 18, 5, ['#F7FAFC', '#D8ECF8'], 0.08); ui.banner('Helpful gust of wind', 'trick');
    return false;
  }
  return (G.t > 1.5 && (G.still > (G.bags && !vehicle.attached ? 1 : 0.6) || (G.idle > 1.2 && G.t - G.hitAt > 1.2))) || G.t > (map.time || (map.g ? 19 : 16)) + (m > 6 ? 5 : 0) || world.y[rider.id.pelvis] < -15;
}

// ---------- keeping it smooth on slow devices ----------
// If frames are slow for a second and a half, draw less: fewer pixels, then no shadows. If that didn't make
// frames quicker, the drawing wasn't what held them up (a 30 Hz screen, say): put it back and leave it alone.
const Q = { level: 0, n: 0, sum: 0, before: 0, settled: false };
function setQuality(l) {
  Q.level = l;
  renderer.setPixelRatio(baseRatio * (l > 0 ? 0.7 : 1)); resize();
  sun.castShadow = l < 2;
}
function watchSpeed(ms) {
  if (Q.settled || ms > 250) return;   // over 250 ms is a hidden tab or a hiccup, not a slow device
  Q.n++; Q.sum += ms;
  if (Q.n < 90) return;
  const avg = Q.sum / Q.n; Q.n = 0; Q.sum = 0;
  if (Q.before && avg > Q.before * 0.88) { setQuality(Q.level - 1); Q.settled = true; return; }
  Q.before = 0;
  if (avg > 23 && Q.level < 2) { Q.before = avg; setQuality(Q.level + 1); }
}

// ---------- the frame loop ----------
const clock = new THREE.Clock();
let acc = 0;
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
function frame() {
  requestAnimationFrame(frame);
  const real = clock.getDelta(), dt = Math.min(0.05, real);
  if (G.state === 'run') watchSpeed(real * 1000);
  padButtons();
  if (G.state === 'run') {
    // slow motion after a big hit
    if (G.slow > 0) { G.slow -= dt; G.timeScale += (0.35 - G.timeScale) * Math.min(1, dt * 12); } else G.timeScale += (1 - G.timeScale) * Math.min(1, dt * 7);
    // always the same steps, fewer of them in slow motion: a launch then ends the same way on every machine
    acc += dt * G.timeScale;
    while (acc >= 1 / 60 && G.state === 'run') {
      acc -= 1 / 60;
      simStep(1 / 60);
      // the run ends once everything is still, or after a while, or if Buckle leaves the map
      if (runOver(1 / 60)) finishRun();
    }
  }
  if (G.state === 'replay') replayFrame(dt);
  if (G.state === 'setup' || G.state === 'menu') traffic(dt);   // so you can see what you're in for
  // speeds are read before blending: once things are drawn in between two steps, position minus last position
  // is no longer how fast they're going
  readSpeeds();
  const blend = G.state === 'run' && IP.ok && IP.n === world.n;
  if (blend) blendIn(Math.min(1, acc * 60));
  rider.update(); vehicle.update(G.state === 'run' ? dt * G.timeScale : G.state === 'replay' ? dt * 0.5 : 0);
  for (const P of props) updateProp(P, world, 0);
  for (const P of props) if (P.drum) P.drum.rotation.x += dt * (P.on >= 0 ? 11 : 0.8);
  for (const P of props) if (P.punches) stretch(P, G.state === 'replay' ? G.rt : G.state === 'run' || G.state === 'results' ? G.t : -1);
  updateBooms(dt);
  { const c = rider.id.chest; drawBag(scene, G.state === 'run' || G.state === 'replay' ? G.fired : [], G.state === 'replay' ? G.rt : G.t, [world.x[c], world.y[c], world.z[c]]); }
  machines.rollOwn(performance.now() / 1000, propById('belt').belt);
  if (map && map.presses) { const r = G.state === 'replay' && REC.m; machines.draw(r ? G.rt : G.state === 'run' ? G.t : 99, performance.now() / 1000, r ? r[2] : blend ? Math.min(1, acc * 60) : 1, r && r[0], r && r[1]); }
  drawTrail(G.state === 'replay' ? G.rt : G.state === 'run' || G.state === 'results' ? G.t : 0, performance.now() / 1000);
  drawBullseye(G.state === 'replay' ? G.rt : G.state === 'run' || G.state === 'results' ? G.t : 0, performance.now() / 1000);
  ui.aim(G.state === 'run' && !bullHit() ? bullSpot() : null, camera);
  { const c = rider.id.chest; drawBees(scene, G.bees, G.state === 'replay' ? G.rt : G.t, [world.x[c], world.y[c], world.z[c]], performance.now() / 1000); }
  updateDebris(G.state === 'run' ? dt * G.timeScale : G.state === 'replay' ? dt * 0.5 : dt);
  if (G.state !== 'menu') scraps.updateScraps(G.state === 'run' ? dt * G.timeScale : G.state === 'replay' ? dt * 0.5 : dt, world);
  updateCamera(dt);
  if (blend) blendOut();
  ui.frame(dt, camera);
  rideSound();
  audio.band(G.state === 'run' || G.state === 'replay');
  if (G.state === 'run') ui.setControls(vehicle.attached, G.juice / STEER_TIME, bagReady() ? G.bags : 0);
  renderer.render(scene, camera);
  // a blink after the hit, once the dust has left his face
  if (G.say && (G.t > G.say + 0.07 || G.state !== 'run')) takePhoto();
}

// evidence for the claim: at the worst hit a second camera, down at Buckle's level, takes one picture
const photo = document.createElement('canvas'), press = new THREE.PerspectiveCamera(38, 1.5, 0.1, 400); photo.width = 768; photo.height = 512;
function takePhoto() {
  G.say = false;
  const p = rider.id.chest, at = new THREE.Vector3(world.x[p], world.y[p], world.z[p]), d = new THREE.Vector3(), things = [...staticMeshes, vehicle.group];
  let best = null, room = -1;
  // the first angle with a clear view, or failing that the clearest
  for (const [x, y, z] of [[-1, 0.7, 3.4], [2, 0.8, 3], [-1, 0.7, -3.4], [2, 0.8, -3], [3.4, 1, 0], [-3.4, 1.2, 0], [0.6, 3, 2]]) {
    d.set(x, y, z).normalize(); ray.set(at, d); ray.far = 4.2;
    let r = ray.intersectObjects(things, true)[0]?.distance ?? 4.2;
    // rays can't see a surface from behind, so also check with the map's solid boxes
    for (let k = Math.max(1.2, Math.min(4, r - 0.25)); r > 0.3 && blocked(at.x + d.x * k, at.y + d.y * k, at.z + d.z * k, at); k -= 0.7) r = Math.max(0.2, k - 0.45);
    if (r > room) { room = r; best = d.clone(); }
    if (r >= 4.2) break;
  }
  ray.far = Infinity;
  press.position.copy(at).addScaledVector(best, Math.max(1.2, Math.min(4, room - 0.25))); press.lookAt(at.x, at.y - 0.1, at.z);
  const W = window.innerWidth, H = window.innerHeight, h = Math.min(H, W / 1.5), w = h * 1.5, k = canvas.height / H;
  renderer.shadowMap.autoUpdate = false;
  // the glow of an explosion, but not the ball of fire in front of him, and a third of the dust
  for (const b of G.booms) b.fire.visible = false;
  const dust = debris.count; debris.count = Math.ceil(dust / 3);
  renderer.setViewport(0, 0, w, h); renderer.render(scene, press);
  for (const b of G.booms) b.fire.visible = true;
  debris.count = dust;
  photo.getContext('2d').drawImage(canvas, 0, canvas.height - h * k, w * k, h * k, 0, 0, photo.width, photo.height);
  renderer.setViewport(0, 0, W, H); renderer.render(scene, camera);
  renderer.shadowMap.autoUpdate = true;
  G.photo = true;
}

async function claimFile() {
  const c = claimCard(G.lastResult, G.photo ? photo : null, /vercel/.test(location.host) ? location.host : '');
  const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92));
  return b && new File([b], 'damage-claim.jpg', { type: 'image/jpeg' });
}

const vSnd = [0, 0, 0];
function readSpeeds() {
  if (G.state !== 'run') { vCam.fill(0); vehicle.vel = null; return; }
  world.vel(rider.id.pelvis, vCam); vehicle.vel = world.boxVel(vehicle.box, vRide);
}
function rideSound() {
  if (G.state !== 'run') { audio.ride(0, false); return; }
  const v = world.vel(rider.id.pelvis, vSnd), on = vehicle.attached && vehicle.bottom.some((i) => world.contact[i]);
  audio.ride(Math.hypot(v[0], v[1], v[2]) * G.timeScale, on);
}
// a pile-up: hits that keep coming, each within a second or so of the last, are paid by how many there were
const CHAIN_GAP = 1.3;
function chainOn(sum) {
  if (sum < 30 || G.t - G.chainAt < 0.1) return;
  G.chain++; G.chainAt = G.t;
  if (G.chain > 2) ui.chain(G.chain, CHAIN_GAP);
}
function endChain() {
  const n = Math.min(25, G.chain); G.chain = 0;
  G.bestChain = Math.max(G.bestChain || 0, n);
  if (n < 4) return;
  const c = skill(n * n * 2);
  G.tricks.push({ name: `${n}-hit pile-up`, coins: c }); ui.banner(`${n}-hit pile-up +${c}`, 'trick'); audio.coin(1);
}
function processHits() {
  if (!G.frameHits.length) return;
  let sum = 0, top = null, broke = [];
  if (G.t - G.stampAt > 0.8 && G.frameHits.some((h) => h.stamp)) {
    G.stampAt = G.t; G.stamps++; const c = skill(15 * G.stamps);
    G.tricks.push({ name: STAMPS[Math.min(STAMPS.length, G.stamps) - 1], coins: c }); ui.banner(`${STAMPS[Math.min(STAMPS.length, G.stamps) - 1]} +${c}`, 'trick'); audio.stamp();
  }
  for (const h of G.frameHits) { const what = incidentOf(h, props, VEHICLE_BODY); if (what) G.log.add(what); sum += h.dmg; if (!top || h.dmg > top.dmg) top = h; if (h.broke) broke.push(h.part.name); }
  G.frameHits.length = 0;
  if (sum < 3) return;
  if (sum > 60 && sum >= G.best) G.say = G.t;   // say cheese
  G.best = Math.max(G.best, sum);
  chainOn(sum);
  if (!vehicle.attached && G.lands.length < 40) G.lands.push([...riderPos()]);
  const i = top.i;
  ui.popDamage(sum, new THREE.Vector3(world.x[i], world.y[i], world.z[i]), top.part.name);
  spray(world.x[i], world.y[i], world.z[i], Math.min(24, 3 + sum / 12), 2 + Math.min(6, sum / 40), map.dust || ['#B8A88A', '#9A8C72', '#D8CCB0']);
  ui.setDamage(rider.total); ui.setBody(rider.dmg, rider.broken);
  audio.thud(Math.min(1, sum / 300));
  // the first proper hit after a fall gets a name, each kind once a run
  if (sum > 150 && G.t - (G.fell ?? -9) < 0.12) {
    G.fell = -9;
    const name = landingStyle(top.part.id), c = Math.round(40 * map.pay);
    if (name && !G.tricks.some((t) => t.name === name)) { G.tricks.push({ name, coins: c }); ui.banner(`${name} +${c}`, 'trick'); audio.coin(1); }
  }
  if (broke.length) { audio.crack(); ui.broken(broke); }
  if (sum > 150) audio.oof(Math.min(1, sum / 900));
  if (sum > 900 && G.t - (G.verdictAt ?? -9) > 1.6) { G.verdictAt = G.t; ui.verdict(sum, top.part.id); audio.stamp(); }
  if (sum > 40) G.shake = Math.min(1, G.shake + sum / 500);   // only real slams shake the camera
  G.hitAt = G.t;
  // slow motion is for the slams worth seeing, and not over and over
  if (sum > 220 && G.t > 0.3 && G.t - G.slowAt > 2) { G.slow = 0.3; G.slowAt = G.t; }
  // every good hit buys a little more steering
  if (sum > 60) G.juice = Math.min(STEER_TIME, G.juice + Math.min(0.6, sum / 400));
}

// one fixed step of the run
const vNow = [0, 0, 0];
// the ride has crashed but Buckle hasn't yet: he keeps the speed he had, over the handlebars
function carryOn(was, now) {
  const sp = Math.hypot(...was);
  if (sp < 3 || Math.hypot(...now) > sp) return;   // it was thrown, not stopped
  let m = 0; const v = [0, 0, 0], one = [0, 0, 0];
  for (const i of rider.ids) { const k = 1 / world.w[i]; world.vel(i, one); m += k; for (let a = 0; a < 3; a++) v[a] += one[a] * k; }
  const along = (v[0] * was[0] + v[1] * was[1] + v[2] * was[2]) / m / sp, add = sp * 0.92 - along;
  if (add <= 0) return;
  for (const i of rider.ids) world.addVel(i, was[0] / sp * add, was[1] / sp * add + 1.6, was[2] / sp * add);
}
// traffic runs on rails: it can hit anything and nothing can stop it
function traffic(step) {
  for (const P of props) {
    const d = P.drive; if (!d || !P.boxes[0].alive) continue;
    const [a, b] = d.loop, p = rider.id.pelvis;
    d.z += d.v * step; if (d.z > b) d.z -= b - a; else if (d.z < a) d.z += b - a;
    P.boxes[0].ids.forEach((i, k) => { world.x[i] = d.at[k][0]; world.y[i] = d.at[k][1]; world.z[i] = d.at[k][2] + d.z; world.setVel(i, 0, 0, d.v); });
    if (G.state !== 'run') { world.frame(P.boxes[0]); continue; }
    // someone in the road ahead
    const gap = (world.z[p] - d.z) * Math.sign(d.v);
    if (gap > 0 && gap < 16 && Math.abs(world.x[p] - P.x) < 2.5 && Math.abs(world.y[p] - P.y) < 5 && G.t - d.honk > 3) { d.honk = G.t; audio.horn(P.def.id === 'bus'); }
  }
}
// too soft or too light to stop a ride: a cone just goes flying
const flimsy = (def) => def.soft || def.mass < 5;
function popBalloon() {
  const k = vehicle.pops.length - 1, p = vehicle.balloonAt(k, new THREE.Vector3());
  vehicle.pops[k] = G.t; vehicle.showBalloons(G.t); audio.pop();
  spray(p.x, p.y, p.z, 10, 3, [vehicle.balloons.children[k].userData.c], 0.08);
  if (k === vehicle.def.balloons - 1 && vehicle.attached) { G.log.add('balloon'); ui.banner('That was the last one', 'trick'); }
}
function simStep(step) {
  snapshotPrev();
  traffic(step);
  steerRider(step);
  vehicle.drive(step);
  if (vehicle.popped) { vehicle.popped = false; popBalloon(); }
  if (vehicle.hopped) { vehicle.hopped = false; G.vPrev = null; audio.boing(); }
  const held = vehicle.attached;
  machines.remember();
  world.step(step);
  if (map.presses) pressed();
  vehicle.checkAttached(); vehicle.checkClear();
  fireBumper();
  zones(step);
  trackTricks(step);
  // a sudden stop (or a sudden kick) throws the rider off, whatever the vehicle hit
  if (vehicle.attached) {
    world.boxVel(vehicle.box, vNow);
    if (G.vPrev && G.t > 0.05) {
      const dv = Math.hypot(vNow[0] - G.vPrev[0], vNow[1] - G.vPrev[1], vNow[2] - G.vPrev[2]);
      // coming down on its wheels and still rolling is a landing, not a crash
      const kept = Math.hypot(...vNow) / (Math.hypot(...G.vPrev) || 1), landed = vehicle.box.R[4] > 0.55 && kept > 0.65;
      if (vehicle.grace > 0) { if (vehicle.calm(step)) G.eject = true; }
      else if (vehicle.bumps > 0 && (vehicle.bumps < vehicle.def.bumps ? vehicle.touching : dv > (landed ? 10 : 5))) {
        vehicle.bump(G.vPrev, vNow); vNow[0] = vNow[1] = vNow[2] = 0; world.boxVel(vehicle.box, vNow);
        const c = vehicle.box.c; audio.boing(); spray(c[0] + 0.8, c[1], c[2], 16, 5, ['#FFD21F', '#FFFFFF', '#3FA7E0'], 0.09); ui.banner(vehicle.bumps ? 'Bump!' : 'Bigger bump!', 'trick'); G.shake = Math.min(1, G.shake + 0.4);
      } else if (dv > (vehicle.def.hop || landed ? 10 : 5)) { G.eject = true; if (!G.bump) carryOn(G.vPrev, vNow); }
    }
    G.vPrev = [...vNow];
  }
  if (G.eject || (vehicle.attached && !vehicle.padded && vehicle.box.R[4] < -0.1)) { G.eject = false; if (vehicle.attached) { vehicle.eject(); audio.whoosh(); } }
  // once Buckle is off it, hard knocks take bits off the ride
  const rv = world.boxVel(vehicle.box, [0, 0, 0]);
  if (G.rideV && !vehicle.attached) { const dv = Math.hypot(rv[0] - G.rideV[0], rv[1] - G.rideV[1], rv[2] - G.rideV[2]); if (dv > 5) scraps.knock(vehicle, Math.min(4, Math.floor(dv / 4)), G.t, G.rideV); }
  G.rideV = rv;
  if (vehicle.lit(step, held && !vehicle.attached)) gasBlast();
  const rp = riderPos(); for (const P of props) if (updateProp(P, world, step, rp) || G.pendingBoom === P) explode(P);
  for (const P of props) { if (P.snap) { P.snap = false; P.snapAt = G.t; audio.whoosh(); } if (P.chord) { P.chord = false; if (G.t - (P.rang || -9) > 0.35) { P.rang = G.t; audio.piano(); } } }
  G.t += step;
  if (!vehicle.attached && G.offAt < 0) G.offAt = G.t;
  if (G.chain && G.t - G.chainAt > CHAIN_GAP) endChain();
  countPins();
  if (map.trail && pickUp(vehicle.attached ? vehicle.box.c : riderPos(), G.t)) { audio.coin(1); const [n, all] = taken(); if (n === all) ui.banner('Every coin', 'trick'); }
  if (!vehicle.attached && onTarget(riderPos(), G.t)) {
    const row = (save.stats.bullRow || 0) + 1, c = skill(200 + 100 * Math.min(4, row - 1)), [x, y, z] = bullSpot();   // more for several runs in a row
    G.tricks.push({ name: row > 1 ? `Bullseye, ${row} in a row` : 'Bullseye', coins: c }); ui.banner(`Bullseye!${row > 1 ? ` ${row} in a row` : ''} +${c}`, 'trick'); audio.coin(3);
    spray(x, y + 0.3, z, 26, 6, ['#D6202C', '#FFFFFF', '#FFD21F'], 0.1);
  }
  for (const s of G.bees) if (sting(s, G.t)) stung(s);
  if (G.snack) { const c = Math.round(50 * map.pay), q = G.snack.boxes[0].c; G.snack = null; G.tricks.push({ name: 'Exact change', coins: c }); ui.banner(`Exact change +${c}`, 'trick'); audio.coin(2); spray(q[0], q[1] + 0.5, q[2], 24, 6, ['#FFD21F', '#F7B955', '#3FA7E0', '#FFFFFF'], 0.1); }
  if (G.nick) { G.nick = false; G.log.add('bail'); const c = skill(120); G.tricks.push({ name: 'Last-second bail', coins: c }); ui.banner(`Last-second bail +${c}`, 'trick'); audio.coin(2); }
  processHits();
  recordFrame();
}

// ---------- playing the run: bail off the ride, then steer Buckle through the air ----------
const STEER_TIME = 3, STEER_ACC = 16, RIDE_ACC = 12, STEER_MAX = 13;   // seconds of steering in the tank, how hard it pushes Buckle, and how hard it turns a ride (m/s2)
const keys = new Set(), drag = { x: 0, y: 0 };
const gamepad = () => (navigator.getGamepads ? [...navigator.getGamepads()].find((p) => p && p.connected && p.mapping === 'standard') : null);
// the bottom button does whatever Space does, the right one goes again
let padWas = [false, false];
function padButtons() {
  const p = gamepad(); if (!p) return;
  const now = [p.buttons[0].pressed, p.buttons[1].pressed], hit = now.map((b, i) => b && !padWas[i]); padWas = now;
  if (hit[0]) { if (G.state === 'run') bail(); else if (G.state === 'setup') ui.cbs.launch(); else if (G.state === 'menu') ui.cbs.play(); else if (G.state === 'results' && document.querySelector('.results')) ui.cbs.retry(); }
  else if (hit[1] && (G.state === 'run' || (G.state === 'results' && document.querySelector('.results')))) ui.cbs.retry();
}
// what the player is asking for: x = screen right, y = away from the camera, length up to 1
function steerInput() {
  const k = (...c) => c.some((q) => keys.has(q)) ? 1 : 0;
  let x = k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA') + drag.x, y = k('ArrowUp', 'KeyW') - k('ArrowDown', 'KeyS') + drag.y;
  const pad = gamepad();
  if (pad) { x += Math.abs(pad.axes[0]) > 0.2 ? pad.axes[0] : 0; y -= Math.abs(pad.axes[1]) > 0.2 ? pad.axes[1] : 0; }
  const l = Math.hypot(x, y);
  if (l > 1) { x /= l; y /= l; }
  return [x, y, Math.min(1, l)];
}
function steerRider(step) {
  const riding = vehicle.attached;
  if (riding && G.t > 0.1) {
    vehicle.faceTravel(step); vehicle.balance(step);
    // off the side of the course and onto rough ground: the ride digs in and Buckle carries on without it
    const c = vehicle.box.c;
    if (c[1] < 1.6 && Math.abs(c[2]) > 14) { vehicle.eject(); audio.whoosh(); for (const i of vehicle.ids) world.setVel(i, 0, 1, 0); return; }
  }
  if (!riding && G.juice <= 0) return;
  const [x, y, l] = steerInput();
  if (riding) { turnRide(l < 0.15 ? 0 : x, step); return; }
  if (l < 0.15) return;
  G.juice = Math.max(0, G.juice - step * l);
  // the run camera always looks the same way on a map, so screen directions are fixed: (fx, fz) is into the screen
  const [cx, , cz] = map.from || FROM, cl = Math.hypot(cx, cz), fx = -cx / cl, fz = -cz / cl;
  const dv = STEER_ACC * step;
  let vx = (y * fx - x * fz) * dv, vz = (x * fx + y * fz) * dv;
  // he can be pushed any way, but only up to a speed: steering aims him, the map does the hurting
  const p = rider.id.pelvis, v = world.vel(p, vNow), l2 = Math.hypot(vx, vz) || 1, along = (v[0] * vx + v[2] * vz) / l2;
  const k = Math.max(0, Math.min(1, (STEER_MAX - along) / 4)); vx *= k; vz *= k;
  for (const i of rider.ids) world.addVel(i, vx, 0, vz);
}
// a ride steers like a car: x = -1..1 turns it left or right at the speed it has, and with hands off the
// wheel it eases back to running straight down the course, so a tap moves you over instead of off the edge
function turnRide(x, step) {
  const v = world.boxVel(vehicle.box, vNow), sp = Math.hypot(v[0], v[2]);
  if (sp < 1.5) return;
  const hx = v[0] / sp, hz = v[2] / sp, off = Math.atan2(hz, hx);
  let side = x * RIDE_ACC;
  if (!x) { if (Math.abs(off) > 1.2 || Math.abs(off) < 0.004) return; side = -clamp(off * 2.2 * sp, -RIDE_ACC * 0.8, RIDE_ACC * 0.8); }
  side *= Math.min(1, sp / 6) * step;
  let vx = -hz * side, vz = hx * side;
  const keep = sp / Math.hypot(v[0] + vx, v[2] + vz);   // turned, not pushed
  vx = (v[0] + vx) * keep - v[0]; vz = (v[2] + vz) * keep - v[2];
  for (const i of rider.ids) world.addVel(i, vx, 0, vz);
  for (const i of vehicle.ids) world.addVel(i, vx, 0, vz);
}
// style: time in the air and whole flips, paid in coins when Buckle comes down
function trackTricks(step) {
  const w = world, a = rider.id.pelvis, b = rider.id.chest;
  const down = rider.ids.some((i) => w.contact[i]) || (vehicle.attached && vehicle.box.ids.some((i) => w.contact[i]));
  if (down) { audio.hush(); landTrick(); return; }
  G.air += step;
  if (!vehicle.attached && G.air > 0.8 && (w.y[a] - w.py[a]) / w.h < -6) audio.aah();
  const dx = w.x[b] - w.x[a], dy = w.y[b] - w.y[a];
  if (Math.hypot(dx, dy) < 0.1) { G.ang = null; return; }   // lying across the view: no clear angle
  const ang = Math.atan2(dy, dx);
  if (G.ang !== null) { let d = ang - G.ang; if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI; G.spin += d; }
  G.ang = ang;
}
// what a landing gets called: by the part that took it and which way up Buckle was
function landingStyle(part) {
  const w = world, { pelvis: a, chest: b, shL, shR } = rider.id;
  const u = [w.x[b] - w.x[a], w.y[b] - w.y[a], w.z[b] - w.z[a]], s = [w.x[shR] - w.x[shL], w.y[shR] - w.y[shL], w.z[shR] - w.z[shL]];
  const f = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]];   // the way Buckle's facing
  const up = u[1] / (Math.hypot(...u) || 1), face = f[1] / (Math.hypot(...f) || 1);
  if (part === 'head') return face < -0.3 ? 'Faceplant' : 'Head first';
  if (part.startsWith('leg')) return up > 0.6 ? 'Feet first' : null;
  if (part.startsWith('arm')) return up < -0.3 ? 'Failed handstand' : null;
  return face < -0.6 ? 'Belly flop' : face > 0.6 ? 'Flat on the back' : up > 0.6 ? 'Bottom first' : null;
}
// at the Bowling Alley: how many of the ten are down
function countPins() {
  if (map.id !== 'bowl' || G.pins === 10) return;
  // a pin that's been hit goes over: the top gets a shove, or a good flat knock slides it along standing up
  for (const [P, i] of G.tip) if (!P.tipped) {
    P.tipped = true; const B = P.boxes[0], v = world.vel(i, [0, 0, 0]), dx = B.c[0] - world.x[i], dz = B.c[2] - world.z[i], l = Math.hypot(dx, dz) || 1, k = Math.min(5, 2.5 + Math.hypot(v[0], v[2]) * 0.15) / l;
    for (const j of B.ids) if (world.y[j] > B.c[1]) world.addVel(j, dx * k, 0, dz * k);
  }
  G.tip.length = 0;
  let n = 0;
  for (const P of props) if (P.def.id === 'bigpin' && !P.asleep && (P.boxes[0].R[4] < 0.6 || P.boxes[0].c[1] < P.y + 1)) n++;
  if (n <= (G.pins || 0)) return;
  G.pins = n;
  if (n === 10) { const c = skill(200); G.tricks.push({ name: 'Strike', coins: c }); ui.banner(`Strike! +${c}`, 'trick'); audio.coin(3); }
}
function landTrick() {
  if (G.air >= 0.6 && !vehicle.attached) G.fell = G.t;
  const flips = Math.floor((Math.abs(G.spin) + 0.5) / (2 * Math.PI));   // a hair short still counts
  const add = (name, coins) => { G.tricks.push({ name, coins }); ui.banner(`${name} +${coins}`, 'trick'); audio.coin(1); };
  if (G.air > 0.4) { G.airSum += G.air; G.flipSum += flips; }
  G.maxAir = Math.max(G.maxAir, G.air); if (G.air > 0.4) G.maxFlips = Math.max(G.maxFlips, flips);
  if (G.air >= 1) add(`${G.air.toFixed(1)}s air`, Math.round(30 * Math.min(5, G.air) * map.pay));
  if (G.air > 0.4 && flips > 0) add(flips === 1 ? 'Flip' : `${flips}x flip`, skill(50 * Math.min(6, flips)));
  G.air = 0; G.spin = 0; G.ang = null;
}
// boost pads, springs, fans and magnets
const vTop = [0, 0, 0];
function zones(step) {
  const p = riderPos();
  // on a ride, a pad acts where the wheels are
  const q = vehicle.attached ? [vehicle.box.c[0], vehicle.box.c[1] - vehicle.box.h[1] + 0.1, vehicle.box.c[2]] : p;
  for (const P of props) {
    if (!P.zone) continue;
    if (P.def.wash) { wash(P, p, step); continue; }
    if (P.def.zap) { zap(P, p, step); continue; }
    const dv = zonePush(P, P.def.once ? q : p, G.t, step);
    if (!dv) continue;
    if (P.def.punch) {
      if (vehicle.attached) vehicle.eject();
      const w = world.vel(rider.id.pelvis, [0, 0, 0]);
      for (const i of rider.ids) world.addVel(i, dv[0] - w[0], dv[1] - w[1] * 0.5, dv[2] - w[2]);
      const i = rider.id.chest, h = rider.hit(i, 19, G.t); if (h) G.frameHits.push({ ...h, i, kind: 'static', other: P.statics[0] });
      G.log.add('glove'); audio.boing(); audio.thud(1); spray(p[0], p[1], p[2], 18, 6, ['#FFD21F', '#FFFFFF', '#D6202C'], 0.1); ui.banner('Knockout!', 'trick');
      continue;
    }
    for (const i of rider.ids) world.addVel(i, dv[0], dv[1], dv[2]);
    if (vehicle.attached) { for (const i of vehicle.ids) world.addVel(i, dv[0], dv[1], dv[2]); G.vPrev = null; }   // a shove, not a crash: stay on
    if (P.def.once) { if (P.def.id === 'spring') audio.boing(); else audio.whoosh(); spray(q[0], q[1], q[2], 10, 4, ['#FFD21F', '#FFFFFF'], 0.09); }
  }
  const v = world.vel(rider.id.pelvis, vTop);
  G.top = Math.max(G.top, Math.hypot(v[0], v[1], v[2]) * 3.6);
}
// the washing machine: swallows Buckle, turns the lot over a few times, and spits it out of the back
const TUMBLE = ['chest', 'knL', 'haR', 'head', 'ftR', 'elL', 'knR', 'haL'];
// the electric fence: holds Buckle at the wires, twitching, then throws them over the other side
// one sting: a small hit somewhere new each time, and a flinch
function stung(s) {
  const i = rider.id[TUMBLE[s.n % TUMBLE.length]], h = rider.hit(i, 8.5, G.t);
  if (h) G.frameHits.push({ ...h, i, kind: 'sting', other: null });
  world.addVel(i, Math.sin(s.n * 12.9) * 3, 3, Math.sin(s.n * 7.1) * 3);
}
function zap(P, p, step) {
  const { R, o } = P.zone, v = [0, 0, 0], w = world;
  if (P.on === undefined || P.on < 0) {
    const d = [p[0] - o[0], p[1] - o[1], p[2] - o[2]], l = [0, 3, 6].map((k) => d[0] * R[k] + d[1] * R[k + 1] + d[2] * R[k + 2]);
    if (Math.abs(l[0]) > 0.6 || Math.abs(l[2]) > 1.8 || l[1] < -0.1 || l[1] > 2.4 || (P.loads || 0) > 1 || G.t - P.zone.last < 1.5) return;
    if (vehicle.attached) vehicle.eject();   // the ride goes straight through
    P.on = G.t; P.turns = 0; P.loads = (P.loads || 0) + 1; P.spot = [...p]; G.log.add('zap'); audio.zap(P.def.zap); ui.banner('Zapped', 'trick');
  }
  const t = G.t - P.on, c = P.spot;
  if (t > P.def.zap) {
    const q = P.def.spit; P.on = -1; P.zone.last = G.t;
    for (const i of rider.ids) { w.vel(i, v); w.addVel(i, ...[0, 1, 2].map((k) => R[k] * q[0] + R[3 + k] * q[1] + R[6 + k] * q[2] - v[k])); }
    audio.whoosh(); spray(c[0], c[1], c[2], 24, 7, ['#FFD21F', '#FFFFFF', '#8FD8FF'], 0.09);
    return;
  }
  const k = Math.min(1, 16 * step), beat = Math.floor(t * 24), off = [w.x[rider.id.pelvis] - c[0], w.y[rider.id.pelvis] - c[1], w.z[rider.id.pelvis] - c[2]];
  G.zapAt = G.t; flash.position.set(c[0] - R[0], c[1] + 0.3, c[2] + 1);
  rider.ids.forEach((i, n) => {
    w.vel(i, v);
    const j = (q) => Math.sin(n * 12.9 + beat * 78.2 + q * 37.7) * 7;   // the same twitches every time
    w.addVel(i, (j(0) - 9 * off[0] - v[0]) * k, (j(1) - 9 * off[1] - v[1]) * k, (j(2) - 9 * off[2] - v[2]) * k);
  });
  if (t > (P.turns + 0.5) * 0.15) {
    const i = rider.id[TUMBLE[P.turns++ % TUMBLE.length]], h = rider.hit(i, 10, G.t);
    if (h) G.frameHits.push({ ...h, i, kind: 'zap', other: null });
    spray(w.x[i], w.y[i], w.z[i], 8, 4, ['#FFD21F', '#FFFFFF', '#8FD8FF'], 0.07);
  }
}
function wash(P, p, step) {
  const { R, o } = P.zone, c = [o[0], o[1] + 1.31, o[2]], v = [0, 0, 0], out = (q) => [0, 1, 2].map((k) => R[k] * q[0] + R[3 + k] * q[1] + R[6 + k] * q[2]);
  if (P.on === undefined || P.on < 0) {
    const d = [p[0] - o[0], p[1] - o[1], p[2] - o[2]], l = [0, 3, 6].map((k) => d[0] * R[k] + d[1] * R[k + 1] + d[2] * R[k + 2]);
    if (l[0] < -1.35 || l[0] > 1 || Math.abs(l[2]) > 1.15 || l[1] < 0 || l[1] > 2.5 || (P.loads || 0) > 1 || G.t - P.zone.last < 2) return;
    // the ride stays outside
    if (vehicle.attached) { vehicle.eject(); const b = out([-6, 6, 0]); for (const i of vehicle.ids) world.setVel(i, ...b); }
    P.on = G.t; P.turns = 0; P.loads = (P.loads || 0) + 1; G.log.add('wash'); audio.wash(P.def.wash); ui.banner('Spin cycle', 'trick');
  }
  const t = G.t - P.on;
  if (t > P.def.wash) {
    const s = out(P.def.spit); P.on = -1; P.zone.last = G.t;
    for (const i of rider.ids) { world.vel(i, v); world.addVel(i, s[0] - v[0] * 0.7, s[1] - v[1] * 0.7, s[2] - v[2] * 0.7); }
    audio.whoosh(); spray(c[0], c[1], c[2], 30, 7, ['#FFFFFF', '#BFE4F7', '#F9BFCB'], 0.12);
    return;
  }
  const spin = 11 * Math.min(1, t * 3), k = Math.min(1, 14 * step);
  // hold the middle of Buckle at the middle of the drum
  const m = [0, 0, 0]; for (const i of rider.ids) { m[0] += world.x[i] - c[0]; m[1] += world.y[i] - c[1]; m[2] += world.z[i] - c[2]; }
  const [mx, my, mz] = m.map((q) => q / rider.ids.length);
  for (const i of rider.ids) {
    const r = [world.x[i] - c[0] - mx, world.y[i] - c[1] - my, world.z[i] - c[2] - mz], along = r[0] * R[0] + r[1] * R[1] + r[2] * R[2];
    world.vel(i, v);
    // round the drum's axis, and back towards the middle of it
    world.addVel(i, (spin * (R[1] * r[2] - R[2] * r[1]) - 5 * along * R[0] - 9 * mx - v[0]) * k, (spin * (R[2] * r[0] - R[0] * r[2]) - 5 * along * R[1] - 9 * my - v[1]) * k, (spin * (R[0] * r[1] - R[1] * r[0]) - 5 * along * R[2] - 9 * mz - v[2]) * k);
  }
  if (t > (P.turns + 1) * 0.2) {
    const i = rider.id[TUMBLE[P.turns++ % TUMBLE.length]], h = rider.hit(i, 11, G.t);
    if (h) G.frameHits.push({ ...h, i, kind: 'static', other: P.statics[0] });
    audio.thud(0.5); spray(c[0] - R[0], c[1] - R[1], c[2] - R[2], 5, 2.5, ['#FFFFFF', '#BFE4F7'], 0.1);
  }
}
// a bumper punches Buckle straight away from it at a fixed speed, off his ride if need be
function fireBumper() {
  const S = G.bump; G.bump = null;
  if (!S || G.t < (G.bumpT || 0)) return;
  G.bumpT = G.t + 0.3;
  if (vehicle.attached) vehicle.eject();
  const p = rider.id.pelvis, v = world.vel(p, [0, 0, 0]);
  let dx = world.x[p] - S.c[0], dz = world.z[p] - S.c[2];
  // long ones (rails, flippers) push straight off their long face, square ones away from the middle
  if (S.h[0] > S.h[2] * 3) { const side = Math.sign(dx * S.R[6] + dz * S.R[8]) || 1; dx = S.R[6] * side; dz = S.R[8] * side; }
  const flat = S.h[0] > 4 && S.h[2] > 4;   // one to land on: up and onwards
  if (flat) { dx = 1; dz = 0; }
  dx += 0.3 * Math.hypot(dx, dz);   // with a nudge down the course, so nobody ping-pongs on the spot
  const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  const add = Math.max(0, S.kick - (v[0] * dx + v[2] * dz));
  for (const i of rider.ids) world.addVel(i, dx * add, flat ? Math.max(0, S.kick * 0.7 - v[1]) : S.kick * 0.23, dz * add);
  const i = rider.id.chest, h = rider.hit(i, S.kick, G.t);
  if (h) G.frameHits.push({ ...h, i, kind: 'static', other: S });
  spray(world.x[p], world.y[p], world.z[p], 12, 4, ['#FFE27A', '#FFFFFF', '#E0387A'], 0.1);
  audio.boing();
}
// the factory: a press coming down on Buckle, and the plate that throws the rejects out
const STAMPS = ['Stamped', 'Stamped again', 'Approved', 'Flat-packed', 'Within tolerance', 'Extra thin'];
function pressed() {
  const { landed, fire } = machines.events(riderPos(), world.vel(rider.id.pelvis, [0, 0, 0]), G.t);
  for (const q of landed) {
    const c = q.S.c, near = Math.abs(world.x[rider.id.pelvis] - c[0]) < 9 && Math.abs(world.y[rider.id.pelvis] - c[1]) < 9;
    if (near) { audio.press(); G.shake = Math.min(1, G.shake + 0.25); }
  }
  if (!fire) return;
  if (vehicle.attached) vehicle.eject();
  const [vx, vy, vz] = fire.push, c = rider.id.pelvis, h = rider.hit(c, 14, G.t);
  for (const i of rider.ids) world.setVel(i, vx, vy, vz);
  if (h) G.frameHits.push({ ...h, i: c, kind: 'static', other: world.statics[0] });
  G.juice = Math.min(STEER_TIME, G.juice + 1); G.vPrev = null; G.log.add('reject');
  if (!G.rejected) { G.rejected = true; const pay = skill(60); G.tricks.push({ name: 'Rejected', coins: pay }); ui.banner(`Rejected +${pay}`, 'trick'); }
  audio.boom(); G.shake = 0.8; spray(world.x[c], world.y[c] - 0.5, world.z[c], 22, 6, ['#FFD21F', '#1B2333', '#FFFFFF'], 0.1);
}
// off the ride, the same button fires an airbag: up, and whichever way you're steering
const bagReady = () => G.bags > 0 && !vehicle.attached && G.offAt >= 0 && G.t - G.offAt > LOCK && G.t - (G.fired[G.fired.length - 1] ?? -9) > 0.6;
function airbag() {
  if (!bagReady()) return;
  if (G.chain) { G.chainAt = G.t + 1; if (G.chain > 2) ui.chain(G.chain, CHAIN_GAP + 1); }   // time in the air doesn't break a pile-up
  G.bags--; G.fired.push(G.t); save.stats.bags = (save.stats.bags || 0) + 1; G.still = G.idle = 0; G.fell = -9;
  const v = world.vel(rider.id.pelvis, [0, 0, 0]), [x, y, l] = steerInput(), [cx, , cz] = map.from || FROM, cl = Math.hypot(cx, cz), fx = -cx / cl, fz = -cz / cl;
  let dx = y * fx - x * fz, dz = x * fx + y * fz;
  // hands off: on the way Buckle was already going, or on down the course
  if (l < 0.15) { const sp = Math.hypot(v[0], v[2]); dx = sp > 1 ? v[0] / sp : 1; dz = sp > 1 ? v[2] / sp : 0; }
  const up = KICK * Math.sqrt(Math.abs(world.g) / 9.8), n = Math.hypot(dx, dz) || 1, c = rider.id.chest;
  for (const i of rider.ids) { world.vel(i, v); world.addVel(i, dx / n * SHOVE, Math.max(0, up - v[1]), dz / n * SHOVE); }
  G.juice = Math.min(STEER_TIME, G.juice + 1); G.slow = 0.12; G.shake = Math.min(1, G.shake + 0.35);
  audio.airbag(); spray(world.x[c], world.y[c], world.z[c], 26, 7, ['#F7FAFC', '#D8ECF8', '#FFFFFF'], 0.1);
}
function bail() {
  if (G.state === 'run' && !vehicle.attached) { airbag(); return; }
  if (G.state !== 'run' || G.t < 0.1) return;
  vehicle.eject(); audio.whoosh(); G.bailAt = G.t;
  const up = vehicle.def.fling || 6;
  for (const i of rider.ids) world.addVel(i, 2, up, 0);
  if (vehicle.def.fling) { const c = vehicle.box.c; audio.boom(); spray(c[0], c[1] + 0.4, c[2], 24, 6, ['#FFD21F', '#F28A2E', '#FFFFFF'], 0.12); }
}

// ---------- smooth drawing: physics runs at a fixed 60 steps a second, but the screen may refresh at
// 50, 120 or 144 Hz and frames never arrive exactly on time. Drawing the raw last step makes frames show
// 0 or 2 steps of motion at random: jitter. So each frame draws positions blended between the last two
// steps by how far real time has got towards the next one.
const IP = { ox: null, oy: null, oz: null, cx: null, cy: null, cz: null, ok: false, n: 0 };
function snapshotPrev() {
  const n = world.n;
  if (!IP.ox || IP.ox.length < n) for (const k of ['ox', 'oy', 'oz', 'cx', 'cy', 'cz']) IP[k] = new Float64Array(world.max);
  IP.ox.set(world.x.subarray(0, n)); IP.oy.set(world.y.subarray(0, n)); IP.oz.set(world.z.subarray(0, n));
  IP.n = n; IP.ok = true;
}
function blendIn(f) {
  const n = IP.n, { x, y, z } = world;
  IP.cx.set(x.subarray(0, n)); IP.cy.set(y.subarray(0, n)); IP.cz.set(z.subarray(0, n));
  for (let i = 0; i < n; i++) { x[i] = IP.ox[i] + (x[i] - IP.ox[i]) * f; y[i] = IP.oy[i] + (y[i] - IP.oy[i]) * f; z[i] = IP.oz[i] + (z[i] - IP.oz[i]) * f; }
  // what each box was is kept, not worked out again: a rounding error here would grow into a different crash
  const F = IP.f || (IP.f = []); let k = 0;
  for (const B of world.boxes) if (B.alive) { for (let q = 0; q < 9; q++) F[k++] = B.R[q]; for (let q = 0; q < 3; q++) F[k++] = B.c[q]; world.frame(B); }
}
function blendOut() {
  const n = IP.n;
  world.x.set(IP.cx.subarray(0, n)); world.y.set(IP.cy.subarray(0, n)); world.z.set(IP.cz.subarray(0, n));
  let k = 0;
  for (const B of world.boxes) if (B.alive) { for (let q = 0; q < 9; q++) B.R[q] = IP.f[k++]; for (let q = 0; q < 3; q++) B.c[q] = IP.f[k++]; }
}

// ---------- replay: every particle's position, each step, for up to ~18 s ----------
const REC = { frames: [] };
function recordFrame() {
  if (REC.frames.length >= 1500) return;
  const n = world.n, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = world.x[i]; a[i * 3 + 1] = world.y[i]; a[i * 3 + 2] = world.z[i]; }
  REC.frames.push({ t: G.t, a, dmg: rider.total, m: machines.record() });
}
function unboom(P, whole) { P.boxes[0].alive = P.group.visible = whole; for (const it of P.items) it.m.visible = whole; }
function startReplay() {
  if (REC.frames.length < 2) return;
  // the crash, not the commute: starts just before the first proper hit, slows down for the big ones
  const F = REC.frames, hits = [], big = [], bar = Math.max(150, rider.total * 0.08);
  for (let k = 1; k < F.length; k++) { const d = F[k].dmg - F[k - 1].dmg; if (d > 40) hits.push(F[k].t); if (d > bar) big.push(F[k].t); }
  REC.big = big; REC.end = hits.length ? Math.min(F[F.length - 1].t, hits[hits.length - 1] + 0.8) : F[F.length - 1].t; REC.rate = 1;
  G.gasShown = false; scraps.restore();
  G.state = 'replay'; G.rt = hits.length ? Math.max(0, hits[0] - 1.6) : 0; G.lift = 0; G.camPos = null; G.look = null; G.shake = 0; G.rdmg = 0; clearDebris(); G.snap = true; G.camV = null;
  ui.showReplay();
}
function replayFrame(dt) {
  const F = REC.frames, near = REC.big.some((t) => G.rt > t - 0.22 && G.rt < t + 0.3);
  REC.rate += ((near ? 0.25 : 1) - REC.rate) * Math.min(1, dt * 14);
  G.rt += dt * REC.rate;
  if (G.rt > REC.end + 0.6) { endReplay(); return; }
  let k = 0;
  while (k < F.length - 2 && F[k + 1].t < G.rt) k++;
  const A = F[k], B = F[k + 1], f = Math.max(0, Math.min(1, (G.rt - A.t) / ((B.t - A.t) || 1)));
  const n = Math.min(world.n, A.a.length / 3);
  for (let i = 0; i < n; i++) {
    const j = i * 3;
    if (Math.abs(B.a[j + 2] - A.a[j + 2]) > 20) continue;   // traffic going round again
    world.x[i] = world.px[i] = A.a[j] + (B.a[j] - A.a[j]) * f;
    world.y[i] = world.py[i] = A.a[j + 1] + (B.a[j + 1] - A.a[j + 1]) * f;
    world.z[i] = world.pz[i] = A.a[j + 2] + (B.a[j + 2] - A.a[j + 2]) * f;
  }
  REC.m = [A.m, B.m, f];
  for (const bx of world.boxes) world.frame(bx);
  scraps.replayTo(G.rt, vehicle);
  // the crates go off again on cue, and the piano hangs until it doesn't
  if (vehicle.balloons) { const n = vehicle.showBalloons(G.rt); if (n > (G.popsShown || 0)) audio.pop(); G.popsShown = n; }
  if (G.gasAt !== undefined && !G.gasShown && G.rt >= G.gasAt) { G.gasShown = true; fireball(vehicle.box.c); }
  for (const P of props) {
    if (P.boomAt !== undefined) { if (G.rt >= P.boomAt && P.boxes[0].alive) fireball(P.boxes[0].c); unboom(P, G.rt < P.boomAt); }
    if (P.rope) P.rope.visible = G.rt < (P.snapAt ?? 1e9);
  }
  const d = A.dmg + (B.dmg - A.dmg) * f;
  ui.setDamage(d, true);
  // the replay re-kicks up dust wherever the damage jumps
  if (d - G.rdmg > 25) { audio.thud(Math.min(1, (d - G.rdmg) / 300)); const pi = rider.id.chest; spray(world.x[pi], world.y[pi], world.z[pi], Math.min(20, (d - G.rdmg) / 10), 3, map.dust || ['#B8A88A', '#9A8C72', '#D8CCB0']); }
  G.rdmg = d;
}
function endReplay() {
  if (G.state !== 'replay') return;
  const F = REC.frames;
  // leave everything where the run ended
  if (F.length) { G.rt = 1e9; const last = F[F.length - 1].a; for (let i = 0; i < Math.min(world.n, last.length / 3); i++) { world.x[i] = world.px[i] = last[i * 3]; world.y[i] = world.py[i] = last[i * 3 + 1]; world.z[i] = world.pz[i] = last[i * 3 + 2]; } for (const bx of world.boxes) world.frame(bx); }
  for (const P of props) { if (P.boomAt !== undefined) unboom(P, false); if (P.rope) P.rope.visible = P.snapAt === undefined; }
  G.state = 'results';
  ui.showResults(G.lastResult);
}
const riderPos = () => { const i = rider.id.pelvis; return [world.x[i], world.y[i], world.z[i]]; };
function explode(P) {
  if (G.pendingBoom === P) G.pendingBoom = null;
  if (P.boom) return;
  P.boom = true; P.boomAt = G.t; G.tnt = (G.tnt || 0) + 1;
  const B = P.boxes[0], c = B.c;
  B.alive = false; P.group.visible = false;
  for (const q of props) if (q.asleep && Math.hypot(q.x - c[0], q.y - c[1], q.z - c[2]) < 6) wake(q, world);
  world.blast(c[0], c[1], c[2], 6, 16);
  const d = rider.blastHit(c[0], c[1], c[2], 4.5, 260);
  if (d > 1) { ui.popDamage(d, new THREE.Vector3(...c), 'Blast'); ui.setDamage(rider.total); if (d >= G.best) { G.best = d; G.say = G.t; } }
  vehicle.eject();
  fireball(c); G.slow = 0.6;
}
// one lamp for every explosion, always in the scene: adding lights as they go off makes the graphics card
// rebuild every material, a stutter right at the bang
const flash = new THREE.PointLight('#FFA040', 0, 18); scene.add(flash);
// one speck drawn with the fireball's kind of paint from the start, or the first explosion stalls while it's mixed
const speck = new THREE.Mesh(new THREE.OctahedronGeometry(0.001), new THREE.MeshBasicMaterial({ color: '#FFB030', transparent: true, opacity: 0.01 })); speck.frustumCulled = false; scene.add(speck);
// the Portable Toilet's tank: from underneath, so whoever is on the seat goes up
function gasBlast() {
  const c = vehicle.box.c; G.gasAt = G.t;
  for (const q of props) if (q.asleep && Math.hypot(q.x - c[0], q.y - c[1], q.z - c[2]) < 5) wake(q, world);
  world.blast(c[0], c[1] - 0.9, c[2], 5, 18);
  const d = rider.blastHit(c[0], c[1] - 0.6, c[2], 4, 450);
  if (d > 1) { G.log.add('loo'); ui.popDamage(d, new THREE.Vector3(...c), 'Blast'); ui.setDamage(rider.total); if (d >= G.best) { G.best = d; G.say = G.t; } }
  spray(c[0], c[1], c[2], 30, 9, ['#3FA7E0', '#2F7FC4', '#F7FAFC'], 0.12);
  scraps.knock(vehicle, 5, G.t, G.rideV, true);
  fireball(c); G.slow = 0.6;
}
function fireball(c) {
  spray(c[0], c[1], c[2], 60, 12, ['#C8372B', '#8A5A2E', '#FFB030', '#333'], 0.14);
  audio.boom(); G.shake = 1; flash.position.set(...c);
  const fire = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#FFB030', transparent: true }));
  fire.position.set(...c); scene.add(fire);
  G.booms.push({ fire, t: 0 });
}
// ---------- debris: one instanced mesh of little flat chunks, pooled ----------
const DEB_N = 240;
const debris = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ flatShading: true }), DEB_N);
debris.frustumCulled = false; debris.castShadow = false;
const deb = { floor: new Float32Array(DEB_N), p: new Float32Array(DEB_N * 3), v: new Float32Array(DEB_N * 3), life: new Float32Array(DEB_N), size: new Float32Array(DEB_N), spin: new Float32Array(DEB_N), next: 0 };
const debM = new THREE.Matrix4(), debQ = new THREE.Quaternion(), debE = new THREE.Euler(), debS = new THREE.Vector3(), debP = new THREE.Vector3(), debC = new THREE.Color();
for (let k = 0; k < DEB_N; k++) { debris.setMatrixAt(k, debM.makeScale(0, 0, 0)); debris.setColorAt(k, debC.set('#999')); }
scene.add(debris);
function spray(x, y, z, n, speed, colors, size = 0.13) {
  for (let j = 0; j < n; j++) {
    const k = deb.next; deb.next = (deb.next + 1) % DEB_N;
    deb.p[k * 3] = x; deb.p[k * 3 + 1] = y; deb.p[k * 3 + 2] = z;
    const a = Math.random() * Math.PI * 2, up = 0.3 + Math.random() * 0.9, sp = speed * (0.4 + Math.random() * 0.8);
    deb.v[k * 3] = Math.cos(a) * sp * (1 - up * 0.5); deb.v[k * 3 + 1] = up * sp; deb.v[k * 3 + 2] = Math.sin(a) * sp * (1 - up * 0.5);
    deb.floor[k] = y - 0.2; deb.life[k] = 0.8 + Math.random() * 0.9; deb.size[k] = size * (0.5 + Math.random()); deb.spin[k] = Math.random() * 10;
    debris.setColorAt(k, debC.set(colors[(Math.random() * colors.length) | 0]));
  }
  debris.instanceColor.needsUpdate = true;
}
function updateDebris(dt) {
  for (let k = 0; k < DEB_N; k++) {
    if (deb.life[k] <= 0) continue;
    deb.life[k] -= dt;
    const i = k * 3;
    deb.v[i + 1] -= 14 * dt;
    deb.p[i] += deb.v[i] * dt; deb.p[i + 1] += deb.v[i + 1] * dt; deb.p[i + 2] += deb.v[i + 2] * dt;
    // settle roughly where they were kicked up from (no real collision: it's only dust)
    if (deb.p[i + 1] < deb.floor[k]) { deb.p[i + 1] = deb.floor[k]; deb.v[i + 1] *= -0.3; deb.v[i] *= 0.6; deb.v[i + 2] *= 0.6; }
    const s = deb.life[k] > 0 ? deb.size[k] * Math.min(1, deb.life[k] * 3) : 0;
    const r = deb.spin[k] + deb.life[k] * 9;
    debM.compose(debP.set(deb.p[i], deb.p[i + 1], deb.p[i + 2]), debQ.setFromEuler(debE.set(r, r * 0.7, r * 1.3)), debS.set(s, s * 0.6, s));
    debris.setMatrixAt(k, debM);
  }
  debris.instanceMatrix.needsUpdate = true;
}
function clearDebris() { deb.life.fill(0); debM.makeScale(0, 0, 0); for (let k = 0; k < DEB_N; k++) debris.setMatrixAt(k, debM); debris.instanceMatrix.needsUpdate = true; }

function updateBooms(dt) {
  let lit = 0;
  for (const b of G.booms) {
    b.t += dt; const k = b.t / 0.7;
    b.fire.scale.setScalar(1 + k * 4); b.fire.material.opacity = Math.max(0, 1 - k);
    lit = Math.max(lit, 60 * (1 - k));
    if (k >= 1) { discard(scene, b.fire); b.done = true; }
  }
  // the fence's flicker, blue where an explosion is orange
  const zapped = G.state === 'run' && G.t - (G.zapAt ?? -9) < 0.05;
  flash.color.set(zapped && !lit ? '#8FD8FF' : '#FFA040');
  flash.intensity = lit || (zapped ? 12 + Math.random() * 30 : 0);
  G.booms = G.booms.filter((b) => !b.done);
}

// ---------- camera ----------
const orbit = { theta: 0, sway: 0, phi: 0.45, dist: 30, target: new THREE.Vector3(), drag: null };
function resetOrbit() {
  const m = mapById(mapNow());
  orbit.target.set(...m.focus);
  const v = new THREE.Vector3(...m.view).sub(orbit.target);
  orbit.dist = v.length(); orbit.theta = Math.atan2(v.x, v.z); orbit.phi = Math.asin(v.y / orbit.dist);
  if (camera.aspect < 0.8) orbit.dist *= 1.5;   // portrait phones see less across, so stand further back
  orbit.fit = true;
}
function aimOrbit() {
  const t = orbit.target, d = orbit.dist;
  camera.position.set(t.x + Math.sin(orbit.theta) * Math.cos(orbit.phi) * d, t.y + Math.sin(orbit.phi) * d, t.z + Math.cos(orbit.theta) * Math.cos(orbit.phi) * d);
  camera.lookAt(t);
}
// a fresh look at a map has to show the ride at the start line, clear of the goals panel and the edges:
// step back a little for what's missing, then slide the view over by the rest
function fitStart() {
  const panel = document.querySelector('.goals'), dock = document.querySelector('.dock');
  if (!panel || !dock) return;
  orbit.fit = false;
  const w = window.innerWidth, h = window.innerHeight, g = panel.getBoundingClientRect(), floor = dock.getBoundingClientRect().top;
  const [sx, sy, sz] = map.start, pad = Math.min(70, w * 0.12), right = new THREE.Vector3(), up = new THREE.Vector3();
  const off = () => {
    aimOrbit(); camera.updateMatrixWorld();
    const v = tmp.set(sx, sy + 0.8, sz).project(camera), x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h;
    let dx = Math.max(0, pad - x), dy = Math.max(0, 70 + pad / 2 - y);
    // under the panel: out by whichever side is nearer, but never down into the dashboard
    if (x + dx < g.right + pad / 2 && y + dy < g.bottom + pad / 2) {
      const down = g.bottom + pad / 2 - y, over = g.right + pad / 2 - x;
      if (y + down < floor - 40 && (down <= over || x + over > w * 0.6)) dy = down; else dx = over;
    }
    return [dx, dy];
  };
  const [ax, ay] = off();
  orbit.dist *= 1 + Math.min(0.35, 0.6 * Math.max(ax / w, ay / h));
  for (let k = 0; k < 3; k++) {
    const [dx, dy] = off(); if (dx + dy < 1) break;
    const far = tmp2.set(sx, sy, sz).sub(camera.position).dot(camera.getWorldDirection(tmp)), px = 2 * far * Math.tan(camera.fov * Math.PI / 360) / h;
    camera.matrixWorld.extractBasis(right, up, tmp);
    orbit.target.addScaledVector(right, -dx * px).addScaledVector(up, dy * px);
  }
}
// the screens cover part of the view, so shift the picture to what's left: above the form in setup; beside the
// title on wide screens, above it on tall ones
let shift = '';
function shiftView() {
  const w = window.innerWidth, h = window.innerHeight;
  let x = 0, y = 0;
  if (G.state === 'setup') { const dock = document.querySelector('.dock'); y = dock ? Math.round(dock.offsetHeight / 2) : 0; }
  else if (G.state === 'menu') { if (w > h || w > 760) x = -Math.round(w * (h <= 460 ? 0.025 : 0.2)); else y = Math.round(h * 0.3); }
  const key = x || y ? [x, y, w, h].join() : '';
  if (key === shift) return;
  shift = key;
  if (key) camera.setViewOffset(w, h, x, y, w, h); else camera.clearViewOffset();
}
const vCam = [0, 0, 0];
const vRide = [0, 0, 0];
// where the run camera sits, seen from Buckle (a map can have its own)
const FROM = [-4.2, 3.4, 4.8];
// is there anything solid in the map between this spot and Buckle? (poles and joists don't count)
function blocked(cx, cy, cz, p) {
  const dx = p.x - cx, dy = p.y - cy, dz = p.z - cz;
  for (const S of world.statics) {
    const { c, h, R } = S;
    if ((h[0] < 0.25) + (h[1] < 0.25) + (h[2] < 0.25) > 1) continue;
    const ox = cx - c[0], oy = cy - c[1], oz = cz - c[2];
    let a = 0, b = 0.95;
    for (let k = 0; k < 9 && a <= b; k += 3) {
      const o = ox * R[k] + oy * R[k + 1] + oz * R[k + 2], d = dx * R[k] + dy * R[k + 1] + dz * R[k + 2], hk = h[k / 3];
      if (Math.abs(d) < 1e-9) { if (Math.abs(o) > hk) b = -1; continue; }
      const t1 = (-hk - o) / d, t2 = (hk - o) / d;
      a = Math.max(a, Math.min(t1, t2)); b = Math.min(b, Math.max(t1, t2));
    }
    if (a <= b) return true;
  }
  return false;
}
const LIFTS = [0, 3, 6, 10];
const KEEP = 0.42, seen = new THREE.Vector3();
function keepInView(p) {
  const out = () => { camera.updateMatrixWorld(); seen.copy(p).project(camera); return seen.z > 1 ? 9 : Math.max(Math.abs(seen.x), Math.abs(seen.y)); };
  if (out() <= KEEP) return;
  // turn from where it was looking towards Buckle, just far enough
  let a = 0, b = 1; const ahead = tmp2.copy(G.look);
  for (let k = 0; k < 7; k++) { const m = (a + b) / 2; camera.lookAt(seen.lerpVectors(ahead, p, m)); if (out() > KEEP) a = m; else b = m; }
  camera.lookAt(seen.lerpVectors(ahead, p, b));
}
function updateCamera(dt) {
  shiftView();
  if (G.state === 'run' || G.state === 'results' || G.state === 'replay') {
    const p = rider.pos('chest', tmp);
    // further back once Buckle is loose, so there's something to steer towards
    const far = (camera.aspect < 0.8 ? 1.45 : 1) * (vehicle.attached ? 1 : 1.4) * (map.cam || 1);
    const from = map.from || FROM;
    // lead him by his speed: a camera that only chases ends up looking at where he was
    const live = G.state === 'run', v = vCam, k = 1 - Math.exp(-dt * 5);
    if (!G.camV) G.camV = new THREE.Vector3(...v);
    for (const [j, q] of [[0, 'x'], [1, 'y'], [2, 'z']]) G.camV[q] += (v[j] * (live ? G.timeScale : 1) - G.camV[q]) * k;
    const want = tmp2.set(p.x + from[0] * far, p.y + from[1] * far, p.z + from[2] * far).addScaledVector(G.camV, 0.33);
    // between two towers the camera stays out in the open, not inside a wall
    if (map.lane && p.y < map.lane.below) { want.x = clamp(want.x, map.lane.x[0], map.lane.x[1]); want.z = Math.max(want.z, map.lane.z); }
    // behind a wall: look over it, if there's a clear view from higher up
    const up = LIFTS.find((u) => !blocked(want.x, want.y + u, want.z, p)) ?? 0;
    G.lift = (G.lift || 0) + (up - (G.lift || 0)) * (1 - Math.exp(-dt * (up > (G.lift || 0) ? 5 : 1.5)));
    want.y += G.lift;
    if (!G.camPos) { G.camPos = G.snap ? want.clone() : camera.position.clone(); G.snap = false; }
    G.camPos.lerp(want, 1 - Math.exp(-dt * (3 + (live ? 7 * Math.max(0, 1 - G.t) : 0))));   // quick off the mark, then loose
    camera.position.copy(G.camPos);
    // a smooth wobble rather than a new random spot every frame (which looks like jitter on fast screens)
    if (G.shake > 0) {
      const t = performance.now() / 1000, a = G.shake * G.shake * 0.25;
      camera.position.x += Math.sin(t * 31) * a; camera.position.y += Math.sin(t * 37 + 1.3) * a;
      G.shake = Math.max(0, G.shake - dt * 2.5);
    }
    if (!G.look) G.look = p.clone();
    G.look.lerp(tmp2.copy(p).addScaledVector(G.camV, 0.2), 1 - Math.exp(-dt * 8));
    camera.lookAt(G.look);
    // looking ahead must never push Buckle out of the picture, least of all on a narrow phone
    keepInView(p);
    sun.position.set(p.x + 15, p.y + 30, p.z + 10); sun.target.position.copy(p);
  } else if (G.state === 'menu') {
    // the title is a portrait of Buckle, waiting on his ride, in whatever he's wearing
    orbit.sway += dt * 0.25;
    const [sx, sy, sz] = map.start, a = 0.75 + Math.sin(orbit.sway) * 0.3;
    camera.position.set(sx + Math.sin(a) * 4.6, sy + 1.7, sz + Math.cos(a) * 4.6);
    camera.lookAt(sx, sy + 0.95, sz);
    sun.position.set(sx + 15, sy + 30, sz + 12); sun.target.position.set(sx, sy, sz);
    G.look = null;
  } else {
    if (orbit.fit) fitStart();
    aimOrbit();
    const t = orbit.target;
    sun.position.set(t.x + 15, t.y + 35, t.z + 12); sun.target.position.copy(t);
    G.look = null;
  }
}

// orbit by dragging, zoom with the wheel or a pinch; a click (no drag) places a prop in setup
const pointers = new Map();
const slack = (e) => (e.pointerType === 'touch' ? 14 : 6);   // how far a tap may wander: fingers wobble
let downAt = null;
canvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  downAt = { x: e.clientX, y: e.clientY, t: performance.now(), button: e.button };
  if (carry && pointers.size > 1) putDown(false);
  else if (G.state === 'setup' && e.button === 0 && tool.id !== 'erase' && !locked()) {
    // press on a prop to pick it up
    const k = propUnder(e);
    if (k >= 0) { const q = setupFor(map.id).props[k], P = props[props.length - setupFor(map.id).props.length + k]; carry = { k, P, at: pick(e), q, x: q.x, y: q.y, z: q.z, to: null, base: (P.extra || []).map((m) => m.position.clone()) }; if (ghost) ghost.visible = false; }
  }
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId);
  if (!p) { hover(e); return; }
  if (G.state !== 'setup' && G.state !== 'menu') {
    // during a run, dragging works like a joystick centred where the finger went down
    if (G.state === 'run' && downAt) { drag.x = clamp((e.clientX - downAt.x) / 60, -1, 1); drag.y = clamp((downAt.y - e.clientY) / 60, -1, 1); }
    p.x = e.clientX; p.y = e.clientY; return;
  }
  if (carry) {
    if (!carry.to && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < slack(e)) return;
    const to = pick(e);
    if (to) {
      // it stays under the finger where it was grabbed; the physics catches up when it's put down
      carry.to = to; canvas.style.cursor = 'grabbing';
      const d = tmp2.set(to.x - carry.x, to.y - carry.y, to.z - carry.z);
      carry.P.group.position.copy(d); (carry.P.extra || []).forEach((m, i) => m.position.copy(carry.base[i]).add(d));
    }
    p.x = e.clientX; p.y = e.clientY; return;
  }
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const before = Math.hypot(a.x - b.x, a.y - b.y);
    p.x = e.clientX; p.y = e.clientY;
    const after = Math.hypot(a.x - b.x, a.y - b.y);
    orbit.dist = clamp(orbit.dist * before / Math.max(1, after), 6, 120);
    return;
  }
  orbit.theta -= (e.clientX - p.x) * 0.006;
  orbit.phi = clamp(orbit.phi + (e.clientY - p.y) * 0.005, 0.08, 1.45);
  p.x = e.clientX; p.y = e.clientY;
});
const endPointer = (e) => {
  pointers.delete(e.pointerId);
  if (carry) { putDown(true); downAt = null; return; }
  if (downAt && G.state === 'setup' && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < slack(e) && performance.now() - downAt.t < 500) clickWorld(e, downAt.button === 2);
  downAt = null; drag.x = drag.y = 0;
};
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); if (carry) putDown(false); downAt = null; drag.x = drag.y = 0; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => { if (G.state === 'setup' || G.state === 'menu') orbit.dist = clamp(orbit.dist * (1 + Math.sign(e.deltaY) * 0.1), 6, 120); e.preventDefault(); }, { passive: false });

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
// a hit on a placeable surface: the point, plus how far the surface leans about z (degrees) so props sit flush
function surfaceHit(hit) {
  if (!hit || !hit.face) return null;
  const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
  if (n.y < 0.6) return null;
  hit.point.tilt = Math.atan2(-n.x, n.y) * 180 / Math.PI;
  return hit.point;
}
function pick(e) {
  ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return surfaceHit(ray.intersectObjects(placeMeshes, false)[0]);
}
// the top surface under (x, z), looking down from high above
function surfaceAt(x, z) {
  mapGroup.updateMatrixWorld(true);
  ray.set(new THREE.Vector3(x, 200, z), new THREE.Vector3(0, -1, 0));
  const p = surfaceHit(ray.intersectObjects(staticMeshes, false)[0]);
  return p ? { y: p.y, tilt: p.tilt } : null;
}
// the setup's selected tool: a prop id, or 'erase'
const tool = { id: 'crate', yaw: 0 };
// the player's own prop under the pointer (its place in the setup's list), or -1
function propUnder(e) {
  const st = setupFor(map.id), own = props.slice(props.length - st.props.length);
  ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  let best = -1, bd = ray.intersectObjects(staticMeshes, false)[0]?.distance ?? Infinity;
  own.forEach((P, k) => { const h = ray.intersectObjects([P.group, ...(P.extra || [])], true)[0]; if (h && h.distance < bd + 0.5) { bd = h.distance; best = k; } });
  if (best >= 0 || e.pointerType !== 'touch') return best;
  // fingers are wide: close enough on the ground will do
  const p = pick(e); if (!p) return -1;
  let near = 1.3; st.props.forEach((q, k) => { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < near) { near = d; best = k; } });
  return best;
}
// changes to a setup can be taken back
const undos = [];
function remember() { undos.push({ map: map.id, props: setupFor(map.id).props.map((q) => ({ ...q })) }); if (undos.length > 40) undos.shift(); }
const canUndo = () => !G.daily && undos.length > 0 && undos[undos.length - 1].map === map.id;
function undo() { if (!canUndo()) return; setupFor(map.id).props = undos.pop().props; settle(); }
function settle() { audio.click(); persist(); buildWorld(); ui.refreshSetup(); }
const nearStart = (p) => Math.hypot(p.x - map.start[0], p.y - map.start[1]) < 2.5;
// let go of a prop: dropped where it is, turned if it was only tapped, or put back
let carry = null;
function putDown(keep) {
  const { q, to } = carry; carry = null; canvas.style.cursor = '';
  if (!keep) { buildWorld(); return; }
  if (to && nearStart(to)) { ui.banner('Too close to the start'); buildWorld(); return; }
  remember();
  if (to) Object.assign(q, { x: +to.x.toFixed(2), y: +to.y.toFixed(3), z: +to.z.toFixed(2), tilt: Math.abs(to.tilt) > 1 ? +to.tilt.toFixed(1) : 0 });
  else q.yaw = (q.yaw + 45) % 360;
  settle();
}
const locked = () => G.daily && G.daily.friend;   // a friend's course stays as they built it
function clickWorld(e, erase) {
  if (locked()) return;
  const st = setupFor(map.id);
  if (erase || tool.id === 'erase') {
    const k = propUnder(e);
    if (k >= 0) { remember(); st.props.splice(k, 1); settle(); return; }
  }
  const p = pick(e);
  if (!p) return;
  if (erase || tool.id === 'erase') {
    let best = -1, bd = 2.2;
    st.props.forEach((q, k) => { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = k; } });
    if (best >= 0) { remember(); st.props.splice(best, 1); settle(); }
    return;
  }
  if (st.props.length >= upg('slots')) { ui.banner('No free prop slots. Buy more in the shop.'); return; }
  // keep props off the launch spot
  if (nearStart(p)) { ui.banner('Too close to the start'); return; }
  remember();
  st.props.push({ id: tool.id, x: +p.x.toFixed(2), y: +p.y.toFixed(3), z: +p.z.toFixed(2), yaw: tool.yaw, tilt: Math.abs(p.tilt) > 1 ? +p.tilt.toFixed(1) : 0 });
  settle();
}
// a ghost of the selected prop follows the cursor in setup
let ghost = null;
function hover(e) {
  if (G.state !== 'setup' || locked() || tool.id === 'erase' || window.matchMedia('(pointer: coarse)').matches) { if (ghost) ghost.visible = false; canvas.style.cursor = ''; return; }
  const over = propUnder(e) >= 0;
  canvas.style.cursor = over ? 'grab' : '';
  const p = over ? null : pick(e);
  if (!ghost) { ghost = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.05, 24), new THREE.MeshBasicMaterial({ color: '#F2C230', transparent: true, opacity: 0.55 })); scene.add(ghost); }
  ghost.visible = !!p;
  if (p) ghost.position.set(p.x, p.y + 0.03, p.z);
}

// ---------- screens ----------
const ui = new UI({
  save, UPGRADES, VEHICLES, PROPS, MAPS, OUTFITS, upg, tool, audio,
  play() { G.state = 'setup'; buildWorld(); resetOrbit(); orbit.phi = Math.max(orbit.phi, 0.35); ui.showSetup(); },
  dailyInfo() { const d = dailyFor(dayKey()), st = streak(save.daily, d.day); return { ...d, done: save.daily.day === d.day, streak: st, pay: dailyPay(d, st) }; },
  isDaily: () => G.daily,
  playFriend(c) { G.daily = c; buildMapScene(mapById(c.map)); ui.cbs.play(); },
  canChallenge: () => platform.env !== 'crazygames',
  // the claim as a picture, straight to the downloads
  async keepClaim() {
    const f = await claimFile(); if (!f) return '';
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return 'Saved!';
  },
  // hands over a link to this run's course; resolves to what to tell the player
  async challenge() {
    const st = setupFor(map.id), total = G.lastResult.total;
    const url = `${location.origin}${location.pathname}#c=${pack({ map: map.id, vehicle: st.vehicle, kmh: launchKmh(), damage: total, props: st.props })}`;
    const text = `I did ${total.toLocaleString('en-US')} damage on ${map.name}. Beat that:`;
    try {
      if (TOUCH && navigator.share) {
        const f = await claimFile(), pic = f && navigator.canShare && navigator.canShare({ files: [f] }) ? { files: [f] } : {};
        await navigator.share({ title: 'Brakes Optional', text, url, ...pic }); return 'Sent!';
      }
      await navigator.clipboard.writeText(`${text} ${url}`); return 'Link copied!';
    } catch (e) {
      if (e && e.name === 'AbortError') return '';
      window.prompt('Copy this link and send it:', url); return '';
    }
  },
  playDaily() { G.daily = { ...dailyFor(dayKey()), st: null }; G.daily.st = { vehicle: G.daily.vehicle, power: 0.8, props: [] }; buildMapScene(mapById(G.daily.map)); ui.cbs.play(); },
  menu() { if (location.hash) history.replaceState(null, '', location.pathname + location.search); if (G.daily) { G.daily = null; buildMapScene(mapById(save.map)); } G.state = 'menu'; if (ghost) ghost.visible = false; buildWorld(); resetOrbit(); ui.showMenu(); },
  setup() { G.state = 'setup'; buildWorld(); ui.showSetup(); },
  launch() { if (G.state === 'setup') { if (ghost) ghost.visible = false; launch(); } },
  retry() { const go = () => { buildWorld(); clearDebris(); launch(); G.snap = true; G.shake = 0; G.look = null; G.camV = null; }; const mid = G.state === 'run'; if (mid) finishRun(); G.runs++; if (G.runs % 4 === 0 && !mid) platform.midgame(go); else go(); },   // a restart mid-run still pays for the damage so far
  skip() { if (G.state === 'replay') endReplay(); else finishRun(); },
  replay() { startReplay(); },
  bail() { bail(); },
  pickMap(id) { save.map = id; persist(); buildMapScene(mapById(id)); buildWorld(); resetOrbit(); },
  pickVehicle(id) { setupFor(map.id).vehicle = id; persist(); buildWorld(); },
  setPower(v) { setupFor(map.id).power = v; persist(); },
  canUndo, undo,
  clearProps() { if (setupFor(map.id).props.length) remember(); setupFor(map.id).props = []; persist(); buildWorld(); },
  wear(id) { save.outfit = id; persist(); rider.setOutfit(outfitById(id)); },
  buy(kind, id) {
    const list = { maps: MAPS, vehicles: VEHICLES, props: PROPS, outfits: OUTFITS }[kind], item = list.find((x) => x.id === id);
    if (!item || save.own[kind].includes(id) || item.rank || save.coins < item.price) return false;
    save.coins -= item.price; save.own[kind].push(id); audio.buy();
    // and straight onto it
    if (!G.daily) {
      if (kind === 'vehicles') setupFor(save.map).vehicle = id;
      if (kind === 'maps') this.pickMap(id);
    }
    if (kind === 'props') tool.id = id;
    persist();
    return true;
  },
  // null until the licence is good enough; then what plating this ride costs, or 0 if it's done
  goldFor: (v) => (save.gold.includes(v.id) ? 0 : save.rank >= GOLD_RANK ? goldPrice(v) : null),
  goldPlate(id) {
    const p = goldPrice(vehicleById(id));
    if (save.gold.includes(id) || save.rank < GOLD_RANK || !save.own.vehicles.includes(id) || save.coins < p) return false;
    save.coins -= p; save.gold.push(id); persist(); audio.buy(); return true;
  },
  buyUpgrade(k) {
    const u = UPGRADES[k], lv = save.upg[k];
    if (lv >= u.levels.length - 1 || save.coins < u.prices[lv + 1]) return false;
    save.coins -= u.prices[lv + 1]; save.upg[k]++; persist(); audio.buy();
    return true;
  },
  // the three jobs, for the setup screen; taking one puts you on the ride or the map it wants
  jobs: () => (G.daily || save.stats.runs < JOBS_FROM ? null : fillJobs(save).map((j) => ({ ...j, text: jobText(j) }))),
  takeJob(k) {
    const j = save.jobs[k]; if (!j) return;
    if (j.map && j.map !== save.map) ui.cbs.pickMap(j.map);
    if (j.ride && setupFor(map.id).vehicle !== j.ride) ui.cbs.pickVehicle(j.ride);
    ui.showSetup();
  },
  canSwap: () => save.swaps !== 0,
  swapJob(k) { if (save.swaps === 0) return; const rest = save.jobs.filter((_, i) => i !== k); save.jobs[k] = makeJob(save, [...rest, save.jobs[k]]); save.swaps = 0; persist(); ui.showSetup(); },
  medals: (id) => ({ have: medalsFor(id, save.best[id]), targets: medalTargets(id) }),
  newTarget: () => !!bullSpot() && !save.stats.bulls && save.stats.runs < 15,
  licence: () => { const d = save.stats.damage, r = rankAt(d); return { ...r, damage: d, prize: prizeAt(r.n + 1, save) }; }, RANKS,
  setup_power: () => setupFor(map.id).power,
  currentSetup: () => setupFor(map.id),
  currentMap: () => map,
  mapThumb: (m) => mapThumb(m),
  goals: () => G.daily && G.daily.friend ? [{ text: `Beat your friend's ${G.daily.target.toLocaleString('en-US')} damage`, pay: 0, done: !!G.daily.beaten }] : G.daily ? [{ text: `Deal ${G.daily.target.toLocaleString('en-US')} damage in one run`, pay: ui.cbs.dailyInfo().pay, done: save.daily.day === G.daily.day }] : (map.goals || []).map((g, k) => ({ text: goalText(g), pay: g.pay, done: !!(save.goals[map.id] || [])[k] })),
  toggleSound() { save.sound = audio.sound = !audio.sound; persist(); audio.apply(); },
  toggleMusic() { save.music = audio.music = !audio.music; persist(); audio.apply(); },
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
document.addEventListener('visibilitychange', () => audio.pause(document.hidden));   // no wind howling from a hidden tab
window.addEventListener('keydown', (e) => {
  audio.unlock();
  keys.add(e.code);
  if (G.state === 'run' && (e.code === 'Space' || e.code.startsWith('Arrow'))) { e.preventDefault(); if (e.code === 'Space' && !e.repeat) bail(); return; }
  if (e.code === 'Space' && G.state === 'setup') { e.preventDefault(); ui.cbs.launch(); }
  else if ((e.code === 'KeyR' && (G.state === 'results' || G.state === 'run')) || (e.code === 'Space' && G.state === 'results' && !e.repeat && document.querySelector('.results'))) { e.preventDefault(); ui.cbs.retry(); }
  else if (e.code === 'Escape' && G.state === 'replay') endReplay();
  else if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey) && G.state === 'setup' && !locked()) { e.preventDefault(); undo(); }
  else if (e.code === 'KeyR' && G.state === 'setup') { tool.yaw = (tool.yaw + 45) % 360; ui.refreshSetup(); }
  else if (e.code === 'Escape' && G.state === 'run') finishRun();
});

// ---------- start ----------
audio.sound = save.sound; audio.music = save.music;
platform.onMute = (m) => { audio.muted = m; audio.apply(); };
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
(async () => {
  platform.loadingStart();
  await platform.init();
  if (platform.muted) audio.muted = true;
  Object.assign(save, loadSave());
  audio.sound = save.sound; audio.music = save.music;
  if (TEST && new URLSearchParams(location.search).has('rich')) save.coins = Math.max(save.coins, 100000);
  buildMapScene(mapById(save.map));
  buildWorld();
  resetOrbit();
  ui.showMenu();
  const c = fromAddress(); if (c) ui.cbs.playFriend(c);
  window.addEventListener('hashchange', () => { const n = fromAddress(); if (n && G.state !== 'run') ui.cbs.playFriend(n); });
  platform.loadingStop();
  window.__booted?.();
  const boot = document.getElementById('boot'); if (boot) { boot.classList.add('gone'); setTimeout(() => boot.remove(), 600); }
  frame();
  drawAhead();
})();

// local testing hooks (localhost only)
if (TEST) {
  window.__bc = { surfaceAt, landingStyle,
    G, save, orbit, renderer, scene, camera, debris, deb, blendTest(f) { readSpeeds(); blendIn(f); rider.update(); vehicle.update(0); updateCamera(1 / 60); blendOut(); }, get world() { return world; }, rider, get vehicle() { return vehicle; }, get props() { return props; }, ui, buildWorld, launch, finishRun,
    // run the simulation quickly without rendering: seconds of game time
    sim(sec) { const n = Math.round(sec * 60); for (let k = 0; k < n && G.state === 'run'; k++) { simStep(1 / 60); if (runOver(1 / 60)) finishRun(); } },
    keys, bail, Q, watchSpeed,
    coins(n) { save.coins += n; persist(); },
  };
}
