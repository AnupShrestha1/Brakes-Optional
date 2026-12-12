// Arcade bike physics: hold pedal / hold brake, free steering, terrain launches,
// limited air control, landing judgement (clean / front-wheel twist / crash).

import * as THREE from '../vendor/three.module.min.js';
import { groundH, groundN, pathX, pathHeading, lateral, obstaclesNear, surfaceAt, logs, LOG_R, BERM_IN, hwAt, cliffAt, gapAt, trailBase, structures, windAt } from './terrain.js';

export const P = {
  g: 9.8,
  gAir: 17,          // heavier gravity in the air so jumps feel punchy, not floaty
  accel: 7,          // pedal push, m/s²
  pedalTop: 17.5,    // pedalling stops helping above this speed
  brake: 11,         // m/s²
  roll: 0.25,        // rolling resistance, m/s²
  drag: 0.0032,      // air drag coefficient (a = drag·v²); caps top speed near 32-35 m/s on the steep grade
  grip: 22,          // how fast sideways slip dies, 1/s (high = the bike goes where it points)
  sideHold: 4,       // tyres resist this much sideways pull from camber before sliding, m/s²
  sandDrag: 2.2,     // extra slow-down in loose sand, m/s²
  roughDrag: 4.5,    // extra slow-down rattling through a rock garden, m/s²
  mudDrag: 2.6,      // extra slow-down ploughing through mud, m/s²
  waterDrag: 6.5,    // extra slow-down splashing through a stream, m/s²
  rootKnock: 0.09,   // each root you ride over off the clean line knocks the front wheel up to this much, rad
  rootEvery: 1.1,    // a knock about every this many metres on a root bed
  logCrash: 9,       // hitting a log faster than this is a crash, m/s
  lipBreak: 12,      // hitting a cliff-edge rock lip faster than this (sideways, m/s) sends you over
  lipScrape: 3,      // speed lost per second while scraping along the lip, 1/s
  crestHold: 2.5,   // the bike follows rolling ground unless it would leave it faster than this, m/s
  slopeTol: 0.06,   // slope change per step the wheels still follow without leaving the ground
  stick: 80,        // extra pull-down the suspension gives over crests before the bike leaves the ground, m/s²
  bermWallIn: 0.2,  // from this far past the trail edge the berm starts holding you in, m
  bermWallOut: 1.6, // and you can never get further up it than this, m
  bermWall: 10,     // how fast it kills your outward speed, 1/s
  wallCrash: 10,    // PLACEHOLDER: hitting the side wall faster than this (sideways, m/s) is a crash; fast racing lines touch it at up to ~8.5
  bermGrip: 9,      // most sideways push a berm can give, m/s² (caps its turning at speed)
  barsMax: Math.PI / 4, // the front wheel never turns past 45°
  bermSteer: 7,  // how hard a berm turns you back toward the trail, 1/s at full depth
  turn: 2.0,         // steering rate at low speed, rad/s
  turnFall: 0.03,    // steering rate falls off with speed (lower = tighter lines at speed)
  steerEase: 9,      // how quickly the bars turn in, 1/s (lower = calmer)
  steerRelease: 13,  // how quickly they straighten when you let go or switch sides, 1/s
  airTurn: 1.0,      // yaw rate in the air, rad/s
  staggerGap: 0.75,   // a landing staggers if the bike got at least this high above the ground, m
  staggerKeep: 0.92, // share of speed kept through a stagger
  barsRecover: 1.1,  // twisted bars straighten by themselves, rad/s
  barsCounter: 2.4,  // extra straightening while counter-steering, rad/s
  barsYaw: 1.7,      // twisted bars pull the bike sideways
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Landing stagger angle for a Stability upgrade level (0 = stock bike).
// 25° on the stock bike. PLACEHOLDER, still to be decided: 15% less per level, never below 10°.
export const STABILITY = { base: (25 * Math.PI) / 180, perLevel: 0.15, min: (10 * Math.PI) / 180 };
export function staggerAngle(level) {
  return Math.max(STABILITY.min, STABILITY.base * (1 - STABILITY.perLevel * level));
}
const _n = new THREE.Vector3(), _f = new THREE.Vector3(), _r = new THREE.Vector3(), _g = new THREE.Vector3();
const _near = [];
const _surf = { grip: 1, rough: 0 };

export class Bike {
  constructor() {
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.events = [];
    this.spawn(0);
  }

  spawn(s) {
    this.hub = null;
    const x = pathX(s), z = -s;
    this.psi = pathHeading(s);
    this.pos.set(x, groundH(x, z), z);
    this.vel.set(0, 0, 0);
    this.pitch = this.groundPitch();
    this.pitchVel = 0;
    this.lean = 0; this.steerSm = 0; this.yawRate = 0;
    this.bars = 0;
    this.surfGrip = 1; this.rough = 0; this.mud = 0; this.water = 0; this.roots = 0; this.rootRun = 0; this.maxGap = 0; this.powder = 0; this.ice = 0;
    this.windT = 0; this.gust = 0;
    this.stability = this.stability ?? 0; // Stability upgrade level (no garage yet)
    this.airborne = false; this.airTime = 0; this.gap = 0;
    this.crashed = null; this.overLip = false;
    this.crank = 0; this.pedaling = false; this.braking = false;
    this.lastLanding = null;
    this.s = s;
    this.events.length = 0;
  }

  // on the summit plain: flat ground, a rim that holds you in, and gates to ride through
  spawnHub(hub) {
    this.spawn(0);
    const p = hub.spawnPoint();
    this.hub = hub;
    this.psi = p.psi;
    this.pos.set(p.x, hub.y, p.z);
    this.pitch = 0; this.s = -this.pos.z;
  }

  get speed() { return this.vel.length(); }
  fwdX() { return Math.sin(this.psi); }
  fwdZ() { return -Math.cos(this.psi); }

  groundPitch() {
    const fx = this.fwdX() * 0.55, fz = this.fwdZ() * 0.55;
    const a = groundH(this.pos.x + fx, this.pos.z + fz), b = groundH(this.pos.x - fx, this.pos.z - fz);
    return Math.atan2(a - b, 1.1);
  }

  crash(kind) {
    if (this.crashed) return;
    this.crashed = { kind, speed: this.speed, pitch: this.pitch, groundPitch: this.groundPitch() };
    this.events.push({ type: 'crash', kind });
  }

  step(dt, inp) {
    if (this.crashed) return;
    // the bars ease quickly into a turn and even quicker back out: no snap, no lingering
    const easing = Math.abs(inp.steer) > Math.abs(this.steerSm) && inp.steer * this.steerSm >= 0 ? P.steerEase : P.steerRelease;
    this.steerSm += (inp.steer - this.steerSm) * Math.min(1, dt * easing);
    this.pedaling = inp.pedal; this.braking = inp.brake;
    if (this.hub) { this.stepHub(dt, inp); return; }
    const s0 = -this.pos.z;

    if (!this.airborne) this.stepGround(dt, inp);
    else this.stepAir(dt, inp);
    if (this.crashed) return;

    // logs across the trail: clear them in the air, or roll into them slowly to bump over
    const s1 = -this.pos.z;
    for (const L of logs) {
      if (L.s <= s0 || L.s > s1) continue;
      const d = lateral(this.pos.x, this.pos.z);
      if (d < L.d0 - 0.3 || d > L.d1 + 0.3) continue;
      if (this.pos.y - groundH(this.pos.x, this.pos.z) > LOG_R * 1.7) continue; // sailing over it
      if (this.speed > P.logCrash) { this.crash('log'); return; }
      this.vel.multiplyScalar(0.55);
      this.vel.y = Math.max(this.vel.y, 0) + 2.6;
      this.pos.y = groundH(this.pos.x, this.pos.z) + LOG_R * 1.7;
      this.airborne = true; this.airTime = 0; this.pitchVel = 2.5;
      this.events.push({ type: 'bump' });
    }

    // rocks and trees
    const sp = this.speed;
    for (const o of obstaclesNear(this.s, 4, _near)) {
      const dx = this.pos.x - o.x, dz = this.pos.z - o.z, dist = Math.hypot(dx, dz);
      const min = o.r + 0.3;
      if (dist < min && this.pos.y < o.top) {
        if (sp > 5) { this.crash('rock'); return; }
        const nx = dx / (dist || 1), nz = dz / (dist || 1);
        this.pos.x += nx * (min - dist); this.pos.z += nz * (min - dist);
        const into = this.vel.x * nx + this.vel.z * nz;
        if (into < 0) { this.vel.x -= into * nx; this.vel.z -= into * nz; }
      }
    }
    // bridge rails keep you on the deck: scraping one bleeds speed and turns you back in
    for (const b of structures) {
      if (b.kind !== 'bridge') continue;
      const s = -this.pos.z;
      if (s < b.s0 || s > b.s1 || this.pos.y < trailBase(s) - 0.6) continue;
      const d = lateral(this.pos.x, this.pos.z), lim = b.d1 - 0.35;
      if (Math.abs(d) <= lim) continue;
      const h = pathHeading(s), rx = Math.cos(h), rz = Math.sin(h), sg = Math.sign(d);
      this.pos.x -= rx * (Math.abs(d) - lim) * sg; this.pos.z -= rz * (Math.abs(d) - lim) * sg;
      const out = (this.vel.x * rx + this.vel.z * rz) * sg;
      if (out > 0) { this.vel.x -= rx * out * sg; this.vel.z -= rz * out * sg; this.vel.multiplyScalar(0.97); }
      let e = h - this.psi; e = Math.atan2(Math.sin(e), Math.cos(e));
      this.psi += e * 0.15;
      this.events.push({ type: 'rail' });
    }
    // the rock lip along a cliff edge: it catches you and scrapes off speed,
    // unless you hit it much too fast (then you go over)
    {
      const s = -this.pos.z, d = lateral(this.pos.x, this.pos.z), sg = Math.sign(d), lim = hwAt(s) - 0.25;
      if (Math.abs(d) > lim && Math.abs(d) < lim + 1.2 && cliffAt(s, d) > 0.5 && gapAt(s) < 0.01
          && this.pos.y - groundH(this.pos.x, this.pos.z) < 0.8 && !this.overLip) {
        const h = pathHeading(s), rx = Math.cos(h), rz = Math.sin(h);
        const out = (this.vel.x * rx + this.vel.z * rz) * sg;
        if (out > P.lipBreak) this.overLip = true; // too fast: straight over the top
        else {
          this.pos.x -= rx * (Math.abs(d) - lim) * sg; this.pos.z -= rz * (Math.abs(d) - lim) * sg;
          if (out > 0) { this.vel.x -= rx * out * sg; this.vel.z -= rz * out * sg; this.vel.multiplyScalar(1 - P.lipScrape * dt); }
          let e = h - this.psi; e = Math.atan2(Math.sin(e), Math.cos(e));
          this.psi += e * 0.2;
          if (out > 1.5) this.events.push({ type: 'scrape' });
        }
      }
    }
    // high on a berm the mountainside acts as a soft wall: overshooting a corner scrapes speed
    // and turns you back along the trail instead of riding up it like a quarter-pipe
    if (!this.airborne) {
      const s = -this.pos.z, d = lateral(this.pos.x, this.pos.z), sg = Math.sign(d);
      const e = Math.abs(d) - hwAt(s);
      if (e > P.bermWallIn && cliffAt(s, d) < 0.5) {
        const h = pathHeading(s), rx = Math.cos(h), rz = Math.sin(h);
        const out = (this.vel.x * rx + this.vel.z * rz) * sg;
        const k = Math.min(1, (e - P.bermWallIn) / (P.bermWallOut - P.bermWallIn));
        // slamming into it sideways is a crash (glancing off it in a fast corner is not)
        if (out > P.wallCrash) { this.crash('wall'); return; }
        if (out > 0) {
          const cut = out * (k >= 1 ? 1 : 1 - Math.exp(-P.bermWall * k * dt));
          this.vel.x -= rx * cut * sg; this.vel.z -= rz * cut * sg;
          this.vel.multiplyScalar(1 - 0.6 * k * dt);
          // the climb goes with it: keep the bike on the berm face
          groundN(this.pos.x, this.pos.z, _g);
          const vn = this.vel.dot(_g);
          if (vn > 0) this.vel.addScaledVector(_g, -vn);
        }
        if (k >= 1) { const over = Math.abs(d) - (hwAt(s) + P.bermWallOut); this.pos.x -= rx * over * sg; this.pos.z -= rz * over * sg; this.pos.y = groundH(this.pos.x, this.pos.z); }
        let eh = h - this.psi; eh = Math.atan2(Math.sin(eh), Math.cos(eh));
        this.psi += eh * Math.min(1, 3 * k * dt);
      }
    }
    // over a cliff edge or off the bridge
    if (this.pos.y < trailBase(-this.pos.z) - 5) { this.crash('cliff'); return; }
    if (Math.abs(lateral(this.pos.x, this.pos.z)) > 64) this.crash('lost');
    this.s = -this.pos.z;
  }

  stepGround(dt, inp) {
    surfaceAt(this.pos.x, this.pos.z, _surf);
    if (_surf.water && !this.water && this.speed > 3) this.events.push({ type: 'splash', speed: this.speed });
    this.surfGrip = _surf.grip; this.rough = _surf.rough; this.mud = _surf.mud; this.water = _surf.water; this.roots = _surf.roots; this.powder = _surf.powder; this.ice = _surf.grip < 0.2 ? 1 : 0;
    // sample the ground just behind the contact so a lip or ledge ahead never tilts the frame
    groundN(this.pos.x - this.fwdX() * 0.1, this.pos.z - this.fwdZ() * 0.1, _n);
    _f.set(this.fwdX(), 0, this.fwdZ());
    _f.addScaledVector(_n, -_f.dot(_n)).normalize();
    _r.crossVectors(_f, _n);
    let vf = this.vel.dot(_f), vr = this.vel.dot(_r);

    _g.set(0, -P.g, 0); _g.addScaledVector(_n, -_g.dot(_n));
    vf += _g.dot(_f) * dt;
    // tyres hold sideways on camber; only the part beyond their grip (or on loose ground) slides
    const gr = _g.dot(_r);
    // no berm on a cliff side: run wide there and you go over the edge
    const dLat = lateral(this.pos.x, this.pos.z);
    const onBerm = cliffAt(this.s, dLat) > 0.5 ? 0 : Math.abs(dLat) - (hwAt(this.s) - BERM_IN);
    // on a berm the bank is meant to push you back, so the tyres don't resist it
    const hold = onBerm > 0 ? 0 : P.sideHold * this.surfGrip;
    if (Math.abs(gr) > hold) vr += (gr - Math.sign(gr) * hold) * dt;
    // riding up a berm lines the bike back up with the trail (pointing slightly inward),
    // harder the higher you go; tyre grip then pulls the travel round with it
    if (onBerm > 0 && vf > 2) {
      const k = Math.min(1, onBerm * 0.8);
      // steer by where the bike is actually going: on a steep bank that differs from where it points
      const want = pathHeading(this.s) - Math.sign(dLat) * 0.1;
      const travel = Math.atan2(this.vel.x, -this.vel.z);
      let err = want - travel; err = Math.atan2(Math.sin(err), Math.cos(err));
      // only push back when heading outward of that line: never fight a rider already steering in
      // the berm can only push so hard: way too fast into a tight corner and you ride over it
      const rate = Math.min(Math.abs(clamp(err, -0.6, 0.6)) * P.bermSteer * k, P.bermGrip / Math.max(vf, 1));
      if (Math.sign(dLat) * err < 0) this.psi += Math.sign(err) * rate * dt;
    }
    if (inp.pedal) vf += P.accel * clamp(1 - vf / P.pedalTop, 0, 1) * dt;
    if (inp.brake) { const d = P.brake * dt; vf = Math.abs(vf) <= d ? 0 : vf - Math.sign(vf) * d; }
    const res = (P.roll + P.drag * vf * vf + P.sandDrag * (1 - this.surfGrip) + P.roughDrag * this.rough + P.mudDrag * this.mud + P.waterDrag * this.water) * dt;
    vf -= Math.sign(vf) * Math.min(Math.abs(vf), res);
    vr *= Math.exp(-P.grip * this.surfGrip * dt);

    // wind gusts on exposed edges swing the bike's heading one way or the other (steer against them).
    // The gusts follow the ride clock, so a run repeats exactly.
    this.windT += dt;
    const wt = this.windT;
    this.gust = windAt(this.s) * Math.sin(0.8 * wt + 2.2 * Math.sin(0.31 * wt)) * (0.55 + 0.45 * Math.sin(0.13 * wt + 1));
    if (this.gust !== 0 && Math.abs(vf) > 2) this.psi += (this.gust / Math.max(Math.abs(vf), 6)) * dt;
    // roots knock the front wheel this way and that (the same twist a landing gives, much smaller):
    // the faster you hit them the harder they kick. Which way is fixed by where you are, so runs repeat.
    if (this.roots && Math.abs(vf) > 4) {
      this.rootRun += Math.abs(vf) * dt;
      if (this.rootRun > P.rootEvery) {
        this.rootRun = 0;
        const h = Math.sin(this.pos.x * 12.9898 + this.pos.z * 78.233) * 43758.5453, r = h - Math.floor(h);
        const kick = P.rootKnock * (0.5 + 0.5 * Math.min(1, Math.abs(vf) / 16)) * (0.6 + 0.4 * r);
        this.bars = clamp(this.bars + (r < 0.5 ? -1 : 1) * kick, -P.barsMax, P.barsMax);
        this.events.push({ type: 'root' });
      }
    } else this.rootRun = 0;
    // front wheel knocked sideways by a bad landing
    if (this.bars !== 0) {
      const counter = this.steerSm * this.bars < 0 ? Math.abs(this.steerSm) : 0;
      const rec = (P.barsRecover + counter * P.barsCounter) * dt;
      this.bars = Math.abs(this.bars) <= rec ? 0 : this.bars - Math.sign(this.bars) * rec;
      vf *= 1 - 0.9 * Math.abs(Math.sin(this.bars)) * dt;
    }
    this.vel.copy(_f).multiplyScalar(vf).addScaledVector(_r, vr);

    const sp = Math.abs(vf);
    let rate = P.turn * this.steerSm * clamp(sp / 3, 0, 1) / (1 + sp * P.turnFall);
    rate += this.bars * Math.min(sp, 12) / 12 * P.barsYaw;
    this.yawRate = rate;
    this.psi += rate * dt * (vf < -0.1 ? -1 : 1);
    const leanT = clamp(Math.atan(sp * rate / P.g), -0.7, 0.7);
    this.lean += (leanT - this.lean) * Math.min(1, dt * 10);

    if (inp.pedal) this.crank += Math.max(sp, 3) / 0.34 * 0.42 * dt;

    const px = this.pos.x, pz = this.pos.z;
    this.pos.addScaledVector(this.vel, dt);
    let h = groundH(this.pos.x, this.pos.z);
    // ran into a platform deck or ramp from below
    if (this.pos.y - h < -0.5) {
      const st = structures.find((q) => this.s >= q.s0 - 1 && this.s <= q.s1 + 1);
      const d = lateral(this.pos.x, this.pos.z);
      const headOn = st && d > st.d0 + 0.25 && d < st.d1 - 0.25;
      if (headOn && sp > 4) { this.crash('wall'); return; }
      // a side wall (or a slow bump into a face) just stops you going that way
      this.pos.x = px; this.pos.z = pz;
      const ph = pathHeading(this.s), rx = Math.cos(ph), rz = Math.sin(ph);
      if (headOn) this.vel.multiplyScalar(0);
      else { const vr2 = this.vel.x * rx + this.vel.z * rz; this.vel.x -= rx * vr2; this.vel.z -= rz * vr2; }
      h = groundH(this.pos.x, this.pos.z);
    }
    const gap = this.pos.y - h;
    // suspension keeps the wheels down over small crests: only a sharp lip (or a big crest at speed) launches you
    // (the travel direction comes from the ground just behind the wheel, so allow a small slope mismatch too)
    // up on a berm the tyres stay on its face: it is never a launch ramp
    const dB = lateral(this.pos.x, this.pos.z);
    const onBermFace = gap < 0.6 && Math.abs(dB) - hwAt(this.s) > 0 && cliffAt(this.s, dB) < 0.5 && gapAt(this.s) < 0.01;
    if (onBermFace || gap <= 0.5 * (P.g + P.stick) * dt * dt + sp * dt * P.slopeTol + 0.0015) {
      this.pos.y = h;
      groundN(this.pos.x - this.fwdX() * 0.1, this.pos.z - this.fwdZ() * 0.1, _n);
      // always cancel motion into the ground; cancel motion away from it only on gentle crests
      const vn = this.vel.dot(_n);
      if (vn < P.crestHold) this.vel.addScaledVector(_n, -vn);
      const gp = this.groundPitch();
      this.pitch += clamp(gp - this.pitch, -3 * dt, 3 * dt); // wheels roll over edges, the frame doesn't snap
      if (this.rough) this.pitch += (Math.random() - 0.5) * 0.08 * Math.min(1, sp / 6); // rattling over rocks
      // riding straight into a steep face (not off one)
      if (_n.y < 0.5 && sp > 6 && (_n.x * this.vel.x + _n.z * this.vel.z) / (sp || 1) < -0.5) this.crash('wall');
    } else {
      this.airborne = true; this.airTime = 0;
      this.pitchVel = 0;
      this.events.push({ type: 'launch' });
    }
  }

  stepHub(dt, inp) {
    const H = this.hub, fx = this.fwdX(), fz = this.fwdZ(), rx = -fz, rz = fx;
    let vf = this.vel.x * fx + this.vel.z * fz, vr = this.vel.x * rx + this.vel.z * rz;
    if (inp.pedal) vf += P.accel * clamp(1 - vf / P.pedalTop, 0, 1) * dt;
    if (inp.brake) { const d = P.brake * dt; vf = Math.abs(vf) <= d ? 0 : vf - Math.sign(vf) * d; }
    vf -= Math.sign(vf) * Math.min(Math.abs(vf), (P.roll + P.drag * vf * vf) * dt);
    vr *= Math.exp(-P.grip * dt);
    const sp = Math.abs(vf);
    const rate = P.turn * this.steerSm * clamp(sp / 3, 0, 1) / (1 + sp * P.turnFall);
    this.yawRate = rate;
    this.psi += rate * dt * (vf < -0.1 ? -1 : 1);
    this.lean += (clamp(Math.atan(sp * rate / P.g), -0.7, 0.7) - this.lean) * Math.min(1, dt * 10);
    if (inp.pedal) this.crank += Math.max(sp, 3) / 0.34 * 0.42 * dt;
    this.vel.set(fx * vf + rx * vr, 0, fz * vf + rz * vr);
    this.pos.addScaledVector(this.vel, dt);
    this.pos.y = H.y; this.pitch = 0;
    // the rim: an open gate lets you through, everywhere else the rocks stop you
    const dx = this.pos.x - H.x, dz = this.pos.z - H.z, dist = Math.hypot(dx, dz), lim = H.r - 0.6;
    if (dist > lim) {
      const ang = Math.atan2(dx, -dz);
      const gate = H.gates.find((g) => g.open && Math.abs(Math.atan2(Math.sin(ang - g.a), Math.cos(ang - g.a))) * dist < g.half - 0.5);
      if (gate) { if (dist > H.r + 1.2) this.events.push({ type: 'gate', gate }); }
      else {
        const nx = dx / dist, nz = dz / dist;
        this.pos.x = H.x + nx * lim; this.pos.z = H.z + nz * lim;
        const out = this.vel.x * nx + this.vel.z * nz;
        if (out > 0) { this.vel.x -= nx * out; this.vel.z -= nz * out; this.vel.multiplyScalar(1 - 1.5 * dt); }
        if (out > 1.5) this.events.push({ type: 'scrape' });
      }
    }
    this.s = -this.pos.z;
  }

  stepAir(dt, inp) {
    this.rough = 0; this.mud = 0; this.roots = 0; this.water = 0; this.powder = 0; this.ice = 0;
    const sp = this.speed;
    this.vel.y -= P.gAir * dt;
    this.vel.multiplyScalar(1 - P.drag * sp * dt);
    this.psi += this.steerSm * P.airTurn * dt;
    this.lean += (-this.steerSm * 0.25 - this.lean) * Math.min(1, dt * 4);
    // no pitch control in the air: the rider lines the bike up with the ground below by themselves
    const want = this.groundPitch();
    this.pitchVel += ((want - this.pitch) * 14 - this.pitchVel * 7) * dt;
    this.pitch += this.pitchVel * dt;
    this.pos.addScaledVector(this.vel, dt);
    this.airTime += dt;
    const h = groundH(this.pos.x, this.pos.z);
    this.gap = this.pos.y - h;
    if (this.gap > this.maxGap) this.maxGap = this.gap;
    if (this.pos.y <= h) { this.pos.y = h; this.land(); }
  }

  // every real landing (off a jump or drop) staggers the front wheel, whatever the landing was like.
  // Only the Stability upgrade makes the stagger smaller.
  land() {
    groundN(this.pos.x, this.pos.z, _n);
    const vn = this.vel.dot(_n);
    const impact = Math.max(0, -vn);
    const gp = this.groundPitch();
    const hs = Math.hypot(this.vel.x, this.vel.z);
    this.airborne = false;
    this.vel.addScaledVector(_n, -vn);
    // skimming over rollers isn't a landing; leaving the ground by a good margin is
    const counts = this.maxGap > P.staggerGap;
    this.lastLanding = { impact, airTime: this.airTime, gap: this.maxGap, counts };
    if (!counts && this.maxGap > 0.15) this.events.push({ type: 'land' }); // a small hop: just the thud
    if (counts) {
      const mag = staggerAngle(this.stability);
      this.bars = (Math.random() < 0.5 ? -1 : 1) * mag;
      this.vel.multiplyScalar(P.staggerKeep);
      this.events.push({ type: 'twist', angle: this.bars });
      // the bike lands pointing where it is actually going, mostly
      if (hs > 2) {
        const travel = Math.atan2(this.vel.x, -this.vel.z);
        let d = travel - this.psi; d = Math.atan2(Math.sin(d), Math.cos(d));
        this.psi += d * 0.5;
      }
    }
    this.pitch = gp; this.pitchVel = 0; this.maxGap = 0;
  }
}
