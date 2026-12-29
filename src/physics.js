// The physics: a position-based particle world (Verlet integration, small substeps).
//  - particles are spheres with a mass, radius, friction and bounce; each belongs to a body (an id)
//  - links keep two particles at a distance (the ragdoll's bones); they can be soft, one-sided or breakable
//  - boxes are rigid bodies made of 8 corner particles, kept rigid by shape matching every substep
//  - pins hold a particle to a point fixed in a box (rider to seat, wheels to axles); they can break
//  - statics are oriented boxes that never move (the map), optionally bouncy. One with a v (metres this substep)
//    has a moving surface: a conveyor belt, or a press on its way down. Whatever moves them is in movers
// Impacts are measured as the closing speed at each contact; onHit(i, speed, kind) reports them.

export const STEPS = 8;           // substeps per frame
const GRAV = -9.8;
const VMAX = 55;                 // m/s; nothing in the game should ever go faster (a 60 m fall reaches 34)
const CORNER = [];               // corner c of a box: signs (+1/-1) per axis, by bit
for (let c = 0; c < 8; c++) CORNER.push([c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1]);

export class World {
  constructor(max = 6000) {
    this.max = max; this.n = 0;
    this.x = new Float64Array(max); this.y = new Float64Array(max); this.z = new Float64Array(max);
    this.px = new Float64Array(max); this.py = new Float64Array(max); this.pz = new Float64Array(max);
    // velocity per substep before the constraints moved anything: impact speeds are measured from this,
    // so a joint being pulled back into place never counts as a hit
    this.vx = new Float64Array(max); this.vy = new Float64Array(max); this.vz = new Float64Array(max);
    this.w = new Float64Array(max);         // inverse mass (0 = pinned in place)
    this.r = new Float64Array(max);         // radius
    this.fr = new Float64Array(max);        // friction 0..1 (share of sliding speed lost per contact)
    this.bo = new Float64Array(max);        // bounce
    this.body = new Int32Array(max);
    this.sphere = new Uint8Array(max);      // collides with other sphere particles
    this.contact = new Uint8Array(max);     // touched something this frame
    this.links = [];                        // {a, b, rest, stiff, min, max, brk, alive}
    this.pins = [];                         // {p, box, l:[x,y,z], stiff, brk, alive}
    this.boxes = [];                        // {ids, h, body, c, R, rad, alive}
    this.statics = []; this.movers = [];
    this.spheres = [];                      // particle ids taking part in sphere-sphere collisions
    this.ignore = new Set();                // body pairs that never collide, as a * 65536 + b (a < b)
    this.onHit = null;
    this.h = 1 / 60 / STEPS;
    this.time = 0;
    this.g = GRAV;     // maps can be lighter
    this.drag = 0.97;  // share of speed kept per second of air drag
  }

  // ---------- building ----------
  add(x, y, z, o = {}) {
    const i = this.n++;
    this.x[i] = this.px[i] = x; this.y[i] = this.py[i] = y; this.z[i] = this.pz[i] = z;
    this.w[i] = o.mass === 0 ? 0 : 1 / (o.mass ?? 1);
    this.r[i] = o.r ?? 0.05; this.fr[i] = o.fr ?? 0.5; this.bo[i] = o.bounce ?? 0.1;
    this.body[i] = o.body ?? 0; this.sphere[i] = o.sphere ? 1 : 0;
    if (o.sphere) this.spheres.push(i);
    return i;
  }
  link(a, b, o = {}) {
    const rest = o.rest ?? Math.hypot(this.x[a] - this.x[b], this.y[a] - this.y[b], this.z[a] - this.z[b]);
    const L = { a, b, rest, stiff: o.stiff ?? 1, min: !!o.min, max: !!o.max, brk: o.brk ?? 0, alive: true, tag: o.tag };
    this.links.push(L);
    return L;
  }
  // a rigid box centred at c with half sizes h, rotated by R (3x3, columns = local axes); returns the box
  addBox(c, h, R, o = {}) {
    const ids = [];
    const m = (o.mass ?? 10) / 8, rr = o.r ?? 0.03;
    // corner particles sit inside by their radius, so their spheres end flush with the box's faces
    // (a box resting on the ground then isn't spawned sunk into it, which would pop it upwards)
    // o.ch sets the corner positions directly; o.bottom = { r, fr, bounce } gives the four bottom corners
    // their own radius and grip (a vehicle's wheels are its bottom corners)
    const ch = o.ch || h.map((v) => Math.max(v * 0.5, v - rr));
    for (let k = 0; k < 8; k++) {
      const s = CORNER[k], lx = s[0] * ch[0], ly = s[1] * ch[1], lz = s[2] * ch[2];
      const bt = o.bottom && !(k & 2) ? o.bottom : null;
      ids.push(this.add(c[0] + R[0] * lx + R[3] * ly + R[6] * lz, c[1] + R[1] * lx + R[4] * ly + R[7] * lz, c[2] + R[2] * lx + R[5] * ly + R[8] * lz,
        { mass: m, r: bt?.r ?? rr, fr: bt?.fr ?? o.fr ?? 0.6, bounce: bt?.bounce ?? o.bounce ?? 0.05, body: o.body }));
    }
    const B = { ids, h, ch, body: o.body ?? 0, c: [...c], R: [...R], rad: Math.hypot(...h), alive: true, fr: o.fr ?? 0.6, collide: o.collide !== false, data: o.data };
    this.boxes.push(B);
    return B;
  }
  pin(p, box, l, o = {}) {
    const P = { p, box, l, stiff: o.stiff ?? 1, brk: o.brk ?? 0, alive: true, tag: o.tag };
    this.pins.push(P);
    return P;
  }
  // a static oriented box: centre, half sizes, rotation (3x3 column major)
  addStatic(c, h, R, o = {}) {
    const S = { c, h, R, fr: o.fr ?? 0.6, bounce: o.bounce ?? 0.05, rad: Math.hypot(...h), tag: o.tag, hard: o.hard ?? 1 };
    this.statics.push(S);
    return S;
  }
  doCollide(a, b) { this.ignore.delete(a < b ? a * 65536 + b : b * 65536 + a); }
  noCollide(a, b) { this.ignore.add(a < b ? a * 65536 + b : b * 65536 + a); }
  collides(a, b) { return a !== b && (this.ignore.size === 0 || !this.ignore.has(a < b ? a * 65536 + b : b * 65536 + a)); }
  setVel(i, vx, vy, vz) { this.px[i] = this.x[i] - vx * this.h; this.py[i] = this.y[i] - vy * this.h; this.pz[i] = this.z[i] - vz * this.h; }
  vel(i, out) { out[0] = (this.x[i] - this.px[i]) / this.h; out[1] = (this.y[i] - this.py[i]) / this.h; out[2] = (this.z[i] - this.pz[i]) / this.h; return out; }
  addVel(i, vx, vy, vz) { this.px[i] -= vx * this.h; this.py[i] -= vy * this.h; this.pz[i] -= vz * this.h; }
  // a sudden push outward from a point (explosions)
  blast(cx, cy, cz, radius, dv) {
    for (let i = 0; i < this.n; i++) {
      if (!this.w[i]) continue;
      const dx = this.x[i] - cx, dy = this.y[i] - cy + 0.3, dz = this.z[i] - cz, d = Math.hypot(dx, dy, dz);
      if (d > radius || d < 1e-6) continue;
      const k = dv * (1 - d / radius) / d;
      this.addVel(i, dx * k, dy * k + dv * 0.25 * (1 - d / radius), dz * k);
    }
  }

  // ---------- box frames ----------
  frame(B) {
    const { x, y, z } = this, id = B.ids;
    let cx = 0, cy = 0, cz = 0;
    for (let k = 0; k < 8; k++) { cx += x[id[k]]; cy += y[id[k]]; cz += z[id[k]]; }
    cx /= 8; cy /= 8; cz /= 8;
    // average edge directions along each local axis
    const ax = [0, 0, 0], ay = [0, 0, 0];
    for (let k = 0; k < 8; k++) {
      const s = CORNER[k];
      ax[0] += s[0] * x[id[k]]; ax[1] += s[0] * y[id[k]]; ax[2] += s[0] * z[id[k]];
      ay[0] += s[1] * x[id[k]]; ay[1] += s[1] * y[id[k]]; ay[2] += s[1] * z[id[k]];
    }
    norm(ax);
    let d = ay[0] * ax[0] + ay[1] * ax[1] + ay[2] * ax[2];
    ay[0] -= ax[0] * d; ay[1] -= ax[1] * d; ay[2] -= ax[2] * d; norm(ay);
    const az = [ax[1] * ay[2] - ax[2] * ay[1], ax[2] * ay[0] - ax[0] * ay[2], ax[0] * ay[1] - ax[1] * ay[0]];
    const R = B.R;
    R[0] = ax[0]; R[1] = ax[1]; R[2] = ax[2]; R[3] = ay[0]; R[4] = ay[1]; R[5] = ay[2]; R[6] = az[0]; R[7] = az[1]; R[8] = az[2];
    B.c[0] = cx; B.c[1] = cy; B.c[2] = cz;
  }
  // snap the corners back onto a rigid box (shape matching)
  match(B) {
    this.frame(B);
    const { x, y, z } = this, R = B.R, c = B.c, h = B.ch;
    for (let k = 0; k < 8; k++) {
      const s = CORNER[k], lx = s[0] * h[0], ly = s[1] * h[1], lz = s[2] * h[2], i = B.ids[k];
      x[i] = c[0] + R[0] * lx + R[3] * ly + R[6] * lz;
      y[i] = c[1] + R[1] * lx + R[4] * ly + R[7] * lz;
      z[i] = c[2] + R[2] * lx + R[5] * ly + R[8] * lz;
    }
  }
  // a point given in box-local coordinates, in the world
  boxPoint(B, l, out) {
    const R = B.R, c = B.c;
    out[0] = c[0] + R[0] * l[0] + R[3] * l[1] + R[6] * l[2];
    out[1] = c[1] + R[1] * l[0] + R[4] * l[1] + R[7] * l[2];
    out[2] = c[2] + R[2] * l[0] + R[5] * l[1] + R[8] * l[2];
    return out;
  }
  // velocity of a box (average of its corners)
  boxVel(B, out) {
    out[0] = out[1] = out[2] = 0;
    for (const i of B.ids) { out[0] += this.x[i] - this.px[i]; out[1] += this.y[i] - this.py[i]; out[2] += this.z[i] - this.pz[i]; }
    out[0] /= 8 * this.h; out[1] /= 8 * this.h; out[2] /= 8 * this.h;
    return out;
  }

  // move a box-local point by (dx,dy,dz) * share, spread over the corners by trilinear weights
  // returns the generalised inverse mass of that point (for weighting)
  _weights(B, lx, ly, lz, wt) {
    const h = B.ch;
    // trilinear weights, extrapolated (not clamped) for points outside the box: still exact for a rigid box,
    // so a pin on an outrigger (feet out front, a seat above) is corrected in one go instead of oscillating
    const u = (lx / h[0] + 1) / 2, v = (ly / h[1] + 1) / 2, q = (lz / h[2] + 1) / 2;
    let W = 0;
    for (let k = 0; k < 8; k++) {
      const a = (k & 1 ? u : 1 - u) * (k & 2 ? v : 1 - v) * (k & 4 ? q : 1 - q);
      wt[k] = a; W += a * a * this.w[B.ids[k]];
    }
    return W;
  }

  // ---------- stepping ----------
  step(dt) {
    const h = dt / STEPS;
    // keep velocities consistent if the frame time changes (slow motion)
    if (Math.abs(h - this.h) > 1e-9) {
      const k = h / this.h;
      for (let i = 0; i < this.n; i++) {
        this.px[i] = this.x[i] - (this.x[i] - this.px[i]) * k;
        this.py[i] = this.y[i] - (this.y[i] - this.py[i]) * k;
        this.pz[i] = this.z[i] - (this.z[i] - this.pz[i]) * k;
      }
      this.h = h;
    }
    this.contact.fill(0, 0, this.n);
    this.nearby();
    for (let s = 0; s < STEPS; s++) this.substep(h);
    this.time += dt;
  }

  // once per step: which particles could touch each static and each box before the next step. The margin
  // covers more than anything can travel in one step, so the substeps get the same contacts, far cheaper.
  nearby() {
    const { x, y, z, r, w, n, body } = this, M = 2.5;
    for (const S of this.statics) {
      const L = S.near || (S.near = []), c = S.c, R = S.R, h = S.h; L.length = 0;
      for (let i = 0; i < n; i++) {
        if (!w[i]) continue;
        const dx = x[i] - c[0], dy = y[i] - c[1], dz = z[i] - c[2], m = M + r[i];
        if (Math.abs(dx * R[0] + dy * R[1] + dz * R[2]) > h[0] + m || Math.abs(dx * R[3] + dy * R[4] + dz * R[5]) > h[1] + m || Math.abs(dx * R[6] + dy * R[7] + dz * R[8]) > h[2] + m) continue;
        L.push(i);
      }
    }
    for (const B of this.boxes) {
      const L = B.near || (B.near = []); L.length = 0;
      if (!B.alive || !B.collide) continue;
      // both sides move here, so twice the margin
      const c = B.c;
      for (let i = 0; i < n; i++) {
        if (!w[i] || !this.collides(body[i], B.body)) continue;
        const dx = x[i] - c[0], dy = y[i] - c[1], dz = z[i] - c[2], lim = B.rad + r[i] + 2 * M;
        if (dx * dx + dy * dy + dz * dz <= lim * lim) L.push(i);
      }
    }
  }

  substep(h) {
    const { x, y, z, px, py, pz, w, n } = this;
    const g = this.g * h * h, dr = Math.pow(this.drag, h), vm = VMAX * h;
    for (let i = 0; i < n; i++) {
      if (!w[i]) { px[i] = x[i]; py[i] = y[i]; pz[i] = z[i]; continue; }
      let vx = (x[i] - px[i]) * dr, vy = (y[i] - py[i]) * dr, vz = (z[i] - pz[i]) * dr;
      const v2 = vx * vx + vy * vy + vz * vz;
      if (v2 > vm * vm) { const k = vm / Math.sqrt(v2); vx *= k; vy *= k; vz *= k; }
      px[i] = x[i]; py[i] = y[i]; pz[i] = z[i];
      x[i] += vx; y[i] += vy + g; z[i] += vz;
      this.vx[i] = vx; this.vy[i] = vy + g; this.vz[i] = vz;
    }
    for (const m of this.movers) m.tick(h);
    for (const B of this.boxes) if (B.alive) this.frame(B);
    this.solveLinks();
    this.solvePins();
    this.collideStatics(h);
    this.collideBoxes(h);
    this.collideSpheres(h);
    for (const B of this.boxes) if (B.alive) this.match(B);
  }

  solveLinks() {
    const { x, y, z, w } = this;
    for (const L of this.links) {
      if (!L.alive) continue;
      const a = L.a, b = L.b;
      const dx = x[b] - x[a], dy = y[b] - y[a], dz = z[b] - z[a];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
      if (L.min && d >= L.rest) continue;
      if (L.max && d <= L.rest) continue;
      const ws = w[a] + w[b];
      if (!ws) continue;
      const err = d - L.rest;
      if (L.brk && Math.abs(err) > L.brk) { L.alive = false; continue; }
      const k = (err / d / ws) * L.stiff;
      x[a] += dx * k * w[a]; y[a] += dy * k * w[a]; z[a] += dz * k * w[a];
      x[b] -= dx * k * w[b]; y[b] -= dy * k * w[b]; z[b] -= dz * k * w[b];
    }
  }

  // Pins treat the box as a rigid body: the correction is shared between the particle and the box by
  // their true generalized inverse masses (mass plus rotational inertia about the box centre), and the box
  // corners are moved and turned together. Pushing corners one by one with trilinear weights fed energy in
  // for pins outside the box (a rider on a vehicle) and slowly rolled vehicles over.
  _rigid(B) {
    if (B._rig) return B._rig;
    let M = 0;
    for (const j of B.ids) M += this.w[j] ? 1 / this.w[j] : 0;
    const ch = B.ch, m = M / 8;
    // inverse inertia about the local axes (eight point masses at the corners)
    const I = [m * 8 * (ch[1] * ch[1] + ch[2] * ch[2]), m * 8 * (ch[0] * ch[0] + ch[2] * ch[2]), m * 8 * (ch[0] * ch[0] + ch[1] * ch[1])];
    return (B._rig = { iM: M ? 1 / M : 0, iI: I.map((v) => (v > 1e-9 && M ? 1 / v : 0)) });
  }
  solvePins() {
    const { x, y, z, w } = this, t = [0, 0, 0];
    for (const P of this.pins) {
      if (!P.alive || !P.box.alive) continue;
      const B = P.box, i = P.p, R = B.R, c = B.c;
      this.boxPoint(B, P.l, t);
      const dx = x[i] - t[0], dy = y[i] - t[1], dz = z[i] - t[2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d < 1e-7) continue;
      if (P.brk && d > P.brk) { P.alive = false; continue; }
      const nx = dx / d, ny = dy / d, nz = dz / d;
      const { iM, iI } = this._rigid(B);
      // r x n, in box-local axes
      const rx = t[0] - c[0], ry = t[1] - c[1], rz = t[2] - c[2];
      const cx = ry * nz - rz * ny, cy = rz * nx - rx * nz, cz = rx * ny - ry * nx;
      const l0 = cx * R[0] + cy * R[1] + cz * R[2], l1 = cx * R[3] + cy * R[4] + cz * R[5], l2 = cx * R[6] + cy * R[7] + cz * R[8];
      // boxW < 1 makes the box answer the pin as if heavier, so the particle does more of the moving
      const bw = P.boxW ?? 1;
      const Wb = (iM + l0 * l0 * iI[0] + l1 * l1 * iI[1] + l2 * l2 * iI[2]) * bw, W = w[i] + Wb;
      if (!W) continue;
      const lam = P.stiff * d / W;
      const mv = lam * w[i];
      x[i] -= nx * mv; y[i] -= ny * mv; z[i] -= nz * mv;
      // a big correction moves the particle without flinging it: past 2.5 cm per substep (12 m/s at 60 fps)
      // the rest is shifted into its previous position too, so it isn't read as speed
      if (mv > 0.025) { const ex = mv - 0.025; this.px[i] -= nx * ex; this.py[i] -= ny * ex; this.pz[i] -= nz * ex; }
      // the box: move by n * lam / M and turn by I^-1 (r x n) lam
      const lb = lam * bw;
      const tx = nx * lb * iM, ty = ny * lb * iM, tz = nz * lb * iM;
      const a0 = l0 * iI[0] * lb, a1 = l1 * iI[1] * lb, a2 = l2 * iI[2] * lb;
      const ox = R[0] * a0 + R[3] * a1 + R[6] * a2, oy = R[1] * a0 + R[4] * a1 + R[7] * a2, oz = R[2] * a0 + R[5] * a1 + R[8] * a2;
      for (const j of B.ids) {
        if (!w[j]) continue;
        const qx = x[j] - c[0], qy = y[j] - c[1], qz = z[j] - c[2];
        x[j] += tx + oy * qz - oz * qy; y[j] += ty + oz * qx - ox * qz; z[j] += tz + ox * qy - oy * qx;
      }
      c[0] += tx; c[1] += ty; c[2] += tz;
    }
  }

  // closest point on an oriented box to p, in local coords; returns penetration info in out
  // out = [nx, ny, nz, depth]; returns false if no contact
  _obb(cx, cy, cz, hx, hy, hz, R, x, y, z, r, out) {
    const dx = x - cx, dy = y - cy, dz = z - cz;
    const lx = dx * R[0] + dy * R[1] + dz * R[2], ly = dx * R[3] + dy * R[4] + dz * R[5], lz = dx * R[6] + dy * R[7] + dz * R[8];
    if (lx > hx + r || lx < -hx - r || ly > hy + r || ly < -hy - r || lz > hz + r || lz < -hz - r) return false;
    const qx = lx < -hx ? -hx : lx > hx ? hx : lx, qy = ly < -hy ? -hy : ly > hy ? hy : ly, qz = lz < -hz ? -hz : lz > hz ? hz : lz;
    let nx = lx - qx, ny = ly - qy, nz = lz - qz, d2 = nx * nx + ny * ny + nz * nz, depth;
    if (d2 > 1e-12) {
      if (d2 > r * r) return false;
      const d = Math.sqrt(d2); nx /= d; ny /= d; nz /= d; depth = r - d;
    } else {
      // centre inside the box: push out through the nearest face
      const ex = hx - Math.abs(lx), ey = hy - Math.abs(ly), ez = hz - Math.abs(lz);
      if (ex < ey && ex < ez) { nx = Math.sign(lx) || 1; ny = nz = 0; depth = ex + r; }
      else if (ey < ez) { ny = Math.sign(ly) || 1; nx = nz = 0; depth = ey + r; }
      else { nz = Math.sign(lz) || 1; nx = ny = 0; depth = ez + r; }
    }
    out[0] = R[0] * nx + R[3] * ny + R[6] * nz; out[1] = R[1] * nx + R[4] * ny + R[7] * nz; out[2] = R[2] * nx + R[5] * ny + R[8] * nz; out[3] = depth;
    out[4] = qx; out[5] = qy; out[6] = qz;
    return true;
  }

  // push a particle out along n by depth, with bounce and friction on its velocity
  _contact(i, nx, ny, nz, depth, h, fr, bounce, kind, other) {
    const { x, y, z, px, py, pz } = this;
    let vx = x[i] - px[i], vy = y[i] - py[i], vz = z[i] - pz[i];
    x[i] += nx * depth; y[i] += ny * depth; z[i] += nz * depth;
    const vn = vx * nx + vy * ny + vz * nz;
    const v0 = this.vx[i] * nx + this.vy[i] * ny + this.vz[i] * nz;
    if (v0 < 0) {
      const sp = -v0 / h;
      if (sp > 2 && this.onHit) this.onHit(i, sp, kind, other);
      // spent: a particle reports one impact per substep at most
      this.vx[i] = this.vy[i] = this.vz[i] = 0;
    }
    // Coulomb friction: the sliding speed drops by at most fr times how hard the contact pushed back
    let push = depth;
    if (vn < 0) {
      const b = -vn / h > 1.5 ? bounce : 0;
      vx -= nx * vn * (1 + b); vy -= ny * vn * (1 + b); vz -= nz * vn * (1 + b);
      push = Math.max(depth, -vn);
    }
    const tn = vx * nx + vy * ny + vz * nz;
    const tx = vx - nx * tn, ty = vy - ny * tn, tz = vz - nz * tn, ts = Math.hypot(tx, ty, tz);
    if (ts > 1e-9) {
      const k = Math.max(0, 1 - fr * push / ts);
      vx = tx * k + nx * tn; vy = ty * k + ny * tn; vz = tz * k + nz * tn;
    }
    px[i] = x[i] - vx; py[i] = y[i] - vy; pz[i] = z[i] - vz;
    this.contact[i] = 1;
  }

  collideStatics(h) {
    const { x, y, z, r, w, n } = this, out = new Float64Array(7);
    for (const S of this.statics) {
      const c = S.c, rad = S.rad;
      for (const i of S.near) {
        if (!w[i]) continue;
        const dx = x[i] - c[0], dy = y[i] - c[1], dz = z[i] - c[2], lim = rad + r[i];
        if (dx * dx + dy * dy + dz * dz > lim * lim) continue;
        if (!this._obb(c[0], c[1], c[2], S.h[0], S.h[1], S.h[2], S.R, x[i], y[i], z[i], r[i], out)) continue;
        const v = S.v;
        // a moving surface: the same contact, seen from the surface
        if (v) { this.px[i] += v[0]; this.py[i] += v[1]; this.pz[i] += v[2]; this.vx[i] -= v[0]; this.vy[i] -= v[1]; this.vz[i] -= v[2]; if (out[1] < -0.5) S.touch = true; }
        this._contact(i, out[0], out[1], out[2], out[3], h, S.grip ?? Math.max(S.fr, this.fr[i]) * Math.min(S.fr, this.fr[i]) * 2 / (S.fr + this.fr[i] || 1), Math.max(S.bounce, this.bo[i]), 'static', S);
        if (v) { this.px[i] -= v[0]; this.py[i] -= v[1]; this.pz[i] -= v[2]; this.vx[i] += v[0]; this.vy[i] += v[1]; this.vz[i] += v[2]; }
      }
    }
  }

  // every particle against every other body's rigid boxes
  collideBoxes(h) {
    const { x, y, z, px, py, pz, r, w, n, body } = this, out = new Float64Array(7), wt = new Float64Array(8);
    for (const B of this.boxes) {
      if (!B.alive || !B.collide) continue;
      const c = B.c, hh = B.h, R = B.R;
      for (const i of B.near) {
        const dx = x[i] - c[0], dy = y[i] - c[1], dz = z[i] - c[2], lim = B.rad + r[i];
        if (dx * dx + dy * dy + dz * dz > lim * lim) continue;
        if (!this._obb(c[0], c[1], c[2], hh[0], hh[1], hh[2], R, x[i], y[i], z[i], r[i], out)) continue;
        const nx = out[0], ny = out[1], nz = out[2], depth = out[3];
        const Wb = this._weights(B, out[4], out[5], out[6], wt), W = w[i] + Wb;
        // closing speed: the particle's velocity against the box's at that point
        let bvx = 0, bvy = 0, bvz = 0, ux = 0, uy = 0, uz = 0;
        for (let k = 0; k < 8; k++) { const j = B.ids[k]; bvx += wt[k] * (x[j] - px[j]); bvy += wt[k] * (y[j] - py[j]); bvz += wt[k] * (z[j] - pz[j]); ux += wt[k] * this.vx[j]; uy += wt[k] * this.vy[j]; uz += wt[k] * this.vz[j]; }
        const vn = (x[i] - px[i] - bvx) * nx + (y[i] - py[i] - bvy) * ny + (z[i] - pz[i] - bvz) * nz;
        const v0 = (this.vx[i] - ux) * nx + (this.vy[i] - uy) * ny + (this.vz[i] - uz) * nz;
        if (v0 < 0 && -v0 / h > 2 && this.onHit) { this.onHit(i, -v0 / h, 'box', B); this.vx[i] = ux; this.vy[i] = uy; this.vz[i] = uz; }
        const a = depth * w[i] / W, b = depth / W;
        x[i] += nx * a; y[i] += ny * a; z[i] += nz * a;
        for (let k = 0; k < 8; k++) { const j = B.ids[k], f = b * wt[k] * w[j]; x[j] -= nx * f; y[j] -= ny * f; z[j] -= nz * f; }
        // the push may stop the approach (plus about 1 m/s to part them); any more is an old overlap being
        // undone, so it is shifted into the previous positions too and never becomes speed
        const over = (depth - Math.max(0, -vn) - 0.002) / depth;
        if (over > 0) {
          px[i] += nx * a * over; py[i] += ny * a * over; pz[i] += nz * a * over;
          for (let k = 0; k < 8; k++) { const j = B.ids[k], f = b * wt[k] * w[j] * over; px[j] -= nx * f; py[j] -= ny * f; pz[j] -= nz * f; }
        }
        // a little friction between them
        {
          const tvx = (x[i] - px[i] - bvx) - nx * vn, tvy = (y[i] - py[i] - bvy) - ny * vn, tvz = (z[i] - pz[i] - bvz) - nz * vn;
          const ts = Math.hypot(tvx, tvy, tvz), mu = Math.min(this.fr[i], B.fr ?? 0.5);
          if (ts > 1e-9) {
            const f = Math.min(1, mu * Math.max(depth, -vn) / ts) * w[i] / W;
            px[i] += tvx * f; py[i] += tvy * f; pz[i] += tvz * f;
          }
        }
        this.contact[i] = 1;
      }
    }
  }

  collideSpheres(h) {
    const { x, y, z, px, py, pz, r, w, body } = this, S = this.spheres;
    for (let ii = 0; ii < S.length; ii++) {
      const a = S[ii];
      for (let jj = ii + 1; jj < S.length; jj++) {
        const b = S[jj];
        if (!this.collides(body[a], body[b])) continue;
        const dx = x[b] - x[a], dy = y[b] - y[a], dz = z[b] - z[a], rr = r[a] + r[b];
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > rr * rr || d2 < 1e-12) continue;
        const ws = w[a] + w[b];
        if (!ws) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, nz = dz / d, pen = rr - d;
        const vn = (this.vx[b] - this.vx[a]) * nx + (this.vy[b] - this.vy[a]) * ny + (this.vz[b] - this.vz[a]) * nz;
        if (vn < 0 && this.onHit) {
          const sp = -vn / h;
          if (sp > 2) {
            this.onHit(a, sp, 'sphere', b); this.onHit(b, sp, 'sphere', a);
            // both now move together along the normal, so the same impact isn't counted again
            const m = (this.vx[a] * nx + this.vy[a] * ny + this.vz[a] * nz) * (1 - w[a] / ws) + (this.vx[b] * nx + this.vy[b] * ny + this.vz[b] * nz) * (w[a] / ws);
            for (const q of [a, b]) { const vq = this.vx[q] * nx + this.vy[q] * ny + this.vz[q] * nz; this.vx[q] += nx * (m - vq); this.vy[q] += ny * (m - vq); this.vz[q] += nz * (m - vq); }
          }
        }
        const ka = pen * w[a] / ws, kb = pen * w[b] / ws;
        x[a] -= nx * ka; y[a] -= ny * ka; z[a] -= nz * ka;
        x[b] += nx * kb; y[b] += ny * kb; z[b] += nz * kb;
        this.contact[a] = this.contact[b] = 1;
      }
    }
  }

  // total kinetic energy-ish: mean speed of moving particles (to tell when everything has settled)
  motion(ids) {
    let s = 0, c = 0;
    for (const i of ids ?? range(this.n)) { if (!this.w[i]) continue; s += Math.hypot(this.x[i] - this.px[i], this.y[i] - this.py[i], this.z[i] - this.pz[i]) / this.h; c++; }
    return c ? s / c : 0;
  }
}

function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; }
function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function* range(n) { for (let i = 0; i < n; i++) yield i; }

// rotation matrix (column major 3x3) from Euler angles in degrees, applied X then Y then Z
export function rot(rx = 0, ry = 0, rz = 0) {
  const a = rx * Math.PI / 180, b = ry * Math.PI / 180, c = rz * Math.PI / 180;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  // R = Rz * Ry * Rx
  return [
    cc * cb, sc * cb, -sb,
    cc * sb * sa - sc * ca, sc * sb * sa + cc * ca, cb * sa,
    cc * sb * ca + sc * sa, sc * sb * ca - cc * sa, cb * ca,
  ];
}
export const IDENT = [1, 0, 0, 0, 1, 0, 0, 0, 1];
