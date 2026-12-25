// The bullseye: a target painted somewhere near where Buckle came down last time, so there is something new to steer
// for on every run. It stays put until it's hit, or moves on after a few misses. It is only paint: nothing bounces off it.
import * as THREE from '../vendor/three.module.min.js';

const R = 1.7, PATIENCE = 4, WIDE = 9;
const spots = new Map();   // map id -> { p: [x, y, z], tilt, misses }
let group = null, arrow = null, spot = null, hitAt = Infinity;

function make(scene) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  for (const [r, col] of [[62, '#1B2333'], [57, '#FFFFFF'], [46, '#D6202C'], [32, '#FFFFFF'], [18, '#D6202C']]) { g.fillStyle = col; g.beginPath(); g.arc(64, 64, r, 0, 7); g.fill(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 32), new THREE.MeshLambertMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.03; disc.receiveShadow = true;
  arrow = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 4), new THREE.MeshLambertMaterial({ color: '#FFD21F', emissive: '#7A5A00', flatShading: true }));
  arrow.rotation.x = Math.PI;
  const flat = new THREE.Group(); flat.add(disc);
  group = new THREE.Group(); group.add(flat, arrow); group.userData.flat = flat; group.visible = false; scene.add(group);
}
// after a run: lands are the [x, y, z] where Buckle hit things on foot, ground(x, z) the surface there
export function moveOn(id, lands, ground, wasHit) {
  const s = spots.get(id);
  if (s && !wasHit && ++s.misses < PATIENCE) return;
  spots.delete(id);
  lands = lands.filter((q) => Math.abs(q[2]) < WIDE);   // not off in the fields
  for (let k = 0; k < 24 && lands.length; k++) {
    const [x, y, z] = lands[Math.floor(Math.random() * lands.length)], far = 1.5 + Math.random() * 2.5, a = Math.random() * 7;
    const px = x + Math.cos(a) * far, pz = z + Math.sin(a) * far, g = ground(px, pz);
    if (!g || Math.abs(g.tilt) > 40 || Math.abs(g.y - y) > 2.2) continue;
    // all of it has to lie on the same surface, not hang over an edge
    const slope = Math.tan(g.tilt * Math.PI / 180);
    if (![[R, 0], [-R, 0], [0, R], [0, -R]].every(([dx, dz]) => { const q = ground(px + dx, pz + dz); return q && Math.abs(q.y - g.y - dx * slope) < 0.15; })) continue;
    spots.set(id, { p: [px, g.y, pz], tilt: g.tilt, misses: 0 });
    return;
  }
}
// a new run; id is null where there shouldn't be one
export function paint(scene, id) {
  if (!group) make(scene);
  spot = spots.get(id) || null; hitAt = Infinity; group.visible = !!spot;
  if (spot) { group.position.set(...spot.p); group.userData.flat.rotation.z = spot.tilt * Math.PI / 180; }
}
// is Buckle, at p at time t, on it? True once a run
export function onTarget(p, t) {
  if (!spot || hitAt < Infinity) return false;
  const dy = p[1] - spot.p[1];
  if (dy < -0.6 || dy > 0.9 || (p[0] - spot.p[0]) ** 2 + (p[2] - spot.p[2]) ** 2 > R * R) return false;
  hitAt = t; return true;
}
export const bullHit = () => hitAt < Infinity;
export const bullSpot = () => spot && spot.p;
export function drawBullseye(t, now) {
  if (!spot) return;
  const k = Math.max(0, Math.min(1, (t - hitAt) / 0.35));
  group.visible = k < 1; group.userData.flat.scale.setScalar(1 + k * 0.5);
  arrow.position.y = 2.1 + Math.sin(now * 4) * 0.25 + k * 3; arrow.rotation.y = now * 1.6; arrow.scale.setScalar(1 - k);
}
