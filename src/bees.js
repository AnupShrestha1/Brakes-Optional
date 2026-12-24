// Bees: what comes out of a Beehive once it's been knocked, and where they are at any moment. A swarm is
// { at, from, end, n }: when it was let out, the hive it came from, when it gives up, and how often it has stung.
// Where the bees are drawn follows from the clock alone, so a replay shows the same swarm again.
import * as THREE from '../vendor/three.module.min.js';

const EACH = 22, MOST = 6, ARRIVE = 0.45, GAP = 0.2;
export const BEES_FOR = 3.4;
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), C = new THREE.Color();
let bodies = null, wings = null;

function make(scene) {
  const mesh = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, EACH * MOST); m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
  bodies = mesh(new THREE.BoxGeometry(0.19, 0.12, 0.12), new THREE.MeshLambertMaterial());
  wings = mesh(new THREE.BoxGeometry(0.07, 0.02, 0.32), new THREE.MeshLambertMaterial({ color: '#F7FAFC' }));
  for (let k = 0; k < EACH * MOST; k++) bodies.setColorAt(k, C.set(k % 3 ? '#FFC21F' : '#1B2333'));
}

export const swarm = (t, from) => ({ at: t, from: [...from], end: t + BEES_FOR, n: 0 });
// how many stings are due by time t that haven't been given yet: 0 or 1
export function sting(s, t) { if (t > s.end || t < s.at + ARRIVE + s.n * GAP) return false; s.n++; return true; }

// draw every swarm at time t around the point p; now keeps the bees buzzing while the clock stands still
export function drawBees(scene, swarms, t, p, now) {
  if (!swarms.length && !bodies) return;
  if (!bodies) make(scene);
  let n = 0;
  for (const [j, s] of swarms.slice(0, MOST).entries()) {
    const late = t - s.end;
    if (t < s.at || late > 1.2) continue;
    const k = Math.min(1, (t - s.at) / ARRIVE), away = Math.max(0, late), wide = 0.3 + 0.6 * k + away * 3;
    for (let b = 0; b < EACH; b++) {
      const a = now * (5 + (b % 5)) + b * 2.4 + j, u = Math.sin(now * (4 + (b % 3)) + b * 1.7), r = wide * (0.6 + 0.4 * Math.sin(b * 5.1 + now * 3));
      P.set(s.from[0] + (p[0] - s.from[0]) * k + Math.cos(a) * r, s.from[1] + (p[1] - s.from[1]) * k + u * wide * 0.8 + away * 4, s.from[2] + (p[2] - s.from[2]) * k + Math.sin(a) * r);
      const z = late > 0 ? Math.max(0, 1 - late / 1.2) : 1;
      Q.setFromEuler(E.set(0, -a - Math.PI / 2, 0)); S.set(z, z, z);
      bodies.setMatrixAt(n, M.compose(P, Q, S)); P.y += 0.07;
      S.set(z, z, z * (0.6 + 0.4 * Math.sin(now * 90 + b))); wings.setMatrixAt(n++, M.compose(P, Q, S));
    }
  }
  bodies.count = wings.count = n; bodies.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
}
