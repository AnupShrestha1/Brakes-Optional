// Vehicles: one rigid box whose bottom corners are the wheels (or skids), and seat/belt/grip/peg pins
// that hold the rider on until a crash throws them off. The Human Cannon holds nobody: it fires the rider.
// Chassis coordinates: x forward, y up, z right, origin at the box centre.

import { discard } from './props.js';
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
    id: 'bin', name: 'Wheelie Bin', price: 200, blurb: 'Tall, tippy, and it smells. Perfect.',
    h: [0.32, 0.5, 0.32], mass: 12, lift: 0.58, seat: [-0.02, 0.45, 0], pose: 'sit', grips: true, pegs: true,
    wheels: [[-0.26, -0.5, 0.26, 0.08], [-0.26, -0.5, -0.26, 0.08], [0.26, -0.5, 0.26, 0.05], [0.26, -0.5, -0.26, 0.05]],
    mesh(g) {
      const green = M('#2F7F4A'), dark = M('#1F5A34');
      part(g, box(0.64, 1.0, 0.64), green, 0, 0, 0);
      part(g, box(0.7, 0.06, 0.7), dark, 0, 0.5, 0);
      part(g, box(0.06, 0.6, 0.7), dark, -0.38, 0.75, 0, 0, 0, 0.35);          // the lid, flung open
      part(g, cyl(0.025, 0.66), dark, -0.36, 0.42, 0, Math.PI / 2, 0, 0);       // handle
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
    id: 'hopper', name: 'Space Hopper', price: 1500, blurb: 'Orange, inflatable, unstoppable. Bounces the whole way.',
    h: [0.42, 0.34, 0.42], mass: 16, lift: 0.46, seat: [-0.05, 0.5, 0], pose: 'legs', grips: true, pegs: false, hop: 5, slide: true,
    wheels: [],
    mesh(g) {
      const orange = M('#F28A2E'), dark = M('#1B2333'), white = M('#F7FAFC');
      part(g, new THREE.IcosahedronGeometry(0.5, 1), orange, 0, 0.03, 0).scale.set(1, 0.92, 1);
      for (const z of [-0.14, 0.14]) { part(g, new THREE.ConeGeometry(0.07, 0.36, 6), orange, 0.24, 0.55, z, z * 1.6, 0, -0.25); part(g, new THREE.IcosahedronGeometry(0.085, 0), white, 0.44, 0.16, z); part(g, new THREE.IcosahedronGeometry(0.045, 0), dark, 0.51, 0.16, z); }
      part(g, box(0.03, 0.05, 0.34), dark, 0.49, -0.08, 0);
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
    id: 'sofa', name: 'Sofa on Castors', price: 3500, blurb: 'Three-seater. One passenger. No brakes.',
    h: [0.9, 0.3, 0.45], mass: 60, lift: 0.4, seat: [-0.05, 0.35, 0], pose: 'sit', grips: false, pegs: true,
    wheels: [[0.8, -0.33, 0.38, 0.07], [0.8, -0.33, -0.38, 0.07], [-0.8, -0.33, 0.38, 0.07], [-0.8, -0.33, -0.38, 0.07]],
    mesh(g) {
      const fab = M('#8A4A9A'), cush = M('#A55CB8'), wood = M('#6B4A2A');
      part(g, box(1.8, 0.3, 0.9), fab, 0, -0.1, 0);
      for (const z of [-0.28, 0.28]) part(g, box(0.55, 0.14, 0.4), cush, 0.05, 0.12, z);
      part(g, box(0.3, 0.75, 0.9), fab, -0.75, 0.2, 0);                          // backrest (behind the rider)
      for (const z of [-0.5, 0.5]) part(g, box(1.8, 0.35, 0.14), fab, 0, 0.1, z); // armrests
      for (const [x, z] of [[0.8, 0.38], [0.8, -0.38], [-0.8, 0.38], [-0.8, -0.38]]) part(g, box(0.06, 0.1, 0.06), wood, x, -0.28, z);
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
    id: 'ejector', name: 'Ejector Seat', price: 7500, blurb: 'Press Bail. Regret it for the next four seconds.',
    h: [0.4, 0.14, 0.36], mass: 60, lift: 0.36, seat: [-0.04, 0.26, 0], pose: 'legs', grips: false, pegs: false, fling: 15,
    wheels: [[0.36, -0.2, 0.32, 0.1], [0.36, -0.2, -0.32, 0.1], [-0.36, -0.2, 0.32, 0.1], [-0.36, -0.2, -0.32, 0.1]],
    mesh(g) {
      const olive = M('#6E7A5A'), dark = M('#1B2333'), yellow = M('#FFD21F'), steel = M('#9AA3AD');
      part(g, box(0.8, 0.1, 0.7), steel, 0, -0.08, 0); part(g, box(0.6, 0.16, 0.56), olive, 0, 0.06, 0);
      part(g, box(0.14, 0.95, 0.56), olive, -0.34, 0.5, 0, 0, 0, 0.12); part(g, box(0.16, 0.24, 0.4), dark, -0.42, 1.02, 0, 0, 0, 0.12);
      for (const z of [-0.33, 0.33]) { part(g, box(0.06, 1.1, 0.06), steel, -0.46, 0.45, z, 0, 0, 0.12); part(g, cyl(0.07, 0.5, 8), M('#D6202C'), -0.5, 0.2, z * 0.6); }
      for (let k = 0; k < 4; k++) part(g, box(0.1, 0.1, 0.08), k % 2 ? dark : yellow, 0.32, 0.12, -0.12 + k * 0.08);
    },
  },
  {
    id: 'glider', name: 'Hang Glider', price: 9000, blurb: 'Technically flying. Technically.',
    h: [0.6, 0.1, 0.34], mass: 22, lift: 0.3, seat: [-0.1, 0.22, 0], pose: 'legs', grips: true, pegs: false, glide: true,
    wheels: [[0.5, -0.14, 0.3, 0.12], [-0.4, -0.14, 0.36, 0.12], [0.5, -0.14, -0.3, 0.12], [-0.4, -0.14, -0.36, 0.12]],
    mesh(g) {
      const steel = M('#9AA3AD'), a = new THREE.MeshLambertMaterial({ color: '#E0387A', flatShading: true, side: THREE.DoubleSide }), b = new THREE.MeshLambertMaterial({ color: '#FFD21F', flatShading: true, side: THREE.DoubleSide });
      part(g, box(1.2, 0.06, 0.5), steel, 0, 0, 0);
      for (const z of [-0.24, 0.24]) { part(g, cyl(0.025, 1.5, 6), steel, 0.35, 0.75, z, 0, 0, -0.16); part(g, cyl(0.025, 1.5, 6), steel, -0.35, 0.75, z, 0, 0, 0.16); }
      for (const s of [-1, 1]) {
        const tri = (p, m) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.computeVertexNormals(); part(g, q, m, 0, 0, 0); };
        tri([1.15, 1.6, 0, -0.75, 1.62, 0, -0.35, 1.5, s * 1.25], a); tri([1.15, 1.6, 0, -0.35, 1.5, s * 1.25, -0.85, 1.4, s * 2.3], b);
      }
    },
  },
  {
    id: 'rocket', name: 'Rocket Sled', price: 12000, blurb: 'Two seconds of pure thrust.',
    h: [0.95, 0.12, 0.32], mass: 80, lift: 0.13, seat: [-0.25, 0.22, 0], pose: 'legs', grips: true, pegs: false, thrust: 11, burn: 2, slide: true,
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
  {
    id: 'dodgem', name: 'Bumper Car', price: 15000, blurb: 'Hits something, bounces higher. Then higher again.',
    h: [0.78, 0.2, 0.5], mass: 120, lift: 0.36, seat: [-0.2, 0.2, 0], pose: 'legs', grips: true, pegs: false, bumps: 2,
    wheels: [[0.5, -0.24, 0.3, 0.1], [0.5, -0.24, -0.3, 0.1], [-0.5, -0.24, 0.3, 0.1], [-0.5, -0.24, -0.3, 0.1]],
    mesh(g) {
      const blue = M('#1F3FB5'), dark = M('#1B2333'), gold = M('#FFD21F'), white = M('#F7FAFC'), steel = M('#9AA3AD');
      part(g, box(1.66, 0.2, 1.1), dark, 0, -0.08, 0); part(g, box(1.45, 0.3, 0.9), blue, 0, 0.06, 0);
      part(g, box(0.5, 0.26, 0.8), blue, 0.45, 0.3, 0, 0, 0, -0.2); part(g, box(0.16, 0.6, 0.8), blue, -0.66, 0.42, 0, 0, 0, 0.15);
      part(g, box(0.6, 0.03, 0.2), gold, 0.46, 0.44, 0, 0, 0, -0.2);
      for (const z of [-0.28, 0.28]) part(g, new THREE.IcosahedronGeometry(0.09, 1), white, 0.76, 0.2, z);
      part(g, cyl(0.02, 1.9, 6), steel, -0.78, 1.1, 0); part(g, box(0.16, 0.12, 0.03), gold, -0.72, 2.05, 0);
      part(g, cyl(0.13, 0.03, 12), dark, 0.2, 0.42, 0, 0, 0, Math.PI / 2 - 0.5);
    },
  },
  {
    id: 'loo', name: 'Portable Toilet', price: 17500, blurb: 'Not emptied since the festival. The gas goes off when it crashes.',
    h: [0.52, 0.95, 0.5], mass: 60, lift: 1.12, seat: [-0.14, -0.28, 0], pose: 'sit', grips: false, pegs: true, gas: true,
    wheels: [[0.42, -0.98, 0.4, 0.11], [0.42, -0.98, -0.4, 0.11], [-0.42, -0.98, 0.4, 0.11], [-0.42, -0.98, -0.4, 0.11]],
    mesh(g) {
      const blue = M('#2F7FC4'), deep = M('#1F5F9C'), white = M('#F7FAFC'), dark = M('#1B2333'), red = M('#D6202C');
      part(g, box(1.12, 0.12, 1.08), dark, 0, -0.88, 0);
      part(g, box(0.06, 1.8, 1.0), blue, -0.52, 0.05, 0); part(g, box(1.04, 1.8, 0.06), blue, 0, 0.05, -0.5);              // back and far side
      for (const [x, z] of [[0.5, 0.48], [-0.5, 0.48], [0.5, -0.48]]) part(g, box(0.09, 1.8, 0.09), deep, x, 0.05, z);
      for (const x of [-0.26, 0, 0.26]) part(g, box(0.05, 1.5, 0.03), deep, x, 0.05, -0.54);
      part(g, box(1.16, 0.08, 1.12), white, 0, 0.98, 0); part(g, box(0.8, 0.1, 0.76), white, 0, 1.06, 0);
      part(g, cyl(0.05, 0.5, 8), deep, -0.38, 1.25, -0.36);                                                             // the vent
      part(g, box(0.5, 0.42, 0.9), white, -0.24, -0.62, 0); part(g, cyl(0.21, 0.05, 14), dark, -0.14, -0.4, 0);          // the throne
      const door = new THREE.Group(); door.position.set(0.52, 0.05, -0.5); door.rotation.y = -0.9; g.add(door);              // swung wide open
      part(door, box(0.05, 1.7, 0.9), blue, 0, 0, -0.45); part(door, box(0.07, 0.1, 0.22), red, 0, 0.1, -0.72); part(door, box(0.07, 0.3, 0.3), white, 0, 0.5, -0.45);
      part(g, cyl(0.08, 0.14, 10), white, 0.1, 0.05, -0.42, Math.PI / 2, 0, 0);                                            // spare roll
    },
  },
  {
    id: 'cannon', name: 'Human Cannon', price: 20000, blurb: 'Skip the vehicle. Fire the volunteer.',
    h: [0.8, 0.35, 0.5], mass: 3000, lift: 0.45, seat: [-0.1, 0.75, 0], pose: 'legs', grips: false, pegs: false, cannon: true, aim: 38,
    wheels: [[0.55, -0.25, 0.55, 0.22], [0.55, -0.25, -0.55, 0.22], [-0.55, -0.25, 0.55, 0.22], [-0.55, -0.25, -0.55, 0.22]],
    mesh(g) {
      const red = M('#C8372B'), gold = M('#E0B040'), dark = M('#2A2A33'), wood = M('#8A5A2E');
      part(g, box(1.5, 0.25, 0.8), wood, 0, -0.1, 0);
      const barrel = new THREE.Group(); barrel.position.set(0, 0.45, 0); barrel.rotation.z = 38 * Math.PI / 180; g.add(barrel);
      part(barrel, cyl(0.34, 1.9, 14), red, 0.2, 0, 0, 0, 0, Math.PI / 2);
      for (const x of [-0.5, 0.3, 1.0]) part(barrel, cyl(0.37, 0.08, 14), gold, x, 0, 0, 0, 0, Math.PI / 2);
      part(barrel, cyl(0.28, 0.02, 14), dark, 1.16, 0, 0, 0, 0, Math.PI / 2);
    },
  },
  {
    id: 'lawn', name: 'Garden Chair', price: 26000, blurb: 'Eight party balloons. It goes up. Then they start to pop.',
    h: [0.3, 0.22, 0.3], mass: 12, lift: 0.27, seat: [-0.06, 0.2, 0], pose: 'wave', grips: false, pegs: false, balloons: 8, slide: true,
    wheels: [],
    mesh(g) {
      const steel = M('#C9CED4'), green = M('#2E9C5A'), white = M('#F7FAFC');
      for (const z of [-0.27, 0.27]) { part(g, box(0.05, 0.48, 0.04), steel, 0.24, -0.02, z, 0, 0, 0.25); part(g, box(0.05, 0.48, 0.04), steel, -0.2, -0.02, z, 0, 0, -0.25); part(g, box(0.5, 0.04, 0.06), white, 0.02, 0.4, z); part(g, box(0.04, 0.78, 0.04), steel, -0.36, 0.5, z, 0, 0, 0.18); }
      for (let k = 0; k < 5; k++) part(g, box(0.095, 0.03, 0.54), k % 2 ? white : green, -0.2 + k * 0.105, 0.08, 0);
      for (let k = 0; k < 6; k++) part(g, box(0.03, 0.095, 0.54), k % 2 ? white : green, -0.31 - k * 0.018, 0.2 + k * 0.115, 0, 0, 0, 0.18);
      // the balloons hang from their own group, which stays upright whatever the chair does
      const up = new THREE.Group(); up.position.set(-0.36, 0.7, 0); g.add(up); g.userData.balloons = up;
      const cols = ['#D6202C', '#FFD21F', '#3FA7E0', '#E0387A', '#2E9C5A', '#F28A2E', '#8A5FD0', '#F7FAFC'], cord = M('#1B2333');
      for (let k = 0; k < 8; k++) {
        const a = k * 2.4, r = 0.16 + (k % 4) * 0.17, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 1.5 + ((k * 3) % 8) * 0.14, b = new THREE.Group(), c = M(cols[k]);
        const ball = part(b, new THREE.IcosahedronGeometry(0.27, 2), c, x, y, z); if (ball) ball.scale.set(1, 1.2, 1);
        part(b, new THREE.ConeGeometry(0.05, 0.08, 6), c, x, y - 0.34, z);
        const s = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 4), cord), top = new THREE.Vector3(x, y - 0.36, z), l = top.length();
        s.scale.y = l; s.position.copy(top).multiplyScalar(0.5); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.normalize()); b.add(s);
        b.userData.at = [x, y, z]; b.userData.c = cols[k]; up.add(b);
      }
    },
  },
];
export const vehicleById = (id) => VEHICLES.find((v) => v.id === id) || VEHICLES[0];

// Gold plating: what's left to buy once everything else has been. The same model in shades of gold, and it pays more.
export const GOLD_PAY = 1.25, GOLD_RANK = 8;
export const goldPrice = (def) => 80000 + def.price * 20;
const deep = new THREE.Color('#8A5A0C'), rich = new THREE.Color('#F2B21E'), pale = new THREE.Color('#FFE58A');
export function gild(group) {
  const done = new Map();
  group.traverse((o) => {
    if (!o.isMesh || !o.material || !o.material.color || o.material.transparent) return;
    if (!done.has(o.material)) {
      const m = o.material.clone(), c = m.color, l = Math.sqrt(0.3 * c.r + 0.59 * c.g + 0.11 * c.b);
      m.color = l < 0.5 ? deep.clone().lerp(rich, l * 2) : rich.clone().lerp(pale, l * 2 - 1);
      if (m.emissive) m.emissive.set('#5A3A00');
      done.set(o.material, m);
    }
    o.material = done.get(o.material);
  });
}

export class Vehicle {
  // build in the world with the chassis parked at ground point s (x, y, z), pitched by tilt radians about z
  constructor(scene, world, def, s, tilt, rider) {
    this.def = def; this.world = world;
    const c = Math.cos(tilt), sn = Math.sin(tilt);
    const R = [c, sn, 0, -sn, c, 0, 0, 0, 1];
    // One rigid box carries the whole vehicle: its four bottom corners are the wheels (or skids), its
    // top corners the top of the chassis. Pinned-on wheels wobbled and tipped carts over; this can't.
    // Everything else is described in chassis coordinates; `off` is where the box centre sits in them.
    const ws = def.wheels, top = def.h[1];
    const wr = ws.length ? Math.max(...ws.map((q) => q[3])) : 0.04;
    const axle = ws.length ? Math.min(...ws.map((q) => q[1])) : -def.h[1] + wr;
    // wheels in a "+" (office chair) become a square of the same reach; two in a line (bike) get some width
    let ax = ws.length ? Math.max(...ws.map((q) => Math.abs(q[0]))) : def.h[0] - wr;
    let az = ws.length ? Math.max(...ws.map((q) => Math.abs(q[2]))) : def.h[2] - wr;
    if (ws.length === 4 && ws.some((q) => Math.abs(q[0]) < 0.01)) { ax *= 0.75; az *= 0.75; }
    az = Math.max(az, 0.16);
    const chy = (top - axle) / 2;
    this.off = [0, (top + axle) / 2, 0];
    const lift = def.lift;
    const chassis = [s[0] - sn * lift, s[1] + c * lift, s[2]];
    const centre = [chassis[0] - sn * this.off[1], chassis[1] + c * this.off[1], chassis[2]];
    this.box = world.addBox(centre, [ax + wr * 0.6, chy + wr * 0.6, az + wr * 0.6], R, {
      mass: def.mass + ws.length * 3, body: VEHICLE_BODY, fr: 0.5, r: 0.05, ch: [ax, chy, az],
      bottom: { r: wr, fr: def.slide ? 0.05 : 0.025, bounce: 0.12 },
    });
    this.box.fr = def.slide ? 0.05 : 0.5;
    this.bottom = this.box.ids.filter((_, k) => !(k & 2));
    const L = (l) => [l[0] - this.off[0], l[1] - this.off[1], l[2] - this.off[2]];
    this.wheels = ws.map(([x, y, z, r]) => ({ r, l: L([x, y, z]), spin: 0 }));
    // the rider sits on the seat; hands and feet are pinned where they spawn when the vehicle has grips/pegs
    const seat = world.boxPoint(this.box, L(def.seat), [0, 0, 0]);
    const id = rider.spawn(world, seat, def.pose, tilt + (def.aim || 0) * Math.PI / 180);
    this.crew = rider.ids; this.bumps = def.bumps || 0; this.grace = 0;
    world.noCollide(VEHICLE_BODY, 1); world.noCollide(VEHICLE_BODY, 50);   // 50: floorboards, which only have to feel solid to Buckle
    const local = (i) => toLocal(world, this.box, [world.x[i], world.y[i], world.z[i]]);
    this.pins = [world.pin(id.pelvis, this.box, L(def.seat), { stiff: 0.5, brk: 0.35, tag: 'seat' })];
    // and a belt across the chest: with only the pelvis held, the torso balanced on it like an upturned
    // pendulum and its sway rolled the whole vehicle over
    this.pins.push(world.pin(id.chest, this.box, local(id.chest), { stiff: 0.5, brk: 0.35, tag: 'belt' }));
    if (def.grips) for (const j of ['haL', 'haR']) this.pins.push(world.pin(id[j], this.box, local(id[j]), { stiff: 0.4, brk: 0.25, tag: 'grip' }));
    if (def.pegs || def.pose === 'legs') for (const j of ['ftL', 'ftR']) this.pins.push(world.pin(id[j], this.box, local(id[j]), { stiff: 0.4, brk: 0.3, tag: 'peg' }));
    if (this.bumps) for (const p of this.pins) { p.was = p.brk; p.brk = 0; }   // strapped in until the last bump
    // the vehicle answers the rider's pins as if much heavier: a light cart carrying a heavy ragdoll on
    // pins otherwise rocks itself over within seconds
    for (const p of this.pins) p.boxW = 0.12;
    this.attached = true;
    // a cannon holds nobody: the rider just waits in the barrel until fired
    if (def.cannon) { for (const p of this.pins) p.alive = false; this.pins = []; this.attached = false; }
    this.burn = def.burn || 0;
    // meshes: the chassis model hangs off the box frame, shifted back to chassis coordinates
    this.group = new THREE.Group(); scene.add(this.group);
    const inner = new THREE.Group(); inner.position.set(-this.off[0], -this.off[1], -this.off[2]);
    def.mesh(inner); this.group.add(inner);
    this.group.userData.flame = inner.userData.flame;
    this.balloons = inner.userData.balloons; this.pops = []; this.aloft = 0;
    const tyre = M('#26262E'), hub = M('#C9CED4');
    this.wheelMeshes = this.wheels.map((w) => {
      const g = new THREE.Group();
      const t = new THREE.Mesh(new THREE.CylinderGeometry(w.r, w.r, Math.max(0.05, w.r * 0.5), 14), tyre); t.rotation.x = Math.PI / 2; t.castShadow = true; g.add(t);
      const h = new THREE.Mesh(new THREE.BoxGeometry(w.r * 1.6, w.r * 0.25, Math.max(0.06, w.r * 0.55)), hub); g.add(h);
      g.position.set(...w.l); this.group.add(g); return g;
    });
    this.ids = [...this.box.ids];
    this._m = new THREE.Matrix4();
    this._v = [0, 0, 0];
  }

  // push from motors/rockets; dt seconds
  drive(dt) {
    const d = this.def, w = this.world, R = this.box.R;
    let a = 0;
    this.steady(dt);
    if (d.balloons) this.float(dt);
    // engines only push while someone is aboard and the right way up
    if (!this.attached || R[4] < 0.3) return;
    const down = this.bottom.some((i) => w.contact[i]);
    if (d.hop) {   // off again each time it touches down
      this.rest = (this.rest || 0) - dt;
      if (down && this.rest <= 0) { this.rest = 0.55; this.hopped = true; const q = this._v; for (const i of [...this.ids, ...this.crew]) { w.vel(i, q); w.setVel(i, q[0] + 0.8, Math.max(q[1], 0) * 0.3 + d.hop, q[2]); } }
    }
    if (d.glide && !down) this.glide(dt);
    if (d.motor && this.bottom.some((i) => w.contact[i])) {
      // an engine runs out of puff towards its top speed (20 m/s); slopes can still add more
      const v = w.boxVel(this.box, this._v), fwd = v[0] * R[0] + v[1] * R[1] + v[2] * R[2];
      a = d.motor * Math.max(0, 1 - fwd / 20);
    }
    if (d.thrust && this.burn > 0) { a = d.thrust; this.burn -= dt; }
    if (!a) return;
    for (const i of this.ids) w.addVel(i, R[0] * a * dt, R[1] * a * dt, R[2] * a * dt);
  }

  // balloons: up at a stately pace, then they pop one at a time; with three gone it is on its way down.
  // Without Buckle in it the chair is off on its own
  float(dt) {
    const w = this.world, n = this.def.balloons - this.pops.length; this.aloft += dt;
    if (!n) return;
    if (this.aloft > 1.6 + this.pops.length * 0.3) { this.pops.push(-1); this.popped = true; }
    const v = w.boxVel(this.box, this._v), k = n / this.def.balloons;
    const up = (-w.g * 1.6 * k - (v[1] > 4 ? (v[1] - 4) * 3 : 0) + Math.max(0, -v[1]) * 0.5 * k) * dt, drag = -0.55 * k * dt;
    for (const i of this.attached ? [...this.ids, ...this.crew] : this.ids) w.addVel(i, v[0] * drag, up, v[2] * drag);
  }
  // the balloons still up at time t; where the last one to go was
  showBalloons(t) { let n = 0; if (this.balloons) this.balloons.children.forEach((b, k) => { b.visible = !(this.pops[k] <= t); if (!b.visible) n++; }); return n; }
  balloonAt(k, out) { const b = this.balloons.children[k]; this.group.updateMatrixWorld(true); return this.balloons.localToWorld(out.set(...b.userData.at)); }

  // wings: the faster it goes, the more of Buckle's weight they carry, and the nose follows the way it's flying
  glide(dt) {
    const w = this.world, B = this.box, R = B.R, v = w.boxVel(B, this._v), sp = Math.hypot(v[0], v[2]);
    const up = Math.min(v[1] < -9 ? 12 : 6.5, sp * 0.5) * (w.g / -9.8) * dt, on = sp < 30 && v[1] < 0 ? Math.min(7, -v[1]) * dt / (sp || 1) : 0;   // height turns into speed
    for (const i of [...this.ids, ...this.crew]) w.addVel(i, v[0] * on, up, v[2] * on);
    // pitch towards the flight path about the sideways axis (R[6..8])
    const want = Math.atan2(v[1], sp || 1) * 0.6, pitch = Math.asin(Math.max(-1, Math.min(1, R[1]))), rate = this.prevPitch == null ? 0 : (pitch - this.prevPitch) / dt;
    this.prevPitch = pitch;
    const a = (60 * (want - pitch) - 12 * Math.max(-8, Math.min(8, rate))) * dt, zx = R[6], zy = R[7], zz = R[8], c = B.c;
    for (const i of B.ids) { const qx = w.x[i] - c[0], qy = w.y[i] - c[1], qz = w.z[i] - c[2]; w.addVel(i, a * (zy * qz - zz * qy), a * (zz * qx - zx * qz), a * (zx * qy - zy * qx)); }
  }

  // Keeps a ridden vehicle from slowly rolling onto its side: a rider pinned high on a narrow chassis
  // is an upturned pendulum, and the solver lets it creep over. While someone is aboard and the lean is
  // moderate, nudge the box's spin about its forward axis back towards level. Hard crashes still flip it.
  steady(dt) {
    if (!this.attached || dt <= 0) { this.prevRoll = null; return; }
    const w = this.world, B = this.box, R = B.R;
    const fx = R[0], fy = R[1], fz = R[2];
    let lx = -fz, lz = fx; const ll = Math.hypot(lx, lz) || 1; lx /= ll; lz /= ll;
    const roll = R[3] * lx + R[5] * lz;
    if (Math.abs(roll) > 0.7 || R[4] < 0.2) { this.prevRoll = null; return; }
    const rate = this.prevRoll == null ? 0 : (roll - this.prevRoll) / dt;
    this.prevRoll = roll;
    const a = -(140 * roll + 18 * rate) * dt;   // change in spin about the forward axis, rad/s
    const c = B.c;
    for (const i of B.ids) {
      const qx = w.x[i] - c[0], qy = w.y[i] - c[1], qz = w.z[i] - c[2];
      w.addVel(i, a * (fy * qz - fz * qy), a * (fz * qx - fx * qz), a * (fx * qy - fy * qx));
    }
  }

  // turns the ride to face the way it's going while it rolls, so steering looks like steering
  faceTravel(dt) {
    const w = this.world, B = this.box, R = B.R, v = w.boxVel(B, this._v), sp = Math.hypot(v[0], v[2]);
    if (sp < 2 || R[4] < 0.5 || !this.bottom.some((i) => w.contact[i])) { this.prevYaw = null; return; }
    const err = Math.atan2(v[2] * R[0] - v[0] * R[2], v[0] * R[0] + v[2] * R[2]);   // from heading to travel
    if (Math.abs(err) > 1.2) { this.prevYaw = null; return; }                        // spun out: leave it be
    const yaw = Math.atan2(R[2], R[0]), rate = this.prevYaw == null ? 0 : (yaw - this.prevYaw) / dt;
    this.prevYaw = yaw;
    const a = (40 * err - 9 * rate) * dt;
    for (const i of this.ids) w.addVel(i, -a * (w.z[i] - B.c[2]), 0, a * (w.x[i] - B.c[0]));
  }

  // off the ground, a ride keeps its nose along its path instead of somersaulting off every lip, so it lands
  // on its wheels and jumping off stays the player's choice. A real tumble (well past level) is left alone
  balance(dt) {
    const w = this.world, B = this.box, R = B.R, up = [R[3], R[4], R[5]], was = this.prevUp; this.prevUp = up;
    if (!was || this.def.hop || this.def.cannon || up[1] < 0.1) return;
    let on = 0; for (const i of this.bottom) if (w.contact[i]) on++;
    if (on > 2) return;
    const v = w.boxVel(B, this._v), h = Math.hypot(v[0], v[2]);
    if (h < 3) return;
    const a = Math.max(-0.95, Math.min(0.6, Math.atan2(v[1], h))), s = -Math.sin(a) / h, t = [v[0] * s, Math.cos(a), v[2] * s];
    const x = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const e = x(up, t), r = x(was, up), k = [0, 1, 2].map((i) => (45 * e[i] - 10 * r[i] / dt) * dt), c = B.c;
    for (const i of [...this.ids, ...this.crew]) { const d = x(k, [w.x[i] - c[0], w.y[i] - c[1], w.z[i] - c[2]]); w.addVel(i, d[0], d[1], d[2]); }
  }

  // still has a bump in it, or is in the middle of one
  get padded() { return this.bumps > 0 || this.grace > 0; }
  // the last bump ends with the driver leaving through where the roof would be; true when that happens
  calm(dt) {
    if ((this.grace -= dt) > 0 || this.bumps) return false;
    for (const i of this.crew) this.world.addVel(i, 0, 6, 0);
    return true;
  }
  get touching() { return this.box.ids.some((i) => this.world.contact[i]); }

  // a bumper car's bump: higher and faster every time, back the other way if the thing it hit won't budge
  bump(was, now) {
    this.bumps--; this.grace = 0.45;
    const w = this.world, back = was[0] * now[0] + was[2] * now[2] < 0.35 * (was[0] ** 2 + was[2] ** 2) ? -0.7 : 1;
    const h = Math.hypot(was[0], was[2]) || 1, k = back * Math.min(22, Math.max(h * 1.15, 12)) / h, up = this.bumps ? 11 : 15;
    for (const i of [...this.ids, ...this.crew]) w.setVel(i, was[0] * k, up, was[2] * k);
  }

  // a full tank goes off at the first real crash, with or without somebody sitting on it
  lit(dt, crashed) {
    if (!this.def.gas || this.blown || this.attached) return false;
    const w = this.world, v = w.boxVel(this.box, [0, 0, 0]), p = this.gv; this.gv = v;
    if (!crashed && !(p && Math.hypot(v[0] - p[0], v[1] - p[1], v[2] - p[2]) > 4)) return false;
    return this.blown = true;
  }

  // once thrown clear, the rider had better look out for the ride coming down behind
  checkClear() {
    if (this.attached || this.clear) return;
    const w = this.world, c = this.box.c, far = this.box.rad + 0.25;
    if (this.crew.every((i) => Math.hypot(w.x[i] - c[0], w.y[i] - c[1], w.z[i] - c[2]) > far)) { this.clear = true; w.doCollide(VEHICLE_BODY, 1); }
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
    if (this.balloons) this.balloons.quaternion.setFromRotationMatrix(this._m).invert();
    const v = this.vel || w.boxVel(B, this._v), sp = v[0] * fwd.x + v[1] * fwd.y + v[2] * fwd.z;
    this.wheels.forEach((wh, k) => {
      wh.spin -= sp / wh.r * dt;
      this.wheelMeshes[k].rotation.z = wh.spin;
    });
  }
  dispose(scene) { discard(scene, this.group); }
}

function toLocal(world, B, p) {
  const R = B.R, dx = p[0] - B.c[0], dy = p[1] - B.c[1], dz = p[2] - B.c[2];
  return [dx * R[0] + dy * R[1] + dz * R[2], dx * R[3] + dy * R[4] + dz * R[5], dx * R[6] + dy * R[7] + dz * R[8]];
}
export { IDENT };
