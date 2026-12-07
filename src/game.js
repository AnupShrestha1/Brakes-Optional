// One delivery: bike physics, cargo wobble, hazards, chaos events, crash and arrival.
import { CARGO, BIKES, CUSTOMERS, CHAOS } from './data.js';
import { A_LAT, GRADE, project } from './road.js';
import { Audio } from './audio.js';

const rand = (a, b) => a + (b - a) * Math.random();
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const MAX_PHI = 1.42;

export function createRun(opts) {
  const { road, d, bikeId, helmet, trail, adsReady, demo = false, first = false } = opts;
  const route = road.route;
  const del = road.deliveries[d];
  const cargoType = opts.cargo || (first ? 'eggs' : pick(route.cargo));
  const def = CARGO[cargoType];
  const p = road.offset(del.s0 + 70, 0);
  const pr = project(road, p.x, p.y, Math.round((del.s0 + 70) / 6), 30);
  const chaosType = !demo && Math.random() < route.chaos ? pick(Object.keys(CHAOS)) : null;

  const run = {
    road, route, d, del, demo, adsReady, helmet, trail,
    bikeDef: BIKES.find(b => b.id === bikeId) || BIKES[0],
    cargo: { type: cargoType, def, left: def.pieces, total: def.pieces },
    cust: pick(CUSTOMERS),
    bike: { x: p.x, y: p.y, z: 0, vz: 0, vx: Math.sin(p.a) * 40, vy: Math.cos(p.a) * 40, phi: p.a, lean: 0, steer: 0, tuck: 0, brakeK: 0, squash: 0, pedal: 0, i: pr.i, s: pr.s, lat: 0, v: 40, skid: 0, braking: false, onRoad: true },
    phase: 'ride', t: 0, wobble: 0, slide: 0, jolt: 0, timeScale: 1,
    haz: road.hazards.filter(h => h.s > del.s0 - 100 && h.s < del.s1 + 100).map(h => ({ ...h, goats: h.goats && h.goats.map(g => ({ ...g })), done: false })),
    particles: [], decals: [], shake: 0,
    chaos: chaosType ? { type: chaosType, at: del.s0 + del.len * rand(0.3, 0.62), warned: false, active: false, t: 0 } : null,
    brakeFail: 0, rain: false, fog: 0, tailwind: 0, monkey: null,
    chicken: null, saveUsed: false, savePrompt: null,
    trailDist: 0, skidDist: 0, arriveT: 0, doorOpen: 0, result: null,
    crash: null, hooks: opts.hooks || {},
  };
  return run;
}

const emit = (run, name, ...a) => { if (run.hooks[name]) run.hooks[name](...a); };

// ---------------------------------------------------------------- update
export function update(run, dt, input, realDt) {
  run.t += dt;
  if (run.phase === 'ride') ride(run, dt, input, realDt);
  else if (run.phase === 'arrive') arrive(run, dt);
  else if (run.phase === 'crash') crashStep(run, dt, realDt);
  else if (run.phase === 'done') run.doorOpen = Math.min(1, run.doorOpen + dt * 2.5);
  updateWorld(run, dt);
  updateParticles(run, dt);
  run.shake = Math.max(0, run.shake - realDt * 2.5);
}

function ride(run, dt, input, realDt) {
  const b = run.bike, route = run.route, cd = run.cargo.def, bd = run.bikeDef, road = run.road;
  const top = route.top;

  // save-the-cargo prompt runs in real time while the game crawls in slow motion
  if (run.savePrompt) {
    run.savePrompt.t += realDt;
    run.wobble = 100;
    if (run.savePrompt.t > 2.4 && !run.savePrompt.waiting) { run.savePrompt = null; run.timeScale = 1; emit(run, 'savePrompt', false); dropCargo(run); }
  }

  // surface
  let grip = route.grip * (run.rain ? 0.68 : 1);
  let brakeMul = cd.brake;
  let mud = false;
  for (const h of run.haz) {
    if (h.type === 'mud' && Math.abs(h.s - b.s) < h.r + 10 && Math.hypot(b.x - h.x, (b.y - h.y) / 0.75) < h.r) { mud = true; grip *= 0.45; brakeMul *= 0.55; }
  }

  // steering is rider-relative: right turns to the rider's right (third-person camera)
  let steer = input.steer, brake = input.brake;
  if (run.demo) ({ steer, brake } = autopilot(run));
  // the bars ease toward the input (keys are digital), so turns carve in instead of snapping
  b.steer += (steer - b.steer) * Math.min(1, dt * (Math.abs(steer) > Math.abs(b.steer) ? 9 : 13));
  const prevPhi = b.phi;
  const sp = clamp(b.v / top, 0, 1);
  // nimble when slow, steadier at speed
  const turnRate = bd.turn * (2.8 - 1.1 * sp) * clamp(b.v / 70, 0.3, 1);
  b.phi = clamp(b.phi + b.steer * turnRate * dt, -MAX_PHI, MAX_PHI);
  b.bar = -b.steer * 0.3 * (1 - 0.6 * sp);    // handlebar angle, for show

  const fx = Math.sin(b.phi), fy = Math.cos(b.phi), rx = Math.cos(b.phi), ry = -Math.sin(b.phi);
  let vf = b.vx * fx + b.vy * fy, vr = b.vx * rx + b.vy * ry;

  // gravity does the pedalling
  let acc = route.gravity * cd.weight * bd.grav;
  if (run.tailwind > 0) acc += 240;
  const braking = brake && run.brakeFail <= 0;
  if (braking) {
    acc -= 1000 * brakeMul;
    // a sudden grab of the brakes at speed jolts the cargo (not every tap while feathering)
    if (!b.braking && vf > top * 0.75 && run.t - (b.lastBrake ?? -9) > 1) { run.wobble += 9 * cd.wobble; run.jolt = 0.25; }
    b.lastBrake = run.t;
  }
  b.braking = braking;
  // rider: tucks low when flying, sits up and back on the brakes
  b.brakeK += ((braking && vf > 40 ? 1 : 0) - b.brakeK) * Math.min(1, dt * 8);
  b.tuck += ((braking ? 0 : clamp((vf / top - 0.5) / 0.4, 0, 1)) - b.tuck) * Math.min(1, dt * 3);
  // each route has a top speed so runs never get uncontrollable
  const cap = top * (cd.weight > 1 ? 1.08 : 1) * (run.tailwind > 0 ? 1.35 : 1);
  if (acc > 0) { if (vf < cap) vf = Math.min(cap, vf + acc * dt); else vf -= (vf - cap) * 2 * dt; }
  else vf += acc * dt;
  vf = Math.max(0, vf);

  // sideways grip: past the limit, the bike skids and drifts wide
  const maxC = A_LAT * grip * dt;
  let skid = 0;
  if (b.z < 3) {
    if (Math.abs(vr) > maxC) { vr -= Math.sign(vr) * maxC; skid = Math.abs(vr) / Math.max(60, vf); vf = Math.max(0, vf - 120 * dt); }
    else vr = 0;
  }
  b.skid = skid;
  b.skidV = (b.skidV || 0) + (skid - (b.skidV || 0)) * Math.min(1, dt * 8);   // smoothed, so marks don't stutter
  b.vx = fx * vf + rx * vr; b.vy = fy * vf + ry * vr;
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.v = Math.hypot(b.vx, b.vy);
  // pedal when slow, coast with level cranks when gravity is doing the work
  if (vf < top * 0.55 && !braking) b.pedal += Math.min(vf * 0.035, 10) * dt;
  else b.pedal += (Math.round(b.pedal / Math.PI) * Math.PI - b.pedal) * Math.min(1, dt * 4);
  const prevS = b.s;
  const pr = project(road, b.x, b.y, b.i);
  b.i = pr.i; b.s = pr.s; b.lat = pr.lat;

  // hops off bumps
  b.z += b.vz * dt; b.vz -= 1100 * dt;
  if (b.z <= 0) {
    if (b.vz < -160) { b.squash = 0.28; puff(run, b.x, b.y, 5); Audio.bump(0.35); Audio.rattle(0.5); run.shake = Math.max(run.shake, 0.2); if (run.bikeDef.bounce > 1.5) run.wobble += 8; }
    b.z = 0; b.vz = 0;
  }
  b.squash = Math.max(0, b.squash - dt * 1.6);
  run.jolt *= Math.max(0, 1 - dt * 6);
  // lean into the turn by the real cornering force, a touch extra when sliding
  const yawRate = (b.phi - prevPhi) / Math.max(dt, 1e-4);
  b.lean += (clamp(vf * yawRate / 1900, -0.6, 0.6) - b.lean) * Math.min(1, dt * 10);

  if (run.demo) { run.wobble = 0; if (b.s > run.del.s1 - 40) resetDemo(run); return; }

  // wobble: sharp turns, skids, bumps and hard braking fill it; gentle riding and braking settle it
  const yaw = Math.abs(b.phi - prevPhi) / Math.max(dt, 1e-4);
  const lat = vf * yaw;
  let w = 0;
  if (lat > 560) w += (lat - 560) * 0.026;
  w += skid * 90;
  run.wobble += w * dt * bd.wobble * cd.wobble;
  run.wobble -= (braking ? 30 : 15) * dt * (vf < 40 ? 2 : 1);
  if (run.cargo.type === 'cake' && run.cargo.left > 0) {
    run.slide = clamp(run.slide + (lat > 560 ? (lat - 560) * 0.004 : -0.5) * dt, 0, 1.2);
    if (run.slide >= 1) { run.slide = 0; loseCake(run, 'slide'); }
  }

  // trails, skid marks, mud spray
  run.trailDist += vf * dt;
  if (run.trail && run.trailDist > 26 && vf > 40) {
    run.trailDist = 0;
    if (run.trail === 'flowers') run.decals.push({ kind: 'flower', x: b.x - fx * 14 + rand(-3, 3), y: b.y - fy * 14 + rand(-3, 3), life: 5, max: 5, i: Math.floor(rand(0, 4)), r: rand(3.5, 5.5) });
    else run.particles.push({ kind: 'sparkle', x: b.x - fx * 14, y: b.y - fy * 14, z: rand(4, 14), vx: rand(-20, 20), vy: rand(-20, 20), vz: rand(10, 40), life: 0.9, max: 0.9, float: true, r: rand(2.5, 4.5), col: pick(['#FFFFFF', '#FFC93C', '#9ED7F0']) });
  }
  if (b.skidV > 0.07 && b.z < 1) {
    run.decals.push({ kind: 'skid', x: b.x - fx * 13, y: b.y - fy * 13, life: 3, max: 3, a: skid, rot: b.phi });
    if (Math.random() < 0.3) puff(run, b.x - fx * 13, b.y - fy * 13, 1);
  }
  if (b.brakeK > 0.4 && vf > top * 0.35 && b.z < 1) {
    run.skidDist += vf * dt;
    if (run.skidDist > 9) { run.skidDist = 0; run.decals.push({ kind: 'skid', x: b.x - fx * 13, y: b.y - fy * 13, life: 2.5, max: 2.5, a: 0.5, rot: Math.atan2(b.vx, b.vy) }); }
  }
  if (mud && vf > 60 && Math.random() < 0.5) run.particles.push({ kind: 'mud', x: b.x - fx * 13, y: b.y - fy * 13, z: 4, vx: -fx * 60 + rand(-40, 40), vy: -fy * 60 + rand(-40, 40), vz: rand(60, 140), life: 0.8, max: 0.8, r: rand(2, 3.5) });
  Audio.skid(skid);

  // off the edge: the shoulder slows and shakes you, beyond it you fly off the road
  const edge = Math.abs(b.lat) - road.halfW;
  b.onRoad = edge <= 0;
  Audio.ride(realDt, vf / top, b.onRoad, braking && vf > 80 ? clamp(vf / top * 1.4, 0.3, 1) : 0, braking || vf >= top * 0.55);
  if (edge > 0) {
    const k = Math.max(0, 1 - 1.4 * dt);
    b.vx *= k; b.vy *= k;
    run.wobble += 40 * dt;
    run.shake = Math.max(run.shake, 0.14);
    if (Math.random() < 0.4) puff(run, b.x, b.y, 1);
    if (edge > 32) return crash(run, 'offroad');
  }

  hazards(run, prevS, vf, fx, fy);
  if (run.phase !== 'ride') return;
  chicken(run, dt);
  chaos(run, dt, braking);

  if (run.wobble >= 100) overflow(run);
  run.wobble = clamp(run.wobble, 0, 100);

  if (b.s >= run.del.s1 - 6) {
    run.phase = 'arrive'; run.arriveT = run.t;
    Audio.bell(); Audio.stopLoops();
    emit(run, 'arrive');
  }
}

function autopilot(run) {
  const b = run.bike, road = run.road;
  const ahead = road.offset(b.s + 60 + b.v * 0.25, 0);
  const want = Math.atan2(ahead.x - b.x, ahead.y - b.y);
  const steer = clamp((want - b.phi) * 3, -1, 1);
  const c = road.corners.find(c => c.s1 > b.s && c.s0 < b.s + 320);
  const brake = !!c && b.v > c.vsafe * 0.8;
  return { steer: Math.abs(steer) < 0.08 ? 0 : steer, brake };
}
function resetDemo(run) {
  const p = run.road.offset(run.del.s0, 0);
  Object.assign(run.bike, { x: p.x, y: p.y, phi: p.a, vx: 0, vy: 0, i: Math.round(run.del.s0 / 6), s: run.del.s0 });
}

// ---------------------------------------------------------------- hazards
function hazards(run, prevS, vf, fx, fy) {
  const b = run.bike, top = run.route.top, halfW = run.road.halfW;
  for (const h of run.haz) {
    if (Math.abs(h.s - b.s) > 140) continue;
    switch (h.type) {
      case 'pothole':
        if (!h.done && b.z < 2 && Math.hypot(b.x - h.x, b.y - h.y) < h.r + 5) { h.done = true; impact(run, vf / top, 'pothole'); }
        break;
      case 'bump':
        if (!h.done && prevS < h.s && b.s >= h.s && Math.abs(b.lat) < halfW + 8 && b.z < 4) { h.done = true; impact(run, 1.15 * vf / top, 'bump'); }
        break;
      case 'rubble':
        if (Math.abs(b.s - h.s) < 20 && Math.abs(b.lat - h.lat) < halfW * 0.5 + 6 && b.z < 14) {
          if (vf > 100) return crash(run, 'rubble');
          b.vx = -fx * 30; b.vy = -fy * 30; run.wobble += 25; Audio.bump(0.6);
        }
        break;
      case 'goats':
        for (const g of h.goats) {
          if (g.hit > 0) continue;
          if (Math.hypot(b.x - g.x, b.y - g.y) < 22 && b.z < 12) {
            if (vf > 180) { g.hit = 1; Audio.bleat(); return crash(run, 'goat'); }
            g.hit = 1; run.wobble += 28; b.vx *= 0.5; b.vy *= 0.5; Audio.bleat(); Audio.bump(0.5);
          }
        }
        break;
      case 'dog':
        if (h.state === 'sleep' && b.s > h.s - 360 && b.s < h.s + 40) { h.state = 'chase'; h.t = 0; Audio.bark(); }
        break;
    }
  }
}

function impact(run, imp, kind) {
  const b = run.bike, cd = run.cargo.def, bd = run.bikeDef;
  imp = Math.min(imp, 1.4);
  b.vz = Math.max(b.vz, (kind === 'bump' ? 170 : 115) * imp * bd.bounce);
  run.wobble += (kind === 'bump' ? 60 : 44) * imp * imp * cd.wobble * bd.wobble;
  run.jolt = 0.3 * imp;
  Audio.bump(Math.min(1, imp));
  Audio.rattle(Math.min(1, imp));
  if (run.helmet === 'pot') Audio.clang();
  puff(run, b.x, b.y, 4);
  if (imp > 0.9) run.shake = Math.max(run.shake, 0.25);
  if (run.cargo.type === 'eggs') {
    const n = imp > 1.05 ? 2 : imp > 0.72 ? 1 : 0;
    for (let i = 0; i < n && run.cargo.left > 0; i++) loseEgg(run);
  }
}

// ---------------------------------------------------------------- cargo loss
function overflow(run) {
  if (!run.saveUsed && run.adsReady && run.cargo.left > 0 && !run.savePrompt) {
    run.savePrompt = { t: 0, waiting: false };
    run.timeScale = 0.12;
    emit(run, 'savePrompt', true);
    return;
  }
  if (!run.savePrompt) dropCargo(run);
}
// called by the UI after the rewarded ad
export function resolveSave(run, ok) {
  if (!run.savePrompt) return;
  run.savePrompt = null; run.timeScale = 1; run.saveUsed = true;
  if (ok) { run.wobble = 0; Audio.coin(); }
  else dropCargo(run);
}

function dropCargo(run) {
  const t = run.cargo.type;
  if (t === 'eggs') { loseEgg(run); loseEgg(run); }
  else if (t === 'chicken') releaseChicken(run);
  else if (t === 'rice') loseRice(run, 2);
  else if (t === 'cake') loseCake(run, 'wobble');
  run.wobble = 45;
}

function cargoPos(run) {
  const b = run.bike;
  return { x: b.x - Math.sin(b.phi) * 12, y: b.y - Math.cos(b.phi) * 12, z: 30 + b.z };
}
function changed(run) { emit(run, 'cargo', run.cargo.left, run.cargo.total); }

function loseEgg(run) {
  if (run.cargo.left <= 0) return;
  run.cargo.left--;
  const c = cargoPos(run), b = run.bike;
  run.particles.push({ kind: 'egg', x: c.x, y: c.y, z: c.z, vx: b.vx * 0.4 + rand(-90, 90), vy: b.vy * 0.4 + rand(-90, 90), vz: rand(160, 280), life: 3, max: 3, rot: 0, vr: rand(-12, 12) });
  Audio.crack();
  changed(run);
}
function loseRice(run, kg) {
  const n = Math.min(kg, run.cargo.left);
  run.cargo.left -= n;
  const c = cargoPos(run);
  for (let i = 0; i < 30; i++) run.particles.push({ kind: 'rice', x: c.x, y: c.y, z: c.z, vx: rand(-120, 120), vy: rand(-120, 120), vz: rand(80, 220), life: 2, max: 2 });
  Audio.whoosh();
  changed(run);
}
function loseCake(run) {
  if (run.cargo.left <= 0) return;
  run.cargo.left--;
  const c = cargoPos(run), b = run.bike;
  run.particles.push({ kind: 'cake', x: c.x, y: c.y, z: c.z + run.cargo.left * 7, vx: b.vx * 0.5 + rand(-60, 60), vy: b.vy * 0.5 + rand(-60, 60), vz: rand(120, 220), life: 3, max: 3, rot: 0, vr: rand(-8, 8), tier: run.cargo.left });
  Audio.whoosh();
  changed(run);
}
function releaseChicken(run) {
  if (run.cargo.left <= 0) return;
  run.cargo.left = 0;
  const c = cargoPos(run), b = run.bike;
  run.chicken = { x: c.x, y: c.y, z: c.z, vx: b.vx * 0.6 + rand(-60, 60), vy: b.vy * 0.6, vz: 260, state: 'flap', s: b.s, lat: b.lat, t: 0, face: 1, grace: 0.8 };
  for (let i = 0; i < 6; i++) run.particles.push({ kind: 'feather', x: c.x, y: c.y, z: c.z, vx: rand(-50, 50), vy: rand(-50, 50), vz: rand(30, 90), life: 1.6, max: 1.6, float: true, rot: rand(0, 6), vr: rand(-4, 4) });
  Audio.squawk();
  changed(run);
}

function chicken(run, dt) {
  const ch = run.chicken; if (!ch) return;
  const b = run.bike, road = run.road;
  ch.t += dt; ch.grace -= dt;
  if (ch.state === 'flap') {
    ch.x += ch.vx * dt; ch.y += ch.vy * dt; ch.z += ch.vz * dt; ch.vz -= 700 * dt;
    if (ch.z <= 0) { ch.z = 0; ch.state = 'run'; const p = project(road, ch.x, ch.y, b.i, 60); ch.s = p.s; ch.lat = clamp(p.lat, -road.halfW * 0.8, road.halfW * 0.8); }
  } else {
    const end = run.del.s1 - 30;
    if (ch.state === 'run') {
      const sp = run.route.top * 0.62 * (Math.sin(ch.t * 2.3) > 0.85 ? 0.1 : 1);
      ch.s += sp * dt;
      ch.lat += Math.sin(ch.t * 3.1) * road.halfW * 1.2 * dt;
      ch.lat = clamp(ch.lat, -road.halfW * 0.85, road.halfW * 0.85);
      if (ch.s >= end) { ch.s = end; ch.state = 'wait'; }
      if (Math.random() < dt * 1.5) Audio.cluck();
    }
    const p = road.offset(ch.s, ch.lat);
    ch.face = p.x >= ch.x ? 1 : -1;
    ch.x = p.x; ch.y = p.y;
  }
  if (ch.grace <= 0 && ch.z < 20 && Math.hypot(b.x - ch.x, b.y - ch.y) < 30) {
    run.chicken = null; run.cargo.left = 1; run.wobble = 25; Audio.cluck(); Audio.coin(); changed(run);
    emit(run, 'toast', 'Got the chicken back!');
  }
}

// ---------------------------------------------------------------- chaos events
function chaos(run, dt, braking) {
  const c = run.chaos, b = run.bike;
  run.brakeFail = Math.max(0, run.brakeFail - dt);
  run.tailwind = Math.max(0, run.tailwind - dt);
  run.fog = Math.max(0, run.fog - dt);
  if (c && !c.warned && b.s + Math.max(b.v, 120) * 2 >= c.at) { c.warned = true; Audio.warn(); emit(run, 'chaosWarn', c.type); }
  if (c && c.warned && !c.active && b.s >= c.at) {
    c.active = true;
    switch (c.type) {
      case 'brakefail': run.brakeFail = 5; break;
      case 'rain': run.rain = true; break;
      case 'fog': run.fog = 12; break;
      case 'tailwind': run.tailwind = 4; Audio.whoosh(); break;
      case 'horn': Audio.horn(); run.wobble += 45; b.phi = clamp(b.phi + (Math.random() < 0.5 ? -1 : 1) * 0.28, -MAX_PHI, MAX_PHI); run.shake = 0.3; break;
      case 'monkey': run.monkey = { t: 0, brakeT: 0 }; Audio.monkey(); break;
    }
    emit(run, 'chaosStart', c.type);
  }
  const m = run.monkey;
  if (m) {
    m.t += dt;
    if (braking) m.brakeT += dt;
    if (m.brakeT > 0.5) {
      const p = cargoPos(run);
      run.particles.push({ kind: 'monkey', x: p.x, y: p.y, z: p.z, vx: b.vx * 0.9 + rand(-40, 40), vy: b.vy * 0.9, vz: 220, life: 1.6, max: 1.6 });
      run.monkey = null; Audio.monkey(); emit(run, 'toast', 'Shook the monkey off!');
    } else if (m.t > 3.2) {
      const t = run.cargo.type;
      if (t === 'eggs') { loseEgg(run); loseEgg(run); } else if (t === 'rice') loseRice(run, 2); else if (t === 'cake') loseCake(run); else releaseChicken(run);
      const p = cargoPos(run);
      run.particles.push({ kind: 'monkey', x: p.x, y: p.y, z: p.z, vx: rand(-120, 120), vy: -60, vz: 200, life: 1.6, max: 1.6 });
      run.monkey = null; Audio.monkey(); emit(run, 'toast', 'The monkey stole some!');
    }
  }
}

// ---------------------------------------------------------------- arrival
function arrive(run, dt) {
  const b = run.bike, road = run.road;
  const p = road.at(b.s);
  b.phi += (p.a - b.phi) * Math.min(1, dt * 4);
  const v = Math.max(0, b.v - 520 * dt);
  b.v = v; b.vx = Math.sin(b.phi) * v; b.vy = Math.cos(b.phi) * v;
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.pedal += (Math.round(b.pedal / Math.PI) * Math.PI - b.pedal) * Math.min(1, dt * 4);
  b.lean *= 0.9; b.steer *= 0.9; b.bar = (b.bar || 0) * 0.9;
  b.tuck *= 1 - Math.min(1, dt * 4); b.brakeK += (1 - b.brakeK) * Math.min(1, dt * 6);
  const pr = project(road, b.x, b.y, b.i); b.i = pr.i; b.s = pr.s;
  if (v <= 2) {
    run.phase = 'done';
    run.result = computeResult(run);
    emit(run, 'done', run.result);
  }
}

export function computeResult(run) {
  const { left, total } = run.cargo;
  const pct = left / total;
  const time = run.arriveT;
  const target = run.del.target;
  let stars = left === 0 ? 0 : pct >= 0.9 && time <= target ? 3 : pct >= 0.6 ? 2 : 1;
  const base = run.route.pay;
  const coins = Math.ceil(base * [0.25, 1, 1.5, 2][stars]);
  const tip = stars === 3 ? Math.round(base * 0.25) : 0;
  return { stars, coins, tip, left, total, time, target, pct, crashed: false };
}

// ---------------------------------------------------------------- crash
function crash(run, reason) {
  const b = run.bike;
  run.phase = 'crash';
  Audio.stopLoops(); Audio.yelp(); Audio.thud();
  run.shake = 0.6;
  emit(run, 'savePrompt', false);
  run.savePrompt = null;
  const vx = b.vx, vy = b.vy;
  const front = reason !== 'offroad';
  run.crash = { t: 0, real: 0, rd: buildRagdoll(b, reason), sit: false, restT: null, reason, uiShown: false };
  const keep = front ? 0.3 : 0.7;   // hitting rocks or a goat stops the bike dead; the rider keeps going
  run.wreck = { x: b.x, y: b.y, z: 5, vx: vx * keep, vy: vy * keep, vz: front ? 200 : 260, rot: 0, vr: rand(8, 14) * (Math.random() < 0.5 ? -1 : 1) };
  // cargo bursts everywhere
  const c = cargoPos(run), t = run.cargo.type;
  const n = run.cargo.left;
  for (let i = 0; i < (t === 'rice' ? 40 : Math.max(n, 1)); i++) {
    const kind = t === 'eggs' ? 'egg' : t === 'rice' ? 'rice' : t === 'cake' ? 'cake' : 'feather';
    if (t === 'chicken' && n === 0) break;
    run.particles.push({ kind, x: c.x, y: c.y, z: c.z, vx: vx * 0.6 + rand(-160, 160), vy: vy * 0.6 + rand(-160, 160), vz: rand(200, 420), life: 3.5, max: 3.5, rot: 0, vr: rand(-12, 12), tier: i, float: kind === 'feather' });
  }
  if (t === 'chicken' && n > 0) run.chicken = { x: c.x, y: c.y, z: c.z, vx: vx * 0.5, vy: vy * 0.5, vz: 300, state: 'flap', t: 0, face: 1, grace: 99 };
  run.cargo.left = 0;
  puff(run, b.x, b.y, 10);
  emit(run, 'crash');
}

function crashStep(run, dt, realDt) {
  const cr = run.crash;
  cr.t += dt; cr.real += realDt;
  // slow motion for the first moment, then back to normal speed
  run.timeScale = cr.real < 0.9 ? 0.32 : Math.min(1, run.timeScale + realDt * 2);
  if (!cr.sit) ragdoll(cr.rd, dt);
  // lie there a moment once the tumbling stops, then sit up
  if (!cr.sit && cr.restT == null && (cr.rd.still > 0.35 || cr.t > 4.5)) cr.restT = cr.t;
  const w = run.wreck;
  w.x += w.vx * dt; w.y += w.vy * dt; w.z += w.vz * dt; w.vz -= 1300 * dt; w.rot += w.vr * dt;
  if (w.z <= 0) { w.z = 0; w.vz = Math.abs(w.vz) > 120 ? -w.vz * 0.35 : 0; w.vx *= 0.7; w.vy *= 0.7; w.vr *= 0.6; if (Math.abs(w.vz) > 50) puff(run, w.x, w.y, 3); }
  if (run.chicken) chicken(run, dt);
  if (!cr.uiShown && cr.real > 0.75) { cr.uiShown = true; emit(run, 'crashUI'); }
  if (!cr.sit && cr.restT != null && cr.t - cr.restT > 0.55) {
    const pel = cr.rd.pts[0];
    cr.sit = true; cr.sitX = pel.x; cr.sitY = pel.y; cr.sitT = 0;
    puff(run, pel.x, pel.y, 6);
  }
  if (cr.sit) cr.sitT += dt;
}

// ---------------------------------------------------------------- rider pose + ragdoll
// The riding pose, shared with the renderer. Bike-local space: x = rider's left, y = up, z = forward.
export const JOINTS = ['pelvis', 'chest', 'neck', 'head', 'shL', 'shR', 'elL', 'elR', 'haL', 'haR', 'hiL', 'hiR', 'knL', 'knR', 'ftL', 'ftR'];
export function riderPose(b, out) {
  const T = b.tuck || 0, B = b.brakeK || 0, p = b.pedal || 0;
  const set = (k, x, y, z) => { const o = out[k] || (out[k] = [0, 0, 0]); o[0] = x; o[1] = y; o[2] = z; return o; };
  // the spine pivots at the saddle: low and forward when tucked, upright and back on the brakes
  const pz = -5 - B * 1.5, th = 0.55 + T * 0.42 - B * 0.12;
  const cs = Math.cos(th), sn = Math.sin(th);
  const along = (k, d, x = 0) => set(k, x, 28 + d * cs, pz + d * sn);
  set('pelvis', 0, 28, pz);
  along('chest', 15.3);
  const nk = along('neck', 19.5);
  set('head', 0, nk[1] + 5.2, nk[2] + 2.4 + T * 1.6);
  for (const sd of [1, -1]) {
    const n = k => k + (sd > 0 ? 'L' : 'R');
    const sh = along(n('sh'), 15.6, sd * 5.5);
    const ha = set(n('ha'), sd * 8.4, 30.5, 9);
    // hands follow the bars as they turn about the head tube
    const q = b.bar || 0;
    if (q) { const hx = ha[0], hz = ha[2] - 10.6; ha[0] = hx * Math.cos(q) + hz * Math.sin(q); ha[2] = 10.6 - hx * Math.sin(q) + hz * Math.cos(q); }
    set(n('el'), sd * (8.8 + T * 3), (sh[1] + ha[1]) / 2 + 1.5 - T, (sh[2] + ha[2]) / 2 - 1.5);
    const hi = set(n('hi'), sd * 3.4, 27, pz);
    const pa = p + (sd > 0 ? 0 : Math.PI);
    const ft = set(n('ft'), sd * 4.6, 11 + Math.sin(pa) * 4.5, Math.cos(pa) * 4.5);
    set(n('kn'), sd * 4.4, (hi[1] + ft[1]) / 2 + 3, (hi[2] + ft[2]) / 2 + 8);
  }
}

const RAD = { pelvis: 5, chest: 5, neck: 3, head: 5.5, shL: 3.5, shR: 3.5, elL: 2.2, elR: 2.2, haL: 2.2, haR: 2.2, hiL: 4, hiR: 4, knL: 3, knR: 3, ftL: 2, ftR: 2 };
const INV = { pelvis: 0.45, chest: 0.45, head: 0.8, hiL: 0.7, hiR: 0.7, shL: 0.7, shR: 0.7 };
// torso held (nearly) rigid by a braced box, limbs as two-bone chains with joint limits
const BONES = [
  ['pelvis', 'chest'], ['chest', 'neck'], ['neck', 'head'], ['chest', 'head'], ['pelvis', 'head'],
  ['shL', 'shR'], ['shL', 'chest'], ['shR', 'chest'], ['shL', 'neck'], ['shR', 'neck'], ['shL', 'head'], ['shR', 'head'],
  ['hiL', 'hiR'], ['hiL', 'pelvis'], ['hiR', 'pelvis'], ['hiL', 'chest'], ['hiR', 'chest'],
  ['shL', 'hiL'], ['shR', 'hiR'], ['shL', 'hiR'], ['shR', 'hiL'], ['shL', 'pelvis'], ['shR', 'pelvis'],
  ['shL', 'elL'], ['elL', 'haL'], ['shR', 'elR'], ['elR', 'haR'],
  ['hiL', 'knL'], ['knL', 'ftL'], ['hiR', 'knR'], ['knR', 'ftR'],
];
// [a, b, fraction of the straight-limb length the joint may close to]
const LIMITS = [['shL', 'haL', 0.42], ['shR', 'haR', 0.42], ['hiL', 'ftL', 0.5], ['hiR', 'ftR', 0.5], ['haL', 'haR', 0.25], ['ftL', 'ftR', 0.2], ['knL', 'knR', 0.15], ['head', 'hiL', 0.75], ['head', 'hiR', 0.75]];

function buildRagdoll(b, reason) {
  const P = {}; riderPose(b, P);
  const fx = Math.sin(b.phi), fy = Math.cos(b.phi), rx = Math.cos(b.phi), ry = -Math.sin(b.phi);
  // match the bike's on-screen lean (roll) and downhill pitch so the handover is seamless
  const L = b.lean * 0.9, cl = Math.cos(L), sl = Math.sin(L);
  const th = Math.atan(GRADE * Math.cos(b.phi)), ct = Math.cos(th), st = Math.sin(th);
  const pts = JOINTS.map(k => {
    const [lx, ly, lz] = P[k];
    const x1 = lx * cl - ly * sl, y1 = lx * sl + ly * cl;
    const y2 = y1 * ct - lz * st, z2 = y1 * st + lz * ct;
    const right = -x1;
    return { k, r: RAD[k], im: INV[k] || 1, x: b.x + fx * z2 + rx * right, y: b.y + fy * z2 + ry * right, z: Math.max(RAD[k], y2 / ct + b.z), vx: 0, vy: 0, vz: 0 };
  });
  const idx = Object.fromEntries(JOINTS.map((k, i) => [k, i]));
  const dist = (a, c) => Math.hypot(pts[a].x - pts[c].x, pts[a].y - pts[c].y, pts[a].z - pts[c].z);
  const sticks = BONES.map(([a, c]) => [idx[a], idx[c], dist(idx[a], idx[c]), 0]);
  // joint limits: elbows and knees can't fold flat, limbs can't pass through each other
  for (const [a, c, f] of LIMITS) {
    const ia = idx[a], ic = idx[c];
    const reach = a.startsWith('sh') ? dist(ia, idx['el' + a[2]]) + dist(idx['el' + a[2]], ic)
      : a.startsWith('hi') && c.startsWith('ft') ? dist(ia, idx['kn' + a[2]]) + dist(idx['kn' + a[2]], ic)
      : a === 'head' ? dist(ia, ic) : 14;
    sticks.push([ia, ic, reach * f, 1]);
  }
  // launch: the bike's momentum, a hop, and a spin that depends on what you hit
  const pel = pts[0];
  const side = Math.sign(b.lat) || 1;
  const front = reason !== 'offroad';
  // spin axes in ground space: -right pitches the rider over the bars, forward rolls them sideways
  const w = front
    ? { x: -rx * 7.5 + fx * rand(-2, 2), y: -ry * 7.5 + fy * rand(-2, 2), z: rand(-2.5, 2.5) }
    : { x: fx * side * 6 - rx * 2.5, y: fy * side * 6 - ry * 2.5, z: rand(-3, 3) };
  const up = (front ? 300 : 360) + Math.max(0, b.vz);
  const kick = front ? 1.05 : 0.9;
  for (const p of pts) {
    const dx = p.x - pel.x, dy = p.y - pel.y, dz = p.z - pel.z;
    p.vx = b.vx * kick + (w.y * dz - w.z * dy) + rand(-25, 25);
    p.vy = b.vy * kick + (w.z * dx - w.x * dz) + rand(-25, 25);
    p.vz = up + (w.x * dy - w.y * dx) + rand(-25, 25);
    if (!front) { p.vx += rx * side * 90; p.vy += ry * side * 90; }
  }
  return { pts, sticks, still: 0 };
}

function ragdoll(rd, dt) {
  const steps = 4, h = dt / steps, P = rd.pts;
  let vmax = 0;
  for (let s = 0; s < steps; s++) {
    for (const p of P) {
      p.vz -= 1100 * h;
      p.pvz = p.vz;
      p.ox = p.x; p.oy = p.y; p.oz = p.z;
      p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h;
    }
    for (let it = 0; it < 6; it++) {
      for (const c of rd.sticks) {
        const A = P[c[0]], B = P[c[1]];
        const dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z;
        const d = Math.hypot(dx, dy, dz) || 1e-3;
        if (c[3] && d >= c[2]) continue;           // a limit only pushes apart
        const k = (d - c[2]) / (d * (A.im + B.im));
        A.x += dx * k * A.im; A.y += dy * k * A.im; A.z += dz * k * A.im;
        B.x -= dx * k * B.im; B.y -= dy * k * B.im; B.z -= dz * k * B.im;
      }
      for (const p of P) if (p.z < p.r) p.z = p.r;
    }
    for (const p of P) {
      p.vx = (p.x - p.ox) / h; p.vy = (p.y - p.oy) / h; p.vz = (p.z - p.oz) / h;
      if (p.z <= p.r + 0.05) {
        // hit the ground: a small bounce, then scrape along to a stop
        if (p.pvz < -180) p.vz = -p.pvz * 0.22;
        const f = Math.max(0, 1 - 3.5 * h);
        p.vx *= f; p.vy *= f;
      }
      if (s === steps - 1) vmax = Math.max(vmax, Math.hypot(p.vx, p.vy, p.vz));
    }
  }
  rd.still = vmax < 35 ? rd.still + dt : 0;
}

// ---------------------------------------------------------------- world bits
function updateWorld(run, dt) {
  const b = run.bike, road = run.road;
  for (const h of run.haz) {
    if (h.type === 'goats') {
      h.goats.forEach(g => {
        if (g.hit > 0) { g.hit += dt; g.hx += dt * 60; return; }
        const u = Math.sin(run.t * g.sp + g.ph);
        g.lat = u * (road.halfW + 20); g.face = Math.cos(run.t * g.sp + g.ph) > 0 ? 1 : -1;
        const p = road.offset(h.s + g.off, g.lat); g.x = p.x; g.y = p.y;
      });
      h.goats.forEach(g => { if (g.hit > 0 && g.x != null) { g.x += dt * 70 * (g.face || 1); g.y -= dt * 20; } });
    }
    if (h.type === 'dog' && h.state === 'chase') {
      h.t += dt;
      const dx = b.x - h.x, dy = b.y - h.y, d = Math.hypot(dx, dy) || 1;
      const ds = run.route.top * 0.78;
      h.x += dx / d * ds * dt; h.y += dy / d * ds * dt; h.face = dx >= 0 ? 1 : -1;
      if (run.phase === 'ride' && d < 24) {
        h.state = 'sit'; run.wobble += 40; run.jolt = 0.35; Audio.bark(); Audio.yelp();
        b.phi = clamp(b.phi + (Math.random() < 0.5 ? -1 : 1) * 0.2, -MAX_PHI, MAX_PHI);
      } else if (h.t > 4) { h.state = 'sit'; }
      if (Math.random() < dt * 2) Audio.bark();
    }
  }
}

function puff(run, x, y, n) {
  for (let i = 0; i < n; i++) run.particles.push({ kind: 'dust', x: x + rand(-6, 6), y: y + rand(-4, 4), z: rand(0, 6), vx: rand(-40, 40), vy: rand(-30, 30), vz: rand(10, 40), life: rand(0.4, 0.8), max: 0.8, r: rand(4, 8), float: true });
}

function updateParticles(run, dt) {
  const P = run.particles;
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i];
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.float) { p.z += p.vz * dt; p.vz -= 60 * dt; p.vx *= 1 - dt * 2; p.vy *= 1 - dt * 2; if (p.z < 0) p.z = 0; }
    else {
      p.z += p.vz * dt; p.vz -= 1100 * dt;
      if (p.rot != null) p.rot += p.vr * dt;
      if (p.z <= 0) {
        p.z = 0;
        if (p.kind === 'egg') { run.decals.push({ kind: 'yolk', x: p.x, y: p.y, life: 6, max: 6, r: rand(7, 10) }); P.splice(i, 1); continue; }
        if (p.kind === 'cake') { run.decals.push({ kind: 'frost', x: p.x, y: p.y, life: 6, max: 6, r: rand(8, 12) }); P.splice(i, 1); continue; }
        if (p.kind === 'rice') { run.decals.push({ kind: 'rice', x: p.x, y: p.y, life: 5, max: 5 }); P.splice(i, 1); continue; }
        p.vz = 0; p.vx *= 0.8; p.vy *= 0.8;
      }
    }
    if (p.life <= 0) P.splice(i, 1);
  }
  const D = run.decals;
  for (let i = D.length - 1; i >= 0; i--) { D[i].life -= dt; if (D[i].life <= 0) D.splice(i, 1); }
  if (D.length > 600) D.splice(0, D.length - 600);
}
