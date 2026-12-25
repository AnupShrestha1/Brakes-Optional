// Little pictures of vehicles and props for the shop and the setup dock, rendered once from their real
// 3D models with a small offscreen renderer, then cached as image URLs.

import * as THREE from '../vendor/three.module.min.js';
import { World } from './physics.js';
import { spawnProp, updateProp } from './props.js';
import { Rider } from './rider.js';
import { gild } from './vehicles.js';

let r = null, scene = null, cam = null;
const cache = new Map();

function setup() {
  r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(320, 240, false);
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#6A5A48', 2));
  const d = new THREE.DirectionalLight('#FFFFFF', 2); d.position.set(3, 5, 4); scene.add(d);
  cam = new THREE.PerspectiveCamera(35, 4 / 3, 0.05, 100);
}

export function thumb(kind, def, gold = false) {
  const key = kind + ':' + def.id + (gold ? ':gold' : '');
  if (cache.has(key)) return cache.get(key);
  if (!r) setup();
  const holder = new THREE.Group(); scene.add(holder);
  if (kind === 'vehicle') {
    def.mesh(holder);
    const tyre = new THREE.MeshLambertMaterial({ color: '#26262E', flatShading: true });
    for (const [x, y, z, rad] of def.wheels) { const t = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, Math.max(0.05, rad * 0.5), 14), tyre); t.rotation.x = Math.PI / 2; t.position.set(x, y, z); holder.add(t); }
    const flame = holder.userData.flame; if (flame) flame.visible = false;
    if (gold) gild(holder);
  } else if (kind === 'outfit') {
    const buckle = new Rider(holder); buckle.setOutfit(def); buckle.spawn(new World(400), [0, 0, 0], 'sit'); buckle.update();
  } else {
    // build the prop in a scratch world and copy its meshes
    const tmp = new THREE.Scene(), w = new World(400);
    const P = spawnProp(tmp, w, def, 0, 0, 0, 0);
    updateProp(P, w, 0);
    if (def.hang) for (const m of P.extra) tmp.remove(m);   // the hoist would leave the piano tiny
    for (const c of [...tmp.children]) holder.add(c);
  }
  holder.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(holder), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const rad = Math.max(size.x, size.y, size.z) * 0.62 + 0.05;
  cam.position.set(c.x + rad * 1.5, c.y + rad * 1.1, c.z + rad * 2.1);
  cam.lookAt(c);
  if (kind === 'outfit') { cam.position.set(1.3, 0.92, 0.95); cam.lookAt(0, 0.66, 0); }   // a portrait: head and chest
  r.render(scene, cam);
  const url = r.domElement.toDataURL('image/png');
  scene.remove(holder);
  cache.set(key, url);
  return url;
}

// any scene from any camera, at the same size (used for the map pictures)
export function sceneThumb(sc, camera) {
  if (!r) setup();
  r.render(sc, camera);
  return r.domElement.toDataURL('image/jpeg', 0.85);
}
