// Props and obstacles the player places on the map before a run.
// Kinds: 'box' (one rigid box), 'stack' (several boxes), 'static' (fixed: ramps, barriers, trampolines),
// 'zone' (acts on whoever is inside it: boost pads, springs, fans, magnets), 'tnt' (a box that blows up when knocked hard), 'ball' (a wrecking ball on a chain), 'pins' (a set of pins).
// Every prop is built facing +x (towards where the rider comes from is -x), turned by yaw about y.

import * as THREE from '../vendor/three.module.min.js';
import { rot } from './physics.js';
import { beltSkin } from './machines.js';

let nextBody = 100;  // every rigid box gets its own body so they all collide with each other
const M = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...o });
const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; };

function crateMesh(h) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(h[0] * 2, h[1] * 2, h[2] * 2), M('#B8834A')));
  const plank = M('#8E5E2E');
  for (const s of [-1, 1]) {
    const a = mesh(new THREE.BoxGeometry(h[0] * 2.02, h[1] * 0.25, h[2] * 2.02), plank); a.position.y = s * h[1] * 0.85; g.add(a);
  }
  const d = mesh(new THREE.BoxGeometry(h[0] * 2.04, h[1] * 2.6, h[2] * 0.2), plank); d.rotation.z = Math.atan2(h[1], h[0]); d.scale.y = 0.95; g.add(d);
  return g;
}

export const PROPS = [
  { id: 'crate', name: 'Crate', price: 0, kind: 'box', h: [0.4, 0.4, 0.4], mass: 25, blurb: 'Splinters included.', mesh: crateMesh },
  { id: 'cone', name: 'Traffic Cone', price: 0, kind: 'box', h: [0.17, 0.3, 0.17], mass: 2, blurb: 'Purely decorative. Mostly.',
    mesh(h) { const g = new THREE.Group(); const c = mesh(new THREE.ConeGeometry(0.17, 0.6, 10), M('#F2702B')); g.add(c); const b = mesh(new THREE.BoxGeometry(0.36, 0.04, 0.36), M('#F2702B')); b.position.y = -0.28; g.add(b); const s = mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.08, 10), M('#FFFFFF')); s.position.y = 0.02; g.add(s); return g; } },
  { id: 'barrel', name: 'Oil Barrel', price: 150, kind: 'box', h: [0.3, 0.45, 0.3], mass: 45, blurb: 'Rolls, dents, clangs.',
    mesh() { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 12), M('#2F6FB8'))); for (const y of [-0.25, 0.25]) { const r = mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.05, 12), M('#1F4F88')); r.position.y = y; g.add(r); } return g; } },
  { id: 'kicker', name: 'Kicker Ramp', price: 300, kind: 'static', size: [2.4, 0.9, 2.4], blurb: 'Up is the only way to come down harder.' },
  { id: 'wall', name: 'Brick Wall', price: 600, kind: 'stack', blurb: 'Twenty-four bricks of bad decisions.' },
  { id: 'glass', name: 'Glass Wall', price: 1200, kind: 'stack', blurb: 'Nine panes of floor-to-ceiling regret.' },
  { id: 'tyres', name: 'Tyre Stack', price: 900, kind: 'stack', blurb: 'Bouncy. Sends you back where you came from.' },
  { id: 'barrier', name: 'Concrete Barrier', price: 1000, kind: 'static', size: [0.6, 0.9, 3], blurb: 'Does not move. At all.' },
  { id: 'tramp', name: 'Trampoline', price: 1500, kind: 'static', size: [2.2, 0.5, 2.2], bounce: 1.25, blurb: 'Boing. Then pain.' },
  { id: 'bumper', name: 'Pinball Bumper', price: 2500, kind: 'static', size: [0.9, 1.1, 2.4], bounce: 0.5, kick: 15, blurb: 'Two hundred points. And a concussion.' },
  { id: 'boost', name: 'Boost Pad', price: 1800, kind: 'zone', size: [2.4, 0.06, 1.8], reach: 0.9, push: [9, 0, 0], once: true, blurb: 'Whatever you were doing, faster.' },
  // grip: it takes hold of wheels as well, which would otherwise just roll over it
  { id: 'belt', name: 'Conveyor Belt', price: 2600, kind: 'static', size: [5, 0.6, 2.6], belt: 16, blurb: 'Takes Buckle wherever the arrows point. Aim it with Turn.' },
  { id: 'spring', name: 'Big Spring', price: 2200, kind: 'zone', size: [1.6, 0.3, 1.6], reach: 0.9, push: [2, 13, 0], once: true, blurb: 'Straight up. The rest is gravity.' },
  { id: 'fan', name: 'Wind Machine', price: 3500, kind: 'zone', size: [1, 3, 3], reach: 0, far: 8, blow: [30, 9, 0], solid: true, blurb: 'Blows Buckle along. Aim it with Turn.' },
  { id: 'cactus', name: 'Cactus', price: 4500, kind: 'static', size: [0.5, 2.4, 0.5], sharp: 1.8, blurb: 'Every hit counts for nearly double.' },
  { id: 'hive', name: 'Beehive', price: 5500, kind: 'box', h: [0.36, 0.62, 0.36], mass: 40, bees: true, blurb: 'Knock it over and they follow Buckle home.',
    mesh() {
      const g = new THREE.Group(), gold = M('#E0A63A'), deep = M('#B97F22'), wood = M('#8A5A2E'), put = (geo, m, x, y, z) => { const q = mesh(geo, m); q.position.set(x, y, z); g.add(q); };
      put(new THREE.BoxGeometry(0.78, 0.06, 0.78), wood, 0, -0.34, 0);
      for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) put(new THREE.BoxGeometry(0.07, 0.28, 0.07), wood, x, -0.48, z);
      [[0.33, 0.2], [0.37, 0.2], [0.35, 0.2], [0.29, 0.18], [0.19, 0.14], [0.08, 0.08]].reduce((y, [r, h], k) => { put(new THREE.CylinderGeometry(r * 0.93, r, h, 12), k % 2 ? deep : gold, 0, y + h / 2, 0); return y + h; }, -0.31);
      put(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 10), M('#1B2333'), -0.35, -0.16, 0); g.children[g.children.length - 1].rotation.z = Math.PI / 2;
      return g;
    } },
  { id: 'glove', name: 'Boxing Glove', price: 7000, kind: 'zone', size: [1, 1.9, 1.1], reach: 0, punch: [-17, 8, 0], range: 2.9, solid: true, blurb: 'Knows what you did. Aim it with Turn.' },
  { id: 'vending', name: 'Vending Machine', price: 5000, kind: 'box', h: [0.42, 0.95, 0.5], mass: 320, blurb: 'Hit it hard enough and it pays you.',
    mesh(h) {
      const g = new THREE.Group(), put = (w, y2, d, c, x, y, z) => { const m = mesh(new THREE.BoxGeometry(w, y2, d), M(c)); m.position.set(x, y, z); g.add(m); };
      put(h[0] * 2, h[1] * 2, h[2] * 2, '#D6202C', 0, 0, 0); put(0.04, 1.2, 0.66, '#1B2333', -h[0], 0.2, 0.1); put(0.05, 0.22, 0.7, '#1B2333', -h[0], -0.7, 0); put(0.05, 0.3, 0.12, '#FFD21F', -h[0], 0.25, -0.38);
      const cans = ['#3FA7E0', '#FFD21F', '#F7FAFC', '#2E9C5A'];
      for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) put(0.05, 0.18, 0.12, cans[(r + k) % 4], -h[0] - 0.01, 0.65 - r * 0.29, -0.1 + k * 0.2);
      return g;
    } },
  { id: 'fence', name: 'Electric Fence', price: 7500, kind: 'zone', size: [0.3, 2, 3.4], reach: 0, zap: 0.9, spit: [8, 8, 0], blurb: 'For cattle. Holds on tight, then lets go.' },
  { id: 'washer', name: 'Washing Machine', price: 10000, kind: 'zone', size: [1.9, 2.7, 2.6], reach: 0, wash: 1.7, spit: [15, 8, 0], blurb: 'Delicates only. Aim it with Turn.' },
  { id: 'magnet', name: 'Giant Magnet', price: 9000, kind: 'zone', size: [1, 1.8, 2], reach: 0, pull: 34, range: 7, solid: true, blurb: 'Buckle has a steel plate in his head. Several, now.' },
  { id: 'pins', name: 'Giant Pins', price: 2000, kind: 'pins', blurb: 'Bowling, but you are the ball.' },
  { id: 'tnt', name: 'TNT Crate', price: 3000, kind: 'tnt', h: [0.32, 0.32, 0.32], mass: 20, blurb: 'Handle with... no, just hit it.' },
  { id: 'ball', name: 'Wrecking Ball', price: 6000, kind: 'ball', blurb: 'Swinging since before you arrived.' },
  { id: 'piano', name: 'Grand Piano', price: 8000, kind: 'box', h: [0.75, 0.5, 0.7], mass: 300, hang: 6, blurb: 'Hangs by one rope. For now.',
    mesh(h) { const g = new THREE.Group(); const b = mesh(new THREE.BoxGeometry(1.5, 0.6, 1.4), M('#1A1A20')); b.position.y = 0.2; g.add(b); const k = mesh(new THREE.BoxGeometry(0.2, 0.06, 1.3), M('#F4F4F0')); k.position.set(0.72, 0.3, 0); g.add(k); for (const [x, z] of [[0.6, 0.6], [0.6, -0.6], [-0.6, 0]]) { const l = mesh(new THREE.BoxGeometry(0.1, 0.4, 0.1), M('#1A1A20')); l.position.set(x, -0.3, z); g.add(l); } return g; } },
  // scenery that maps place themselves (not sold, not removable)
  { id: 'car', name: 'Parked Car', price: 0, hidden: true, kind: 'box', h: [1.05, 0.42, 0.55], mass: 900, blurb: '', mesh: carMesh },
  { id: 'van', name: 'Van', price: 0, hidden: true, kind: 'box', h: [1.25, 0.75, 0.62], mass: 1500, blurb: '', mesh: vanMesh },
  { id: 'bus', name: 'Bus', price: 0, hidden: true, kind: 'box', h: [2.8, 0.9, 0.8], mass: 6000, blurb: '', mesh: busMesh },
  { id: 'case', name: 'Suitcase', price: 0, hidden: true, kind: 'box', h: [0.22, 0.3, 0.42], mass: 4, soft: true, blurb: '', mesh: caseMesh },
  { id: 'tug', name: 'Baggage Train', price: 0, hidden: true, kind: 'box', h: [2.9, 0.62, 0.7], mass: 3000, blurb: '', mesh: tugMesh },
  // a floor that holds until somebody lands on it, and what stood on it. All boards share a body number, so
  // they pass through each other: jammed together they'd fling Buckle about for free
  { id: 'board', name: 'Floorboards', price: 0, hidden: true, kind: 'box', h: [1.2, 0.08, 3.9], mass: 30, body: 50, brief: 0.35, blurb: '',
    mesh(h) { const g = new THREE.Group(); for (let k = 0; k < 6; k++) { const m = mesh(new THREE.BoxGeometry(h[0] * 2, h[1] * 2, h[2] / 3 - 0.04), M(k % 2 ? '#B98A54' : '#A87A48')); m.position.z = (k - 2.5) * h[2] / 3; g.add(m); } return g; } },
  { id: 'wardrobe', name: 'Wardrobe', price: 0, hidden: true, kind: 'box', h: [0.45, 1, 0.7], mass: 90, blurb: '',
    mesh(h) { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(h[0] * 2, h[1] * 2, h[2] * 2), M('#7A4A2E'))); for (const s of [-1, 1]) { const d = mesh(new THREE.BoxGeometry(0.04, h[1] * 1.8, h[2] * 0.92), M('#94603C')); d.position.set(-h[0], 0, s * h[2] / 2); g.add(d); const k = mesh(new THREE.BoxGeometry(0.08, 0.16, 0.05), M('#F7B955')); k.position.set(-h[0] - 0.03, 0, s * 0.09); g.add(k); } return g; } },
  { id: 'stove', name: 'Cooker', price: 0, hidden: true, kind: 'box', h: [0.42, 0.48, 0.45], mass: 120, blurb: '',
    mesh(h) { const g = new THREE.Group(); const put = (a, b, c, x, y, z, col) => { const m = mesh(new THREE.BoxGeometry(a, b, c), M(col)); m.position.set(x, y, z); g.add(m); }; put(h[0] * 2, h[1] * 2, h[2] * 2, 0, 0, 0, '#F1F4F6'); put(0.04, 0.5, 0.66, -h[0], -0.08, 0, '#1B2333'); for (const x of [-0.18, 0.18]) for (const z of [-0.2, 0.2]) put(0.24, 0.03, 0.24, x, h[1] + 0.01, z, '#1B2333'); return g; } },
  { id: 'girder', name: 'Girder', price: 0, hidden: true, kind: 'box', h: [1.6, 0.12, 0.12], mass: 120, blurb: '',
    mesh(h) { const g = new THREE.Group(); for (const y of [-1, 1]) { const f = mesh(new THREE.BoxGeometry(h[0] * 2, 0.05, h[2] * 2), M('#C8452F')); f.position.y = y * (h[1] - 0.025); g.add(f); } g.add(mesh(new THREE.BoxGeometry(h[0] * 2, h[1] * 2, 0.04), M('#B03A26'))); return g; } },
  { id: 'bigpin', name: 'Bowling Pin', price: 0, hidden: true, kind: 'box', h: [0.55, 1.9, 0.55], mass: 60, blurb: '',
    mesh() {
      const g = new THREE.Group(), pts = [[0.02, -1.9], [0.42, -1.9], [0.72, -1], [0.7, -0.5], [0.36, 0.55], [0.3, 0.9], [0.46, 1.4], [0.36, 1.75], [0.02, 1.9]].map((q) => new THREE.Vector2(...q));
      g.add(mesh(new THREE.LatheGeometry(pts, 12), M('#F7FAFC')));
      for (const y of [0.62, 0.86]) { const b = mesh(new THREE.CylinderGeometry(0.37, 0.4, 0.12, 12), M('#D6202C')); b.position.y = y; g.add(b); }
      return g;
    } },
  { id: 'mug', name: 'Mug', price: 0, hidden: true, kind: 'box', h: [0.9, 1, 0.9], mass: 260, blurb: '',
    mesh() { const g = new THREE.Group(), c = M('#3F6FD8'); g.add(mesh(new THREE.CylinderGeometry(0.95, 0.85, 2, 12), c)); const t = mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.06, 12), M('#5A3A22')); t.position.y = 0.98; g.add(t); const s = mesh(new THREE.TorusGeometry(0.5, 0.14, 6, 10), c); s.position.set(-1.1, 0, 0); g.add(s); return g; } },
  { id: 'can', name: 'Soup Can', price: 0, hidden: true, kind: 'box', h: [0.75, 1.1, 0.75], mass: 160, blurb: '',
    mesh() { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.78, 0.78, 2.2, 14), M('#C6CED6'))); const l = mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.5, 14), M('#D6202C')); g.add(l); const b = mesh(new THREE.CylinderGeometry(0.81, 0.81, 0.5, 14), M('#F7FAFC')); g.add(b); return g; } },
  { id: 'rock', name: 'Boulder', price: 0, hidden: true, kind: 'box', h: [0.6, 0.5, 0.55], mass: 700, blurb: '',
    mesh(h) { const m = mesh(new THREE.DodecahedronGeometry(0.62, 0), M('#8C8478')); m.scale.set(h[0] / 0.55, h[1] / 0.55, h[2] / 0.55); return m; } },
];
export const propById = (id) => PROPS.find((p) => p.id === id);

// place a prop with its base on ground point (x, y, z), turned by yaw (degrees); returns a handle
// tilt (degrees, about z) leans it to match a sloped surface
export function spawnProp(scene, world, def, x, y, z, yaw = 0, tilt = 0) {
  const R = rot(0, yaw, tilt), group = new THREE.Group();
  scene.add(group);
  const P = { def, group, boxes: [], items: [], statics: [], x, y, z, yaw };
  // a world point from prop-local (lx, ly, lz)
  const at = (lx, ly, lz) => [x + R[0] * lx + R[3] * ly + R[6] * lz, y + R[1] * lx + R[4] * ly + R[7] * lz, z + R[2] * lx + R[5] * ly + R[8] * lz];
  const addBox = (lx, ly, lz, h, mass, m, o = {}) => {
    const B = world.addBox(at(lx, ly, lz), h, [...R], { mass, body: def.body || nextBody++, fr: o.fr ?? 0.6, bounce: o.bounce ?? 0.05, data: P });
    group.add(m); P.boxes.push(B); P.items.push({ B, m });
    return B;
  };
  switch (def.kind) {
    case 'box': case 'tnt': {
      const m = def.kind === 'tnt' ? tntMesh(def.h) : def.mesh(def.h);
      addBox(0, def.h[1] + (def.hang || 0), 0, def.h, def.mass, m);
      if (def.hang) {   // on a rope from a hoist, weightless until somebody comes by underneath
        const B = P.boxes[0], top = def.hang + 2.6, steel = M('#E8B020'), bits = [];
        P.hung = B.ids.map((i) => [i, world.w[i]]); for (const i of B.ids) world.w[i] = 0;
        const put = (geo, mt, x, y, z) => { const o = mesh(geo, mt); o.position.set(...at(x, y, z)); o.quaternion.setFromRotationMatrix(mat4(R)); scene.add(o); bits.push(o); return o; };
        put(new THREE.BoxGeometry(0.25, top, 0.25), steel, 0, top / 2, 2.2); put(new THREE.BoxGeometry(0.25, 0.25, 2.6), steel, 0, top, 1.05); put(new THREE.BoxGeometry(1.2, 0.12, 0.8), steel, 0, 0.06, 2.2);
        P.rope = put(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 5), M('#77777F'), 0, top - 0.8, 0);
        P.statics.push(world.addStatic(at(0, top / 2, 2.2), [0.12, top / 2, 0.12], [...R])); P.extra = bits;
      }
      break;
    }
    case 'stack': {
      if (def.id === 'wall') {
        const bh = [0.22, 0.11, 0.11], red = M('#B4523A'), red2 = M('#9C4430');
        for (let row = 0; row < 6; row++) for (let col = 0; col < 4; col++) {
          const zz = (col - 1.5) * 0.45 + (row % 2 ? 0.11 : -0.11);
          const m = mesh(new THREE.BoxGeometry(bh[2] * 2, bh[1] * 2, bh[0] * 2 - 0.01), (row + col) % 2 ? red : red2);
          addBox(0, bh[1] + row * bh[1] * 2, zz, [bh[2], bh[1], bh[0]], 4, m, { fr: 0.7 });
        }
      } else if (def.id === 'glass') {
        // panes held in place (weightless) until the rider is close, so they stand perfectly until hit
        const gh = [0.04, 0.3, 0.35], mat = new THREE.MeshLambertMaterial({ color: '#A8DCF4', transparent: true, opacity: 0.5 });
        P.frozen = [];
        for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
          const m = new THREE.Mesh(new THREE.BoxGeometry(gh[0] * 2, gh[1] * 2 - 0.02, gh[2] * 2 - 0.02), mat);
          const B = addBox(0, gh[1] + row * gh[1] * 2, (col - 1) * gh[2] * 2, gh, 2, m, { fr: 0.2 });
          for (const i of B.ids) { P.frozen.push([i, world.w[i]]); world.w[i] = 0; }
        }
        P.glass = true; P.trigger = at(0, 0, 0);
      } else {
        const th = [0.32, 0.12, 0.32];
        for (let k = 0; k < 4; k++) {
          const m = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12), M('#25252B'));
          addBox(0, th[1] + k * th[1] * 2, 0, th, 8, m, { bounce: 0.6, fr: 0.9 });
        }
      }
      break;
    }
    case 'pins': {
      const ph = [0.16, 0.6, 0.16];
      for (const [px, pz] of [[0, 0], [0.7, -0.4], [0.7, 0.4], [1.4, -0.8], [1.4, 0], [1.4, 0.8]]) {
        const g = new THREE.Group();
        const b = mesh(new THREE.CylinderGeometry(0.12, 0.17, 1.2, 10), M('#F4F4F0')); g.add(b);
        const s = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 10), M('#D8402F')); s.position.y = 0.3; g.add(s);
        addBox(px, ph[1], pz, ph, 6, g);
      }
      break;
    }
    case 'static': {
      const [w, hgt, d] = def.size;
      if (def.id === 'kicker') {
        // a wedge: one tilted slab rising towards +x... riders come from -x, so it rises away from them
        const ang = Math.atan2(hgt, w), len = Math.hypot(w, hgt), th = 0.15;
        const Rs = mul(R, rot(0, 0, ang * 180 / Math.PI));
        const c = at(0, hgt / 2 - th * Math.cos(ang) / 2, 0);
        P.statics.push(world.addStatic(c, [len / 2, th / 2, d / 2], Rs, { fr: 0.4 }));
        const back = at(w / 2 - 0.05, hgt / 2, 0);
        P.statics.push(world.addStatic(back, [0.05, hgt / 2, d / 2], [...R]));
        const m = mesh(new THREE.BoxGeometry(len, th, d), M('#D8A24A')); m.position.set(...c); m.quaternion.setFromRotationMatrix(mat4(Rs)); scene.add(m); P.extra = [m];
        const sm = mesh(new THREE.BoxGeometry(0.1, hgt, d), M('#9C6E2E')); sm.position.set(...back); sm.quaternion.setFromRotationMatrix(mat4(R)); scene.add(sm); P.extra.push(sm);
        for (const s of [-1, 1]) { const stripe = mesh(new THREE.BoxGeometry(len, th + 0.01, 0.12), M('#26262E')); stripe.position.set(...at(0, hgt / 2 - th * Math.cos(ang) / 2, s * (d / 2 - 0.1))); stripe.quaternion.copy(m.quaternion); scene.add(stripe); P.extra.push(stripe); }
      } else if (def.belt) {
        // rises gently from the ground, so a ride can roll on; the surface runs up the slope
        const ang = Math.atan2(hgt - 0.1, w), len = Math.hypot(w, hgt - 0.1), th = 0.3, Rs = mul(R, rot(0, 0, ang * 180 / Math.PI)), q = new THREE.Quaternion().setFromRotationMatrix(mat4(Rs));
        const c = at(0, (hgt - 0.1) / 2 + 0.04 - th / 2 * Math.cos(ang), 0), st = world.addStatic(c, [len / 2, th / 2, d / 2], Rs, { fr: 0.8 });
        st.grip = 1.8; st.v = [0, 0, 0]; P.statics.push(st);
        world.movers.push({ tick(h) { for (let k = 0; k < 3; k++) st.v[k] = Rs[k] * def.belt * h; } });
        const g = new THREE.Group(), top = new THREE.Mesh(new THREE.PlaneGeometry(len, d - 0.3), beltSkin()); top.rotation.x = -Math.PI / 2; top.position.y = th / 2 + 0.012; top.receiveShadow = true; g.add(top);
        g.add(mesh(new THREE.BoxGeometry(len, th, d), M('#2A2E3A')));
        for (const s of [-1, 1]) { const e = mesh(new THREE.BoxGeometry(len, th + 0.08, 0.16), M('#2F6FB8')); e.position.z = s * (d / 2 - 0.06); g.add(e); const r = mesh(new THREE.CylinderGeometry(th / 2, th / 2, d - 0.1, 10), M('#C6CED6')); r.rotation.x = Math.PI / 2; r.position.x = s * len / 2; g.add(r); }
        g.position.set(...c); g.quaternion.copy(q); scene.add(g); P.extra = [g];
        for (const s of [-1, 1]) { const l = mesh(new THREE.BoxGeometry(0.16, hgt - 0.3, 0.16), M('#5A6470')); l.position.set(...at(w / 2 - 0.3, (hgt - 0.3) / 2, s * (d / 2 - 0.2))); l.quaternion.setFromRotationMatrix(mat4(R)); scene.add(l); P.extra.push(l); }
      } else {
        const c = at(0, hgt / 2, 0);
        const st = world.addStatic(c, [w / 2, hgt / 2, d / 2], [...R], { bounce: def.bounce ?? 0.05, fr: def.bounce ? 0.3 : 0.6 });
        st.kick = def.kick; st.sharp = def.sharp; P.statics.push(st);
        const g = new THREE.Group();
        if (def.id === 'tramp') {
          const mat = mesh(new THREE.BoxGeometry(w, 0.08, d), M('#2D2D38')); mat.position.y = hgt / 2 - 0.04; g.add(mat);
          const rim = mesh(new THREE.BoxGeometry(w + 0.1, 0.1, d + 0.1), M('#3F8FD8')); rim.position.y = hgt / 2 - 0.1; g.add(rim);
          for (const [lx, lz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const l = mesh(new THREE.BoxGeometry(0.08, hgt, 0.08), M('#3F8FD8')); l.position.set(lx * w / 2.2, 0, lz * d / 2.2); g.add(l); }
        } else if (def.id === 'cactus') {
          const green = M('#3F8F4A'), spike = M('#F4F1D8');
          g.add(mesh(new THREE.CylinderGeometry(0.27, 0.32, hgt, 8), green));
          for (const [s, y] of [[1, 0.1], [-1, -0.25]]) {
            const a = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.55, 7), green); a.rotation.x = Math.PI / 2; a.position.set(0, y, s * 0.45); g.add(a);
            const u = mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.7, 7), green); u.position.set(0, y + 0.32, s * 0.68); g.add(u);
          }
          for (let k = 0; k < 26; k++) { const t = k * 2.4, s = mesh(new THREE.ConeGeometry(0.025, 0.16, 4), spike); s.position.set(Math.cos(t) * 0.33, -hgt / 2 + 0.2 + k * 0.08, Math.sin(t) * 0.33); s.rotation.set(Math.sin(t) * 1.57, 0, -Math.cos(t) * 1.57); g.add(s); }
          const f = mesh(new THREE.IcosahedronGeometry(0.14, 0), M('#F06A9A')); f.position.y = hgt / 2 + 0.06; g.add(f);
        } else if (def.id === 'bumper') {
          g.add(mesh(new THREE.BoxGeometry(w, hgt, d), M('#D8402F')));
          for (const y of [-0.25, 0.25]) { const b = mesh(new THREE.BoxGeometry(w + 0.02, 0.12, d + 0.02), M('#F4F4F0')); b.position.y = y * hgt; g.add(b); }
          const top = mesh(new THREE.BoxGeometry(w * 0.7, 0.1, d * 0.8), new THREE.MeshBasicMaterial({ color: '#FFD040' })); top.position.y = hgt / 2 + 0.05; g.add(top);
        } else {
          g.add(mesh(new THREE.BoxGeometry(w, hgt, d), M('#B9B4AA')));
          for (const s of [-1, 1]) { const st = mesh(new THREE.BoxGeometry(w + 0.01, 0.12, d * 0.2), M('#E8C020')); st.position.set(0, 0.2, s * d * 0.3); g.add(st); }
        }
        g.position.set(...c); g.quaternion.setFromRotationMatrix(mat4(R)); scene.add(g); P.extra = [g];
      }
      break;
    }
    case 'zone': {
      const [w, hgt, d] = def.size, g = new THREE.Group(), c = at(0, hgt / 2, 0);
      const add = (geo, m, px, py, pz, rx = 0, rz = 0) => { const o = mesh(geo, m); o.position.set(px, py, pz); o.rotation.set(rx, 0, rz); g.add(o); return o; };
      P.zone = { R: [...R], o: at(0, 0, 0), last: -9 };
      if (def.solid) P.statics.push(world.addStatic(c, [w / 2, hgt / 2, d / 2], [...R], { fr: 0.4 }));
      if (def.id === 'boost') {
        add(new THREE.BoxGeometry(w, hgt, d), M('#1B2333'), 0, 0, 0);
        const lit = new THREE.MeshBasicMaterial({ color: '#FFD21F' });
        for (const px of [-0.75, 0, 0.75]) for (const s of [-1, 1]) { const b = add(new THREE.BoxGeometry(0.16, 0.03, 0.85), lit, px, hgt / 2 + 0.01, s * 0.28); b.rotation.set(0, -s * 0.75, 0); }
      } else if (def.id === 'spring') {
        add(new THREE.BoxGeometry(w, 0.08, d), M('#D6202C'), 0, hgt / 2 - 0.04, 0); add(new THREE.BoxGeometry(w, 0.06, d), M('#1B2333'), 0, -hgt / 2 + 0.03, 0);
        for (const y of [-0.07, 0, 0.07]) add(new THREE.TorusGeometry(0.5, 0.035, 5, 14), M('#C6CED6'), 0, y, 0, Math.PI / 2);
      } else if (def.id === 'fan') {
        const steel = M('#5A6470');
        add(new THREE.TorusGeometry(1.35, 0.12, 6, 18), M('#D6202C'), 0.2, 0.1, 0).rotation.set(0, Math.PI / 2, 0);
        add(new THREE.BoxGeometry(0.7, 0.7, 0.7), steel, -0.25, 0.1, 0); add(new THREE.BoxGeometry(0.9, 0.12, 2), steel, 0, -hgt / 2 + 0.06, 0); add(new THREE.BoxGeometry(0.2, 0.7, 0.2), steel, -0.2, -1.05, 0);
        const blades = new THREE.Group(); blades.position.set(0.2, 0.1, 0); g.add(blades); P.spin = blades;
        for (let k = 0; k < 4; k++) { const b = mesh(new THREE.BoxGeometry(0.06, 1.15, 0.42), M('#F7FAFC')); const h = new THREE.Group(); b.position.y = 0.62; b.rotation.y = 0.5; h.rotation.x = k * Math.PI / 2; h.add(b); blades.add(h); }
      } else if (def.id === 'fence') {
        const wood = M('#8A5A2E'), wire = M('#C6CED6'), yel = M('#FFD21F'), ink = M('#1B2333');
        for (const s of [-1, 1]) {
          add(new THREE.BoxGeometry(0.18, hgt, 0.18), wood, 0, 0, s * (d / 2 - 0.09)); add(new THREE.BoxGeometry(0.7, 0.08, 0.4), wood, 0, -hgt / 2 + 0.04, s * (d / 2 - 0.09));
          for (let k = 0; k < 4; k++) add(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 8), M('#F7FAFC'), 0, -0.6 + k * 0.45, s * (d / 2 - 0.25), Math.PI / 2);
        }
        for (let k = 0; k < 4; k++) add(new THREE.CylinderGeometry(0.018, 0.018, d - 0.3, 5), wire, 0, -0.6 + k * 0.45, 0, Math.PI / 2);
        // the warning nobody reads
        add(new THREE.BoxGeometry(0.04, 0.62, 0.62), yel, -0.05, 0.1, 0.75);
        for (const [y, z, a] of [[0.23, 0.72, 0.5], [0.1, 0.75, -1], [-0.03, 0.78, 0.5]]) add(new THREE.BoxGeometry(0.05, 0.26, 0.08), ink, -0.06, y, z, a);
        add(new THREE.BoxGeometry(0.4, 0.5, 0.4), M('#D6202C'), 0.05, -0.7, -d / 2 - 0.2);
      } else if (def.id === 'washer') {
        // a box open at both ends: in at the front, out at the back
        const white = M('#F1F4F6'), steel = M('#AEB8C2');
        for (const [p, s] of [[[0, 0.08, 0], [w, 0.16, d]], [[0, hgt - 0.12, 0], [w, 0.24, d]], [[0, hgt / 2, -d / 2 + 0.08], [w, hgt, 0.16]], [[0, hgt / 2, d / 2 - 0.08], [w, hgt, 0.16]]]) {
          P.statics.push(world.addStatic(at(...p), s.map((v) => v / 2), [...R], { fr: 0.4 }));
          add(new THREE.BoxGeometry(...s), white, p[0], p[1] - hgt / 2, p[2]);
        }
        const face = new THREE.Shape([[-d / 2, -hgt / 2], [d / 2, -hgt / 2], [d / 2, hgt / 2], [-d / 2, hgt / 2]].map((q) => new THREE.Vector2(...q))), hole = new THREE.Path(); hole.absarc(0, -0.04, 1.03, 0, Math.PI * 2, true); face.holes.push(hole);
        for (const s of [-1, 1]) {
          add(new THREE.ExtrudeGeometry(face, { depth: 0.06, bevelEnabled: false, curveSegments: 12 }), white, s * w / 2 - 0.03, 0, 0).rotation.set(0, Math.PI / 2, 0);
          add(new THREE.TorusGeometry(1.03, 0.09, 6, 22), steel, s * (w / 2 + 0.04), -0.04, 0).rotation.set(0, Math.PI / 2, 0);
        }
        const x = -w / 2 - 0.04; add(new THREE.BoxGeometry(0.06, 0.2, 0.7), M('#1F3FB5'), x, hgt / 2 - 0.15, -0.8); add(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 10), M('#D6202C'), x, hgt / 2 - 0.15, 1, 0, Math.PI / 2);
        const drum = new THREE.Group(); drum.position.y = -0.04; g.add(drum); P.drum = drum;
        const tub = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, w - 0.1, 16, 1, true), new THREE.MeshLambertMaterial({ color: '#8E99A5', side: THREE.DoubleSide, flatShading: true })); tub.rotation.z = Math.PI / 2; drum.add(tub);
        for (let k = 0; k < 3; k++) { const f = new THREE.Group(), b = mesh(new THREE.BoxGeometry(w - 0.3, 0.2, 0.09), steel); b.position.y = 0.98; f.rotation.x = k * Math.PI * 2 / 3; f.add(b); drum.add(f); }
      } else if (def.id === 'glove') {
        const steel = M('#5A6470'), red = M('#D6202C');
        add(new THREE.BoxGeometry(0.8, 0.9, 1), M('#1F3FB5'), 0.1, 0.45, 0); add(new THREE.BoxGeometry(0.06, 0.95, 1.05), M('#FFD21F'), -0.3, 0.45, 0);
        add(new THREE.BoxGeometry(0.5, 1, 0.5), steel, 0.15, -0.45, 0); add(new THREE.BoxGeometry(1, 0.1, 1.1), steel, 0, -0.9, 0);
        // the arm is a stack of rings that stretches; the glove rides on its end
        const arm = new THREE.Group(), fist = new THREE.Group(); arm.position.set(-0.3, 0.45, 0); fist.position.set(-0.5, 0.45, 0); g.add(arm, fist);
        for (let k = 0; k < 7; k++) { const q = mesh(new THREE.TorusGeometry(0.2, 0.035, 5, 10), M('#C6CED6')); q.rotation.y = Math.PI / 2; q.position.x = -(k + 0.5) / 7; arm.add(q); }
        const ball = mesh(new THREE.IcosahedronGeometry(0.4, 1), red); ball.scale.set(1, 0.95, 1.05); ball.position.x = -0.32; fist.add(ball);
        const thumb = mesh(new THREE.IcosahedronGeometry(0.17, 1), red); thumb.position.set(-0.4, 0.2, 0.36); fist.add(thumb);
        const cuff = mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.16, 10), M('#F7FAFC')); cuff.rotation.z = Math.PI / 2; cuff.position.x = 0.04; fist.add(cuff);
        P.arm = arm; P.fist = fist; P.punches = [];
        stretch(P, -1);
      } else {
        const red = M('#D6202C'), tip = M('#E4EAF0');
        // a horseshoe with its tips towards the rider
        add(new THREE.BoxGeometry(0.45, 0.55, 2), red, 0.27, 0, 0);
        for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.7, 0.55, 0.55), red, -0.1, 0, s * 0.72); add(new THREE.BoxGeometry(0.28, 0.56, 0.56), tip, -0.42, 0, s * 0.72); }
        add(new THREE.BoxGeometry(0.4, 0.7, 0.4), M('#5A6470'), 0.27, -0.6, 0);
      }
      g.position.set(...c); g.quaternion.setFromRotationMatrix(mat4(R)); scene.add(g); P.extra = [g];
      break;
    }
    case 'ball': {
      const top = at(0, 7, 0);
      const anchor = world.add(top[0], top[1], top[2], { mass: 0, r: 0.05, body: nextBody });
      // pulled back towards the rider's side and let go when the run starts
      const ang = 0.9, L = 6.2;
      const bp = at(-Math.sin(ang) * L, 7 - Math.cos(ang) * L, 0);
      const ball = world.add(bp[0], bp[1], bp[2], { mass: 400, r: 0.5, fr: 0.3, bounce: 0.2, body: nextBody++, sphere: true });
      world.link(anchor, ball);
      // held back until the rider comes near, then let go
      P.ball = ball; P.anchor = anchor; P.ballW = world.w[ball]; world.w[ball] = 0; P.held = true;
      P.trigger = at(0, 0, 0);
      const bm = mesh(new THREE.IcosahedronGeometry(0.5, 1), M('#3A3A44')); group.add(bm);
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 6), M('#77777F')); group.add(chain);
      const beam = mesh(new THREE.BoxGeometry(0.3, 0.3, 3), M('#E8B020')); beam.position.set(...top); beam.quaternion.setFromRotationMatrix(mat4(R)); scene.add(beam);
      const posts = [-1, 1].map((s) => { const p = mesh(new THREE.BoxGeometry(0.25, 7.2, 0.25), M('#E8B020')); p.position.set(...at(0, 3.6, s * 1.4)); scene.add(p); return p; });
      for (const s of [-1, 1]) P.statics.push(world.addStatic(at(0, 3.6, s * 1.4), [0.12, 3.6, 0.12], [...R]));
      P.extra = [beam, ...posts]; P.ballMesh = bm; P.chain = chain;
      break;
    }
  }
  // things in piles stand stock still until something is about to touch them: left to the physics,
  // a stack trembles until it bursts, long before anybody arrives
  // (and a crate on a slope slides off). Not suitcases: those are on their way down a chute
  if ((def.kind === 'stack' && !P.frozen) || def.kind === 'pins' || ((def.kind === 'box' || def.kind === 'tnt') && !def.hang && !def.soft)) {
    const S = { w: [], own: new Set(), R: [...R], o: at(0, 0, 0), lo: [9, 9, 9], hi: [-9, -9, -9] };
    for (const B of P.boxes) for (const i of B.ids) {
      S.w.push([i, world.w[i]]); S.own.add(i); world.w[i] = 0;
      const d = [world.x[i] - x, world.y[i] - y, world.z[i] - z];
      for (let k = 0; k < 3; k++) { const l = d[0] * R[k * 3] + d[1] * R[k * 3 + 1] + d[2] * R[k * 3 + 2]; S.lo[k] = Math.min(S.lo[k], l); S.hi[k] = Math.max(S.hi[k], l); }
    }
    S.far = (Math.hypot(...[0, 1, 2].map((k) => Math.max(-S.lo[k], S.hi[k]))) + 1.5) ** 2;
    P.asleep = S;
  }
  if (def.kind === 'tnt') { P.tnt = true; P.lastV = [0, 0, 0]; }
  return P;
}

// move meshes to the physics; returns true if a TNT crate should go off this frame
export function updateProp(P, world, dt, rider) {
  const m4 = new THREE.Matrix4();
  for (const { B, m } of P.items) {
    if (!B.alive) { m.visible = false; continue; }
    const R = B.R;
    m4.set(R[0], R[3], R[6], B.c[0], R[1], R[4], R[7], B.c[1], R[2], R[5], R[8], B.c[2], 0, 0, 0, 1);
    m.matrixAutoUpdate = false; m.matrix.copy(m4);
  }
  if (P.spin) P.spin.rotation.x += dt > 0 ? dt * 22 : 0.03;
  if (P.ball !== undefined) {
    const b = P.ball, a = P.anchor;
    const bp = new THREE.Vector3(world.x[b], world.y[b], world.z[b]), ap = new THREE.Vector3(world.x[a], world.y[a], world.z[a]);
    P.ballMesh.position.copy(bp);
    P.chain.position.copy(bp).add(ap).multiplyScalar(0.5);
    P.chain.scale.y = bp.distanceTo(ap);
    P.chain.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ap.clone().sub(bp).normalize());
  }
  if (P.held && rider && dt > 0) {
    const dx = rider[0] - P.trigger[0], dz = rider[2] - P.trigger[2];
    if (Math.hypot(dx, dz) < 9) { world.w[P.ball] = P.ballW; P.held = false; }
  }
  if (P.frozen && rider && dt > 0) {
    const dx = rider[0] - P.trigger[0], dz = rider[2] - P.trigger[2];
    if (Math.hypot(dx, dz) < 3.5) { for (const [i, w] of P.frozen) world.w[i] = w; P.frozen = null; }
  }
  // a broken floorboard hurts once, on the way through; after that it's falling scenery
  if (P.def.brief && !P.asleep && rider && dt > 0 && P.boxes[0].collide) { P.age = (P.age || 0) + dt; if (P.age > P.def.brief) P.boxes[0].collide = false; }
  if (P.asleep && rider && dt > 0) {
    const S = P.asleep, { R, o, lo, hi } = S;
    for (let i = 0; i < world.n; i++) {
      if (!world.w[i] || S.own.has(i)) continue;
      const dx = world.x[i] - o[0], dy = world.y[i] - o[1], dz = world.z[i] - o[2];
      if (dx * dx + dy * dy + dz * dz > S.far) continue;
      const m = 0.12 + world.r[i] + Math.hypot(world.x[i] - world.px[i], world.y[i] - world.py[i], world.z[i] - world.pz[i]) / world.h * dt;
      const a = dx * R[0] + dy * R[1] + dz * R[2], b = dx * R[3] + dy * R[4] + dz * R[5], c = dx * R[6] + dy * R[7] + dz * R[8];
      if (a > lo[0] - m && a < hi[0] + m && b > lo[1] - m && b < hi[1] + m && c > lo[2] - m && c < hi[2] + m) { wake(P, world); break; }
    }
  }
  if (P.hung && rider && dt > 0) {
    // let go at the moment that lands it on the rider, with a bit of a swing to help
    const c = P.boxes[0].c, l = P.seen, v = l ? [0, 1, 2].map((k) => (rider[k] - l[k]) / dt) : [0, 0, 0], drop = c[1] - rider[1] - 0.6; P.seen = [...rider];
    if (drop > 1) {
      const g = Math.abs(world.g) || 9.8, t = (Math.sqrt(144 + 2 * g * drop) - 12) / g, x = rider[0] + v[0] * t - c[0], z = rider[2] + v[2] * t - c[2], d = Math.hypot(x, z);
      if (d < 2.2) {
        const k = Math.min(1, 6 / (d / t || 1)) / t;
        for (const [i, w] of P.hung) { world.w[i] = w; world.setVel(i, x * k, -12, z * k); }
        P.hung = null; P.rope.visible = false; P.snap = true; P.lastV = [0, -12, 0];
      }
    }
  }
  if (P.lastV && P.def.hang && dt > 0) {
    const v = world.boxVel(P.boxes[0], [0, 0, 0]);
    if (Math.hypot(v[0] - P.lastV[0], v[1] - P.lastV[1], v[2] - P.lastV[2]) > 3) P.chord = true;
    P.lastV = v;
  }
  if (P.tnt && !P.boom && P.boxes[0].alive && dt > 0) {
    const v = world.boxVel(P.boxes[0], [0, 0, 0]);
    const dv = Math.hypot(v[0] - P.lastV[0], v[1] - P.lastV[1], v[2] - P.lastV[2]);
    P.lastV = v;
    if (dv > 4.5) return true;
  }
  return false;
}

// what a zone does to someone at p this step: a change in speed [x, y, z], or null. t = run time in seconds
// back to obeying gravity
export function wake(P, world) { if (P.asleep) for (const [i, w] of P.asleep.w) world.w[i] = w; P.asleep = null; }
// how far out the glove is at time t: out in a blink, back at its leisure
export function stretch(P, t) {
  let k = 0; for (const h of P.punches) { const d = t - h; if (d >= 0 && d < 0.9) k = d < 0.06 ? d / 0.06 : 1 - (d - 0.06) / 0.84; }
  P.fist.position.x = -0.45 - k * 1.9; P.arm.scale.x = 0.15 + k * 1.9;
}
export function zonePush(P, p, t, dt) {
  const def = P.def, { R, o } = P.zone, dx = p[0] - o[0], dy = p[1] - o[1], dz = p[2] - o[2];
  const out = (v, k) => [0, 1, 2].map((i) => (R[i] * v[0] + R[3 + i] * v[1] + R[6 + i] * v[2]) * k);
  if (def.pull) {   // a magnet: harder the closer, not so hard it pins him there
    const cy = dy - def.size[1] / 2, l = Math.hypot(dx, cy, dz);
    if (l < 1.4) P.zone.last = t;                       // got him: let go for a while, or he'd hang there
    if (l > def.range || t - P.zone.last < 2.5) return null;
    const k = -def.pull * (1 - l / def.range) * dt / l;
    return [dx * k, cy * k, dz * k];
  }
  const x = dx * R[0] + dy * R[1] + dz * R[2], y = dx * R[3] + dy * R[4] + dz * R[5], z = dx * R[6] + dy * R[7] + dz * R[8];
  if (def.blow) {   // a fan: a widening stream in front of it
    if (x < 0 || x > def.far || Math.abs(z) > 1.4 + x * 0.12 || y < -0.5 || y > 3.6 + x * 0.3) return null;
    return out(def.blow, (1 - x / def.far * 0.7) * dt);
  }
  if (def.punch) {   // the glove: reaches out towards whoever walks up to it
    if (x > 0 || x < -def.range || Math.abs(z) > 0.95 || y < -0.3 || y > 2.7 || t - P.zone.last < 1.5) return null;
    P.zone.last = t; P.punches.push(t);
    return out(def.punch, 1);
  }
  if (Math.abs(x) > def.size[0] / 2 + 0.2 || Math.abs(z) > def.size[2] / 2 + 0.2 || y < -0.3 || y > def.size[1] + def.reach) return null;
  if (t - P.zone.last < 0.6) return null;
  P.zone.last = t;
  return out(def.push, 1);
}

// takes something out of the scene and hands its shapes' memory back to the graphics card.
// Materials are left alone: dropping the last one of a kind would mean compiling its shader again next run.
export function discard(scene, o) {
  scene.remove(o); o.traverse((m) => { if (m.geometry) m.geometry.dispose(); });
}
export function removeProp(scene, P) {
  discard(scene, P.group);
  for (const m of P.extra || []) discard(scene, m);
}

const CAR_COLS = ['#D8402F', '#3F8FD8', '#F2C230', '#5FBF5A', '#E8E4DC', '#7A4AB8'];
let carCol = 0;
function wheelsOn(g, h, r, y) {
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(r, r, 0.16, 12), M('#1E1E24')); w.rotation.x = Math.PI / 2; w.position.set(x * h[0] * 0.65, y, z * (h[2] - 0.05)); g.add(w); }
}
let caseCol = 0;
function caseMesh(h) {
  const g = new THREE.Group(), c = ['#D6202C', '#1F3FB5', '#2E9C5A', '#F7B955', '#8A4A9A', '#3FA7E0', '#8E5E2E'][caseCol++ % 7], dark = M('#1B2333');
  g.add(mesh(new THREE.BoxGeometry(h[0] * 2, h[1] * 2, h[2] * 2), M(c)));
  for (const z of [-0.2, 0.2]) { const s = mesh(new THREE.BoxGeometry(h[0] * 2.04, h[1] * 2.04, 0.05), dark); s.position.z = z; g.add(s); }
  const k = mesh(new THREE.BoxGeometry(0.06, 0.08, 0.26), dark); k.position.y = h[1] + 0.04; g.add(k);
  return g;
}
// a tug and two loaded carts, moving as one; its nose is at +x
function tugMesh(h) {
  const g = new THREE.Group(), put = (w, t, d, c, x, y, z = 0) => { const m = mesh(new THREE.BoxGeometry(w, t, d), M(c)); m.position.set(x, y, z); g.add(m); }, b = -h[1];
  put(1.5, 0.5, 1.2, '#F7B955', 2.1, b + 0.45); put(0.6, 0.5, 1.1, '#1B2333', 1.7, b + 0.9); put(0.1, 0.5, 1.1, '#F7B955', 1.35, b + 1);
  for (const x of [0.25, -1.9]) {
    put(1.8, 0.12, 1.3, '#5A6470', x, b + 0.32); put(0.5, 0.06, 0.08, '#1B2333', x + 1.1, b + 0.3);
    [['#D6202C', -0.55, 0], ['#1F3FB5', 0, 0.1], ['#2E9C5A', 0.55, -0.05]].forEach(([c, dx, dz], k) => put(0.48, 0.5 + k * 0.08, 1, c, x + dx, b + 0.64, dz));
  }
  const tyre = new THREE.CylinderGeometry(0.17, 0.17, 0.12, 10);
  for (const x of [2.6, 1.6, 0.8, -0.35, -1.35, -2.5]) for (const z of [-0.6, 0.6]) { const w = mesh(tyre, M('#1B2333')); w.rotation.x = Math.PI / 2; w.position.set(x, b + 0.17, z); g.add(w); }
  return g;
}
function carMesh(h) {
  const g = new THREE.Group(), col = M(CAR_COLS[carCol++ % CAR_COLS.length]);
  const body = mesh(new THREE.BoxGeometry(h[0] * 2, h[1] * 1.1, h[2] * 2), col); body.position.y = -h[1] * 0.3; g.add(body);
  const cab = mesh(new THREE.BoxGeometry(h[0] * 1.1, h[1] * 0.9, h[2] * 1.8), col); cab.position.set(-h[0] * 0.1, h[1] * 0.5, 0); g.add(cab);
  const glass = mesh(new THREE.BoxGeometry(h[0] * 1.12, h[1] * 0.55, h[2] * 1.84), M('#9CC8E8')); glass.position.set(-h[0] * 0.1, h[1] * 0.55, 0); g.add(glass);
  wheelsOn(g, h, 0.2, -h[1] + 0.17);
  return g;
}
function vanMesh(h) {
  const g = new THREE.Group();
  const body = mesh(new THREE.BoxGeometry(h[0] * 2, h[1] * 1.7, h[2] * 2), M('#E8E4DC')); body.position.y = h[1] * 0.1; g.add(body);
  const glass = mesh(new THREE.BoxGeometry(0.1, h[1] * 0.5, h[2] * 1.8), M('#9CC8E8')); glass.position.set(h[0] - 0.02, h[1] * 0.4, 0); g.add(glass);
  const stripe = mesh(new THREE.BoxGeometry(h[0] * 2.01, 0.16, h[2] * 2.01), M('#F28A2E')); stripe.position.y = 0; g.add(stripe);
  wheelsOn(g, h, 0.26, -h[1] + 0.22);
  return g;
}
function busMesh(h) {
  const g = new THREE.Group();
  const body = mesh(new THREE.BoxGeometry(h[0] * 2, h[1] * 1.75, h[2] * 2), M('#F2C230')); body.position.y = h[1] * 0.1; g.add(body);
  for (let k = -3; k <= 3; k++) for (const z of [-1, 1]) { const w = mesh(new THREE.BoxGeometry(0.6, 0.5, 0.04), M('#4A5A6A')); w.position.set(k * 0.75, h[1] * 0.4, z * (h[2] + 0.01)); g.add(w); }
  wheelsOn(g, h, 0.32, -h[1] + 0.27);
  return g;
}

function tntMesh(h) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(h[0] * 2, h[1] * 2, h[2] * 2), M('#C8372B')));
  const band = mesh(new THREE.BoxGeometry(h[0] * 2.02, h[1] * 0.5, h[2] * 2.02), M('#F4E8C8')); g.add(band);
  for (const s of [-1, 1]) { const t = mesh(new THREE.BoxGeometry(h[0] * 0.3, h[1] * 0.3, h[2] * 2.04), M('#26262E')); t.position.x = s * h[0] * 0.5; g.add(t); }
  return g;
}

export function mat4(R) { return new THREE.Matrix4().set(R[0], R[3], R[6], 0, R[1], R[4], R[7], 0, R[2], R[5], R[8], 0, 0, 0, 0, 1); }
// product of two 3x3 column-major matrices
export function mul(A, B) {
  const o = new Array(9);
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = A[r] * B[c * 3] + A[3 + r] * B[c * 3 + 1] + A[6 + r] * B[c * 3 + 2];
  return o;
}
