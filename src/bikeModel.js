// Chunky low-poly bike. Model space: +z forward, +y up, +x is the bike's LEFT side.
// While riding it follows the physics; after a crash it tumbles as one solid piece.

import * as THREE from '../vendor/three.module.min.js';
import { Ragdoll } from './ragdoll.js';

const mat = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
const M = { frame: mat('#B5532F'), dark: mat('#7D3A22'), tire: mat('#1A100B'), rim: mat('#9AA0A6'), seat: mat('#2B1A12') };
const BOX = new THREE.BoxGeometry(1, 1, 1);
const Y = new THREE.Vector3(0, 1, 0);

// repaint the bike (frame colour, and the darker stays and cranks)
export function setPaint(frame, dark) { M.frame.color.set(frame); M.dark.color.set(dark); }
export const PIVOT = new THREE.Vector3(0, 0.74, 0.34);   // steering pivot (head tube)
export const BAR_END = new THREE.Vector3(0.33, 0.27, 0.02); // left bar end, relative to pivot
export const BB = new THREE.Vector3(0, 0.3, -0.08);

function tube(parent, a, b, r, m) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const mesh = new THREE.Mesh(BOX, m);
  const d = B.clone().sub(A);
  mesh.position.copy(A).addScaledVector(d, 0.5);
  mesh.quaternion.setFromUnitVectors(Y, d.clone().normalize());
  mesh.scale.set(r, d.length(), r);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function wheel() {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.055, 4, 12), M.tire);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.018, 3, 12), M.rim);
  tire.rotation.y = rim.rotation.y = Math.PI / 2;
  tire.castShadow = true;
  g.add(tire, rim);
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(BOX, M.rim);
    sp.scale.set(0.015, 0.5, 0.015); sp.rotation.x = (i * Math.PI) / 3;
    g.add(sp);
  }
  const hub = new THREE.Mesh(BOX, M.dark); hub.scale.set(0.14, 0.06, 0.06); g.add(hub);
  return g;
}

const _f = new THREE.Vector3(), _u = new THREE.Vector3(), _l = new THREE.Vector3(), _t = new THREE.Vector3();

// world matrix for the bike from the physics state
export function bikeMatrix(bike, out) {
  const s = Math.sin(bike.psi), c = Math.cos(bike.psi), sp = Math.sin(bike.pitch), cp = Math.cos(bike.pitch);
  _f.set(s * cp, sp, -c * cp);
  _u.set(-s * sp, cp, c * sp);
  _l.crossVectors(_u, _f);
  const cl = Math.cos(bike.lean), sl = Math.sin(bike.lean);
  _t.copy(_u).multiplyScalar(cl).addScaledVector(_l, -sl);
  _l.multiplyScalar(cl).addScaledVector(_u, sl);
  out.makeBasis(_l, _t, _f).setPosition(bike.pos);
  return out;
}

const RAG_PTS = [
  [0, 0.34, -0.55], [0, 0.34, 0.56], [0, 0.3, -0.08], [0, 0.92, -0.27], [0, 0.86, 0.32], [0.35, 1.0, 0.36], [-0.35, 1.0, 0.36],
];

export class BikeModel {
  // tyre width for the bike being ridden (1 = the starter's): wider tyres read as a beefier bike
  setTyres(w) { for (const t of this.tires) t.scale.z = w; }

  constructor(scene) {
    const root = (this.root = new THREE.Group());
    root.matrixAutoUpdate = false;
    // frame
    tube(root, [0, 0.3, -0.08], [0, 0.64, 0.34], 0.075, M.frame);    // down tube
    tube(root, [0, 0.84, -0.22], [0, 0.84, 0.32], 0.065, M.frame);   // top tube
    tube(root, [0, 0.3, -0.08], [0, 0.88, -0.24], 0.07, M.frame);    // seat tube
    tube(root, [0.06, 0.34, -0.55], [0.05, 0.3, -0.08], 0.045, M.dark);
    tube(root, [-0.06, 0.34, -0.55], [-0.05, 0.3, -0.08], 0.045, M.dark);
    tube(root, [0.06, 0.34, -0.55], [0.04, 0.82, -0.22], 0.04, M.dark);
    tube(root, [-0.06, 0.34, -0.55], [-0.04, 0.82, -0.22], 0.04, M.dark);
    tube(root, [0, 0.88, -0.24], [0, 0.96, -0.27], 0.035, M.rim);    // seat post
    const seat = new THREE.Mesh(BOX, M.seat); seat.scale.set(0.14, 0.06, 0.28); seat.position.set(0, 0.99, -0.27); root.add(seat);
    const crank = new THREE.Mesh(BOX, M.dark); crank.scale.set(0.22, 0.1, 0.1); crank.position.copy(BB); root.add(crank);
    this.crankArm = new THREE.Group(); this.crankArm.position.copy(BB); root.add(this.crankArm);
    tube(this.crankArm, [0.12, 0, 0], [0.12, 0, 0.17], 0.03, M.rim);
    tube(this.crankArm, [-0.12, 0, 0], [-0.12, 0, -0.17], 0.03, M.rim);
    // wheels
    this.rear = wheel(); this.rear.position.set(0, 0.34, -0.55); root.add(this.rear);
    // front assembly turns about the head tube
    this.front = new THREE.Group(); this.front.position.copy(PIVOT); root.add(this.front);
    tube(this.front, [0, -0.14, 0.02], [0, 0.12, -0.02], 0.08, M.frame);   // head tube
    tube(this.front, [0.07, -0.1, 0.0], [0.07, -0.4, 0.22], 0.045, M.dark);
    tube(this.front, [-0.07, -0.1, 0.0], [-0.07, -0.4, 0.22], 0.045, M.dark);
    tube(this.front, [0, 0.12, -0.02], [0, 0.27, 0.02], 0.05, M.dark);    // stem
    tube(this.front, [0.36, 0.27, 0.02], [-0.36, 0.27, 0.02], 0.035, M.rim); // bars
    tube(this.front, [0.36, 0.27, 0.02], [0.26, 0.27, 0.02], 0.05, M.seat);
    tube(this.front, [-0.36, 0.27, 0.02], [-0.26, 0.27, 0.02], 0.05, M.seat);
    this.frontWheel = wheel(); this.frontWheel.position.set(0, -0.4, 0.22); this.front.add(this.frontWheel);
    this.tires = [this.rear.children[0], this.frontWheel.children[0]];
    scene.add(root);
    this.spin = 0;
    this.rag = null;
    this.barsVisual = 0;
  }

  updateRiding(bike, dt) {
    bikeMatrix(bike, this.root.matrix);
    this.root.matrixWorldNeedsUpdate = true;
    // the front wheel never turns past 45°, knocked or not
    const target = Math.max(-Math.PI / 4, Math.min(Math.PI / 4, bike.steerSm * 0.32 + bike.bars));
    this.barsVisual += (target - this.barsVisual) * Math.min(1, dt * 14);
    this.front.rotation.y = -this.barsVisual;
    if (!bike.airborne) this.spin += (bike.speed / 0.34) * dt; else this.spin += (bike.speed / 0.34) * dt * 0.6;
    this.rear.rotation.x = this.spin; this.frontWheel.rotation.x = this.spin;
    this.crankArm.rotation.x = bike.crank;
  }

  startRagdoll(bike, kind, dt) {
    const rag = (this.rag = new Ragdoll(RAG_PTS.length));
    const v = new THREE.Vector3();
    RAG_PTS.forEach((p, i) => { v.set(...p).applyMatrix4(this.root.matrix); rag.set(i, v.x, v.y, v.z); });
    rag.linkAll(RAG_PTS.map((_, i) => i));
    rag.r[0] = rag.r[1] = 0.34;
    rag.fric = 0.25;
    const keep = kind === 'rock' || kind === 'log' || kind === 'wall' ? 0.25 : kind === 'overBars' ? 0.55 : 0.85;
    const bv = bike.vel;
    for (let i = 0; i < rag.n; i++) {
      const up = i >= 3 ? 1.2 : 0.4;
      rag.setVel(i, bv.x * keep + (Math.random() - 0.5), bv.y * keep + up, bv.z * keep + (Math.random() - 0.5), dt);
    }
    this.front.rotation.y = (Math.random() - 0.5) * 2.4;
  }

  stepRagdoll(dt) {
    const rag = this.rag; if (!rag) return;
    rag.step(dt, 6);
    const p = rag.p;
    const rear = new THREE.Vector3(p[0], p[1], p[2]), front = new THREE.Vector3(p[3], p[4], p[5]);
    const seat = new THREE.Vector3(p[9], p[10], p[11]);
    const mid = rear.clone().add(front).multiplyScalar(0.5);
    _f.subVectors(front, rear).normalize();
    _u.subVectors(seat, mid); _u.addScaledVector(_f, -_u.dot(_f)).normalize();
    _l.crossVectors(_u, _f);
    this.root.matrix.makeBasis(_l, _u, _f).setPosition(mid.addScaledVector(_u, -0.34));
    this.root.matrixWorldNeedsUpdate = true;
  }
}
