// Arcade bike physics: hold pedal / hold brake, free steering, terrain launches,
// limited air control, landing judgement (clean / front-wheel twist / crash).

import * as THREE from '../../vendor/three.module.min.js';
import { groundH, groundN, pathX, pathHeading, lateral, obstaclesNear } from './terrain.js';

export const P = {
  g: 9.8,
  gAir: 17,          // heavier gravity in the air so jumps feel punchy, not floaty
  accel: 4.8,        // pedal push, m/s²
  pedalTop: 17.5,    // pedalling stops helping above this speed
  brake: 9.5,        // m/s²
  roll: 0.25,        // rolling resistance, m/s²
  drag: 0.0038,      // air drag coefficient (a = drag·v²); caps top speed near 26-30 m/s on the steep grade
  grip: 7,           // how fast sideways slip dies, 1/s
  turn: 1.5,         // steering rate at low speed, rad/s
  turnFall: 0.04,    // steering rate falls off with speed
  steerEase: 4.5,    // how quickly the bars follow the input, 1/s (lower = calmer)
  airTurn: 1.0,      // yaw rate in the air, rad/s
  airPitch: 6,       // pitch control in the air, rad/s²
  landPitch: 0.55,   // landing tolerance: pitch error (rad) worth 1 point
  landYaw: 0.6,      // landing tolerance: heading vs travel (rad) worth 1 point
  barsRecover: 1.1,  // twisted bars straighten by themselves, rad/s
  barsCounter: 2.4,  // extra straightening while counter-steering, rad/s
  barsYaw: 1.7,      // twisted bars pull the bike sideways
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const _n = new THREE.Vector3(), _f = new THREE.Vector3(), _r = new THREE.Vector3(), _g = new THREE.Vector3();
const _near = [];

export class Bike {
  constructor() {
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.events = [];
    this.spawn(0);
  }

  spawn(s) {
    const x = pathX(s), z = -s;
    this.psi = pathHeading(s);
    this.pos.set(x, groundH(x, z), z);
    this.vel.set(0, 0, 0);
    this.pitch = this.groundPitch();
    this.pitchVel = 0;
    this.lean = 0; this.steerSm = 0; this.yawRate = 0;
    this.bars = 0;
    this.airborne = false; this.airTime = 0; this.gap = 0;
    this.crashed = null;
    this.crank = 0; this.pedaling = false; this.braking = false;
    this.lastLanding = null;
    this.s = s;
    this.events.length = 0;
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
    this.steerSm += (inp.steer - this.steerSm) * Math.min(1, dt * P.steerEase);
    this.pedaling = inp.pedal; this.braking = inp.brake;

    if (!this.airborne) this.stepGround(dt, inp);
    else this.stepAir(dt, inp);
    if (this.crashed) return;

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
    if (Math.abs(lateral(this.pos.x, this.pos.z)) > 64) this.crash('lost');
    this.s = -this.pos.z;
  }

  stepGround(dt, inp) {
    // sample the ground just behind the contact so a lip or ledge ahead never tilts the frame
    groundN(this.pos.x - this.fwdX() * 0.1, this.pos.z - this.fwdZ() * 0.1, _n);
    _f.set(this.fwdX(), 0, this.fwdZ());
    _f.addScaledVector(_n, -_f.dot(_n)).normalize();
    _r.crossVectors(_f, _n);
    let vf = this.vel.dot(_f), vr = this.vel.dot(_r);

    _g.set(0, -P.g, 0); _g.addScaledVector(_n, -_g.dot(_n));
    vf += _g.dot(_f) * dt; vr += _g.dot(_r) * dt;
    if (inp.pedal) vf += P.accel * clamp(1 - vf / P.pedalTop, 0, 1) * dt;
    if (inp.brake) { const d = P.brake * dt; vf = Math.abs(vf) <= d ? 0 : vf - Math.sign(vf) * d; }
    const res = (P.roll + P.drag * vf * vf) * dt;
    vf -= Math.sign(vf) * Math.min(Math.abs(vf), res);
    vr *= Math.exp(-P.grip * dt);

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
    this.lean += (leanT - this.lean) * Math.min(1, dt * 8);

    if (inp.pedal) this.crank += Math.max(sp, 3) / 0.34 * 0.42 * dt;

    const pitch0 = this.pitch;
    this.pos.addScaledVector(this.vel, dt);
    const h = groundH(this.pos.x, this.pos.z);
    const gap = this.pos.y - h;
    if (gap <= 0.5 * P.g * dt * dt * 1.5 + 0.0015) {
      this.pos.y = h;
      groundN(this.pos.x - this.fwdX() * 0.1, this.pos.z - this.fwdZ() * 0.1, _n);
      // always cancel motion into the ground; cancel motion away from it only on gentle crests
      const vn = this.vel.dot(_n);
      if (vn < 0.6) this.vel.addScaledVector(_n, -vn);
      const gp = this.groundPitch();
      this.pitch += clamp(gp - this.pitch, -3 * dt, 3 * dt); // wheels roll over edges, the frame doesn't snap
      // riding straight into a steep face (not off one)
      if (_n.y < 0.5 && sp > 6 && (_n.x * this.vel.x + _n.z * this.vel.z) / (sp || 1) < -0.5) this.crash('wall');
    } else {
      this.airborne = true; this.airTime = 0;
      this.pitchVel = 0;
      this.events.push({ type: 'launch' });
    }
  }

  stepAir(dt, inp) {
    const sp = this.speed;
    this.vel.y -= P.gAir * dt;
    this.vel.multiplyScalar(1 - P.drag * sp * dt);
    this.psi += this.steerSm * P.airTurn * dt;
    this.lean += (-this.steerSm * 0.25 - this.lean) * Math.min(1, dt * 4);
    // passive: the rider eyes the ground below and lines the bike up with it; W/S pitch nose down/up
    const hs = Math.hypot(this.vel.x, this.vel.z);
    const velAng = Math.atan2(this.vel.y, hs);
    const want = this.groundPitch() * 0.75 + velAng * 0.15;
    this.pitchVel += (inp.pitch * P.airPitch + (want - this.pitch) * 5 - this.pitchVel * 3.5) * dt;
    this.pitch += this.pitchVel * dt;
    this.pos.addScaledVector(this.vel, dt);
    this.airTime += dt;
    const h = groundH(this.pos.x, this.pos.z);
    this.gap = this.pos.y - h;
    if (this.pos.y <= h) { this.pos.y = h; this.land(); }
  }

  land() {
    groundN(this.pos.x, this.pos.z, _n);
    const vn = this.vel.dot(_n);
    const impact = Math.max(0, -vn);
    const gp = this.groundPitch();
    const pd = Math.abs(this.pitch - gp);
    const hs = Math.hypot(this.vel.x, this.vel.z);
    let yd = 0;
    if (hs > 2) yd = Math.acos(clamp((this.vel.x * this.fwdX() + this.vel.z * this.fwdZ()) / hs, -1, 1));
    const score = pd / P.landPitch + yd / P.landYaw + Math.max(0, impact - 9) / 6;
    this.airborne = false;
    this.vel.addScaledVector(_n, -vn);
    const counts = this.airTime > 0.3 || impact > 4;
    this.lastLanding = { score, pd, yd, impact, airTime: this.airTime, counts };
    if (counts) {
      if (score >= 2 || impact > 18) { this.crash(this.pitch < gp ? 'overBars' : 'landing'); return; }
      if (score >= 1) {
        const sev = Math.min(1, score - 1);
        const mag = Math.min(Math.PI / 2, (0.3 + 0.7 * Math.random()) * (0.45 + 0.55 * sev) * Math.PI / 2);
        this.bars = (Math.random() < 0.5 ? -1 : 1) * mag;
        this.vel.multiplyScalar(0.85);
        this.events.push({ type: 'twist', angle: this.bars });
      } else {
        this.events.push({ type: 'land', score });
      }
      // a crooked landing points the bike where it is actually going, mostly;
      // a clean one keeps the rider's heading and tyre grip pulls the travel round
      if (hs > 2 && score >= 1) {
        const travel = Math.atan2(this.vel.x, -this.vel.z);
        let d = travel - this.psi; d = Math.atan2(Math.sin(d), Math.cos(d));
        this.psi += d * 0.5;
      }
    }
    this.pitch = gp; this.pitchVel = 0;
  }
}
