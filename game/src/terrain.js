// Terrain: one analytic height function shared by physics and the low-poly mesh.
// The trail runs downhill along -z; its centre line is x = pathX(s) with s = -z.

import * as THREE from '../../vendor/three.module.min.js';
import { ROUTE } from './route.js';

export const W = ROUTE.trailHalf;
export const BERM_IN = 1.2;   // the berm starts curving up this far inside the trail edge, m
const BERM_K = 0.11;          // berm steepness: rise = K·e² (about 1.3 m up at 2.2 m past the edge)
const L = ROUTE.length;
const DS = 0.25, S0 = -80, S1 = L + 180;
const N = Math.ceil((S1 - S0) / DS) + 2;
const TY = new Float32Array(N); // trail height (grade + drops)
const TO = new Float32Array(N); // on-trail features (kickers, rollers)

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ---------- noise ----------
function hash(i, j) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- path ----------
// The centre line comes from ROUTE.turns: the heading is eased from turn to turn, then integrated.
const PX = new Float32Array(N), PS = new Float32Array(N);
function headingDeg(s) {
  let h = 0;
  for (const t of ROUTE.turns) {
    if (s <= t.s) break;
    h += (t.to - h) * smooth((s - t.s) / t.len);
  }
  return h;
}
(function buildPath() {
  let x = 0;
  for (let i = 0; i < N; i++) {
    const s = S0 + i * DS, sl = Math.tan((headingDeg(s) * Math.PI) / 180);
    PX[i] = x; PS[i] = sl;
    x += sl * DS;
  }
})();
export function pathX(s) { return sample(PX, s); }
export function pathSlope(s) { return sample(PS, s); }
// signed curvature of the centre line, 1/m (+ = bending toward +x)
export function pathKappa(s) {
  const sl = pathSlope(s), d2 = (pathSlope(s + 1) - pathSlope(s - 1)) / 2;
  return d2 / Math.pow(1 + sl * sl, 1.5);
}
export function pathHeading(s) { return Math.atan(pathSlope(s)); }

function grade(s) {
  if (s < 0) return 0;
  // a proper mountain descent: about 17° on average, steeper and gentler in waves
  let g = 0.3 + 0.06 * Math.sin(s / 115) + 0.04 * Math.sin(s / 37 + 1);
  g *= smooth(s / 35);
  for (const f of ROUTE.features) {
    if (f.type !== 'climb') continue;
    const t = Math.min(smooth((s - f.s) / 8), smooth((f.s + f.len - s) / 8));
    g += (f.grade - g) * t;
  }
  const cps = ROUTE.checkpoints;
  for (let i = 1; i < cps.length - 1; i++) {
    const t = smooth(1 - Math.abs(s - cps[i]) / 14);
    g += (0.13 - g) * t;
  }
  if (s > L - 10) g += (0.02 - g) * smooth((s - L + 10) / 30);
  return g;
}

function trailOffset(s) {
  let o = 0;
  for (const f of ROUTE.features) {
    if (f.type === 'kicker') {
      if (s >= f.s - f.len && s <= f.s) { const t = (s - (f.s - f.len)) / f.len; o += f.h * t * t; }
      else if (s > f.s && s < f.s + 0.5) o += f.h * (1 - (s - f.s) / 0.5);
    } else if (f.type === 'rollers') {
      if (s >= f.s && s <= f.s + f.len) { const k = Math.sin(Math.PI * f.n * (s - f.s) / f.len); o += f.h * k * k; }
    }
  }
  return o;
}

(function buildProfile() {
  let y = 0;
  for (let i = 0; i < N; i++) {
    const s = S0 + i * DS;
    TY[i] = y;
    TO[i] = trailOffset(s);
    y -= grade(s) * DS;
    for (const f of ROUTE.features) if (f.type === 'drop' && s >= f.s && s < f.s + 0.5) y -= f.h * DS / 0.5;
  }
})();

function sample(tab, s) {
  let f = (s - S0) / DS;
  if (f < 0) f = 0; else if (f > N - 2) f = N - 2;
  const i = f | 0, t = f - i;
  return tab[i] + (tab[i + 1] - tab[i]) * t;
}
export function trailY(s) { return sample(TY, s) + sample(TO, s); }

// ---------- height field ----------
export function lateral(x, z) {
  const s = -z, sl = pathSlope(s);
  return (x - pathX(s)) / Math.sqrt(1 + sl * sl);
}

export function groundH(x, z) {
  const s = -z;
  const sl = pathSlope(s);
  const d = (x - pathX(s)) / Math.sqrt(1 + sl * sl);
  const ad = Math.abs(d);
  let y = sample(TY, s);
  const m = ad < W + 0.6 ? 1 : ad < W + 3 ? 1 - smooth((ad - W - 0.6) / 2.4) : 0;
  if (m > 0) {
    y += sample(TO, s) * m;
    // corners are banked: the outside rises like a real berm, more for tighter turns
    const bank = clamp(pathKappa(s) * 7, -0.42, 0.42);
    y += (-d * bank - 0.004 * d * d) * m;
  }
  // berms: the trail edge curves up into the mountainside, so a slight understeer
  // rides up the bank and gets turned back onto the trail (see bike.js)
  if (ad > W - BERM_IN) { const e = ad - (W - BERM_IN); y += BERM_K * e * e; }
  if (ad > W) {
    const e = ad - W;
    y += 0.014 * e * e;
    // the berm itself stays smooth; lumpy mountainside starts above it
    const rough = Math.max(0, Math.min(1, (e - 4.5) / 6));
    y += (vnoise(x * 0.09, z * 0.09) - 0.5) * 3.0 * rough;
    y += (vnoise(x * 0.31 + 7, z * 0.31) - 0.5) * 0.6 * rough;
    if (ad > 42) { const k = ad - 42; y += k * k * 0.09; }
  }
  return y;
}

export function groundN(x, z, out, e = 0.08) {
  const hx = groundH(x + e, z) - groundH(x - e, z);
  const hz = groundH(x, z + e) - groundH(x, z - e);
  return out.set(-hx, 2 * e, -hz).normalize();
}

// ---------- trail surfaces ----------
const SURF = ROUTE.features.filter((f) => f.type === 'sand' || f.type === 'garden');
// the clean line through a rock garden, as a lateral offset from the trail centre
export function gardenLine(f, s) { return 1.7 * Math.sin(((s - f.s) / f.len) * Math.PI * 1.6 + f.s * 0.37); }
const GARDEN_CLEAR = 0.75; // half-width of the clean line
// grip: 1 = normal, lower = loose. rough: 1 = rattling over a rock garden.
export function surfaceAt(x, z, out) {
  out.grip = 1; out.rough = 0;
  const s = -z;
  for (const f of SURF) {
    if (s < f.s || s > f.s + f.len) continue;
    const d = lateral(x, z);
    if (Math.abs(d) > W + 0.6) continue;
    if (f.type === 'sand') out.grip = 0.3; // still slides wide even with grippy tyres
    else if (Math.abs(d - gardenLine(f, s)) > GARDEN_CLEAR) out.rough = 1;
  }
  return out;
}
function surfaceKind(s, d) {
  for (const f of SURF) {
    if (s < f.s || s > f.s + f.len || Math.abs(d) > W + 0.3) continue;
    if (f.type === 'sand') return 'sand';
    return Math.abs(d - gardenLine(f, s)) > GARDEN_CLEAR ? 'garden' : null;
  }
  return null;
}

// logs across the trail: lateral span [d0, d1], radius r
export const LOG_R = 0.3;
export const logs = ROUTE.features.filter((f) => f.type === 'log').map((f) => ({
  s: f.s,
  // a part-width log blocks about 60% of the trail
  d0: f.full ? -W - 1 : f.side > 0 ? W - 1.2 * W : -W - 1,
  d1: f.full ? W + 1 : f.side > 0 ? W + 1 : -W + 1.2 * W,
}));

// ---------- obstacles ----------
export const obstacles = []; // { x, z, s, r, top }, sorted by s
export function obstaclesNear(s, range, out) {
  out.length = 0;
  let lo = 0, hi = obstacles.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (obstacles[mid].s < s - range) lo = mid + 1; else hi = mid; }
  for (let i = lo; i < obstacles.length && obstacles[i].s <= s + range; i++) out.push(obstacles[i]);
  return out;
}

// ---------- palette ----------
const C = (h) => new THREE.Color(h);
const PAL = {
  sand: [C('#EBAA70'), C('#E8A56B'), C('#EEB079')],
  loose: [C('#F6D79E'), C('#F3CF90'), C('#F8DDA8')],
  gravel: [C('#C98A5E'), C('#BF8056'), C('#CF9468')],
  sandEdge: [C('#D9955E'), C('#D38E58')],
  ramp: [C('#F2BC85'), C('#F0B67E')],
  lip: C('#B8743F'),
  rock: [C('#D58552'), C('#CB7A47'), C('#DA8C57'), C('#C47342'), C('#CF7F4B'), C('#C97644')],
  cliff: [C('#A9562C'), C('#8E4524'), C('#9C4D28'), C('#B4663A'), C('#9E4F27')],
  green: [C('#7E9B52'), C('#6F8F45'), C('#86A85A')],
};

function faceColor(cx, cy, cz, ny, out) {
  const s = -cz;
  const ad = Math.abs(lateral(cx, cz));
  const r = hash(Math.floor(cx * 3.1), Math.floor(cz * 2.7));
  const pick = (arr) => arr[Math.floor(r * arr.length) % arr.length];
  if (ad < W - 0.15) {
    const off = sample(TO, s);
    if (ny < 0.8 && off > 0.05) return out.copy(PAL.lip);
    const k = surfaceKind(s, lateral(cx, cz));
    if (k === 'sand') return out.copy(pick(PAL.loose));
    if (k === 'garden') return out.copy(pick(PAL.gravel));
    return out.copy(off > 0.05 ? pick(PAL.ramp) : pick(PAL.sand));
  }
  if (ad < W + 0.7) return out.copy(pick(PAL.sandEdge));
  if (ny < 0.62) return out.copy(pick(PAL.cliff));
  const g = vnoise(cx * 0.05 + 3, cz * 0.05);
  if (g > 0.6 && ny > 0.8 && ad < 40) return out.copy(pick(PAL.green));
  return out.copy(pick(PAL.rock));
}

// ---------- mesh ----------
function buildTerrainMesh(scene) {
  const cols = [];
  // columns: even across the trail, dense over the berm, then wider out into the canyon
  const half = [];
  for (let k = 0; k < 5; k++) half.push(((W - BERM_IN) * k) / 5);
  for (const d of [W - BERM_IN, W - 0.5, W, W + 0.7, W + 1.5, W + 2.5, W + 3.7, W + 5.2]) half.push(d);
  for (const d of [13.5, 16, 19, 22, 25.5, 29, 33, 37, 41, 45, 49.5, 54, 59, 65, 72]) if (d > W + 6.5) half.push(d);
  for (let i = half.length - 1; i > 0; i--) cols.push(-half[i]);
  for (const d of half) cols.push(d);

  const rowSet = [];
  for (let s = -60; s <= L + 140; s += 2.5) rowSet.push(s);
  for (const f of ROUTE.features) {
    if (f.type === 'kicker') rowSet.push(f.s - f.len, f.s - f.len * 0.5, f.s - f.len * 0.2, f.s, f.s + 0.5);
    if (f.type === 'drop') rowSet.push(f.s, f.s + 0.5);
    if (f.type === 'rollers') for (let k = 0; k <= f.n * 4; k++) rowSet.push(f.s + (f.len * k) / (f.n * 4));
    if (f.type === 'sand' || f.type === 'garden') for (let s = f.s; s <= f.s + f.len; s += 1.25) rowSet.push(s);
  }
  rowSet.sort((a, b) => a - b);
  const rows = [];
  for (const s of rowSet) if (!rows.length || s - rows[rows.length - 1] > 0.3) rows.push(s);

  const R = rows.length, Cn = cols.length;
  const P = new Float32Array(R * Cn * 3);
  const jit = rng(7);
  for (let i = 0; i < R; i++) {
    const s = rows[i], px = pathX(s), sl = pathSlope(s), k = Math.sqrt(1 + sl * sl);
    for (let j = 0; j < Cn; j++) {
      const d = cols[j];
      const far = Math.abs(d) > W + 2;
      const dj = far ? (jit() - 0.5) * 1.2 : 0;
      const x = px + (d + dj) * k, z = -s;
      const o = (i * Cn + j) * 3;
      P[o] = x; P[o + 1] = groundH(x, z); P[o + 2] = z;
    }
  }

  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const CHUNK = 40;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const col = new THREE.Color();
  for (let r0 = 0; r0 < R - 1; r0 += CHUNK) {
    const r1 = Math.min(R - 1, r0 + CHUNK);
    const pos = [], nor = [], clr = [];
    const tri = (ia, ib, ic) => {
      a.fromArray(P, ia * 3); b.fromArray(P, ib * 3); c.fromArray(P, ic * 3);
      e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(e1, e2).normalize();
      if (n.y < 0) n.negate();
      faceColor((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3, n.y, col);
      for (const v of [a, b, c]) { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); clr.push(col.r, col.g, col.b); }
    };
    for (let i = r0; i < r1; i++) {
      for (let j = 0; j < Cn - 1; j++) {
        const p00 = i * Cn + j, p01 = i * Cn + j + 1, p10 = (i + 1) * Cn + j, p11 = (i + 1) * Cn + j + 1;
        // rows go toward -z; keep counter-clockwise winding seen from above
        if ((i + j) & 1) { tri(p00, p01, p10); tri(p01, p11, p10); }
        else { tri(p00, p11, p10); tri(p00, p01, p11); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    scene.add(m);
  }
}

// ---------- props ----------
function buildProps(scene) {
  const rand = rng(1234);
  const rockGeo = new THREE.IcosahedronGeometry(1, 0);
  const rockMat = new THREE.MeshLambertMaterial({ flatShading: true });
  const rockCols = ['#C06733', '#A9562C', '#D27540', '#9A4B24', '#B4663A', '#8C4421'].map(C);
  const rocks = [];
  const keepClear = (s) => ROUTE.features.some((f) => s > (f.type === 'kicker' ? f.s - f.len - 4 : f.s - 4)
      && s < (f.type === 'sand' || f.type === 'garden' ? f.s + f.len + 4 : f.s + 22))
    || ROUTE.checkpoints.some((c) => Math.abs(s - c) < 10);

  for (let i = 0; i < 520; i++) {
    const s = -40 + rand() * (L + 160);
    const side = rand() < 0.5 ? -1 : 1;
    // no rocks on the trail edge or the berm: the berm is there to catch you, not crash you
    const edge = rand() < 0.22;
    if (edge) continue;
    const d = side * (W + 6 + Math.pow(rand(), 1.4) * 38);
    const r = edge ? 0.45 + rand() * 0.45 : 0.6 + rand() * (rand() < 0.15 ? 2.6 : 1.2);
    const sl = pathSlope(s), x = pathX(s) + d * Math.sqrt(1 + sl * sl), z = -s;
    const y = groundH(x, z);
    rocks.push({ x, y, z, s, r, sx: 0.8 + rand() * 0.5, sy: 0.55 + rand() * 0.45, sz: 0.8 + rand() * 0.5, rot: rand() * 6.28, c: rockCols[(rand() * rockCols.length) | 0] });
  }
  const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rocks.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  rocks.forEach((k, i) => {
    e.set(rand() * 0.4, k.rot, rand() * 0.4); q.setFromEuler(e);
    sc.set(k.r * k.sx, k.r * k.sy, k.r * k.sz);
    p.set(k.x, k.y + k.r * k.sy * 0.35, k.z);
    m4.compose(p, q, sc); rockMesh.setMatrixAt(i, m4); rockMesh.setColorAt(i, k.c);
    obstacles.push({ x: k.x, z: k.z, s: k.s, r: k.r * Math.max(k.sx, k.sz) * 0.85, top: k.y + k.r * k.sy * 1.2 });
  });
  rockMesh.castShadow = true; rockMesh.receiveShadow = true;
  scene.add(rockMesh);

  // faceted trees: trunk + two crowns
  const trees = [];
  for (let i = 0; i < 260; i++) {
    const s = -40 + rand() * (L + 160);
    const side = rand() < 0.5 ? -1 : 1;
    const d = side * (W + 6 + Math.pow(rand(), 1.2) * 34);
    const sl = pathSlope(s), x = pathX(s) + d * Math.sqrt(1 + sl * sl), z = -s;
    const n = new THREE.Vector3(); groundN(x, z, n);
    if (n.y < 0.75) continue;
    trees.push({ x, z, s, y: groundH(x, z), h: 2.2 + rand() * 2.2, rot: rand() * 6.28 });
  }
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.18, 1, 5);
  const crownGeo = new THREE.IcosahedronGeometry(1, 0);
  const trunk = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: '#6B5A4C', flatShading: true }), trees.length);
  const crown = new THREE.InstancedMesh(crownGeo, new THREE.MeshLambertMaterial({ flatShading: true }), trees.length * 2);
  const greens = ['#6FA33F', '#8BBF4E', '#557F2E', '#4E7A2A'].map(C);
  trees.forEach((t, i) => {
    q.setFromEuler(e.set(0, t.rot, 0));
    m4.compose(p.set(t.x, t.y + t.h * 0.3, t.z), q, sc.set(1, t.h * 0.6, 1)); trunk.setMatrixAt(i, m4);
    m4.compose(p.set(t.x, t.y + t.h * 0.62, t.z), q, sc.set(t.h * 0.38, t.h * 0.34, t.h * 0.38)); crown.setMatrixAt(i * 2, m4);
    m4.compose(p.set(t.x + 0.15, t.y + t.h * 0.92, t.z), q, sc.set(t.h * 0.26, t.h * 0.26, t.h * 0.26)); crown.setMatrixAt(i * 2 + 1, m4);
    crown.setColorAt(i * 2, greens[i % 4]); crown.setColorAt(i * 2 + 1, greens[(i + 1) % 4]);
    obstacles.push({ x: t.x, z: t.z, s: t.s, r: 0.35, top: t.y + t.h });
  });
  for (const m of [trunk, crown]) { m.castShadow = true; scene.add(m); }
}

// point on the ground at trail distance s, lateral offset d
function trailPoint(s, d, out) {
  const sl = pathSlope(s), x = pathX(s) + d * Math.sqrt(1 + sl * sl), z = -s;
  return out.set(x, groundH(x, z), z);
}

// boulders, logs and rock gardens on the trail itself
function buildTrailObstacles(scene) {
  const rand = rng(99);
  const p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), sc = new THREE.Vector3();
  const q = new THREE.Quaternion(), e = new THREE.Euler(), m4 = new THREE.Matrix4();
  const rockMat = new THREE.MeshLambertMaterial({ flatShading: true });

  // boulders
  const bouldersF = ROUTE.features.filter((f) => f.type === 'boulder');
  const bGeo = new THREE.IcosahedronGeometry(1, 0);
  const bMesh = new THREE.InstancedMesh(bGeo, rockMat, bouldersF.length);
  bouldersF.forEach((f, i) => {
    trailPoint(f.s, f.d, p);
    q.setFromEuler(e.set(rand() * 0.3, rand() * 6.28, rand() * 0.3));
    m4.compose(a.set(p.x, p.y + f.r * 0.45, p.z), q, sc.set(f.r * 1.05, f.r * 0.9, f.r));
    bMesh.setMatrixAt(i, m4); bMesh.setColorAt(i, C(['#B4663A', '#A9562C', '#C06733'][i % 3]));
    obstacles.push({ x: p.x, z: p.z, s: f.s, r: f.r * 0.95, top: p.y + f.r * 1.3 });
  });
  bMesh.castShadow = true; bMesh.receiveShadow = true; scene.add(bMesh);

  // logs
  const logMat = new THREE.MeshLambertMaterial({ color: '#7A4A2B', flatShading: true });
  const endMat = new THREE.MeshLambertMaterial({ color: '#D9A46C', flatShading: true });
  for (const L of logs) {
    trailPoint(L.s, L.d0, a); trailPoint(L.s, L.d1, b);
    const len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(LOG_R, LOG_R * 1.08, len, 7, 1);
    const mesh = new THREE.Mesh(g, [logMat, endMat, endMat]);
    mesh.position.copy(a).add(b).multiplyScalar(0.5); mesh.position.y += LOG_R * 0.85;
    mesh.quaternion.setFromUnitVectors(p.set(0, 1, 0), sc.subVectors(b, a).normalize());
    mesh.rotateY(rand() * 6.28);
    mesh.castShadow = true; mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // rock gardens: lots of small rocks, none on the clean line
  const gardens = ROUTE.features.filter((f) => f.type === 'garden');
  const small = [];
  for (const f of gardens) {
    const n = Math.round(f.len * 9);
    for (let i = 0; i < n; i++) {
      const s = f.s + rand() * f.len, d = (rand() * 2 - 1) * (W - 0.1);
      if (Math.abs(d - gardenLine(f, s)) < GARDEN_CLEAR + 0.15) continue;
      small.push({ s, d, r: 0.1 + rand() * 0.16 });
    }
  }
  const sMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), rockMat, small.length);
  const cols = ['#9A4B24', '#B4663A', '#8C4421', '#C06733'].map(C);
  small.forEach((k, i) => {
    trailPoint(k.s, k.d, p);
    q.setFromEuler(e.set(rand() * 3, rand() * 6.28, rand() * 3));
    m4.compose(p.setY(p.y + k.r * 0.3), q, sc.set(k.r * 1.2, k.r * 0.8, k.r));
    sMesh.setMatrixAt(i, m4); sMesh.setColorAt(i, cols[i % cols.length]);
  });
  sMesh.castShadow = true; scene.add(sMesh);
}

function buildGates(scene) {
  const post = new THREE.MeshLambertMaterial({ color: '#3A2418', flatShading: true });
  const flag = new THREE.MeshLambertMaterial({ color: '#F08A3C', flatShading: true, side: THREE.DoubleSide });
  const bone = new THREE.MeshLambertMaterial({ color: '#F6EBDD', flatShading: true, side: THREE.DoubleSide });
  const GS = 1.85; // gate scale: posts, flags and banner are drawn big so checkpoints read from far off
  const flagGeo = new THREE.BufferGeometry();
  flagGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, -0.55 * GS, 0, 0.9 * GS, -0.27 * GS, 0], 3));
  flagGeo.computeVertexNormals();
  ROUTE.checkpoints.forEach((s, idx) => {
    const finish = idx === ROUTE.checkpoints.length - 1;
    const sl = pathSlope(s), k = Math.sqrt(1 + sl * sl), heading = Math.atan(sl);
    // the finish banner sits well above the chase camera (about 7 m up) so it never fills the screen
    const postH = (finish ? 5.4 : 3.2) * GS, spread = W + 1.4;
    for (const side of [-1, 1]) {
      const d = side * spread;
      const x = pathX(s) + d * k, z = -s, y = groundH(x, z);
      const pm = new THREE.Mesh(new THREE.BoxGeometry(0.16 * GS, postH, 0.16 * GS), post);
      pm.position.set(x, y + postH / 2, z); pm.castShadow = true; scene.add(pm);
      if (!finish) {
        const f = new THREE.Mesh(flagGeo, flag);
        f.position.set(x, y + postH - 0.05, z); f.rotation.y = -heading + (side > 0 ? 0 : Math.PI); scene.add(f);
      }
    }
    if (finish) {
      const x = pathX(s), z = -s, y = trailY(s);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(spread * 2 * k, 0.6 * GS, 0.2 * GS), bone);
      beam.position.set(x, y + postH - 0.3 * GS, z); beam.rotation.y = -heading; beam.castShadow = true; scene.add(beam);
    }
    // painted line across the trail
    const pts = [], segs = 8;
    for (let i = 0; i <= segs; i++) {
      const d = -W + (2 * W * i) / segs;
      for (const ds of [-0.3 * GS, 0.3 * GS]) {
        const ss = s + ds, sl2 = pathSlope(ss);
        const x = pathX(ss) + d * Math.sqrt(1 + sl2 * sl2), z = -ss;
        pts.push(x, groundH(x, z) + 0.03, z);
      }
    }
    const idxs = [];
    for (let i = 0; i < segs; i++) { const a = i * 2; idxs.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(idxs); g.computeVertexNormals();
    const line = new THREE.Mesh(g, finish ? bone : flag); line.receiveShadow = true; scene.add(line);
  });
}

// orange-and-white chevron boards on the outside of tight corners, pointing the way
function chevronTexture(right) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#F08A3C'; g.fillRect(0, 0, 128, 64);
  g.fillStyle = '#F6EBDD';
  for (let i = 0; i < 3; i++) {
    const x0 = 16 + i * 34;
    g.beginPath();
    if (right) { g.moveTo(x0, 8); g.lineTo(x0 + 14, 8); g.lineTo(x0 + 34, 32); g.lineTo(x0 + 14, 56); g.lineTo(x0, 56); g.lineTo(x0 + 20, 32); }
    else { g.moveTo(x0 + 34, 8); g.lineTo(x0 + 20, 8); g.lineTo(x0, 32); g.lineTo(x0 + 20, 56); g.lineTo(x0 + 34, 56); g.lineTo(x0 + 14, 32); }
    g.closePath(); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function buildCornerSigns(scene) {
  const tex = { r: chevronTexture(true), l: chevronTexture(false) };
  const mats = { r: new THREE.MeshLambertMaterial({ map: tex.r, side: THREE.DoubleSide }), l: new THREE.MeshLambertMaterial({ map: tex.l, side: THREE.DoubleSide }) };
  const postMat = new THREE.MeshLambertMaterial({ color: '#3A2418', flatShading: true });
  const board = new THREE.PlaneGeometry(1.6, 0.8), post = new THREE.BoxGeometry(0.12, 1.6, 0.12);
  for (const t of ROUTE.turns) {
    if (!t.tight) continue;
    const right = t.to > headingDeg(t.s);
    const side = right ? -1 : 1; // boards stand on the outside of the bend
    for (const f of [-0.15, 0.3, 0.75]) {
      const s = t.s + t.len * f, sl = pathSlope(s), k = Math.sqrt(1 + sl * sl);
      const x = pathX(s) + side * (W + 1.6) * k, z = -s, y = groundH(x, z);
      const p = new THREE.Mesh(post, postMat); p.position.set(x, y + 0.8, z); p.castShadow = true; scene.add(p);
      const b = new THREE.Mesh(board, right ? mats.r : mats.l);
      b.position.set(x, y + 1.75, z); b.rotation.y = -Math.atan(sl); b.castShadow = true; scene.add(b);
    }
  }
}

function buildSky(scene) {
  const g = new THREE.SphereGeometry(800, 16, 10);
  const top = C('#F2D7B6'), hor = C('#EBC29C');
  const cols = [];
  const pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    const t = clamp(pa.getY(i) / 800, 0, 1);
    const c = hor.clone().lerp(top, Math.pow(t, 0.6));
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -1;
  scene.add(m);
  return m;
}

export function buildWorld(scene) {
  const sky = buildSky(scene);
  buildTerrainMesh(scene);
  buildProps(scene);
  buildTrailObstacles(scene);
  obstacles.sort((a, b) => a.s - b.s);
  buildGates(scene);
  buildCornerSigns(scene);
  return { sky };
}
