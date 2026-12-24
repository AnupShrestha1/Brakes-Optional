// The rider: "Buckle", a crash-test volunteer. A 15-point ragdoll in the particle world, drawn as capsules.
// Damage is counted per body part from impact speeds; a hard enough hit breaks a limb (it goes floppy).

import * as THREE from '../vendor/three.module.min.js';
import { OUTFITS } from './outfits.js';

export const RIDER_BODY = 1;

// joints: name, rest position for the seated pose (metres, pelvis at the origin, facing +x, +z = right), mass, radius
const J = {
  head: [0.06, 0.74, 0, 5, 0.14], neck: [0.04, 0.52, 0, 3, 0.08], chest: [0.02, 0.32, 0, 15, 0.16], pelvis: [0, 0, 0, 12, 0.15],
  shL: [0.03, 0.47, -0.2, 4, 0.08], shR: [0.03, 0.47, 0.2, 4, 0.08],
  elL: [0.24, 0.3, -0.24, 2.5, 0.065], elR: [0.24, 0.3, 0.24, 2.5, 0.065],
  haL: [0.46, 0.36, -0.22, 1.5, 0.06], haR: [0.46, 0.36, 0.22, 1.5, 0.06],
  hiL: [0, -0.05, -0.11, 6, 0.1], hiR: [0, -0.05, 0.11, 6, 0.1],
  knL: [0.42, 0.0, -0.13, 4, 0.08], knR: [0.42, 0.0, 0.13, 4, 0.08],
  ftL: [0.5, -0.42, -0.13, 2, 0.08], ftR: [0.5, -0.42, 0.13, 2, 0.08],
};
// other poses only move the limbs
const POSES = {
  sit: {},
  // standing on pedals / pegs, hands forward on bars
  ride: { knL: [0.3, -0.36, -0.14], knR: [0.3, -0.36, 0.14], ftL: [0.18, -0.78, -0.14], ftR: [0.18, -0.78, 0.14], haL: [0.52, 0.28, -0.25], haR: [0.52, 0.28, 0.25], elL: [0.28, 0.24, -0.26], elR: [0.28, 0.24, 0.26] },
  // legs straight out in front (sleds, bathtubs)
  legs: { knL: [0.42, 0.04, -0.12], knR: [0.42, 0.04, 0.12], ftL: [0.82, 0.02, -0.12], ftR: [0.82, 0.02, 0.12], haL: [0.36, 0.16, -0.3], haR: [0.36, 0.16, 0.3], elL: [0.18, 0.2, -0.3], elR: [0.18, 0.2, 0.3] },
  // arms up (no handles)
  wave: { haL: [0.1, 0.95, -0.35], haR: [0.1, 0.95, 0.35], elL: [0.06, 0.72, -0.32], elR: [0.06, 0.72, 0.32] },
};
const BONES = [['head', 'neck'], ['neck', 'chest'], ['chest', 'pelvis'], ['neck', 'shL'], ['neck', 'shR'], ['shL', 'elL'], ['elL', 'haL'], ['shR', 'elR'], ['elR', 'haR'],
  ['pelvis', 'hiL'], ['pelvis', 'hiR'], ['hiL', 'knL'], ['knL', 'ftL'], ['hiR', 'knR'], ['knR', 'ftR']];
const TORSO = ['neck', 'chest', 'pelvis', 'shL', 'shR', 'hiL', 'hiR'];

// body parts for damage: which joints, how much a hit there counts, and its name
export const PARTS = [
  { id: 'head', name: 'Head', joints: ['head', 'neck'], mult: 1.8 },
  { id: 'torso', name: 'Torso', joints: ['chest', 'pelvis', 'shL', 'shR', 'hiL', 'hiR'], mult: 1.1 },
  { id: 'armL', name: 'Left arm', joints: ['elL', 'haL'], mult: 1, limb: ['shL', 'haL'] },
  { id: 'armR', name: 'Right arm', joints: ['elR', 'haR'], mult: 1, limb: ['shR', 'haR'] },
  { id: 'legL', name: 'Left leg', joints: ['knL', 'ftL'], mult: 1, limb: ['hiL', 'ftL'] },
  { id: 'legR', name: 'Right leg', joints: ['knR', 'ftR'], mult: 1, limb: ['hiR', 'ftR'] },
];
export const BREAK_HIT = 140;  // one hit worth this much on a limb breaks it

export class Rider {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);
    const mat = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
    this.lam = mat;
    this.base = Object.fromEntries(PARTS.map((p) => [p.id, new THREE.Color()]));   // each part's unhurt colour
    this.mats = {};
    for (const p of PARTS) this.mats[p.id] = mat(this.base[p.id]);
    this.darkMat = mat('#2A2A33');
    const caps = (r, len, m) => { const g = new THREE.CapsuleGeometry(r, len, 3, 8); const o = new THREE.Mesh(g, m); o.castShadow = true; this.group.add(o); return o; };
    // segments: [from, to, radius, material key]
    this.segs = [
      ['chest', 'pelvis', 0.17, 'torso'], ['shL', 'shR', 0.09, 'torso'], ['hiL', 'hiR', 0.11, 'torso'],
      ['shL', 'elL', 0.065, 'armL'], ['elL', 'haL', 0.055, 'armL'], ['shR', 'elR', 0.065, 'armR'], ['elR', 'haR', 0.055, 'armR'],
      ['hiL', 'knL', 0.085, 'legL'], ['knL', 'ftL', 0.07, 'legL'], ['hiR', 'knR', 0.085, 'legR'], ['knR', 'ftR', 0.07, 'legR'],
      ['neck', 'chest', 0.07, 'torso'],
    ].map(([a, b, r, k]) => {
      const len = Math.hypot(...[0, 1, 2].map((i) => J[a][i] - J[b][i]));
      return { a, b, mesh: caps(r, Math.max(0.01, len - r), this.mats[k]) };
    });
    // head: a ball with a dark visor; the outfit adds the rest. Hands and boots
    const head = new THREE.Group();
    const hm = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 1), this.mats.head); hm.castShadow = true; head.add(hm);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.22), this.darkMat); visor.position.set(0.11, 0, 0); head.add(visor); this.visor = visor;
    this.hat = new THREE.Group(); head.add(this.hat);
    this.body = new THREE.Group(); this.group.add(this.body);   // what's worn on the chest
    this.head = head; this.group.add(head);
    this.ends = ['haL', 'haR', 'ftL', 'ftR'].map((j) => {
      const m = new THREE.Mesh(j[0] === 'h' ? new THREE.IcosahedronGeometry(0.065, 0) : new THREE.BoxGeometry(0.22, 0.1, 0.11), this.darkMat);
      m.castShadow = true; this.group.add(m); return { j, m };
    });
    // crash-test marker discs on the shoulders
    this.discs = ['shL', 'shR'].map((j) => { const d = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), mat('#F2C230')); this.group.add(d); return { j, m: d }; });
    this._v = new THREE.Vector3(); this._u = new THREE.Vector3(0, 1, 0); this._q = new THREE.Quaternion();
    this.setOutfit(OUTFITS[0]);
  }

  setOutfit(o) {
    for (const p of PARTS) {
      const limb = p.id !== 'head' && p.id !== 'torso';
      this.base[p.id].set(p.id === 'head' ? o.head : (p.id.startsWith('leg') && o.legs) || (limb && o.limbs) || o.suit);
      this.mats[p.id].color.copy(this.base[p.id]);
    }
    this.darkMat.color.set(o.dark); this.visor.visible = o.visor !== false;
    for (const g of [this.hat, this.body]) { for (const m of g.children) { m.geometry.dispose(); m.material.dispose(); } g.clear(); }
    o.wear(this.hat, this.body, this.lam);
  }

  // put the rider into the world: pelvis at p (world), pose name; returns joint ids
  spawn(world, p, pose = 'sit', tilt = 0) {
    this.world = world;
    const P = { ...Object.fromEntries(Object.entries(J).map(([k, v]) => [k, v.slice(0, 3)])), ...(POSES[pose] || {}) };
    const c = Math.cos(tilt), s = Math.sin(tilt);
    this.id = {};
    for (const [k, v] of Object.entries(J)) {
      const [lx, ly, lz] = P[k];
      // tilt the whole pose about z (pitch) to match the vehicle
      const x = lx * c - ly * s, y = lx * s + ly * c;
      this.id[k] = world.add(p[0] + x, p[1] + y, p[2] + lz, { mass: v[3], r: v[4], fr: 0.55, bounce: 0.15, body: RIDER_BODY, sphere: true });
    }
    const id = this.id;
    for (const [a, b] of BONES) world.link(id[a], id[b]);
    for (let i = 0; i < TORSO.length; i++) for (let j = i + 1; j < TORSO.length; j++) { const L = world.link(id[TORSO[i]], id[TORSO[j]]); L.torso = true; }
    world.link(id.head, id.shL, { stiff: 0.4 }); world.link(id.head, id.shR, { stiff: 0.4 }); world.link(id.head, id.chest, { stiff: 0.4 });
    // joint limits: elbows and knees can't fold flat, head can't sink into the chest
    this.limits = {};
    for (const [a, m, b, part] of [['shL', 'elL', 'haL', 'armL'], ['shR', 'elR', 'haR', 'armR'], ['hiL', 'knL', 'ftL', 'legL'], ['hiR', 'knR', 'ftR', 'legR']]) {
      const full = dist(J[a], J[m]) + dist(J[m], J[b]);
      this.limits[part] = [world.link(id[a], id[b], { rest: full * 0.45, min: true }), world.link(id[a], id[b], { rest: full * 1.0, max: true, stiff: 0.5 })];
    }
    world.link(id.head, id.pelvis, { rest: 0.6, min: true });
    world.link(id.ftL, id.ftR, { rest: 0.12, min: true }); world.link(id.knL, id.knR, { rest: 0.14, min: true });
    // damage bookkeeping
    this.partOf = {};
    for (const part of PARTS) for (const j of part.joints) this.partOf[id[j]] = part;
    this.dmg = Object.fromEntries(PARTS.map((p) => [p.id, 0]));
    this.broken = {}; this.last = {};
    this.total = 0;
    for (const p of PARTS) this.mats[p.id].color.copy(this.base[p.id]);
    this.ids = Object.values(id);
    return id;
  }

  // an impact on joint i at speed sp (m/s) at time t; returns {dmg, part, broke} or null.
  // One slam touches a joint in many substeps (more when he's pinched): within a tenth of a second only the
  // hardest touch counts, so a later, harder one adds just the difference.
  hit(i, sp, t = 0) {
    const part = this.partOf[i];
    if (!part || sp < 4) return null;
    const full = Math.pow(sp - 4, 1.5) * 6 * part.mult, L = this.last[i];
    const dmg = L && t - L.t < 0.1 ? full - L.full : full;
    if (dmg < 1) return null;
    this.last[i] = { t, full };
    this.dmg[part.id] += dmg; this.total += dmg;
    let broke = false;
    if (part.limb && !this.broken[part.id] && full > BREAK_HIT) {
      this.broken[part.id] = true; broke = true;
      for (const L of this.limits[part.id]) L.alive = false; // a broken limb flops about
    }
    return { dmg, part, broke };
  }
  blastHit(cx, cy, cz, radius, power) {
    let sum = 0;
    for (const part of PARTS) {
      const i = this.id[part.joints[0]], w = this.world;
      const d = Math.hypot(w.x[i] - cx, w.y[i] - cy, w.z[i] - cz);
      if (d < radius) { const dmg = power * (1 - d / radius) * part.mult; this.dmg[part.id] += dmg; sum += dmg; }
    }
    this.total += sum;
    return sum;
  }

  pos(name, out) { const i = this.id[name], w = this.world; return out.set(w.x[i], w.y[i], w.z[i]); }

  update() {
    const w = this.world, v = this._v, a = new THREE.Vector3(), b = new THREE.Vector3();
    for (const s of this.segs) {
      this.pos(s.a, a); this.pos(s.b, b);
      s.mesh.position.copy(a).add(b).multiplyScalar(0.5);
      v.copy(b).sub(a);
      if (v.lengthSq() > 1e-8) s.mesh.quaternion.setFromUnitVectors(this._u, v.normalize());
    }
    // head faces where the chest faces
    this.pos('head', this.head.position);
    const up = this.pos('neck', new THREE.Vector3()).sub(this.pos('chest', b)).normalize();   // its own vector: a is used again below
    const side = this.pos('shR', a).sub(this.pos('shL', b)).normalize();
    const fwd = new THREE.Vector3().crossVectors(up, side).normalize();
    side.crossVectors(fwd, up);   // square again when the shoulders are twisted
    const m = new THREE.Matrix4().makeBasis(fwd, up, side);
    this.head.quaternion.setFromRotationMatrix(m);
    this.pos('chest', this.body.position).addScaledVector(fwd, 0.01);   // clear of the torso, or it swallows badges and stripes
    this.body.quaternion.copy(this.head.quaternion);
    for (const e of this.ends) { this.pos(e.j, e.m.position); e.m.quaternion.copy(this.head.quaternion); }
    for (const d of this.discs) { this.pos(d.j, d.m.position); d.m.position.addScaledVector(side, d.j === 'shR' ? 0.09 : -0.09); d.m.lookAt(d.m.position.clone().addScaledVector(side, d.j === 'shR' ? 1 : -1)); }
    // bruises: parts go from suit colour towards purple as they take damage
    const bruise = new THREE.Color('#6B2F8F');
    for (const p of PARTS) {
      const k = Math.min(0.85, this.dmg[p.id] / 900);
      this.mats[p.id].color.copy(this.base[p.id]).lerp(bruise, k);
    }
  }
}

function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
