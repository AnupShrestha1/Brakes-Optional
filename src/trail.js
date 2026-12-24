// Coins laid out on the long approaches, in rows of five on alternating sides: something to steer for before
// anything has been hit. A map lists its rows as trail: [[x, z], ...], x being where the row starts.
import * as THREE from '../vendor/three.module.min.js';

const ROW = 5, GAP = 2, REACH = 1.25, MOST = 20;
const M = new THREE.Matrix4(), P = new THREE.Vector3(), E = new THREE.Euler(), S = new THREE.Vector3();
const spots = new Map();
let mesh = null, coins = [];

function make(scene) {
  // the same quartered disc as every coin in the game
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#FFD21F'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#1B2333'; g.fillRect(32, 0, 32, 32); g.fillRect(0, 32, 32, 32);
  g.lineWidth = 7; g.strokeStyle = '#1B2333'; g.beginPath(); g.arc(32, 32, 28.5, 0, 7); g.stroke();
  const face = new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c) }); face.map.colorSpace = THREE.SRGBColorSpace;
  face.emissive = new THREE.Color('#FFFFFF'); face.emissiveMap = face.map; face.emissiveIntensity = 0.35;   // bright on the shady side too
  mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.42, 0.42, 0.09, 20), [new THREE.MeshLambertMaterial({ color: '#F7B955' }), face, face], MOST);
  mesh.frustumCulled = false; mesh.castShadow = true; mesh.count = 0; scene.add(mesh);
}
// a new run on this map; ground(x, z) gives the height there
export function lay(scene, map, ground) {
  if (!mesh) make(scene);
  if (!spots.has(map.id)) spots.set(map.id, (map.trail || []).flatMap(([x, z]) => Array.from({ length: ROW }, (_, k) => { const at = x + k * GAP, g = ground(at, z); return g && [at, g.y + 0.75, z]; })).filter(Boolean).slice(0, MOST));
  coins = spots.get(map.id).map((p) => ({ p, at: Infinity }));
}
// whoever is at p at time t picks up what they can reach: how many that was
export function pickUp(p, t) {
  let n = 0;
  for (const c of coins) if (c.at === Infinity && (c.p[0] - p[0]) ** 2 + (c.p[1] - p[1]) ** 2 + (c.p[2] - p[2]) ** 2 < REACH * REACH) { c.at = t; n++; }
  return n;
}
export const taken = () => [coins.filter((c) => c.at < Infinity).length, coins.length];
// all still there at time t, turning; one just picked up shoots upwards
export function drawTrail(t, now) {
  if (!mesh) return;
  let n = 0;
  for (const c of coins) {
    const gone = t - c.at;
    if (gone > 0.3) continue;
    const k = Math.max(0, gone) / 0.3;
    E.set(0, now * (k ? 14 : 2.6) + c.p[0] * 0.3, 0);
    mesh.setMatrixAt(n++, M.makeRotationFromEuler(E).multiply(turn).setPosition(P.set(c.p[0], c.p[1] + k * 1.6, c.p[2])).scale(S.setScalar(1 - k * 0.6)));
  }
  mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
}
const turn = new THREE.Matrix4().makeRotationX(Math.PI / 2);
