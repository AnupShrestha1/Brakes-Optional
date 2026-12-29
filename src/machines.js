// Machinery built into a map: conveyor belts, stamping presses on a fixed beat, and the ejector plate for rejects.
// Belts are ordinary statics whose surface moves. A press is a static that slides along y, stops just above the belt,
// and gives way as soon as it has hit something, so nothing is ever crushed between two solid things.
// Those with a beat keep time from launch, so the same launch always meets the same presses; the others watch for Buckle.
import * as THREE from '../vendor/three.module.min.js';
import { IDENT } from './physics.js';

const FAST = 11, SLOW = 3, HOLD = 0.3, GIVE = 0.12;   // m/s down, m/s back up, seconds at the bottom, metres it presses on for
let group = null, belts = [], presses = [], plate = null, heads = null, tex = null;

const M = new THREE.Matrix4();
const lam = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
const box = (w, h, d, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? lam(c) : c); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
// black rubber with arrows on, pointing the way it runs
function rubber() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#2A2E3A'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#383D4C'; g.fillRect(0, 0, 5, 128);
  g.strokeStyle = '#F2C230'; g.lineWidth = 7; g.beginPath(); g.moveTo(24, 40); g.lineTo(42, 64); g.lineTo(24, 88); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// the belt the player can place: they all run at the same speed, so they share one texture
let own = null;
export function beltSkin() {
  if (!own) { tex ||= rubber(); const t = tex.clone(); t.needsUpdate = true; t.repeat.set(2.5, 1); own = { t, m: new THREE.MeshLambertMaterial({ map: t }) }; }
  return own.m;
}
export const rollOwn = (now, v) => { if (own) own.t.offset.x = -(now * v / 2) % 1; };
// how it all looks; also used for the map's picture in the shop, where nothing has to work
// merge: turns a list of coloured meshes into one
export function dress(map, merge) {
  tex ||= rubber();
  const g = new THREE.Group(), out = { group: g, belts: [], heads: null, plate: null };
  const solid = (list) => { for (const m of list) m.updateMatrixWorld(true); const m = merge(list); m.castShadow = m.receiveShadow = true; return m; };
  // black and yellow all the way round an edge
  const stripes = (w, d, h, y) => { const l = [], n = Math.round(w / 0.5), q = Math.round(d / 0.5); for (let k = 0; k < n; k++) l.push(box(w / n, h, d + 0.12, k % 2 ? '#1B2333' : '#FFD21F', (k + 0.5) * w / n - w / 2, y, 0)); for (let k = 0; k < q; k++) l.push(box(w + 0.12, h, d / q, k % 2 ? '#1B2333' : '#FFD21F', 0, y, (k + 0.5) * d / q - d / 2)); return l; };
  for (const s of map.statics) {
    if (!s.belt) continue;
    const t = tex.clone(); t.needsUpdate = true; t.repeat.set(s.s[0] / 2, 1); if (s.belt < 0) t.repeat.x *= -1;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s.s[0], s.s[2] - 0.3), new THREE.MeshLambertMaterial({ map: t, side: s.belt < 0 ? THREE.DoubleSide : THREE.FrontSide }));
    m.rotation.x = -Math.PI / 2; m.position.set(s.p[0], s.p[1] + s.s[1] / 2 + 0.015, s.p[2]); m.receiveShadow = true; g.add(m);
    out.belts.push({ t, v: Math.abs(s.belt) });
  }
  // the presses are all alike: { w, d, lift, gap } once, then where each one is
  if (map.presses) {
    const p = map.press, head = solid([box(p.w, 1.1, p.d, '#C6CED6', 0, 0.55, 0), ...stripes(p.w, p.d, 0.4, 0.32), box(p.w * 0.6, 0.5, p.d * 0.6, '#8B95A1', 0, 1.3, 0), ...[-1, 1].map((z) => box(0.34, p.lift + 0.4, 0.34, '#E4E8EE', 0, 1.3 + p.lift / 2, z * p.d * 0.24))]);
    out.heads = new THREE.InstancedMesh(head.geometry, head.material, map.presses.length); out.heads.castShadow = out.heads.receiveShadow = true; out.heads.frustumCulled = false; g.add(out.heads);
    map.presses.forEach((q, k) => out.heads.setMatrixAt(k, M.makeTranslation(q.x, q.y + p.lift, 0)));
  }
  if (map.ejector) { const e = map.ejector; out.plate = solid([box(e.w, 0.24, e.d, '#C6CED6'), ...stripes(e.w, e.d, 0.2, 0.0), box(0.5, 3, 0.5, '#E4E8EE', 0, -1.6, 0)]); out.plate.position.set(e.x, e.y - 0.1, 0); g.add(out.plate); }
  return out;
}
export function setUp(scene, world, map, merge) {
  if (group) { scene.remove(group); group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); group = null; }
  belts = []; presses = []; plate = heads = null;
  if (!map.presses) return;
  const d = dress(map, merge); group = d.group; scene.add(group);
  belts = d.belts; heads = d.heads;
  map.statics.forEach((s, k) => { if (s.belt) { const S = world.statics[k + 1]; S.v = [0, 0, 0]; world.movers.push({ tick(h) { S.v[0] = s.belt * h; } }); } });   // + 1: the ground comes first
  presses = map.presses.map((one) => {
    const p = { ...map.press, ...one };
    const S = world.addStatic([p.x, p.y + p.lift + 0.6, 0], [p.w / 2, 0.6, p.d / 2], [...IDENT], { fr: 0.4, bounce: 0.05 });
    S.v = [0, 0, 0]; S.press = true;
    const q = { p, S, at: 0, was: 0, state: 'wait', t: 0, clock: 0, down: false,
      tick(h) {
        this.clock += h; this.t += h; let v = 0;
        if (this.state === 'wait') { const n = p.beat === undefined ? this.n : Math.floor((this.clock + p.beat) / p.every); if (n !== this.n) { this.n = n; this.state = 'down'; S.touch = false; this.from = 0; } }
        else if (this.state === 'down') {
          if (S.touch && !this.from) this.from = this.at;
          if (this.at >= p.lift - p.gap || (this.from && this.at > this.from + GIVE)) { this.state = 'hold'; this.t = 0; this.down = true; } else v = FAST;
        } else if (this.state === 'hold') { if (this.t > HOLD) this.state = 'up'; }
        else if (this.at <= 0) { this.at = 0; this.state = 'wait'; } else v = -SLOW;
        this.at += v * h; S.v[1] = -v * h; S.c[1] = p.y + p.lift + 0.6 - this.at;
      } };
    world.movers.push(q);
    return q;
  });
  if (d.plate) plate = { e: map.ejector, m: d.plate, at: -9 };
  start();
}
// a new run: everything back to the start of its beat
export function start() {
  for (const q of presses) { q.at = q.was = q.clock = q.t = 0; q.state = 'wait'; q.n = Math.floor((q.p.beat || 0) / q.p.every); q.S.c[1] = q.p.y + q.p.lift + 0.6; q.S.v[1] = 0; q.S.touch = q.down = false; }
  if (plate) plate.at = -9;
}
export function remember() { for (const q of presses) q.was = q.at; }
// after each step: which presses have just landed, and whether the plate goes off under Buckle, at p doing v
export function events(p, v, t) {
  const landed = [];
  // about to be right underneath: down it comes
  for (const q of presses) { const e = q.p; if (e.beat === undefined && q.state === 'wait' && Math.abs(p[2]) < e.d / 2 && p[1] > e.y && p[1] < e.y + 1.6 && Math.abs(p[0] + v[0] * (e.lift - 0.8) / FAST - e.x) < e.w * 0.3) { q.state = 'down'; q.S.touch = false; q.from = 0; } }
  for (const q of presses) if (q.down) { q.down = false; landed.push(q); }
  let fire = null;
  if (plate && t - plate.at > 2) { const e = plate.e; if (Math.abs(p[0] - e.x) < e.w / 2 && Math.abs(p[2]) < e.d / 2 && p[1] > e.y - 0.5 && p[1] < e.y + 1.1) { plate.at = t; fire = e; } }
  return { landed, fire };
}
export const record = () => (presses.length ? presses.map((q) => q.at) : null);
// f: how far between the last two steps; from a replay, a and b are two recorded frames instead
export function draw(t, now, f, a, b) {
  if (!group) return;
  for (const m of belts) m.t.offset.x = -(now * m.v / 2) % 1;
  presses.forEach((q, k) => { const from = a ? a[k] : q.was, to = a ? b[k] : q.at; heads.setMatrixAt(k, M.makeTranslation(q.p.x, q.p.y + q.p.lift - (from + (to - from) * f), 0)); });
  heads.instanceMatrix.needsUpdate = true;
  if (plate) { const k = t - plate.at, out = k < 0 || k > 1.6 ? 0 : k < 0.09 ? k / 0.09 : 1 - (k - 0.09) / 1.51, e = plate.e; plate.m.rotation.z = -out * 0.5; plate.m.position.y = e.y - 0.1 + out * 1.3; }
}
