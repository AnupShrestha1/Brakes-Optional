// Buckle's airbags: big white cushions that go off around the chest and fire them back into the air.
// Drawn from the clock alone, so a replay shows every one again.
import * as THREE from '../vendor/three.module.min.js';

export const KICK = 11, SHOVE = 7, LOCK = 0.4;   // how hard up, how hard sideways (m/s), and seconds after coming off before the first
let bag = null;
export function drawBag(scene, fired, t, p) {
  const at = fired.filter((x) => x <= t).pop(), k = at === undefined ? 9 : t - at;
  if (k > 0.75) { if (bag) bag.visible = false; return; }
  if (!bag) {
    bag = new THREE.Group();
    const m = new THREE.MeshLambertMaterial({ color: '#F7FAFC', emissive: '#8FA0B8', emissiveIntensity: 0.25, flatShading: true });
    for (const [x, y, z, r] of [[0.1, -0.35, 0, 0.62], [0.1, 0.2, 0.42, 0.42], [0.1, 0.2, -0.42, 0.42], [-0.35, 0.1, 0, 0.42]]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m); b.position.set(x, y, z); b.castShadow = true; bag.add(b); }
    scene.add(bag);
  }
  bag.visible = true; bag.position.set(...p);
  // out in a tenth of a second, a wobble, then it sags
  const s = k < 0.1 ? k / 0.1 : k < 0.3 ? 1 + 0.18 * Math.sin((k - 0.1) * 31) : Math.max(0.01, 1 - (k - 0.3) / 0.45);
  bag.scale.set(s, s * (k > 0.3 ? s : 1), s); bag.rotation.y = at * 7;
}
