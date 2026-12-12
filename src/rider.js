// The rider: 15 particles posed on the bike while riding, a floppy ragdoll after a crash.
// Body parts are low-poly boxes stretched between particles.

import * as THREE from '../vendor/three.module.min.js';
import { Ragdoll } from './ragdoll.js';
import { PIVOT, BAR_END, BB } from './bikeModel.js';

export const J = { head: 0, chest: 1, pelvis: 2, lSh: 3, rSh: 4, lHip: 5, rHip: 6, lEl: 7, rEl: 8, lHand: 9, rHand: 10, lKnee: 11, rKnee: 12, lFoot: 13, rFoot: 14 };
const NJ = 15;

const mat = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
const COL = { jersey: mat('#2F62D6'), jersey2: mat('#5D86E8'), shorts: mat('#2B3550'), skin: mat('#E0A27A'), dark: mat('#2B1A12'), helmet: mat('#F08A3C'), sock: mat('#F6EBDD') };
// dress the rider in an outfit from the garage: { jersey, jersey2, shorts, helmet }
export function setOutfit(o) { for (const k of ['jersey', 'jersey2', 'shorts', 'helmet']) COL[k].color.set(o[k]); }
const BOX = new THREE.BoxGeometry(1, 1, 1);
const Yv = new THREE.Vector3(0, 1, 0);

const LIMBS = [
  [J.lSh, J.lEl, 0.11, 'jersey'], [J.rSh, J.rEl, 0.11, 'jersey'],
  [J.lEl, J.lHand, 0.085, 'skin'], [J.rEl, J.rHand, 0.085, 'skin'],
  [J.lHip, J.lKnee, 0.15, 'shorts'], [J.rHip, J.rKnee, 0.15, 'shorts'],
  [J.lKnee, J.lFoot, 0.11, 'sock'], [J.rKnee, J.rFoot, 0.11, 'sock'],
  [J.chest, J.head, 0.09, 'skin'],
];

// three.js-free little vector helpers on arrays
const v3 = () => new THREE.Vector3();
const A = v3(), B = v3(), Cc = v3(), D = v3(), E = v3();

function ik(hip, foot, la, lb, bend, out) {
  D.subVectors(foot, hip);
  let d = D.length();
  const max = la + lb - 0.001;
  if (d > max) { D.multiplyScalar(max / d); d = max; }
  const along = (la * la - lb * lb + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, la * la - along * along));
  D.normalize();
  E.copy(bend).addScaledVector(D, -bend.dot(D)).normalize();
  return out.copy(hip).addScaledVector(D, along).addScaledVector(E, h);
}

export class Rider {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.pts = Array.from({ length: NJ }, v3);
    this.limbs = LIMBS.map(([a, b, t, c]) => this.mesh(COL[c], t));
    this.torso = this.mesh(COL.jersey); this.stripe = this.mesh(COL.jersey2); this.hips = this.mesh(COL.shorts);
    this.headM = new THREE.Mesh(new THREE.IcosahedronGeometry(0.115, 0), COL.skin); this.headM.castShadow = true; this.group.add(this.headM);
    this.helmet = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), COL.helmet); this.helmet.castShadow = true; this.group.add(this.helmet);
    this.hands = [this.mesh(COL.dark), this.mesh(COL.dark)];
    this.feet = [this.mesh(COL.dark), this.mesh(COL.dark)];
    this.rag = null;
    this.crouch = 0.3;
  }
  mesh(m) { const x = new THREE.Mesh(BOX, m); x.castShadow = true; this.group.add(x); return x; }

  // local pose in bike model space (+x = left), then into world with the bike matrix
  poseFromBike(bike, model, dt) {
    const L = this.local || (this.local = Array.from({ length: NJ }, v3));
    const sp = bike.speed;
    const seated = bike.pedaling && !bike.airborne;
    const crouchT = bike.airborne ? 0.55 : seated ? 0.15 : Math.min(0.75, 0.3 + sp / 40);
    this.crouch += (crouchT - this.crouch) * Math.min(1, dt * 6);
    const cr = this.crouch;
    const wob = bike.bars ? Math.sin(performance.now() / 60) * 0.04 * Math.min(1, Math.abs(bike.bars) * 2) : 0;

    // pelvis, chest, head
    if (seated) L[J.pelvis].set(0, 1.0, -0.24); else L[J.pelvis].set(0, 1.06 - cr * 0.16, -0.14 - cr * 0.04);
    L[J.chest].set(wob, 1.42 - cr * 0.14, 0.1 + cr * 0.06);
    L[J.head].set(wob * 1.5, 1.66 - cr * 0.16, 0.26 + cr * 0.08);
    L[J.lSh].copy(L[J.chest]).add(A.set(0.19, 0.03, -0.02));
    L[J.rSh].copy(L[J.chest]).add(A.set(-0.19, 0.03, -0.02));
    L[J.lHip].copy(L[J.pelvis]).add(A.set(0.11, -0.03, 0));
    L[J.rHip].copy(L[J.pelvis]).add(A.set(-0.11, -0.03, 0));

    // hands on the bar ends (bars turn about the head tube)
    const th = -model.barsVisual, c = Math.cos(th), s = Math.sin(th);
    for (const [hand, side] of [[J.lHand, 1], [J.rHand, -1]]) {
      const x = BAR_END.x * side, z = BAR_END.z;
      L[hand].set(x * c + z * s, BAR_END.y, -x * s + z * c).add(PIVOT);
    }
    // feet on the pedals
    const a = seated ? bike.crank : 0;
    for (const [foot, side, ph] of [[J.lFoot, 1, 0], [J.rFoot, -1, Math.PI]]) {
      L[foot].set(0.12 * side, BB.y + Math.sin(a + ph) * 0.17 + 0.05, BB.z + Math.cos(a + ph) * 0.17);
    }
    // joints by IK
    ik(L[J.lSh], L[J.lHand], 0.29, 0.28, B.set(0.7, -0.3, -0.6), L[J.lEl]);
    ik(L[J.rSh], L[J.rHand], 0.29, 0.28, B.set(-0.7, -0.3, -0.6), L[J.rEl]);
    ik(L[J.lHip], L[J.lFoot], 0.45, 0.45, B.set(0.15, 0.2, 1), L[J.lKnee]);
    ik(L[J.rHip], L[J.rFoot], 0.45, 0.45, B.set(-0.15, 0.2, 1), L[J.rKnee]);

    const m = model.root.matrix;
    for (let i = 0; i < NJ; i++) this.pts[i].copy(L[i]).applyMatrix4(m);
    this.fwd = (this.fwd || v3()).set(0, 0, 1).transformDirection(m);
    this.render();
  }

  startRagdoll(bike, kind, dt) {
    const rag = (this.rag = new Ragdoll(NJ));
    this.pts.forEach((p, i) => rag.set(i, p.x, p.y, p.z));
    const link = (a, b) => rag.link(J[a], J[b]);
    [['lSh', 'lEl'], ['lEl', 'lHand'], ['rSh', 'rEl'], ['rEl', 'rHand'], ['lHip', 'lKnee'], ['lKnee', 'lFoot'], ['rHip', 'rKnee'], ['rKnee', 'rFoot'],
      ['lSh', 'rSh'], ['lHip', 'rHip'], ['lSh', 'lHip'], ['rSh', 'rHip'], ['lSh', 'rHip'], ['rSh', 'lHip'], ['chest', 'lSh'], ['chest', 'rSh'],
      ['pelvis', 'lHip'], ['pelvis', 'rHip'], ['chest', 'pelvis'], ['chest', 'lHip'], ['chest', 'rHip'], ['head', 'chest'], ['head', 'lSh'], ['head', 'rSh']]
      .forEach(([a, b]) => link(a, b));
    rag.r[J.head] = 0.13; rag.r[J.chest] = 0.12; rag.r[J.pelvis] = 0.11;
    rag.w[J.chest] = 0.5; rag.w[J.pelvis] = 0.5;

    const v = bike.vel, f = this.fwd;
    const fly = kind === 'rock' || kind === 'log' || kind === 'wall' || kind === 'overBars';
    const upper = [J.head, J.chest, J.lSh, J.rSh, J.lEl, J.rEl, J.lHand, J.rHand];
    const spin = v3().set(Math.random() - 0.5, 0, Math.random() - 0.5).multiplyScalar(3);
    for (let i = 0; i < NJ; i++) {
      const isUp = upper.includes(i);
      let vx = v.x, vy = v.y + 1.6, vz = v.z;
      if (fly && isUp) { vx += f.x * 2; vy += 2.2; vz += f.z * 2; }
      if (!fly && isUp) { vx -= f.x * 1.2; vy += 0.6; vz -= f.z * 1.2; }
      if (i === J.head || i === J.lHand || i === J.rHand) { vx += spin.x; vz += spin.z; }
      rag.setVel(i, vx, vy, vz, dt);
    }
  }

  stepRagdoll(dt) {
    if (!this.rag) return;
    this.rag.step(dt, 10);
    const p = this.rag.p;
    for (let i = 0; i < NJ; i++) this.pts[i].set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
    this.render();
  }

  render() {
    const P = this.pts;
    LIMBS.forEach(([a, b, t], i) => this.seg(this.limbs[i], P[a], P[b], t, t));
    // torso box oriented by the shoulders
    const up = A.subVectors(P[J.chest], P[J.pelvis]);
    const len = up.length(); up.normalize();
    const side = B.subVectors(P[J.lSh], P[J.rSh]);
    side.addScaledVector(up, -side.dot(up)).normalize();
    const fw = Cc.crossVectors(side, up);
    const basis = new THREE.Matrix4().makeBasis(side, up, fw);
    for (const m of [this.torso, this.stripe, this.hips]) m.quaternion.setFromRotationMatrix(basis);
    this.torso.scale.set(0.36, len + 0.12, 0.22);
    this.torso.position.copy(P[J.pelvis]).addScaledVector(up, len * 0.5);
    this.stripe.scale.set(0.37, 0.07, 0.23);
    this.stripe.position.copy(P[J.pelvis]).addScaledVector(up, len * 0.62);
    this.hips.scale.set(0.33, 0.2, 0.23);
    this.hips.position.copy(P[J.pelvis]);
    this.headM.position.copy(P[J.head]);
    this.helmet.position.copy(P[J.head]).addScaledVector(up, 0.02);
    this.helmet.quaternion.setFromRotationMatrix(basis);
    this.headM.quaternion.copy(this.helmet.quaternion);
    this.hands.forEach((m, i) => { m.position.copy(P[i ? J.rHand : J.lHand]); m.scale.setScalar(0.09); });
    this.feet.forEach((m, i) => {
      m.position.copy(P[i ? J.rFoot : J.lFoot]);
      m.quaternion.copy(this.torso.quaternion);
      m.scale.set(0.1, 0.08, 0.24);
    });
  }

  seg(m, a, b, tx, tz) {
    const d = D.subVectors(b, a); const l = d.length() || 1e-4;
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(Yv, d.multiplyScalar(1 / l));
    m.scale.set(tx, l + tx * 0.5, tz);
  }

  // funny medical report from how hard each body part actually hit the ground
  injuries() {
    if (!this.rag) return [];
    const imp = this.rag.impact;
    const parts = [
      ['Skull', [J.head]], ['Left collarbone', [J.lSh]], ['Right collarbone', [J.rSh]], ['Ribs', [J.chest]],
      ['Left wrist', [J.lHand]], ['Right wrist', [J.rHand]], ['Left elbow', [J.lEl]], ['Right elbow', [J.rEl]],
      ['Tailbone', [J.pelvis]], ['Left knee', [J.lKnee]], ['Right knee', [J.rKnee]], ['Left ankle', [J.lFoot]], ['Right ankle', [J.rFoot]],
    ];
    const grades = [[4, 'Bruised', 120, 400], [6, 'Sprained', 600, 1500], [8.5, 'Cracked', 1800, 3500], [11, 'Fractured', 3800, 7200], [14, 'Shattered', 9000, 16000]];
    const out = [];
    for (const [name, ids] of parts) {
      const hit = Math.max(...ids.map((i) => imp[i]));
      let g = null;
      for (const gr of grades) if (hit >= gr[0]) g = gr;
      if (g) out.push({ bone: name, damage: g[1], cost: Math.round((g[2] + Math.random() * (g[3] - g[2])) / 10) * 10, hit });
    }
    out.sort((a, b) => b.hit - a.hit);
    return out.slice(0, 4);
  }
}
