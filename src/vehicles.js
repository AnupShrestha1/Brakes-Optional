// Vehicles: a rigid chassis box with wheels pinned to it on soft "suspension" pins, and seat/grip/peg pins
// that hold the rider on until a hard enough crash tears them loose.
// Chassis coordinates: x forward, y up, z right, origin at the box centre.

import * as THREE from '../vendor/three.module.min.js';
import { IDENT } from './physics.js';

export const VEHICLE_BODY = 2;

const M = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
function part(g, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; }
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r, len, n = 10) => new THREE.CylinderGeometry(r, r, len, n);

// each: price (coins), chassis half sizes h, mass, how high the chassis centre sits when parked (lift),
// rider seat (pelvis) and pose, whether the hands/feet are pinned, wheels, motor, and a mesh builder
export const VEHICLES = [
  {
    id: 'cart', name: 'Shopping Cart', price: 0, blurb: 'Wobbly wheels, zero brakes. A classic.',
    h: [0.45, 0.26, 0.3], mass: 18, lift: 0.4, seat: [-0.08, 0.02, 0], pose: 'legs', grips: true, pegs: false,
    wheels: [[0.36, -0.33, 0.24, 0.07], [0.36, -0.33, -0.24, 0.07], [-0.36, -0.33, 0.24, 0.07], [-0.36, -0.33, -0.24, 0.07]],
    mesh(g) {
      const wire = M('#B8C2CC'), red = M('#D8402F');
      for (const [x, y, z, w, h, d] of [[0, -0.24, 0, 0.9, 0.03, 0.6], [0.44, 0, 0, 0.03, 0.5, 0.6], [-0.44, 0, 0, 0.03, 0.5, 0.6], [0, 0, 0.29, 0.9, 0.5, 0.03], [0, 0, -0.29, 0.9, 0.5, 0.03]]) part(g, box(w, h, d), wire, x, y, z);
      for (let i = -3; i <= 3; i++) part(g, box(0.012, 0.5, 0.6), wire, i * 0.12, 0, 0);
      part(g, cyl(0.025, 0.66), red, -0.52, 0.32, 0, Math.PI / 2, 0, 0);
      part(g, box(0.1, 0.06, 0.03), wire, -0.48, 0.28, 0.3); part(g, box(0.1, 0.06, 0.03), wire, -0.48, 0.28, -0.3);
    },
  },
  {
    id: 'bike', name: 'Old Bicycle', price: 400, blurb: 'Two wheels, one bell, no hope.',
    h: [0.5, 0.28, 0.2], mass: 14, lift: 0.6, seat: [-0.2, 0.42, 0], pose: 'ride', grips: true, pegs: true,
    wheels: [[0.55, -0.27, 0, 0.33], [-0.55, -0.27, 0, 0.33]],
    mesh(g) {
      const frame = M('#2F8F6A'), dark = M('#26262E');
      part(g, box(0.96, 0.06, 0.06), frame, 0, 0, 0);
      part(g, box(0.06, 0.5, 0.06), frame, -0.2, 0.18, 0, 0, 0, -0.25);
      part(g, box(0.06, 0.55, 0.06), frame, 0.46, 0.2, 0, 0, 0, 0.3);
      part(g, box(0.06, 0.06, 0.62), dark, 0.37, 0.44, 0);
      part(g, box(0.28, 0.06, 0.14), dark, -0.24, 0.42, 0);
    },
  },
  {
    id: 'chair', name: 'Office Chair', price: 900, blurb: 'Ergonomic. Until it is not.',
    h: [0.26, 0.06, 0.26], mass: 15, lift: 0.5, seat: [0, 0.16, 0], pose: 'wave', grips: false, pegs: false,
    wheels: [[0.3, -0.39, 0, 0.055], [-0.3, -0.39, 0, 0.055], [0, -0.39, 0.3, 0.055], [0, -0.39, -0.3, 0.055]],
    mesh(g) {
      const cloth = M('#3F5BD9'), dark = M('#26262E'), steel = M('#9AA3AD');
      part(g, box(0.52, 0.1, 0.52), cloth, 0, 0, 0);
      part(g, box(0.1, 0.6, 0.5), cloth, -0.26, 0.36, 0);
      part(g, cyl(0.04, 0.32), steel, 0, -0.2, 0);
      for (const a of [0, 1, 2, 3]) part(g, box(0.62, 0.04, 0.05), dark, 0, -0.36, 0, 0, a * Math.PI / 4 * 2 / 2 + Math.PI / 4 * (a % 2), 0);
    },
  },
  {
    id: 'kart', name: 'Go-Kart', price: 2500, blurb: 'A lawnmower engine with ambition. Keeps pushing.',
    h: [0.72, 0.1, 0.4], mass: 90, lift: 0.25, seat: [-0.18, 0.2, 0], pose: 'legs', grips: true, pegs: false, motor: 7,
    wheels: [[0.56, -0.08, 0.46, 0.15], [0.56, -0.08, -0.46, 0.15], [-0.56, -0.08, 0.46, 0.17], [-0.56, -0.08, -0.46, 0.17]],
    mesh(g) {
      const body = M('#E8B020'), dark = M('#26262E'), red = M('#D8402F');
      part(g, box(1.44, 0.12, 0.7), body, 0, 0, 0);
      part(g, box(0.4, 0.3, 0.5), red, -0.25, 0.16, 0);
      part(g, box(0.3, 0.2, 0.6), dark, 0.6, 0.06, 0);
      part(g, cyl(0.12, 0.04, 12), dark, 0.18, 0.36, 0, 0, 0, Math.PI / 2 - 0.5);
      part(g, box(0.25, 0.25, 0.3), dark, -0.62, 0.18, 0);
    },
  },
  {
    id: 'tub', name: 'Bathtub', price: 5000, blurb: 'Clawfoot, cast iron, on castors. Heavy hits.',
    h: [0.78, 0.28, 0.38], mass: 140, lift: 0.42, seat: [-0.3, 0.0, 0], pose: 'legs', grips: false, pegs: false,
    wheels: [[0.6, -0.33, 0.3, 0.1], [0.6, -0.33, -0.3, 0.1], [-0.6, -0.33, 0.3, 0.1], [-0.6, -0.33, -0.3, 0.1]],
    mesh(g) {
      const enamel = M('#F4F4F0'), gold = M('#E0B040'), water = M('#7EC8E8');
      part(g, box(1.56, 0.5, 0.76), enamel, 0, 0, 0);
      part(g, box(1.4, 0.05, 0.6), water, 0, 0.2, 0);
      for (const [x, z] of [[0.6, 0.3], [0.6, -0.3], [-0.6, 0.3], [-0.6, -0.3]]) part(g, box(0.08, 0.14, 0.08), gold, x, -0.3, z);
      part(g, cyl(0.03, 0.3), gold, 0.74, 0.35, 0);
    },
  },
  {
    id: 'rocket', name: 'Rocket Sled', price: 12000, blurb: 'Two and a half seconds of pure thrust.',
    h: [0.95, 0.12, 0.32], mass: 80, lift: 0.13, seat: [-0.25, 0.22, 0], pose: 'legs', grips: true, pegs: false, thrust: 16, burn: 2.5, slide: true,
    wheels: [],
    mesh(g) {
      const body = M('#C8372B'), steel = M('#9AA3AD'), dark = M('#26262E');
      part(g, box(1.9, 0.14, 0.6), body, 0, 0, 0);
      part(g, box(1.9, 0.05, 0.06), steel, 0, -0.1, 0.26); part(g, box(1.9, 0.05, 0.06), steel, 0, -0.1, -0.26);
      part(g, cyl(0.16, 0.8, 12), steel, -0.65, 0.24, 0, 0, 0, Math.PI / 2);
      part(g, new THREE.ConeGeometry(0.16, 0.3, 12), body, 0.92, 0.06, 0, 0, 0, -Math.PI / 2);
      part(g, cyl(0.12, 0.1, 12), dark, -1.08, 0.24, 0, 0, 0, Math.PI / 2);
      const flame = part(g, new THREE.ConeGeometry(0.14, 0.7, 10), new THREE.MeshBasicMaterial({ color: '#FFB030' }), -1.45, 0.24, 0, 0, 0, Math.PI / 2);
      g.userData.flame = flame;
    },
  },
];
export const vehicleById = (id) => VEHICLES.find((v) => v.id === id) || VEHICLES[0];

export class Vehicle {
  // build in the world with the chassis parked at ground point s (x, y, z), pitched by tilt radians about z
  constructor(scene, world, def, s, tilt, rider) {
    this.def = def; this.world = world;
    const c = Math.cos(tilt), sn = Math.sin(tilt);
    const R = [c, sn, 0, -sn, c, 0, 0, 0, 1];
    const centre = [s[0] - sn * def.lift, s[1] + c * def.lift, s[2]];
    this.box = world.addBox(centre, def.h, R, { mass: def.mass, body: VEHICLE_BODY, fr: def.slide ? 0.04 : 0.5, r: 0.04 });
    this.wheels = def.wheels.map(([x, y, z, r]) => {
      const p = world.boxPoint(this.box, [x, y, z], [0, 0, 0]);
      const i = world.add(p[0], p[1], p[2], { mass: 2 + r * 10, r, fr: 0.03, bounce: 0.15, body: VEHICLE_BODY, sphere: true });
      const pin = world.pin(i, this.box, [x, y, z], { stiff: 0.5, brk: 0.8 });
      return { i, r, pin, spin: 0, l: [x, y, z] };
    });
    // the rider sits on the seat; hands and feet are pinned where they spawn when the vehicle has grips/pegs
    const seat = world.boxPoint(this.box, def.seat, [0, 0, 0]);
    const id = rider.spawn(world, seat, def.pose, tilt);
    world.noCollide(VEHICLE_BODY, 1);
    const local = (i) => toLocal(world, this.box, [world.x[i], world.y[i], world.z[i]]);
    this.pins = [world.pin(id.pelvis, this.box, def.seat, { stiff: 0.5, brk: 0.35, tag: 'seat' })];
    if (def.grips) for (const j of ['haL', 'haR']) this.pins.push(world.pin(id[j], this.box, local(id[j]), { stiff: 0.4, brk: 0.25, tag: 'grip' }));
    if (def.pegs || def.pose === 'legs') for (const j of ['ftL', 'ftR']) this.pins.push(world.pin(id[j], this.box, local(id[j]), { stiff: 0.4, brk: 0.3, tag: 'peg' }));
    this.attached = true;
    this.burn = def.burn || 0;
    // meshes
    this.group = new THREE.Group(); def.mesh(this.group); scene.add(this.group);
    const tyre = M('#26262E'), hub = M('#C9CED4');
    this.wheelMeshes = this.wheels.map((w) => {
      const g = new THREE.Group();
      const t = new THREE.Mesh(new THREE.CylinderGeometry(w.r, w.r, Math.max(0.05, w.r * 0.5), 14), tyre); t.rotation.x = Math.PI / 2; t.castShadow = true; g.add(t);
      const s = new THREE.Mesh(new THREE.BoxGeometry(w.r * 1.6, w.r * 0.25, Math.max(0.06, w.r * 0.55)), hub); g.add(s);
      scene.add(g); return g;
    });
    this.ids = [...this.box.ids, ...this.wheels.map((w) => w.i)];
    this._m = new THREE.Matrix4();
  }

  // push from motors/rockets; dt seconds
  drive(dt) {
    const d = this.def, w = this.world, R = this.box.R;
    let a = 0;
    // engines only push while someone is aboard and the right way up
    if (!this.attached || R[4] < 0.3) return;
    if (d.motor && this.wheels.some((wh) => wh.pin.alive && w.contact[wh.i])) a = d.motor;
    if (d.thrust && this.burn > 0) { a = d.thrust; this.burn -= dt; }
    if (!a) return;
    for (const i of this.ids) w.addVel(i, R[0] * a * dt, R[1] * a * dt, R[2] * a * dt);
  }

  // whether the rider is still held by the seat; once the seat pin goes, every pin lets go
  checkAttached() {
    if (!this.attached) return false;
    if (!this.pins[0].alive) { for (const p of this.pins) p.alive = false; this.attached = false; return false; }
    return true;
  }
  eject() { for (const p of this.pins) p.alive = false; this.attached = false; }

  update(dt) {
    const B = this.box, R = B.R, w = this.world;
    this._m.set(R[0], R[3], R[6], B.c[0], R[1], R[4], R[7], B.c[1], R[2], R[5], R[8], B.c[2], 0, 0, 0, 1);
    this.group.matrixAutoUpdate = false; this.group.matrix.copy(this._m);
    const fwd = new THREE.Vector3(R[0], R[1], R[2]);
    const flame = this.group.userData.flame;
    if (flame) { flame.visible = this.burn > 0; flame.scale.setScalar(0.8 + Math.random() * 0.5); }
    this.wheels.forEach((wh, k) => {
      const g = this.wheelMeshes[k];
      g.position.set(w.x[wh.i], w.y[wh.i], w.z[wh.i]);
      const v = new THREE.Vector3(w.x[wh.i] - w.px[wh.i], w.y[wh.i] - w.py[wh.i], w.z[wh.i] - w.pz[wh.i]).divideScalar(w.h);
      wh.spin -= v.dot(fwd) / wh.r * dt;
      g.quaternion.setFromRotationMatrix(this._m).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), wh.spin));
    });
  }
  dispose(scene) { scene.remove(this.group); for (const g of this.wheelMeshes) scene.remove(g); }
}

function toLocal(world, B, p) {
  const R = B.R, dx = p[0] - B.c[0], dy = p[1] - B.c[1], dz = p[2] - B.c[2];
  return [dx * R[0] + dy * R[1] + dz * R[2], dx * R[3] + dy * R[4] + dz * R[5], dx * R[6] + dy * R[7] + dz * R[8]];
}
export { IDENT };
