// Bits that come off the ride when it crashes: wheels, panels, handlebars. Only for show: they bounce off
// the map but touch nobody, so they can't change how a run goes. Replays put them back and knock them off again.
import * as THREE from '../vendor/three.module.min.js';

const list = [], v = new THREE.Vector3();
let parts = [], last = -9, scene = null;
const bulk = (o) => { if (!o.geometry) return 0; o.geometry.computeBoundingBox(); o.geometry.boundingBox.getSize(v); return v.x * v.y * v.z; };

// a new ride: everything but its biggest piece can come off, up to about half of it
export function fit(sc, vehicle) {
  scene = sc; list.length = 0; last = -9;
  const inner = vehicle.group.children[0], own = inner.children.filter((o) => o !== vehicle.group.userData.flame && o !== vehicle.balloons);
  const big = own.reduce((a, b) => (bulk(b) > bulk(a) ? b : a), own[0]);
  parts = vehicle.def.cannon ? [] : [...vehicle.wheelMeshes, ...own.filter((o) => o !== big)];
  parts.left = Math.min(10, Math.ceil(parts.length * 0.55));
}
// n pieces come off at time t, travelling with the ride (vel) and outwards from it
export function knock(vehicle, n, t, vel, always) {
  if (!always && t - last < 0.12) return;
  for (; n > 0 && parts.left > 0 && parts.length; n--, parts.left--) {
    const o = parts.splice(Math.floor(Math.random() * parts.length), 1)[0]; last = t;
    const s = { o, home: o.parent, pos: o.position.clone(), quat: o.quaternion.clone(), at: t, off: false,
      kick: [vel[0] * 0.6 + (Math.random() - 0.5) * 7, Math.abs(vel[1]) * 0.3 + 2 + Math.random() * 4, vel[2] * 0.6 + (Math.random() - 0.5) * 7], turn: [0, 0, 0].map(() => (Math.random() - 0.5) * 24) };
    list.push(s); loosen(s, vehicle);
  }
}
function loosen(s, vehicle) {
  vehicle.update(0); vehicle.group.updateMatrixWorld(true);
  scene.attach(s.o); s.off = true; s.still = 0; s.v = [...s.kick]; s.w = [...s.turn];
}
function refit(s) { if (!s.off) return; s.home.add(s.o); s.o.position.copy(s.pos); s.o.quaternion.copy(s.quat); s.o.scale.set(1, 1, 1); s.off = false; }
export function restore() { for (const s of list) refit(s); }
// in a replay each piece leaves again at its own moment
export function replayTo(t, vehicle) { for (const s of list) if (!s.off && t >= s.at) loosen(s, vehicle); }

export function updateScraps(dt, world) {
  if (dt <= 0) return;
  for (const s of list) {
    if (!s.off || s.still > 0.4) continue;
    const p = s.o.position, q = s.v;
    q[1] += world.g * dt; p.x += q[0] * dt; p.y += q[1] * dt; p.z += q[2] * dt;
    s.o.rotation.x += s.w[0] * dt; s.o.rotation.y += s.w[1] * dt; s.o.rotation.z += s.w[2] * dt;
    let hit = false;
    for (const S of world.statics) {
      const { c, h, R } = S, dx = p.x - c[0], dy = p.y - c[1], dz = p.z - c[2];
      if (dx * dx + dy * dy + dz * dz > (S.rad + 0.1) ** 2) continue;
      let best = 1e9, ax = 0, sg = 1;
      for (let k = 0; k < 3 && best > 0; k++) {
        const d = dx * R[k * 3] + dy * R[k * 3 + 1] + dz * R[k * 3 + 2], out = h[k] + 0.08 - Math.abs(d);
        if (out < best) { best = out; ax = k * 3; sg = d < 0 ? -1 : 1; }
      }
      if (best <= 0) continue;
      hit = true;
      const nx = R[ax] * sg, ny = R[ax + 1] * sg, nz = R[ax + 2] * sg, vn = q[0] * nx + q[1] * ny + q[2] * nz;
      p.x += nx * best; p.y += ny * best; p.z += nz * best;
      if (vn < 0) for (const [i, m] of [[0, nx], [1, ny], [2, nz]]) q[i] = (q[i] - vn * m) * 0.8 - vn * m * 0.4;
    }
    if (hit) for (let k = 0; k < 3; k++) s.w[k] *= 0.8;
    s.still = hit && Math.hypot(...q) < 0.9 ? s.still + dt : 0;
    if (p.y < -60) s.still = 9;
  }
}
