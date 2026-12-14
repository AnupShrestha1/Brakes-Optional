// Ghost of your best run on each stretch: a see-through rider who replays your fastest time.
// Recorded at 10 samples a second while a stretch's timer runs; kept in this browser's localStorage
// (not the synced save: ghosts are big, and only a nice-to-have).

import * as THREE from '../vendor/three.module.min.js';
import { bikeMatrix } from './bikeModel.js';

const RATE = 10;          // samples per second
const KEY = 'bo-ghost-v1';

// samples are [x, y, z, psi, pitch, lean]; stored as int16 offsets from the first sample
const SCALE = [20, 20, 20, 1000, 1000, 1000];
function encode(samples) {
  const o = samples[0].slice(0, 3);
  const a = new Int16Array(samples.length * 6);
  samples.forEach((p, i) => {
    for (let k = 0; k < 6; k++) {
      const v = k < 3 ? p[k] - o[k] : p[k];
      a[i * 6 + k] = Math.max(-32767, Math.min(32767, Math.round(v * SCALE[k])));
    }
  });
  let bin = '';
  const u8 = new Uint8Array(a.buffer);
  for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
  return { o, d: btoa(bin) };
}
function decode({ o, d }) {
  const bin = atob(d), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const a = new Int16Array(u8.buffer), n = a.length / 6, out = new Float32Array(a.length);
  for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) out[i * 6 + k] = a[i * 6 + k] / SCALE[k] + (k < 3 ? o[k] : 0);
  return out;
}

function loadAll() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } }
function storeAll(all) { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage full or blocked */ } }

export class Ghosts {
  constructor(scene) {
    this.all = loadAll();
    this.rec = [];
    this.recT = 0;
    this.play = null;   // decoded samples for the stretch being ridden
    this.mesh = buildMesh();
    this.mat = this.mesh.children[0].material;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this._m = new THREE.Matrix4();
    this._b = { pos: new THREE.Vector3(), psi: 0, pitch: 0, lean: 0 };
    this.enabled = true;
  }
  static key(routeId, layout, stretch) { return `${routeId}|${layout}|${stretch}`; }

  // a stretch starts (its timer begins): clear the recording and load the ghost to race
  // pace(): when you have no ghost here yet, a gold 'pace' run to race instead (samples, or null)
  begin(key, pace) {
    this.rec = []; this.recT = 0; this.key = key;
    const g = this.all[key];
    try { this.play = g ? decode(g) : null; } catch { this.play = null; delete this.all[key]; } // a damaged ghost is dropped
    this.pace = false;
    if (!this.play && pace) {
      const p = pace();
      if (p && p.length > 4) { this.play = new Float32Array(p.flat()); this.pace = true; }
    }
    this.mat.color.set(this.pace ? '#FFD45A' : '#9ED6FF');
    this.mesh.visible = false;
  }
  stop() { this.play = null; this.rec = []; this.key = null; this.mesh.visible = false; }

  // t = time since the stretch timer started; call every physics step
  record(t, bike) {
    if (!this.key || t < this.recT) return;
    this.recT += 1 / RATE;
    this.rec.push([bike.pos.x, bike.pos.y, bike.pos.z, bike.psi, bike.pitch, bike.lean]);
  }

  // the stretch was finished in `time`; keep this run if it beat the stored one
  finish(time, best) {
    if (this.key && this.rec.length > 4 && best) {
      this.all[this.key] = encode(this.rec);
      storeAll(this.all);
    }
    this.rec = [];
  }

  // the time the ghost reached trail distance s (s = -z), or null when there is no ghost or it never got there
  timeAt(s) {
    const p = this.play;
    if (!this.enabled || !p) return null;
    const n = p.length / 6;
    if (-p[2] > s || -p[(n - 1) * 6 + 2] < s) return null;
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (-p[m * 6 + 2] < s) lo = m; else hi = m; }
    const a = -p[lo * 6 + 2], b = -p[hi * 6 + 2];
    return (lo + (b > a ? (s - a) / (b - a) : 0)) / RATE;
  }

  // place the ghost at time t of its run (hidden before the timer starts and once it has finished)
  update(t) {
    const p = this.play;
    if (!this.enabled || !p || t === null) { this.mesh.visible = false; return; }
    const n = p.length / 6, f = t * RATE, i = Math.floor(f);
    if (i >= n - 1) { this.mesh.visible = false; return; }
    const a = i * 6, b = a + 6, u = f - i, B = this._b;
    B.pos.set(p[a] + (p[b] - p[a]) * u, p[a + 1] + (p[b + 1] - p[a + 1]) * u, p[a + 2] + (p[b + 2] - p[a + 2]) * u);
    let dpsi = p[b + 3] - p[a + 3]; dpsi = Math.atan2(Math.sin(dpsi), Math.cos(dpsi));
    B.psi = p[a + 3] + dpsi * u; B.pitch = p[a + 4] + (p[b + 4] - p[a + 4]) * u; B.lean = p[a + 5] + (p[b + 5] - p[a + 5]) * u;
    bikeMatrix(B, this._m);
    this.mesh.matrix.copy(this._m);
    this.mesh.visible = true;
  }
}

// a pale, see-through bike and rider made of a few simple shapes
function buildMesh() {
  const g = new THREE.Group();
  g.matrixAutoUpdate = false;
  const mat = new THREE.MeshBasicMaterial({ color: '#9ED6FF', transparent: true, opacity: 0.5, depthWrite: false });
  const add = (geo, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
  const wheel = new THREE.TorusGeometry(0.32, 0.05, 5, 12);
  add(wheel, 0, 0.34, -0.55, 0, Math.PI / 2, 0);
  add(wheel, 0, 0.34, 0.56, 0, Math.PI / 2, 0);
  add(new THREE.BoxGeometry(0.08, 0.08, 0.9), 0, 0.62, 0, -0.35, 0, 0);       // frame
  add(new THREE.BoxGeometry(0.66, 0.06, 0.06), 0, 1.0, 0.36);                  // bars
  add(new THREE.CapsuleGeometry(0.2, 0.5, 3, 6), 0, 1.28, -0.02, 0.55, 0, 0);  // body
  add(new THREE.SphereGeometry(0.15, 8, 6), 0, 1.68, 0.2);                     // head
  add(new THREE.CapsuleGeometry(0.07, 0.55, 2, 5), 0.14, 0.7, -0.1, -0.3, 0, 0); // legs
  add(new THREE.CapsuleGeometry(0.07, 0.55, 2, 5), -0.14, 0.7, -0.1, -0.3, 0, 0);
  for (const m of g.children) m.renderOrder = 2;
  return g;
}
