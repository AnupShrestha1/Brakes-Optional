// Little particle bursts: water spray through streams, mud flicked off the back wheel.
// One pooled THREE.Points cloud; each particle flies under gravity until its life runs out.

import * as THREE from '../vendor/three.module.min.js';

const MAX = 600;

export class Spray {
  constructor(scene) {
    this.pos = new Float32Array(MAX * 3);
    this.col = new Float32Array(MAX * 3);
    this.vel = new Float32Array(MAX * 3);
    this.life = new Float32Array(MAX);
    this.next = 0;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo = g;
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.13, vertexColors: true, sizeAttenuation: true }));
    this.points.frustumCulled = false;
    this.points.visible = false;
    this.alive = 0;
    scene.add(this.points);
    this._c = new THREE.Color();
  }

  // n particles from (x, y, z), moving with (vx, vy, vz) plus a random spread, in colour `hex`
  burst(x, y, z, vx, vy, vz, n, hex, spread = 2, life = 0.7) {
    const c = this._c.set(hex);
    for (let k = 0; k < n; k++) {
      const i = this.next; this.next = (this.next + 1) % MAX;
      const o = i * 3;
      this.pos[o] = x + (Math.random() - 0.5) * 0.4; this.pos[o + 1] = y; this.pos[o + 2] = z + (Math.random() - 0.5) * 0.4;
      this.vel[o] = vx + (Math.random() - 0.5) * spread; this.vel[o + 1] = vy + Math.random() * spread; this.vel[o + 2] = vz + (Math.random() - 0.5) * spread;
      const shade = 0.85 + Math.random() * 0.3;
      this.col[o] = c.r * shade; this.col[o + 1] = c.g * shade; this.col[o + 2] = c.b * shade;
      this.life[i] = life * (0.6 + Math.random() * 0.6);
    }
    this.alive = Math.max(this.alive, 1);
    this.points.visible = true;
  }

  update(dt) {
    if (!this.points.visible) return;
    let any = false;
    for (let i = 0; i < MAX; i++) {
      if (this.life[i] <= 0) continue;
      const o = i * 3;
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.pos[o + 1] = -1e5; continue; } // parked far out of sight
      any = true;
      this.vel[o + 1] -= 14 * dt;
      this.pos[o] += this.vel[o] * dt; this.pos[o + 1] += this.vel[o + 1] * dt; this.pos[o + 2] += this.vel[o + 2] * dt;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
    if (!any) this.points.visible = false;
  }

  clear() { this.life.fill(0); this.points.visible = false; }
}

// weather in a box that follows the camera: slow drifting snow or fast fine rain (drops wrap round as you ride through)
const FLAKES = 1400, BOX = 60, HIGH = 30;
export class Weather {
  constructor(scene) {
    this.pos = new Float32Array(FLAKES * 3);
    for (let i = 0; i < FLAKES; i++) {
      this.pos[i * 3] = (Math.random() - 0.5) * BOX;
      this.pos[i * 3 + 1] = Math.random() * HIGH - 8;
      this.pos[i * 3 + 2] = (Math.random() - 0.5) * BOX;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.col = new Float32Array(FLAKES * 3).fill(1);
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.geo = g;
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ color: '#FFFFFF', vertexColors: true, size: 0.16, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false }));
    this.points.frustumCulled = false;
    this.points.visible = false;
    this.t = 0;
    scene.add(this.points);
  }
  set on(v) { this.points.visible = v; }
  get on() { return this.points.visible; }
  // 'snow' (slow, drifting flakes) or 'rain' (fast, fine drops)
  set mode(m) {
    this.rain = m === 'rain';
    this.points.material.size = this.rain ? 0.11 : m === 'ash' ? 0.12 : 0.16;
    this.ash = m === 'ash';
    // in the ash, one speck in twelve is a glowing ember that floats up instead
    const base = new THREE.Color(this.rain ? '#D6E8F2' : this.ash ? '#A89E98' : '#FFFFFF'), ember = new THREE.Color('#FFB24A');
    for (let i = 0; i < FLAKES; i++) (this.ash && i % 12 === 0 ? ember : base).toArray(this.col, i * 3);
    this.geo.attributes.color.needsUpdate = true;
    this.points.material.opacity = this.rain ? 0.75 : 0.9;
  }
  // flakes live in camera-relative space; the cloud moves with the camera
  update(dt, cam) {
    if (!this.points.visible) return;
    this.t += dt;
    const drift = this.rain ? 0.6 : Math.sin(this.t * 0.4) * 0.8;
    for (let i = 0; i < FLAKES; i++) {
      const o = i * 3;
      this.pos[o] += (drift + (this.rain ? 0 : Math.sin(i * 1.7 + this.t) * 0.3)) * dt;
      if (this.ash && i % 12 === 0) { this.pos[o + 1] += (1.2 + (i % 5) * 0.2) * dt; if (this.pos[o + 1] > HIGH - 8) this.pos[o + 1] -= HIGH; continue; }
      this.pos[o + 1] -= (this.rain ? 13 + (i % 5) : 1.4 + (i % 7) * 0.12) * dt;
      if (this.pos[o + 1] < -8) this.pos[o + 1] += HIGH;
    }
    this.points.position.set(cam.x - (cam.x % BOX), cam.y, cam.z - (cam.z % BOX));
    // keep the flakes centred on the camera by wrapping each one into the box around it
    const cx = cam.x - this.points.position.x, cz = cam.z - this.points.position.z;
    for (let i = 0; i < FLAKES; i++) {
      const o = i * 3;
      if (this.pos[o] < cx - BOX / 2) this.pos[o] += BOX; else if (this.pos[o] > cx + BOX / 2) this.pos[o] -= BOX;
      if (this.pos[o + 2] < cz - BOX / 2) this.pos[o + 2] += BOX; else if (this.pos[o + 2] > cz + BOX / 2) this.pos[o + 2] -= BOX;
    }
    this.geo.attributes.position.needsUpdate = true;
  }
}

// tyre tracks: a ribbon of short dark strips behind the back wheel on soft ground (snow, mud, powder).
// A fixed ring of strips; the oldest are reused as you ride on.
const TRACKS = 700;
export class Tracks {
  constructor(scene) {
    const geo = new THREE.PlaneGeometry(0.13, 0.5);
    geo.rotateX(-Math.PI / 2);
    this.mat = new THREE.MeshLambertMaterial({ color: '#000000', transparent: true, opacity: 0.28, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.mesh = new THREE.InstancedMesh(geo, this.mat, TRACKS);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.next = 0; this.last = null;
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.p = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1);
    this.clear();
    scene.add(this.mesh);
  }
  setColor(hex, opacity) { this.mat.color.set(hex); this.mat.opacity = opacity; }
  clear() {
    this.m4.makeScale(0, 0, 0);
    for (let i = 0; i < TRACKS; i++) this.mesh.setMatrixAt(i, this.m4);
    this.mesh.instanceMatrix.needsUpdate = true;
    this.last = null;
  }
  // x, y, z = where the back wheel touches; psi = heading; on = leaving a mark right now
  add(x, y, z, psi, on) {
    if (!on) { this.last = null; return; }
    if (this.last && Math.hypot(x - this.last.x, z - this.last.z) < 0.45) return;
    this.last = { x, z };
    this.q.setFromEuler(this.e.set(0, -psi, 0));
    this.m4.compose(this.p.set(x, y + 0.03, z), this.q, this.one);
    this.mesh.setMatrixAt(this.next, this.m4);
    this.next = (this.next + 1) % TRACKS;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// birds circling high over the trail ahead of you: a handful of flapping low-poly Vs that follow along
export class Birds {
  constructor(scene) {
    // one bird: two wing triangles meeting at the body, tips up a little
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0, 0.35, -1.1, 0.25, -0.1, 0, 0, -0.35,
      0, 0, 0.35, 0, 0, -0.35, 1.1, 0.25, -0.1,
    ], 3));
    g.computeVertexNormals();
    this.mat = new THREE.MeshLambertMaterial({ color: '#2B1A12', side: THREE.DoubleSide, flatShading: true });
    this.n = 9;
    this.mesh = new THREE.InstancedMesh(g, this.mat, this.n);
    this.mesh.frustumCulled = false;
    this.birds = Array.from({ length: this.n }, (_, i) => ({ r: 9 + (i % 4) * 5, h: 10 + (i % 3) * 4, w: (0.25 + (i % 5) * 0.05) * (i % 2 ? 1 : -1), a: i * 1.7, f: 6 + (i % 3) * 2, sz: 1.9 + (i % 3) * 0.4 }));
    this.t = 0; this.count = 0;
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3();
    this.anchor = new THREE.Vector3();
    scene.add(this.mesh);
  }
  // spec = { color, count } from the theme, or null for no birds
  set(spec) {
    this.count = spec ? spec.count : 0;
    if (spec) this.mat.color.set(spec.color);
    this.mesh.count = this.count;
  }
  // centre the flock on a point a little way ahead of the rider
  update(dt, x, y, z) {
    if (!this.count) return;
    this.t += dt;
    this.anchor.x += (x - this.anchor.x) * Math.min(1, dt * 0.6);
    this.anchor.y += (y - this.anchor.y) * Math.min(1, dt * 0.6);
    this.anchor.z += (z - this.anchor.z) * Math.min(1, dt * 0.6);
    if (Math.abs(this.anchor.z - z) > 200) this.anchor.set(x, y, z); // after a respawn
    for (let i = 0; i < this.count; i++) {
      const b = this.birds[i], ang = b.a + this.t * b.w;
      this.p.set(this.anchor.x + Math.cos(ang) * b.r, this.anchor.y + b.h + Math.sin(this.t * 0.5 + i) * 1.5, this.anchor.z + Math.sin(ang) * b.r);
      const heading = ang + (b.w > 0 ? Math.PI / 2 : -Math.PI / 2);
      this.q.setFromEuler(this.e.set(0, -heading, Math.sin(ang) * 0.15));
      const flap = 0.55 + 0.45 * Math.sin(this.t * b.f + i * 2);
      this.m4.compose(this.p, this.q, this.s.set(b.sz, b.sz * (0.4 + flap), b.sz));
      this.mesh.setMatrixAt(i, this.m4);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
