// Small position-based (Verlet) particle solver used for the rider and the bike when they crash.

import { groundH } from './terrain.js';

export class Ragdoll {
  constructor(count) {
    this.n = count;
    this.p = new Float32Array(count * 3);
    this.q = new Float32Array(count * 3);   // previous positions
    this.r = new Float32Array(count).fill(0.06);
    this.w = new Float32Array(count).fill(1); // inverse mass
    this.fric = 0.35;
    this.cons = [];
    this.contact = new Uint8Array(count);
    this.impact = new Float32Array(count);    // hardest hit per particle, m/s
    this.energy = 0;
  }
  set(i, x, y, z) { const o = i * 3; this.p[o] = x; this.p[o + 1] = y; this.p[o + 2] = z; }
  setVel(i, vx, vy, vz, dt) { const o = i * 3; this.q[o] = this.p[o] - vx * dt; this.q[o + 1] = this.p[o + 1] - vy * dt; this.q[o + 2] = this.p[o + 2] - vz * dt; }
  link(a, b, stiff = 1) {
    const ax = a * 3, bx = b * 3;
    const len = Math.hypot(this.p[ax] - this.p[bx], this.p[ax + 1] - this.p[bx + 1], this.p[ax + 2] - this.p[bx + 2]);
    this.cons.push(a, b, len, stiff);
  }
  linkAll(ids) { for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) this.link(ids[i], ids[j]); }

  step(dt, iters = 10) {
    const { p, q, n } = this;
    const g = 9.8 * dt * dt;
    const was = this.contact.slice();
    const pre = new Float32Array(n);
    let e = 0;
    for (let i = 0; i < n; i++) {
      const o = i * 3;
      const vx = (p[o] - q[o]) * 0.997, vy = (p[o + 1] - q[o + 1]) * 0.997, vz = (p[o + 2] - q[o + 2]) * 0.997;
      const sp = Math.hypot(vx, vy, vz) / dt;
      e += sp * sp;
      // how hard a hit is: falling speed counts fully, sliding speed only a little
      pre[i] = Math.max(0, -vy / dt) + 0.3 * Math.hypot(vx, vz) / dt;
      q[o] = p[o]; q[o + 1] = p[o + 1]; q[o + 2] = p[o + 2];
      p[o] += vx; p[o + 1] += vy - g; p[o + 2] += vz;
    }
    this.energy = e / n;
    const c = this.cons;
    for (let it = 0; it < iters; it++) {
      for (let k = 0; k < c.length; k += 4) {
        const a = c[k] * 3, b = c[k + 1] * 3, len = c[k + 2], st = c[k + 3];
        const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
        const d = Math.hypot(dx, dy, dz) || 1e-6;
        const wa = this.w[c[k]], wb = this.w[c[k + 1]];
        const f = ((d - len) / d / (wa + wb)) * st;
        p[a] += dx * f * wa; p[a + 1] += dy * f * wa; p[a + 2] += dz * f * wa;
        p[b] -= dx * f * wb; p[b + 1] -= dy * f * wb; p[b + 2] -= dz * f * wb;
      }
      for (let i = 0; i < n; i++) {
        const o = i * 3, h = groundH(p[o], p[o + 2]) + this.r[i];
        if (p[o + 1] < h) p[o + 1] = h;
      }
    }
    for (let i = 0; i < n; i++) {
      const o = i * 3, h = groundH(p[o], p[o + 2]) + this.r[i];
      const touching = p[o + 1] <= h + 0.01;
      if (touching) {
        q[o] += (p[o] - q[o]) * this.fric; q[o + 2] += (p[o + 2] - q[o + 2]) * this.fric;
        if (!was[i] && pre[i] > this.impact[i]) this.impact[i] = pre[i];
      }
      this.contact[i] = touching ? 1 : 0;
    }
  }
}
