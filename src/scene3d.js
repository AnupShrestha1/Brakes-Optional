// 3D presentation: terrain, road, scenery, rider + bike, customers, effects and the third-person camera.
// Game logic stays on a 2D ground plane (x, y) with height z. Mapping to Three.js: (x, y, h) -> (-x, h, y).
// The x mirror keeps "steer right" turning to the rider's right with a camera that looks along +z.
import * as THREE from '../vendor/three.module.min.js';
import { STEP, GRADE, project } from './road.js';
import { JOINTS, riderPose } from './game.js';

export { GRADE };
const V = (x, y, h, out = new THREE.Vector3()) => out.set(-x, h, y);
const TAU = Math.PI * 2;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

let renderer, scene, camera, sun, hemi, sky;
let world = null;            // current route's static world
const worlds = new Map();
let actors = null;           // per-run dynamic objects
const camState = { pos: new THREE.Vector3(), look: new THREE.Vector3(), yaw: 0, init: false, orbit: 0, roll: 0 };

// ---------------------------------------------------------------- noise + textures
function hash(x, y) { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, o = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }

function canvasTex(w, h, draw, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
// per-pixel grain on a base colour, tileable by construction
function grain(g, w, h, rgb, amt, blot = 0, period = 8) {
  const img = g.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const bl = blot ? (vnoise((x / w) * period, (y / h) * period) - 0.5) * blot : 0;
    const n = (Math.random() - 0.5) * amt + bl;
    d[i] = rgb[0] + n; d[i + 1] = rgb[1] + n; d[i + 2] = rgb[2] + n; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}
const TEX = {};
function textures() {
  if (TEX.ready) return TEX;
  TEX.grass = canvasTex(256, 256, (g, w, h) => grain(g, w, h, [215, 222, 205], 46, 50), [1, 1]);
  TEX.asphalt = canvasTex(256, 1024, (g, w, h) => {
    grain(g, w, h, [92, 90, 88], 34, 18);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '40,40,40' : '150,148,140'},0.25)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.fillStyle = 'rgba(30,28,26,0.18)'; g.fillRect(w * 0.22, 0, w * 0.1, h); g.fillRect(w * 0.68, 0, w * 0.1, h); // tyre wear
    g.fillStyle = '#E9E6DC'; g.fillRect(6, 0, 7, h); g.fillRect(w - 13, 0, 7, h);
    g.fillStyle = '#E0B43A'; g.fillRect(w / 2 - 4, 0, 8, h * 0.42);
  });
  TEX.dirt = canvasTex(256, 1024, (g, w, h) => {
    grain(g, w, h, [150, 116, 80], 40, 40);
    g.fillStyle = 'rgba(80,58,36,0.25)'; g.fillRect(w * 0.2, 0, w * 0.12, h); g.fillRect(w * 0.68, 0, w * 0.12, h);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '90,70,50' : '190,170,140'},0.5)`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
  });
  TEX.gravel = canvasTex(128, 128, (g, w, h) => {
    grain(g, w, h, [150, 138, 118], 60);
    for (let i = 0; i < 300; i++) { const c = 110 + Math.random() * 90; g.fillStyle = `rgb(${c},${c - 8},${c - 20})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 2, 2 + Math.random() * 2); }
  }, [1, 1]);
  TEX.stone = canvasTex(256, 256, (g, w, h) => {
    grain(g, w, h, [170, 160, 146], 30, 30);
    g.strokeStyle = 'rgba(70,60,50,0.55)'; g.lineWidth = 3;
    for (let r = 0; r < 8; r++) { const y = r * 32; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let c = 0; c < 5; c++) { const x = c * 56 + (r % 2) * 28 + Math.random() * 10; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } }
  });
  TEX.plaster = canvasTex(256, 256, (g, w, h) => grain(g, w, h, [236, 230, 218], 18, 26));
  TEX.tin = canvasTex(128, 128, (g, w, h) => {
    grain(g, w, h, [200, 200, 200], 16);
    for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x, 0, 3, h); }
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(140,70,30,0.15)'; g.fillRect(Math.random() * w, Math.random() * h, 10, 6); }
  });
  TEX.wood = canvasTex(128, 128, (g, w, h) => {
    grain(g, w, h, [168, 120, 72], 24);
    g.strokeStyle = 'rgba(80,50,25,0.4)'; g.lineWidth = 2;
    for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  });
  TEX.burlap = canvasTex(128, 128, (g, w, h) => {
    grain(g, w, h, [196, 170, 120], 20);
    g.strokeStyle = 'rgba(110,85,50,0.35)'; g.lineWidth = 1;
    for (let i = 0; i < w; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
  });
  TEX.bark = canvasTex(64, 128, (g, w, h) => { grain(g, w, h, [96, 72, 52], 30); g.fillStyle = 'rgba(40,28,18,0.4)'; for (let x = 0; x < w; x += 7) g.fillRect(x, 0, 2, h); });
  TEX.stripes = canvasTex(256, 32, (g, w, h) => { g.fillStyle = '#1E1E1E'; g.fillRect(0, 0, w, h); g.fillStyle = '#E8B820'; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, 0); g.lineTo(x + 64, 0); g.lineTo(x + 32, h); g.fill(); } });
  TEX.ready = true;
  return TEX;
}

const MAT = {};
function mats() {
  if (MAT.ready) return MAT;
  const T = textures();
  const S = (o) => new THREE.MeshStandardMaterial(o);
  Object.assign(MAT, {
    terrain: S({ vertexColors: true, map: T.grass, roughness: 0.96 }),
    asphalt: S({ map: T.asphalt, roughness: 0.88 }),
    dirt: S({ map: T.dirt, roughness: 0.95 }),
    gravel: S({ map: T.gravel, roughness: 1 }),
    stone: S({ map: T.stone, roughness: 0.95 }),
    plaster: S({ map: T.plaster, roughness: 0.92 }),
    wood: S({ map: T.wood, roughness: 0.85 }),
    darkWood: S({ color: 0x5a3b24, roughness: 0.8 }),
    bark: S({ map: T.bark, roughness: 1 }),
    pine: S({ color: 0x2c4a2e, roughness: 0.95 }),
    leaf: S({ color: 0x4d6b31, roughness: 0.92 }),
    blossom: S({ color: 0x9a4a5c, roughness: 0.9 }),
    bush: S({ color: 0x3f5f2c, roughness: 0.95 }),
    rock: S({ color: 0x8c877e, roughness: 0.95 }),
    rubber: S({ color: 0x1c1b1a, roughness: 0.75 }),
    metal: S({ color: 0x9aa0a6, roughness: 0.35, metalness: 0.8 }),
    chrome: S({ color: 0xd0d4d8, roughness: 0.2, metalness: 1 }),
    signPost: S({ color: 0x8d9093, roughness: 0.5, metalness: 0.6 }),
    white: S({ color: 0xeeeae2, roughness: 0.8 }),
    glass: S({ color: 0x6f8fa6, roughness: 0.15, metalness: 0.3 }),
    pothole: S({ color: 0x2c2a28, roughness: 1 }),
    mud: S({ color: 0x4a3423, roughness: 0.25, metalness: 0.05 }),
    stripes: S({ map: T.stripes, roughness: 0.7 }),
    burlap: S({ map: T.burlap, roughness: 1 }),
    egg: S({ color: 0xf3e6cf, roughness: 0.55 }),
    feather: S({ color: 0xf4f1ea, roughness: 1 }),
    comb: S({ color: 0xb8291c, roughness: 0.7 }),
    beak: S({ color: 0xd89a2a, roughness: 0.6 }),
    cakeW: S({ color: 0xf8f1ea, roughness: 0.6 }),
    cakeP: S({ color: 0xf1d6d8, roughness: 0.6 }),
    goat: S({ color: 0xd9d0c2, roughness: 1 }),
    goatB: S({ color: 0x6e4e33, roughness: 1 }),
    horn: S({ color: 0x5a5046, roughness: 0.6 }),
    dog: S({ color: 0x9a6a3c, roughness: 1 }),
    fur: S({ color: 0x5b3f28, roughness: 1 }),
    eye: S({ color: 0x111111, roughness: 0.3 }),
    gold: S({ color: 0xc9a13b, roughness: 0.3, metalness: 1 }),
    marker: new THREE.MeshBasicMaterial({ color: 0xffcc44, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }),
    markerRing: new THREE.MeshBasicMaterial({ color: 0xffd25a, transparent: true, opacity: 0.9, depthWrite: false }),
    paint: S({ color: 0xf0eee8, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }),
    tin: S({ map: T.tin, roughness: 0.45, metalness: 0.6 }),
  });
  MAT.ready = true;
  return MAT;
}
const geoCache = {};
const unitCyl = () => geoCache.cyl || (geoCache.cyl = new THREE.CylinderGeometry(1, 1, 1, 10));
const unitSph = () => geoCache.sph || (geoCache.sph = new THREE.SphereGeometry(1, 16, 12));

// mesh helpers
function mesh(geo, mat, cast = true, recv = false) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
function segment(m, a, b, r) { _d.subVectors(b, a); const L = _d.length() || 1e-3; m.position.addVectors(a, b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(_up, _d.divideScalar(L)); m.scale.set(r, L, r); }
function tube(parent, a, b, r, mat) { const m = mesh(unitCyl(), mat); segment(m, a, b, r); parent.add(m); return m; }
function blobGeo(seed, amt = 0.35, ws = 24, hs = 16) {
  const g = new THREE.SphereGeometry(1, ws, hs);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 - amt / 2 + amt * fbm(x * 1.7 + seed * 13 + 5, y * 1.7 + z * 1.3 + seed * 7, 3) * 1.6;
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}
function rockGeo(seed, detail = 1) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.75 + 0.45 * vnoise(x * 2 + seed * 10, y * 2 + z * 2 + seed * 7);
    p.setXYZ(i, x * k, y * k * 0.8, z * k);
  }
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- renderer + scene
export function initRenderer(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene = new THREE.Scene();
  const haze = new THREE.Color(0xc4d6e2);
  scene.background = haze;
  scene.fog = new THREE.Fog(haze, 1200, 4600);

  camera = new THREE.PerspectiveCamera(62, 1, 3, 12000);

  hemi = new THREE.HemisphereLight(0xd2e4f4, 0x5e5442, 1.15);
  scene.add(hemi);
  sun = new THREE.DirectionalLight(0xfff0d8, 2.8);
  sun.castShadow = true;
  const mobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  const sc = sun.shadow.camera; sc.left = -820; sc.right = 820; sc.top = 820; sc.bottom = -820; sc.near = 10; sc.far = 2800;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.8;
  scene.add(sun, sun.target);

  // sky dome: vertical gradient, unaffected by fog
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x5d93c8) }, bot: { value: haze } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying vec3 vP; void main(){ float h = clamp(vP.y*2.2, 0.0, 1.0); gl_FragColor = vec4(mix(bot, top, pow(h, 0.8)), 1.0); }',
  });
  sky = new THREE.Mesh(new THREE.SphereGeometry(9000, 24, 12), skyMat);
  sky.renderOrder = -1;
  scene.add(sky);
  mats();
}
export function debugCam() { return { cam: camera.position.clone(), look: camState.look.clone(), fov: camera.fov, bike: actors && actors.bike.group.position.clone() }; }
export function resize(W, H) {
  if (!renderer) return;
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.fov = W < H ? 72 : 60;
  camera.updateProjectionMatrix();
}

// ---------------------------------------------------------------- world per route
export function prepareWorld(road) {
  if (worlds.has(road)) return worlds.get(road);
  const w = buildWorld(road);
  worlds.set(road, w);
  return w;
}
export function setWorld(road) {
  const w = prepareWorld(road);
  if (world === w) return w;
  if (world) scene.remove(world.group);
  world = w;
  scene.add(w.group);
  return w;
}

function buildWorld(road) {
  const M = mats();
  const group = new THREE.Group();
  const n = road.n, X = road.X, Y = road.Y, A = road.A, halfW = road.halfW;
  const E = new Float32Array(n);
  for (let i = 0; i < n; i++) E[i] = -Y[i] * GRADE;
  const eAt = s => { const f = Math.max(0, Math.min(n - 1.001, s / STEP)); const i = Math.floor(f); return E[i] + (E[i + 1] - E[i]) * (f - i); };
  road.hazards.forEach((h, i) => (h.id = i));

  // ----- terrain heightfield
  let minX = 1e9, maxX = -1e9;
  for (let i = 0; i < n; i++) { minX = Math.min(minX, X[i]); maxX = Math.max(maxX, X[i]); }
  const MARGIN = 1500, SP = 34;
  const x0 = minX - MARGIN, y0 = Y[0] - MARGIN;
  const nx = Math.ceil((maxX - minX + MARGIN * 2) / SP) + 1, ny = Math.ceil((Y[n - 1] - Y[0] + MARGIN * 2) / SP) + 1;
  const H = new Float32Array(nx * ny);
  const pos = new Float32Array(nx * ny * 3), col = new Float32Array(nx * ny * 3), uv = new Float32Array(nx * ny * 2);
  const dist = new Float32Array(nx * ny).fill(1e9);
  const near = new Int32Array(nx * ny).fill(-1);
  const R = 1300, RC = Math.ceil(R / SP);
  for (let s = 0; s < n; s += 3) {
    const ci = Math.round((X[s] - x0) / SP), cj = Math.round((Y[s] - y0) / SP);
    for (let j = Math.max(0, cj - RC); j <= Math.min(ny - 1, cj + RC); j++) for (let i = Math.max(0, ci - RC); i <= Math.min(nx - 1, ci + RC); i++) {
      const dx = x0 + i * SP - X[s], dy = y0 + j * SP - Y[s];
      const d2 = dx * dx + dy * dy, k = j * nx + i;
      if (d2 < dist[k]) { dist[k] = d2; near[k] = s; }
    }
  }
  for (let k = 0; k < dist.length; k++) dist[k] = Math.sqrt(dist[k]);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const wx = x0 + i * SP, wy = y0 + j * SP;
    const d = dist[j * nx + i], bi = near[j * nx + i];
    const base = -wy * GRADE;
    const far = smooth(halfW + 40, 1300, Math.min(d, 1300));
    const ridge = fbm(wx * 0.0016 + 3.1, wy * 0.0016) * 380 * far * far + far * 70;
    const lumps = (fbm(wx * 0.011, wy * 0.011, 3) - 0.45) * 22;
    const natural = base + ridge + lumps;
    const blend = bi < 0 ? 1 : smooth(halfW + 10, halfW + 120, d);
    const roadE = bi < 0 ? natural : E[bi] - 2;
    const hgt = roadE + (natural - roadE) * blend;
    const k = j * nx + i;
    H[k] = hgt;
    pos[k * 3] = -wx; pos[k * 3 + 1] = hgt; pos[k * 3 + 2] = wy;
    uv[k * 2] = wx / 260; uv[k * 2 + 1] = wy / 260;
  }
  const g = road.route.ground;
  const cGrass = new THREE.Color(road.route.id === 0 ? 0x6f8a3c : 0x5f7d34), cGrass2 = new THREE.Color(0x8a9a4c);
  const cRock = new THREE.Color(0x7d7468), cDirt = new THREE.Color(0x8b7254), cSnow = new THREE.Color(0xe8ecef);
  const tmp = new THREE.Color();
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    const hx = H[Math.min(nx - 1, i + 1) + j * nx] - H[Math.max(0, i - 1) + j * nx];
    const hy = H[i + Math.min(ny - 1, j + 1) * nx] - H[i + Math.max(0, j - 1) * nx];
    const slope = Math.hypot(hx, hy) / (SP * 2) - GRADE * 0.8;
    const wx = x0 + i * SP, wy = y0 + j * SP;
    tmp.copy(cGrass).lerp(cGrass2, fbm(wx * 0.004, wy * 0.004, 3));
    tmp.lerp(cRock, smooth(0.35, 0.8, slope));
    tmp.lerp(cDirt, 1 - smooth(halfW + 4, halfW + 40, dist[k]));
    const rel = H[k] + wy * GRADE;
    tmp.lerp(cSnow, smooth(420, 560, rel) * 0.9);
    col[k * 3] = tmp.r; col[k * 3 + 1] = tmp.g; col[k * 3 + 2] = tmp.b;
  }
  const idx = [];
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  tg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  tg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  tg.setIndex(idx); faceUp(tg);
  const terrain = mesh(tg, M.terrain, false, true);
  group.add(terrain);
  const groundH = (wx, wy) => {
    const fx = (wx - x0) / SP, fy = (wy - y0) / SP;
    const i = Math.max(0, Math.min(nx - 2, Math.floor(fx))), j = Math.max(0, Math.min(ny - 2, Math.floor(fy)));
    const u = Math.min(1, Math.max(0, fx - i)), v = Math.min(1, Math.max(0, fy - j));
    const a = H[j * nx + i], b = H[j * nx + i + 1], c = H[(j + 1) * nx + i], d = H[(j + 1) * nx + i + 1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };

  // ----- road ribbons
  const ribbon = (hw, lift, mat, vLen, step = 2) => {
    const p = [], t = [], ix = [];
    let k = 0;
    for (let i = 0; i < n; i += step) {
      const a = A[i], cx = Math.cos(a), sy = -Math.sin(a);
      const e = E[i] + lift;
      p.push(-(X[i] + cx * hw), e, Y[i] + sy * hw, -(X[i] - cx * hw), e, Y[i] - sy * hw);
      const v = (i * STEP) / vLen;
      t.push(0, v, 1, v);
      if (k > 0) { const b = (k - 1) * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
      k++;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2));
    geo.setIndex(ix); faceUp(geo);
    return mesh(geo, mat, false, true);
  };
  const asphalt = !!g.line;
  const shoulderMat = M.gravel.clone(); shoulderMat.map = M.gravel.map.clone(); shoulderMat.map.repeat.set(3, 1); shoulderMat.map.needsUpdate = true;
  group.add(ribbon(halfW + 16, 0.4, shoulderMat, 80));
  const roadMat = asphalt ? M.asphalt : M.dirt;
  group.add(ribbon(halfW, 1, roadMat, halfW * 3.4));
  // the riding surface: road ribbon where there is road, terrain elsewhere
  const surfH = (wx, wy) => {
    const gh = groundH(wx, wy);
    const i = Math.round((wx - x0) / SP), j = Math.round((wy - y0) / SP);
    if (i < 0 || j < 0 || i >= nx || j >= ny) return gh;
    const bi = near[j * nx + i];
    if (bi < 0) return gh;
    const pr = project(road, wx, wy, Math.max(0, bi - 10), 10);
    const al = Math.abs(pr.lat);
    if (al > halfW + 16) return gh;
    return Math.max(gh, E[pr.i] + (al < halfW ? 1 : 0.4));
  };

  // ----- static hazards
  for (const h of road.hazards) {
    const e = eAt(h.s) + 1.3;
    if (h.type === 'pothole') {
      const m = mesh(new THREE.CircleGeometry(h.r, 14), M.pothole, false, true);
      m.rotation.x = -Math.PI / 2; m.scale.set(1, 0.75, 1); m.position.set(-h.x, e + 0.2, h.y); group.add(m);
      const inner = mesh(new THREE.CircleGeometry(h.r * 0.62, 12), new THREE.MeshStandardMaterial({ color: 0x1a1816, roughness: 1 }), false, true);
      inner.rotation.x = -Math.PI / 2; inner.scale.set(1.1, 0.7, 1); inner.position.set(-h.x + 1, e + 0.35, h.y + 1); group.add(inner);
    } else if (h.type === 'bump') {
      const m = mesh(new THREE.BoxGeometry(halfW * 2 - 6, 4, 12), M.stripes, true, true);
      m.position.set(-h.x, e + 1, h.y); m.rotation.y = -h.a; group.add(m);
    } else if (h.type === 'mud') {
      const sh = new THREE.Shape();
      for (let i = 0; i <= 18; i++) { const a = (i / 18) * TAU, rr = h.r * (0.78 + 0.3 * vnoise(i * 0.7, h.seed * 30)); const px = Math.cos(a) * rr, py = Math.sin(a) * rr * 0.8; i ? sh.lineTo(px, py) : sh.moveTo(px, py); }
      const m = mesh(new THREE.ShapeGeometry(sh), M.mud, false, true);
      m.rotation.x = -Math.PI / 2; m.position.set(-h.x, e + 0.3, h.y); group.add(m);
    } else if (h.type === 'rubble') {
      for (let i = 0; i < 9; i++) {
        const u = i / 8 - 0.5;
        const px = h.x + Math.cos(h.a) * u * halfW * 0.95 + (hash(i, 7) - 0.5) * 10, py = h.y - Math.sin(h.a) * u * halfW * 0.95 + (hash(i, 9) - 0.5) * 14;
        const r = 7 + hash(i, h.id) * 9;
        const m = mesh(rockGeo(hash(i, h.id + 3)), M.rock, true, true);
        m.scale.set(r, r, r); m.rotation.y = hash(i, 2) * 6; m.position.set(-px, e + r * 0.45, py); group.add(m);
      }
    }
  }
  // ----- roadside bollards: white posts with a painted cap, every few metres along both edges
  {
    const list = [];
    for (let s = 60; s < road.total - 60; s += 110) {
      if (road.deliveries.some(d => Math.abs(s - d.s1) < 170 || Math.abs(s - d.s0 - 30) < 130)) continue;
      for (const sd of [-1, 1]) {
        const p = road.offset(s, sd * (halfW + 30));
        if (road.signs.some(sg => Math.abs(sg.x - p.x) + Math.abs(sg.y - p.y) < 40)) continue;
        list.push([p.x, p.y]);
      }
    }
    const postGeo = new THREE.CylinderGeometry(2.4, 2.9, 15, 8).translate(0, 7.5, 0);
    const capGeo = new THREE.CylinderGeometry(2.5, 2.5, 4.5, 8).translate(0, 12.6, 0);
    const posts = new THREE.InstancedMesh(postGeo, M.white, list.length);
    const caps = new THREE.InstancedMesh(capGeo, new THREE.MeshStandardMaterial({ color: asphalt ? 0xd9a21b : 0xb8352a, roughness: 0.6 }), list.length);
    posts.castShadow = caps.castShadow = true;
    const mm = new THREE.Matrix4();
    list.forEach(([x, y], i) => { mm.makeTranslation(-x, groundH(x, y) - 1, y); posts.setMatrixAt(i, mm); caps.setMatrixAt(i, mm); });
    group.add(posts, caps);
  }
  // ----- signs
  for (const sg of road.signs) group.add(makeSign(sg, eAt(sg.s) + 0.5));
  // ----- scenery
  addDecor(group, road, groundH);
  // ----- landmarks
  for (const l of road.landmarks) {
    const s = l.kind === 'shop' ? road.deliveries[l.k].s0 + 30 : road.deliveries[l.k].s1;
    const rp = road.at(s);
    const yaw = Math.atan2(-(rp.x - l.x), rp.y - l.y);
    const base = Math.min(groundH(l.x, l.y), eAt(s)) - 1;
    const obj = l.kind === 'shop' ? makeShop() : makeHouse(l);
    obj.group.position.set(-l.x, base, l.y); obj.group.rotation.y = yaw;
    group.add(obj.group);
    l.obj = obj; l.yaw = yaw;
  }
  // far mountain range: a coarse heightfield around the valley, hazed by distance, snow by altitude
  {
    const FS = 220, fx0 = minX - 9000, fx1 = maxX + 9000, fy0 = Y[0] - 5000, fy1 = Y[n - 1] + 9000;
    const fnx = Math.ceil((fx1 - fx0) / FS) + 1, fny = Math.ceil((fy1 - fy0) / FS) + 1;
    const fp = new Float32Array(fnx * fny * 3), fc = new Float32Array(fnx * fny * 3);
    const roadX = wy => { if (wy <= Y[0]) return X[0]; if (wy >= Y[n - 1]) return X[n - 1]; let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (Y[m] < wy) lo = m + 1; else hi = m; } return X[lo]; };
    const hazeC = new THREE.Color(0xc4d6e2), rockC = new THREE.Color(0x6d6f73), rock2 = new THREE.Color(0x857d70), snowC = new THREE.Color(0xf4f7fa), greenC = new THREE.Color(0x56703a);
    for (let j = 0; j < fny; j++) for (let i = 0; i < fnx; i++) {
      const wx = fx0 + i * FS, wy = fy0 + j * FS, k = j * fnx + i;
      const dc = Math.abs(wx - roadX(Math.min(Math.max(wy, Y[0]), Y[n - 1]))) + Math.max(0, Y[0] - wy) * 0.5;
      const m = smooth(1600, 6000, dc);
      const peaks = Math.pow(fbm(wx * 0.00025 + 7, wy * 0.00025, 5), 1.6) * 5200 + fbm(wx * 0.001, wy * 0.001, 3) * 400;
      const base = -Math.min(wy, Y[n - 1] + 2000) * GRADE;
      const hgt = base - 260 + m * peaks;
      fp[k * 3] = -wx; fp[k * 3 + 1] = hgt; fp[k * 3 + 2] = wy;
      const rel = hgt - base;
      tmp.copy(greenC).lerp(rockC, smooth(300, 900, rel)).lerp(rock2, fbm(wx * 0.002, wy * 0.002, 2) * 0.6);
      tmp.lerp(snowC, smooth(2300, 2900, rel + (fbm(wx * 0.003, wy * 0.003, 2) - 0.5) * 600));
      tmp.lerp(hazeC, smooth(1500, 9000, dc) * 0.55);
      fc[k * 3] = tmp.r; fc[k * 3 + 1] = tmp.g; fc[k * 3 + 2] = tmp.b;
    }
    const fi = [];
    for (let j = 0; j < fny - 1; j++) for (let i = 0; i < fnx - 1; i++) { const a = j * fnx + i, b = a + 1, c = a + fnx, d = c + 1; fi.push(a, c, b, b, c, d); }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
    fg.setAttribute('color', new THREE.BufferAttribute(fc, 3));
    fg.setIndex(fi); faceUp(fg);
    const range = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false }));
    group.add(range);
  }
  return { group, road, E, eAt, groundH, surfH, terrain };
}

// make all triangles of a ground mesh face upwards (the x mirror flips winding)
function faceUp(geo) {
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  let sum = 0; for (let i = 0; i < nrm.count; i += 7) sum += nrm.getY(i);
  if (sum < 0) {
    const ix = geo.index.array;
    for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    geo.index.needsUpdate = true; geo.computeVertexNormals();
  }
}

function signTexture(sg) {
  return canvasTex(128, 128, (g) => {
    g.translate(64, 64); g.rotate(Math.PI / 4);
    g.fillStyle = '#E4B421'; g.strokeStyle = '#151515'; g.lineWidth = 7;
    const r = 40; g.beginPath(); g.rect(-r, -r, r * 2, r * 2); g.fill(); g.stroke();
    g.rotate(-Math.PI / 4);
    g.fillStyle = '#151515'; g.strokeStyle = '#151515'; g.lineWidth = 7; g.lineCap = 'round';
    if (sg.kind === 'corner') {
      const d = sg.dir; // in the mirrored 3D world a +dir corner bends to the rider's right
      g.beginPath(); g.moveTo(-10 * d, 26); g.lineTo(-10 * d, -2); g.quadraticCurveTo(-10 * d, -18, 8 * d, -18); g.stroke();
      g.beginPath(); g.moveTo(6 * d, -30); g.lineTo(22 * d, -18); g.lineTo(6 * d, -6); g.closePath(); g.fill();
    } else if (sg.kind === 'goat') {
      g.beginPath(); g.ellipse(-4, 4, 18, 10, 0, 0, TAU); g.fill();
      g.fillRect(-18, 8, 4, 16); g.fillRect(6, 8, 4, 16); g.beginPath(); g.arc(16, -8, 7, 0, TAU); g.fill();
      g.lineWidth = 3; g.beginPath(); g.moveTo(14, -14); g.lineTo(8, -24); g.stroke();
    } else {
      for (const [x, y, r] of [[-14, 14, 10], [10, 14, 11], [-2, -6, 10]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    }
  });
}
function plateTexture(kmh) {
  return canvasTex(128, 64, (g) => {
    g.fillStyle = '#F4F2EC'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#151515'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 58);
    g.fillStyle = '#151515'; g.font = '700 38px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${kmh}`, 64, 34);
  });
}
function makeSign(sg, base) {
  const M = mats();
  const grp = new THREE.Group();
  const post = mesh(unitCyl(), M.signPost); post.scale.set(1.3, 58, 1.3); post.position.y = 29; grp.add(post);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), new THREE.MeshStandardMaterial({ map: signTexture(sg), transparent: true, alphaTest: 0.5, roughness: 0.5 }));
  face.position.y = 66; face.castShadow = true; grp.add(face);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), M.signPost); back.rotation.set(0, Math.PI, Math.PI / 4); back.position.set(0, 66, -0.3); grp.add(back);
  if (sg.kind === 'corner') {
    const kmh = Math.round(sg.vsafe * 0.15 / 5) * 5;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(24, 12), new THREE.MeshStandardMaterial({ map: plateTexture(kmh), roughness: 0.5 }));
    plate.position.y = 40; grp.add(plate);
  }
  grp.position.set(-sg.x, base, sg.y);
  grp.rotation.y = Math.PI - sg.a; // face oncoming riders
  return grp;
}

function addDecor(group, road, groundH) {
  const M = mats();
  const by = k => road.decor.filter(d => d.kind === k);
  const inst = (geo, mat, list, fn) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    im.castShadow = true; im.receiveShadow = true;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
    list.forEach((d, i) => { const r = fn(d, p, s, e); q.setFromEuler(e); m4.compose(p, q, s); im.setMatrixAt(i, m4); if (r && r.color) im.setColorAt(i, r.color); });
    group.add(im);
  };
  // pines: a jagged lathe profile reads as layered branches
  const prof = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; prof.push(new THREE.Vector2((1 - t) * (i % 2 ? 0.62 : 0.85) * 0.5 + 0.01, 0.12 + t * 0.88)); }
  prof.unshift(new THREE.Vector2(0.01, 0.12));
  const pineGeo = new THREE.LatheGeometry(prof, 14);
  const pines = by('pine');
  inst(pineGeo, M.pine, pines, (d, p, s, e) => { const h = 150 + d.seed * 140; p.set(-d.x, groundH(d.x, d.y) - 2, d.y); s.set(h * 0.42, h, h * 0.42); e.set(0, d.seed * 6, 0); });
  inst(unitCyl(), M.bark, pines, (d, p, s, e) => { const h = 150 + d.seed * 140; p.set(-d.x, groundH(d.x, d.y) + h * 0.08, d.y); s.set(3.5, h * 0.2, 3.5); e.set(0, 0, 0); });
  const trees = by('tree');
  const canopy = blobGeo(0.3, 0.55);
  inst(canopy, M.leaf, trees.filter(d => d.seed >= 0.15), (d, p, s, e) => { const r = 40 + d.size * 25; p.set(-d.x, groundH(d.x, d.y) + 70 + r * 0.4, d.y); s.set(r, r * 0.9, r); e.set(0, d.seed * 6, 0); });
  inst(canopy, M.blossom, trees.filter(d => d.seed < 0.15), (d, p, s, e) => { const r = 34 + d.size * 20; p.set(-d.x, groundH(d.x, d.y) + 60 + r * 0.4, d.y); s.set(r, r * 0.85, r); e.set(0, d.seed * 6, 0); });
  inst(unitCyl(), M.bark, trees, (d, p, s, e) => { p.set(-d.x, groundH(d.x, d.y) + 38, d.y); s.set(4.5, 80, 4.5); e.set(0, 0, 0); });
  inst(blobGeo(0.7, 0.6, 16, 12), M.bush, by('bush'), (d, p, s, e) => { const r = 14 + d.size * 10; p.set(-d.x, groundH(d.x, d.y) + r * 0.4, d.y); s.set(r * 1.3, r, r * 1.2); e.set(0, d.seed * 6, 0); });
  inst(blobGeo(0.2, 0.9, 14, 10), M.rock, by('rock'), (d, p, s, e) => { const r = 12 + d.size * 22; p.set(-d.x, groundH(d.x, d.y) + r * 0.2, d.y); s.set(r * 1.2, r, r); e.set(d.seed, d.seed * 6, 0); });
  for (const d of by('flags')) group.add(makeFlags(d, groundH));
  for (const d of by('hut')) { const h = makeHut(d.seed); h.position.set(-d.x, groundH(d.x, d.y) - 2, d.y); h.rotation.y = d.seed * 6; group.add(h); }
  for (const d of by('stupa')) { const h = makeStupa(); h.position.set(-d.x, groundH(d.x, d.y) - 2, d.y); group.add(h); }
}

function makeFlags(d, groundH) {
  const M = mats();
  const g = new THREE.Group();
  const w = 110 * d.size;
  const a = new THREE.Vector3(-d.x - w / 2, groundH(d.x - w / 2, d.y), d.y);
  const b = new THREE.Vector3(-d.x + w / 2, groundH(d.x + w / 2, d.y), d.y);
  const H = 80;
  tube(g, a, a.clone().setY(a.y + H), 1.6, M.darkWood);
  tube(g, b, b.clone().setY(b.y + H * 0.9), 1.6, M.darkWood);
  const cols = [0x2a5db0, 0xf2f2ee, 0xc0392b, 0x2e8b57, 0xe8b923];
  const pa = a.clone().setY(a.y + H), pb = b.clone().setY(b.y + H * 0.9);
  const N = 9;
  for (let i = 1; i < N; i++) {
    const t = i / N;
    const p = pa.clone().lerp(pb, t); p.y -= Math.sin(t * Math.PI) * 14;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(9, 12), new THREE.MeshStandardMaterial({ color: cols[i % 5], side: THREE.DoubleSide, roughness: 1 }));
    f.position.copy(p); f.position.y -= 6; f.rotation.y = 0.1; f.castShadow = true; f.userData.flag = i;
    g.add(f);
  }
  const ln = tube(g, pa, pb, 0.25, M.darkWood);
  return g;
}
function gableRoof(w, d, h, mat) {
  const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 6, 0); sh.lineTo(0, h); sh.lineTo(w / 2 + 6, 0); sh.lineTo(-w / 2 - 6, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: d + 12, bevelEnabled: false });
  geo.translate(0, 0, -(d + 12) / 2);
  return mesh(geo, mat, true, true);
}
function makeHut(seed) {
  const M = mats();
  const g = new THREE.Group();
  const w = 90, d = 70, h = 52;
  const walls = mesh(new THREE.BoxGeometry(w, h, d), seed < 0.5 ? M.stone : M.plaster, true, true); walls.position.y = h / 2; g.add(walls);
  const roof = gableRoof(w, d, 26, M.tin); roof.position.y = h; g.add(roof);
  const door = mesh(new THREE.BoxGeometry(18, 40, 2), M.darkWood); door.position.set(-18, 20, d / 2 + 1); g.add(door);
  const win = mesh(new THREE.BoxGeometry(18, 14, 2), M.glass); win.position.set(18, 30, d / 2 + 1); g.add(win);
  return g;
}
function makeStupa() {
  const M = mats();
  const g = new THREE.Group();
  const b = mesh(new THREE.BoxGeometry(70, 14, 70), M.white, true, true); b.position.y = 7; g.add(b);
  const b2 = mesh(new THREE.BoxGeometry(56, 10, 56), M.white, true, true); b2.position.y = 19; g.add(b2);
  const dome = mesh(new THREE.SphereGeometry(26, 20, 12, 0, TAU, 0, Math.PI / 2), M.white, true, true); dome.position.y = 24; g.add(dome);
  const hm = mesh(new THREE.BoxGeometry(18, 12, 18), M.white); hm.position.y = 54; g.add(hm);
  const sp = mesh(new THREE.ConeGeometry(8, 40, 12), M.gold); sp.position.y = 80; g.add(sp);
  return g;
}
function makeShop() {
  const M = mats();
  const g = new THREE.Group();
  const w = 110, d = 70, h = 60;
  const walls = mesh(new THREE.BoxGeometry(w, h, d), M.plaster, true, true); walls.position.y = h / 2; g.add(walls);
  const roof = gableRoof(w, d, 24, M.tin); roof.position.y = h; g.add(roof);
  const awn = mesh(new THREE.BoxGeometry(w + 6, 3, 30), new THREE.MeshStandardMaterial({ color: 0xa8362a, roughness: 0.9 })); awn.position.set(0, h - 12, d / 2 + 14); awn.rotation.x = 0.25; g.add(awn);
  const door = mesh(new THREE.BoxGeometry(26, 44, 2), M.darkWood); door.position.set(-28, 22, d / 2 + 1); g.add(door);
  const win = mesh(new THREE.BoxGeometry(40, 22, 2), M.glass); win.position.set(22, 28, d / 2 + 1); g.add(win);
  for (let i = 0; i < 3; i++) { const c = mesh(new THREE.BoxGeometry(16, 12, 14), M.wood); c.position.set(30 + i * 3, 6 + (i === 2 ? 12 : 0), d / 2 + 16 - (i === 1 ? 18 : 0)); g.add(c); }
  return { group: g };
}
function makeHouse(l) {
  const M = mats();
  const g = new THREE.Group();
  const w = 116, d = 80, h = 66;
  const wall = M.plaster.clone(); wall.color = new THREE.Color(l.wall).lerp(new THREE.Color(0xffffff), 0.35);
  const walls = mesh(new THREE.BoxGeometry(w, h, d), wall, true, true); walls.position.y = h / 2; g.add(walls);
  const roofMat = M.tin.clone(); roofMat.color = new THREE.Color(l.roof).lerp(new THREE.Color(0x888888), 0.45);
  const roof = gableRoof(w, d, 30, roofMat); roof.position.y = h; g.add(roof);
  const frame = mesh(new THREE.BoxGeometry(30, 50, 3), M.darkWood); frame.position.set(-22, 25, d / 2 + 0.5); g.add(frame);
  const hole = mesh(new THREE.BoxGeometry(24, 46, 3.2), new THREE.MeshStandardMaterial({ color: 0x1b1410, roughness: 1 })); hole.position.set(-22, 23.5, d / 2 + 0.7); g.add(hole);
  const pivot = new THREE.Group(); pivot.position.set(-34, 0, d / 2 + 2.5); g.add(pivot);
  const door = mesh(new THREE.BoxGeometry(24, 46, 2.5), new THREE.MeshStandardMaterial({ color: 0x6b3a22, roughness: 0.7 })); door.position.set(12, 23.5, 0); pivot.add(door);
  const knob = mesh(new THREE.SphereGeometry(1.4, 8, 6), M.gold); knob.position.set(21, 23, 1.6); pivot.add(knob);
  const win = mesh(new THREE.BoxGeometry(26, 20, 2), M.glass); win.position.set(26, 34, d / 2 + 1); g.add(win);
  const step = mesh(new THREE.BoxGeometry(36, 4, 12), M.stone, true, true); step.position.set(-22, 2, d / 2 + 6); g.add(step);
  return { group: g, door: pivot, doorPos: new THREE.Vector3(-22, 0, d / 2 + 6) };
}

// ---------------------------------------------------------------- characters
// A jointed figure built from capsule-like segments, posed by setting joint positions.
const SEGS = [['pelvis', 'chest', 6.2], ['shL', 'elL', 2.1], ['elL', 'haL', 1.8], ['shR', 'elR', 2.1], ['elR', 'haR', 1.8], ['hiL', 'knL', 3], ['knL', 'ftL', 2.4], ['hiR', 'knR', 3], ['knR', 'ftR', 2.4], ['shL', 'shR', 3.6], ['hiL', 'hiR', 3.6], ['chest', 'neck', 2]];
function makeFigure(look) {
  const M = mats();
  const S = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
  const mShirt = S(look.shirt), mPants = S(look.pants), mSkin = S(look.skin), mShoe = S(look.shoes || 0x2a2622);
  const g = new THREE.Group();
  const matFor = (a, b) => (b === 'neck' || a.startsWith('el') ? mSkin : a.startsWith('hi') || a.startsWith('kn') ? mPants : mShirt);
  const segs = SEGS.map(([a, b, r]) => {
    const m = mesh(unitCyl(), matFor(a, b)); g.add(m);
    const ca = mesh(unitSph(), m.material); ca.scale.setScalar(r); g.add(ca);
    const cb = mesh(unitSph(), m.material); cb.scale.setScalar(r); g.add(cb);
    return { a, b, r, m, ca, cb };
  });
  const head = new THREE.Group(); g.add(head);
  const skull = mesh(unitSph(), mSkin); skull.scale.set(5.2, 6, 5.6); head.add(skull);
  const nose = mesh(unitSph(), mSkin); nose.scale.set(1, 1.3, 1.2); nose.position.set(0, 0, 5.4); head.add(nose);
  for (const sx of [-1, 1]) { const e = mesh(unitSph(), M.eye, false); e.scale.setScalar(0.75); e.position.set(sx * 2, 1.2, 4.8); head.add(e); }
  addHeadwear(head, look);
  const hands = ['haL', 'haR'].map(() => { const h = mesh(unitSph(), mSkin); h.scale.setScalar(2.2); g.add(h); return h; });
  const feet = ['ftL', 'ftR'].map(() => { const f = mesh(new THREE.BoxGeometry(4.4, 3, 8), mShoe); g.add(f); return f; });
  const thumb = mesh(unitSph(), mSkin); thumb.scale.set(0.9, 2, 0.9); thumb.visible = false; g.add(thumb);
  const J = {};
  for (const k of ['pelvis', 'chest', 'neck', 'head', 'shL', 'shR', 'elL', 'elR', 'haL', 'haR', 'hiL', 'hiR', 'knL', 'knR', 'ftL', 'ftR']) J[k] = new THREE.Vector3();
  const fwd = new THREE.Vector3(0, 0, 1);
  return {
    group: g, J, head, thumb,
    apply(facing = fwd) {
      for (const s of segs) { segment(s.m, J[s.a], J[s.b], s.r); s.ca.position.copy(J[s.a]); s.cb.position.copy(J[s.b]); }
      head.position.copy(J.head);
      orient(head, J.head, J.neck, facing);
      hands[0].position.copy(J.haL); hands[1].position.copy(J.haR);
      feet[0].position.copy(J.ftL); feet[1].position.copy(J.ftR);
      orient(feet[0], J.knL, J.ftL, facing); orient(feet[1], J.knR, J.ftR, facing);
      thumb.position.copy(J.haR).add(new THREE.Vector3(0, 2.6, 0));
    },
  };
}
// point an object's +y from `from` to `to`, with its +z as close to `facing` as possible
const _ox = new THREE.Vector3(), _oy = new THREE.Vector3(), _oz = new THREE.Vector3(), _om = new THREE.Matrix4();
function orient(obj, to, from, facing) {
  _oy.subVectors(to, from).normalize();
  _oz.copy(facing).addScaledVector(_oy, -facing.dot(_oy));
  if (_oz.lengthSq() < 1e-4) _oz.set(0, 0, 1).addScaledVector(_oy, -_oy.z);
  _oz.normalize();
  _ox.crossVectors(_oy, _oz);
  obj.quaternion.setFromRotationMatrix(_om.makeBasis(_ox, _oy, _oz));
}
function addHeadwear(head, look) {
  const M = mats();
  const hair = new THREE.MeshStandardMaterial({ color: look.hair || 0x2a1d14, roughness: 0.9 });
  switch (look.hat) {
    case 'helmet': {
      const h = mesh(new THREE.SphereGeometry(6.4, 18, 10, 0, TAU, 0, Math.PI * 0.52), new THREE.MeshStandardMaterial({ color: 0xb8322a, roughness: 0.35 }));
      h.scale.set(1, 1.05, 1.12); h.position.y = 0.6; head.add(h);
      const vent = mesh(new THREE.BoxGeometry(1.4, 1.2, 9), new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.5 })); vent.position.set(0, 6.6, 0); head.add(vent);
      break;
    }
    case 'pot': { const p = mesh(new THREE.CylinderGeometry(6.6, 6.2, 6, 18), M.metal); p.position.y = 4.5; head.add(p); const hd = mesh(new THREE.BoxGeometry(8, 1.2, 1.6), M.darkWood); hd.position.set(-9, 6, 0); head.add(hd); break; }
    case 'melon': {
      const m = mesh(new THREE.SphereGeometry(6.6, 18, 10, 0, TAU, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x2f6a2a, roughness: 0.5 })); m.position.y = 0.4; head.add(m);
      const rind = mesh(new THREE.TorusGeometry(6.4, 0.7, 6, 20), new THREE.MeshStandardMaterial({ color: 0xc23b3b, roughness: 0.6 })); rind.rotation.x = Math.PI / 2; rind.position.y = 1; head.add(rind);
      break;
    }
    case 'cone': {
      const c = mesh(new THREE.ConeGeometry(6.6, 16, 18), new THREE.MeshStandardMaterial({ color: 0xe8661c, roughness: 0.55 })); c.position.y = 9; head.add(c);
      const band = mesh(new THREE.CylinderGeometry(4.2, 4.9, 3, 18), M.white); band.position.y = 9; head.add(band);
      break;
    }
    case 'cap': { const c = mesh(new THREE.SphereGeometry(5.8, 16, 8, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2a4f8a, roughness: 0.8 })); c.position.y = 1; head.add(c); const b = mesh(new THREE.BoxGeometry(8, 0.8, 6), c.material); b.position.set(0, 1.6, 6); head.add(b); break; }
    case 'chef': { const c = mesh(new THREE.CylinderGeometry(5.8, 5.4, 10, 16), M.white); c.position.y = 7; head.add(c); const t = mesh(unitSph(), M.white); t.scale.set(7, 4, 7); t.position.y = 12; head.add(t); break; }
    case 'bald': break;
    default: {
      const hcap = mesh(new THREE.SphereGeometry(5.7, 16, 10, 0, TAU, 0, Math.PI * 0.5), hair); hcap.scale.set(1, 1.1, 1.05); hcap.position.y = 0.8; hcap.rotation.x = -0.25; head.add(hcap);
      if (look.hat === 'bun') { const b = mesh(unitSph(), hair); b.scale.setScalar(3); b.position.set(0, 5, -4); head.add(b); }
      if (look.hat === 'long') { const b = mesh(unitSph(), hair); b.scale.set(5.6, 8, 3); b.position.set(0, -3, -3); head.add(b); }
      if (look.hat === 'pigtails') for (const sx of [-1, 1]) { const b = mesh(unitSph(), hair); b.scale.setScalar(2.6); b.position.set(sx * 6, -2, -2); head.add(b); }
    }
  }
}

// ---------------------------------------------------------------- bike
function makeBike(def) {
  const M = mats();
  const g = new THREE.Group();        // ground-level, yaw
  const body = new THREE.Group();     // leans and pitches
  g.add(body);
  // a heavy old steel roadster: fat gum-wall tyres, deep fenders, double top tube, rack with panniers, basket and lamp
  const paint = new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.5, metalness: 0.35 });
  const paint2 = new THREE.MeshStandardMaterial({ color: def.color2 || def.color, roughness: 0.5, metalness: 0.35 });
  const fenderMat = paint2.clone(); fenderMat.side = THREE.DoubleSide;
  const tan = new THREE.MeshStandardMaterial({ color: 0x9c7a52, roughness: 0.85 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x4a2e1c, roughness: 0.6 });
  const canvasMat = new THREE.MeshStandardMaterial({ color: 0x5f6446, roughness: 0.95 });
  const kraft = new THREE.MeshStandardMaterial({ color: 0xb08a5a, roughness: 0.9 });
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const rattlers = [];
  // a loosely bolted part: hangs from a pivot and jiggles in draw()
  const loose = (parent, x, y, z, k = 1) => { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); rattlers.push({ o: p, ph: Math.random() * TAU, f: 40 + Math.random() * 22, k }); return p; };
  const box = (parent, sx, sy, sz, mat, x, y, z) => { const m = mesh(new THREE.BoxGeometry(sx, sy, sz), mat); m.position.set(x, y, z); parent.add(m); return m; };
  const AX = 10, HZ = 10.6;          // axle height, steering pivot
  const steer = new THREE.Group(); steer.position.set(0, 0, HZ); body.add(steer);
  const F = (x, y, z) => v(x, y, z - HZ);

  const wheel = (parent, z) => {
    const w = new THREE.Group(); w.position.set(0, AX, z); parent.add(w);
    const wall = mesh(new THREE.TorusGeometry(8.1, 2.3, 12, 32), tan); wall.rotation.y = Math.PI / 2; w.add(wall);
    const tread = mesh(new THREE.TorusGeometry(9.0, 1.65, 10, 32), M.rubber); tread.rotation.y = Math.PI / 2; w.add(tread);
    const rim = mesh(new THREE.TorusGeometry(6.0, 0.75, 8, 32), M.chrome); rim.rotation.y = Math.PI / 2; w.add(rim);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; tube(w, v((i % 2 ? 1 : -1) * 1.6, 0, 0), v(0, Math.cos(a) * 6, Math.sin(a) * 6), 0.17, M.chrome); }
    const hub = mesh(new THREE.CylinderGeometry(1.7, 1.7, 5, 12), M.metal); hub.rotation.z = Math.PI / 2; w.add(hub);
    return w;
  };
  // fender arc from angle a0 to a1 (0 = top, + = forward)
  const fender = (parent, a0, a1) => mesh(new THREE.CylinderGeometry(11.4, 11.4, 5.6, 20, 1, true, Math.PI / 2 - a1, a1 - a0).rotateZ(Math.PI / 2), fenderMat);
  const wheels = [wheel(body, -13.5), wheel(steer, 13.5 - HZ)];

  // frame: thick tubes, double top tube
  const bb = v(0, 11, 0), seat = v(0, 24, -4.5), htTop = v(0, 28.5, 9.1), htBot = v(0, 22, 10.2);
  tube(body, bb, seat, 1.8, paint);
  tube(body, bb, htBot, 2.1, paint);
  tube(body, seat, v(0, 27, 9.3), 1.7, paint);
  tube(body, v(0, 19.5, -2.6), v(0, 23.5, 9.8), 1.4, paint);
  tube(body, htBot, htTop, 2.2, paint2);
  for (const sx of [-1, 1]) {
    tube(body, bb, v(sx * 2.7, AX, -13.5), 1.15, paint);
    tube(body, v(0, 23, -4.2), v(sx * 2.7, AX, -13.5), 1.05, paint);
  }
  // sprung leather saddle
  tube(body, seat, v(0, 25.5, -5), 1.0, M.chrome);
  box(body, 7.5, 2.8, 10.5, leather, 0, 26.6, -5.6);
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const sp = mesh(new THREE.TorusGeometry(1.1, 0.35, 5, 10), M.chrome); sp.rotation.x = Math.PI / 2; sp.position.set(sx * 2.4, 23.9 + i * 0.75, -9.4); body.add(sp); }
  // chain guard and ring cover on the drive side
  box(body, 0.7, 4.4, 15, paint2, -2.9, 10.6, -6.4);
  const cover = mesh(new THREE.CylinderGeometry(4.8, 4.8, 0.8, 18), paint2); cover.rotation.z = Math.PI / 2; cover.position.set(-2.9, 11, 0); body.add(cover);
  // cranks with pedals that stay level
  const crank = new THREE.Group(); crank.position.copy(bb); body.add(crank);
  const ring = mesh(new THREE.CylinderGeometry(3.8, 3.8, 0.6, 18), M.chrome); ring.rotation.z = Math.PI / 2; ring.position.x = -2.2; crank.add(ring);
  const pedals = [];
  for (const sd of [1, -1]) {
    box(crank, 0.9, 1.3, 5.6, M.metal, sd * 3.9, 0, sd * 2.25);
    const pg = new THREE.Group(); pg.position.set(sd * 5.1, 0, sd * 4.5); crank.add(pg);
    box(pg, 3.4, 1.1, 2.4, M.rubber, 0, 0, 0);
    pedals.push(pg);
  }
  const ks = loose(body, 2.6, 11, -3, 0.8); tube(ks, v(0, 0, 0), v(0.8, -2.6, -9.5), 0.7, M.metal);

  // rear: deep fender with a mud flap and reflector
  const rf = loose(body, 0, AX, -13.5, 0.4); rf.add(fender(rf, -2.25, 0.5));
  const flap = box(rf, 5, 5.5, 0.5, M.rubber, 0, -9.4, -9.2); flap.rotation.x = -0.25;
  const refl = mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.8, 14), new THREE.MeshStandardMaterial({ color: 0xc0261c, emissive: 0x3a0806, roughness: 0.3 }));
  refl.rotation.x = Math.PI / 2; refl.position.set(0, 3.1, -11.8); rf.add(refl);
  // heavy rear rack with canvas panniers
  const rack = loose(body, 0, 23, -6, 0.35);
  for (const sx of [-1, 1]) {
    tube(rack, v(sx * 4.2, 0, 0), v(sx * 4.2, 0, -16), 0.75, M.metal);
    tube(rack, v(sx * 4.2, 0, -16), v(sx * 2.8, AX - 23, -7.5), 0.7, M.metal);
    tube(rack, v(sx * 4.2, 0, -9), v(sx * 2.8, AX - 23, -7.5), 0.6, M.metal);
    tube(rack, v(sx * 4.2, 0, 0), v(sx * 1.2, -0.6, 1.6), 0.6, M.metal);
    box(rack, 3.6, 9, 9, canvasMat, sx * 6.4, -5.2, -9.5);
    box(rack, 3.9, 2.3, 9.3, leather, sx * 6.4, -0.9, -9.5);
    for (const z of [-7, -12]) box(rack, 0.4, 7, 1.2, leather, sx * 8.3, -4.2, z);
  }
  for (const z of [-0.5, -5.5, -10.5, -15.5]) tube(rack, v(-4.2, 0, z), v(4.2, 0, z), 0.55, M.metal);

  // front: twin fork blades, fender, swept-back bars, bell, basket with a parcel and lamp
  for (const sx of [-1, 1]) tube(steer, F(sx * 3.6, 22.5, 10.3), F(sx * 3.2, AX, 13.5), 1.25, paint2);
  box(steer, 8.6, 1.8, 3.4, paint2, 0, 22.8, 10.3 - HZ);
  const ff = loose(steer, 0, AX, 13.5 - HZ, 0.4); ff.add(fender(ff, -0.3, 1.9));
  tube(steer, F(0, 28.5, 9.1), F(0, 31, 10.6), 1.1, M.chrome);
  tube(steer, F(-5.5, 31, 11), F(5.5, 31, 11), 0.85, M.chrome);
  for (const sx of [-1, 1]) {
    tube(steer, F(sx * 5.5, 31, 11), F(sx * 8.4, 30.6, 9.8), 0.85, M.chrome);
    const grip = mesh(unitCyl(), M.rubber); segment(grip, F(sx * 8.4, 30.6, 10.6), F(sx * 8.6, 30.5, 7.0), 1.3); steer.add(grip);
  }
  const bell = loose(steer, 4, 31.9, 11 - HZ, 1.2);
  bell.add(mesh(new THREE.SphereGeometry(1.6, 12, 6, 0, TAU, 0, Math.PI / 2), M.chrome));
  const bk = loose(steer, 0, 23.5, 18.5 - HZ, 0.6);
  box(bk, 12, 0.7, 9.5, M.wood, 0, 0, 0);
  for (const sx of [-1, 1]) { box(bk, 0.7, 7.5, 9.5, M.wood, sx * 6, 3.75, 0); box(bk, 12, 7.5, 0.7, M.wood, 0, 3.75, sx * 4.75); }
  box(bk, 7, 5, 6, kraft, 0.8, 3, -0.5).rotation.y = 0.2;
  tube(bk, v(-3, 0, -4), v(-3.2, AX - 23.5 + 1, 13.5 - 18.5), 0.5, M.metal);
  tube(bk, v(3, 0, -4), v(3.2, AX - 23.5 + 1, 13.5 - 18.5), 0.5, M.metal);
  const lamp = mesh(new THREE.CylinderGeometry(2.3, 2.0, 3.4, 14), M.chrome); lamp.rotation.x = Math.PI / 2; lamp.position.set(0, 2.6, 6.6); bk.add(lamp);
  const lens = mesh(new THREE.CircleGeometry(2.1, 14), new THREE.MeshStandardMaterial({ color: 0xfff4cf, emissive: 0xffe9a8, emissiveIntensity: 0.7, roughness: 0.2 }));
  lens.position.set(0, 2.6, 8.35); bk.add(lens);

  const cargo = new THREE.Group(); cargo.position.set(0, 23.8, -13.5); body.add(cargo);
  const riderMount = new THREE.Group(); body.add(riderMount);
  return { group: g, body, steer, wheels, crank, pedals, cargo, riderMount, rattlers, def };
}

function makeCargo(type) {
  const M = mats();
  const g = new THREE.Group();
  const pieces = [];
  if (type === 'eggs') {
    const crate = mesh(new THREE.BoxGeometry(17, 7, 22), M.wood); crate.position.y = 3.5; g.add(crate);
    const eg = new THREE.SphereGeometry(1, 12, 10);
    for (let i = 0; i < 12; i++) { const e = mesh(eg, M.egg); e.scale.set(2.2, 2.9, 2.2); e.position.set(-5.4 + (i % 3) * 5.4, 8.5, -8.4 + Math.floor(i / 3) * 5.6); g.add(e); pieces.push(e); }
  } else if (type === 'chicken') {
    const basket = mesh(new THREE.CylinderGeometry(9, 7, 7, 16, 1, true), M.wood); basket.position.y = 3.5; basket.material = M.wood.clone(); basket.material.side = THREE.DoubleSide; g.add(basket);
    const ch = makeChicken(); ch.position.y = 4; g.add(ch); pieces.push(ch);
  } else if (type === 'rice') {
    const sack = mesh(new THREE.SphereGeometry(1, 18, 14), M.burlap); sack.scale.set(10, 11, 13); sack.position.y = 9; g.add(sack); pieces.push(sack);
    const tie = mesh(new THREE.CylinderGeometry(2.4, 3.2, 4, 10), M.burlap); tie.position.y = 20; g.add(tie);
  } else if (type === 'cake') {
    const board = mesh(new THREE.CylinderGeometry(11, 11, 1, 24), M.white); board.position.y = 0.5; g.add(board);
    let y = 1;
    [[9.5, 6.5, M.cakeW], [7, 6, M.cakeP], [4.8, 5.5, M.cakeW]].forEach(([r, h, m]) => { const t = mesh(new THREE.CylinderGeometry(r, r, h, 24), m); t.position.y = y + h / 2; y += h; g.add(t); pieces.push(t); });
  }
  return { group: g, pieces, type };
}
function makeChicken() {
  const M = mats();
  const g = new THREE.Group();
  const body = mesh(unitSph(), M.feather); body.scale.set(5, 5, 6.5); body.position.y = 5; g.add(body);
  const tail = mesh(unitSph(), M.feather); tail.scale.set(3, 4, 2); tail.position.set(0, 8, -5.5); tail.rotation.x = -0.6; g.add(tail);
  const head = mesh(unitSph(), M.feather); head.scale.setScalar(2.8); head.position.set(0, 11, 5); g.add(head);
  const comb = mesh(unitSph(), M.comb); comb.scale.set(0.8, 1.8, 2); comb.position.set(0, 14, 5); g.add(comb);
  const wattle = mesh(unitSph(), M.comb); wattle.scale.set(0.7, 1.3, 0.7); wattle.position.set(0, 9, 7); g.add(wattle);
  const beak = mesh(new THREE.ConeGeometry(0.9, 2.6, 6), M.beak); beak.rotation.x = Math.PI / 2; beak.position.set(0, 11, 8.2); g.add(beak);
  for (const sx of [-1, 1]) {
    const e = mesh(unitSph(), M.eye, false); e.scale.setScalar(0.5); e.position.set(sx * 2.1, 11.6, 6.4); g.add(e);
    const wing = mesh(unitSph(), M.feather); wing.scale.set(1.2, 3.6, 5); wing.position.set(sx * 4.8, 6, 0); wing.name = sx < 0 ? 'wL' : 'wR'; g.add(wing);
    tube(g, new THREE.Vector3(sx * 1.8, 1.2, 0), new THREE.Vector3(sx * 1.8, -1, 0.5), 0.45, M.beak);
  }
  return g;
}
function makeGoat() {
  const M = mats();
  const g = new THREE.Group();
  const body = mesh(unitSph(), M.goat); body.scale.set(7, 8, 15); body.position.y = 22; g.add(body);
  const patch = mesh(unitSph(), M.goatB); patch.scale.set(6.6, 6, 7); patch.position.set(0, 25, -4); g.add(patch);
  const neck = tube(g, new THREE.Vector3(0, 25, 10), new THREE.Vector3(0, 33, 15), 3.2, M.goat);
  const head = mesh(unitSph(), M.goat); head.scale.set(3.6, 4, 6); head.position.set(0, 35, 18); head.rotation.x = 0.5; g.add(head);
  for (const sx of [-1, 1]) {
    tube(g, new THREE.Vector3(sx * 1.6, 38, 15), new THREE.Vector3(sx * 3, 44, 11), 0.8, M.horn);
    const ear = mesh(unitSph(), M.goat); ear.scale.set(3, 1, 1.4); ear.position.set(sx * 4.5, 36, 15); g.add(ear);
    const e = mesh(unitSph(), M.eye, false); e.scale.setScalar(0.7); e.position.set(sx * 2.6, 36.5, 20); g.add(e);
  }
  const beard = mesh(new THREE.ConeGeometry(1.2, 4, 6), M.goat); beard.rotation.x = Math.PI; beard.position.set(0, 29, 21); g.add(beard);
  const legs = [];
  for (const [x, z] of [[-3.5, 9], [3.5, 9], [-3.5, -9], [3.5, -9]]) {
    const lg = new THREE.Group(); lg.position.set(x, 18, z); g.add(lg);
    tube(lg, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -18, 0), 1.3, M.goat);
    legs.push(lg);
  }
  g.userData.legs = legs;
  return g;
}
function makeDog() {
  const M = mats();
  const g = new THREE.Group();
  const body = mesh(unitSph(), M.dog); body.scale.set(5.5, 6, 12); body.position.y = 15; g.add(body);
  const head = new THREE.Group(); head.position.set(0, 21, 13); g.add(head);
  const sk = mesh(unitSph(), M.dog); sk.scale.set(4, 4, 4.5); head.add(sk);
  const snout = mesh(unitSph(), M.dog); snout.scale.set(2.3, 2.2, 3.5); snout.position.set(0, -1, 4.5); head.add(snout);
  const nose = mesh(unitSph(), M.eye); nose.scale.setScalar(1); nose.position.set(0, -0.4, 8); head.add(nose);
  for (const sx of [-1, 1]) { const ear = mesh(unitSph(), M.fur); ear.scale.set(1, 3.4, 2); ear.position.set(sx * 3.4, 1, -1); ear.rotation.z = sx * 0.4; head.add(ear); const e = mesh(unitSph(), M.eye, false); e.scale.setScalar(0.6); e.position.set(sx * 1.8, 1.4, 3.6); head.add(e); }
  const tail = tube(g, new THREE.Vector3(0, 18, -11), new THREE.Vector3(0, 24, -17), 1, M.dog);
  const legs = [];
  for (const [x, z] of [[-3, 7], [3, 7], [-3, -7], [3, -7]]) { const lg = new THREE.Group(); lg.position.set(x, 12, z); g.add(lg); tube(lg, new THREE.Vector3(), new THREE.Vector3(0, -12, 0), 1.3, M.dog); legs.push(lg); }
  g.userData = { legs, head, tail, body };
  return g;
}
function makeMonkey() {
  const M = mats();
  const g = new THREE.Group();
  const b = mesh(unitSph(), M.fur); b.scale.set(4.5, 6, 4); b.position.y = 6; g.add(b);
  const h = mesh(unitSph(), M.fur); h.scale.setScalar(3.6); h.position.y = 14; g.add(h);
  const f = mesh(unitSph(), new THREE.MeshStandardMaterial({ color: 0xc9a07a, roughness: 0.9 })); f.scale.set(2.6, 2.4, 1.4); f.position.set(0, 13.5, 2.6); g.add(f);
  for (const sx of [-1, 1]) { tube(g, new THREE.Vector3(sx * 3.5, 9, 0), new THREE.Vector3(sx * 7, 3, 3), 1, M.fur); }
  tube(g, new THREE.Vector3(0, 3, -3), new THREE.Vector3(0, 12, -10), 0.8, M.fur);
  return g;
}

// ---------------------------------------------------------------- per-run actors
const LOOK_RIDER = { shirt: 0x2f5f8f, pants: 0x2b2b30, skin: 0xc68f63, shoes: 0x222222, hat: 'helmet' };

export function bindRun(run) {
  if (actors) {
    scene.remove(actors.group);
    if (actors.customer) { actors.customer.house.obj.group.remove(actors.customer.fig.group); actors.customer.house.obj.door.rotation.y = 0; }
  }
  const w = setWorld(run.road);
  const g = new THREE.Group();
  const bike = makeBike(run.bikeDef);
  g.add(bike.group);
  const rider = makeFigure({ ...LOOK_RIDER, hat: run.helmet || 'helmet' });
  bike.riderMount.add(rider.group);
  const cargo = makeCargo(run.cargo.type);
  bike.cargo.add(cargo.group);
  const monkey = makeMonkey(); monkey.visible = false; bike.cargo.add(monkey);
  const looseChicken = makeChicken(); looseChicken.visible = false; g.add(looseChicken);
  const flyMonkey = makeMonkey(); flyMonkey.visible = false; g.add(flyMonkey);

  // goats and dogs for this delivery
  const animals = [];
  for (const h of run.haz) {
    if (h.type === 'goats') h.goats.forEach((gt, i) => { const m = makeGoat(); g.add(m); animals.push({ h, gt, m, kind: 'goat' }); });
    if (h.type === 'dog') { const m = makeDog(); g.add(m); animals.push({ h, m, kind: 'dog' }); }
  }
  // customer in the doorway of today's house
  let customer = null;
  const house = run.del.house;
  if (!run.demo && house.obj) {
    const c = run.cust;
    const fig = makeFigure({ shirt: new THREE.Color(c.shirt).lerp(new THREE.Color(0x777777), 0.25).getHex(), pants: 0x3a3631, skin: new THREE.Color(c.skin).getHex(), hair: new THREE.Color(c.hair).getHex(), hat: c.hairStyle });
    house.obj.group.add(fig.group);
    fig.group.position.copy(house.obj.doorPos).add(new THREE.Vector3(0, 2, -3));
    fig.group.visible = false;
    customer = { fig, house };
    house.obj.door.rotation.y = 0;
  }
  // destination marker
  let marker = null;
  if (!run.demo) {
    const e = run.road.at(run.del.s1);
    marker = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.RingGeometry(run.road.halfW * 0.42, run.road.halfW * 0.5, 40), MAT.markerRing);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 2; marker.add(ring);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(run.road.halfW * 0.45, run.road.halfW * 0.45, 260, 32, 1, true), MAT.marker);
    beam.position.y = 130; marker.add(beam);
    marker.position.set(-e.x, w.eAt(run.del.s1) + 1, e.y);
    g.add(marker);
    // start line
    const a = run.road.at(run.del.s0 + 40);
    const line = mesh(new THREE.PlaneGeometry(run.road.halfW * 2 - 14, 3.5), MAT.paint, false, true);
    line.rotation.set(-Math.PI / 2, 0, 0); line.rotation.order = 'YXZ'; line.rotation.y = -a.a;
    line.position.set(-a.x, w.eAt(run.del.s0 + 40) + 1.5, a.y); g.add(line);
  }
  // particles and decals as instanced spheres/discs
  const pMat = new THREE.MeshStandardMaterial({ roughness: 0.7 });
  const parts = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), pMat, 500); parts.castShadow = true; parts.frustumCulled = false; g.add(parts);
  const dustMat = new THREE.MeshStandardMaterial({ color: 0xcbbfa8, transparent: true, opacity: 0.22, depthWrite: false, roughness: 1 });
  const dust = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), dustMat, 200); dust.frustumCulled = false; g.add(dust);
  const decMat = new THREE.MeshStandardMaterial({ roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -3 });
  const decals = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2), decMat, 700); decals.frustumCulled = false; decals.receiveShadow = true; g.add(decals);
  for (const im of [parts, decals]) { im.setColorAt(0, new THREE.Color()); im.instanceColor.setUsage(THREE.DynamicDrawUsage); }
  // rain streaks
  const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(700 * 6), 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xaab8c8, transparent: true, opacity: 0.5 })); rain.visible = false; rain.frustumCulled = false; g.add(rain);
  const rainDrops = Array.from({ length: 700 }, () => [Math.random() * 900 - 450, Math.random() * 500, Math.random() * 900 - 450]);

  // wind streaks that rush past the camera at speed
  const windGeo = new THREE.BufferGeometry(); windGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(WIND_N * 6), 3));
  const wind = new THREE.LineSegments(windGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  wind.frustumCulled = false; g.add(wind);
  const windP = Array.from({ length: WIND_N }, () => [(Math.random() - 0.5) * 600, -200 + Math.random() * 150, 30 + Math.random() * 540]);

  scene.add(g);
  actors = { group: g, run, w, bike, rider, cargo, monkey, looseChicken, flyMonkey, animals, customer, marker, parts, dust, decals, rain, rainDrops, wind, windP, riderInScene: false, ragFacing: new THREE.Vector3(0, 0, 1), ragSnap: null };
  camState.init = false;
  return actors;
}

// ---------------------------------------------------------------- per-frame sync
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), tmpC = new THREE.Color(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3();
const PCOL = { egg: 0xf3e6cf, cake: 0xf6e3e3, rice: 0xf4f0e4, mud: 0x4a3423, feather: 0xf7f5f0, sparkle: 0xfff4c4 };
const DCOL = { skid: 0x2a2826, yolk: 0xe8a524, frost: 0xf6e6e8, rice: 0xf2eee2, flower: 0xe8b923 };
const FLOWERS = [0xf5f5f0, 0xe8b923, 0xd98aa0, 0xc0392b];

export function draw(run, t, realDt) {
  if (!actors || actors.run !== run) bindRun(run);
  const A = actors, w = A.w, b = run.bike;

  // bike + rider
  const crashed = run.phase === 'crash' && run.crash;
  const bk = A.bike;
  const ground = b.onRoad === false ? w.groundH(b.x, b.y) + 1 : w.eAt(b.s) + 1;
  if (!crashed) {
    bk.group.position.set(-b.x, ground + b.z, b.y);
    bk.group.rotation.set(0, -b.phi, 0);
    bk.body.rotation.z = b.lean * 0.9;
    // nose dips under braking, the whole bike squats on a hard landing
    bk.body.rotation.x = Math.atan(GRADE * Math.cos(b.phi)) + (b.brakeK || 0) * 0.04;
    bk.body.position.y = -b.squash * 4;
    bk.steer.rotation.y = b.bar || 0;
    const roll = (b.v * realDt * (run.timeScale || 1)) / 10.4;
    bk.wheels.forEach(wh => (wh.rotation.x += roll));
    bk.crank.rotation.x = -b.pedal;
    bk.pedals.forEach(pg => (pg.rotation.x = b.pedal));
    // loose fenders, rack, basket and bell rattle with speed and bumps
    const shake = 0.004 + 0.018 * Math.min(1, b.v / run.route.top) + b.squash * 0.35 + (run.jolt || 0) * 0.15 + (b.onRoad === false ? 0.03 : 0);
    for (const r of bk.rattlers) { r.o.rotation.x = Math.sin(t * r.f + r.ph) * shake * r.k; r.o.rotation.z = Math.sin(t * r.f * 1.31 + r.ph * 2) * shake * r.k * 0.6; }
    poseRiding(A.rider, b);
    A.rider.apply();
    if (A.riderInScene) { A.group.remove(A.rider.group); bk.riderMount.add(A.rider.group); A.rider.group.position.set(0, 0, 0); A.riderInScene = false; }
  } else {
    const wr = run.wreck;
    bk.group.position.set(-wr.x, w.surfH(wr.x, wr.y) + 1 + wr.z, wr.y);
    bk.group.rotation.set(wr.rot * 0.6, -b.phi + wr.rot * 0.2, wr.rot);
    if (!A.riderInScene) { bk.riderMount.remove(A.rider.group); A.group.add(A.rider.group); A.rider.group.position.set(0, 0, 0); A.riderInScene = true; }
    if (run.crash.sit) {
      if (!A.ragSnap) A.ragSnap = { J: Object.fromEntries(JOINTS.map(k => [k, A.rider.J[k].clone()])), f: A.ragFacing.clone() };
      poseSitting(A.rider, run, w, t, A.ragSnap);
    } else poseRagdoll(A.rider, run.crash.rd, w, A.ragFacing);
  }
  A.rider.thumb.visible = !!(crashed && run.crash.sit);
  // cargo: sway with the wobble meter
  const cg = A.cargo;
  cg.group.visible = run.cargo.left > 0 || run.cargo.type === 'eggs';
  const wob = run.wobble / 100;
  cg.group.rotation.z = Math.sin(t * 13) * wob * 0.28 + b.lean * 0.4;
  cg.group.rotation.x = (run.jolt || 0) * 1.2 + Math.sin(t * 9) * wob * 0.08;
  if (cg.type === 'eggs') cg.pieces.forEach((p, i) => (p.visible = i < run.cargo.left));
  else if (cg.type === 'cake') cg.pieces.forEach((p, i) => { p.visible = i < run.cargo.left; p.position.x = i === run.cargo.left - 1 ? -run.slide * 6 : 0; });
  else if (cg.type === 'rice') { const k = 0.55 + 0.45 * run.cargo.left / run.cargo.total; cg.pieces[0].scale.set(10 * k, 11 * k, 13 * k); cg.pieces[0].visible = run.cargo.left > 0; }
  else if (cg.type === 'chicken') { cg.pieces[0].visible = run.cargo.left > 0; flap(cg.pieces[0], t, run.wobble > 70); }
  A.monkey.visible = !!run.monkey && !crashed;
  if (A.monkey.visible) { A.monkey.position.set(0, 16, 0); A.monkey.rotation.y = Math.sin(t * 6) * 0.5; }

  // loose chicken
  const ch = run.chicken;
  A.looseChicken.visible = !!ch;
  if (ch) { A.looseChicken.position.set(-ch.x, w.groundH(ch.x, ch.y) + 2 + ch.z, ch.y); A.looseChicken.rotation.y = ch.face > 0 ? -Math.PI / 2 : Math.PI / 2; flap(A.looseChicken, t, ch.state === 'flap' || ch.z > 0); }

  // animals
  for (const an of A.animals) {
    if (an.kind === 'goat') {
      const gt = an.gt; if (gt.x == null) { an.m.visible = false; continue; }
      an.m.visible = true;
      an.m.position.set(-gt.x, w.groundH(gt.x, gt.y) + 1, gt.y);
      const p = run.road.at(an.h.s);
      an.m.rotation.y = -p.a + (gt.face > 0 ? -Math.PI / 2 : Math.PI / 2);
      if (gt.hit > 0) { an.m.rotation.z = Math.min(1.2, gt.hit * 3); }
      an.m.userData.legs.forEach((lg, i) => (lg.rotation.x = Math.sin(t * 9 + i * 1.7) * 0.4));
    } else {
      const h = an.h;
      an.m.position.set(-h.x, w.groundH(h.x, h.y) + 1, h.y);
      const ud = an.m.userData;
      if (h.state === 'sleep') { an.m.rotation.set(0, -h.a, Math.PI / 2 * 0.95); ud.legs.forEach(l => (l.rotation.x = 0)); an.m.position.y -= 1; }
      else {
        an.m.rotation.set(0, 0, 0);
        const dx = b.x - h.x, dy = b.y - h.y;
        an.m.rotation.y = Math.atan2(-dx, dy);
        const run2 = h.state === 'chase';
        ud.legs.forEach((lg, i) => (lg.rotation.x = run2 ? Math.sin(t * 18 + (i % 2) * Math.PI) * 0.8 : 0));
        ud.tail.rotation.z = Math.sin(t * 20) * 0.3;
      }
    }
  }

  // customer + door
  if (run.phase === 'done' && run.doneT == null) run.doneT = t;
  if (A.customer) {
    const cu = A.customer, door = cu.house.obj.door;
    door.rotation.y = -run.doorOpen * 1.7;
    cu.fig.group.visible = run.doorOpen > 0.2;
    if (cu.fig.group.visible) { poseCustomer(cu.fig, run.result ? run.result.stars : 2, t, run.doorOpen); cu.fig.apply(); }
    if (run.result && run.result.stars === 0 && run.doneT != null) door.rotation.y = -1.7 * Math.max(0, 1 - Math.max(0, (t - run.doneT - 1.4)) / 2.6);
  }
  if (A.marker) { A.marker.visible = run.phase === 'ride'; A.marker.children[0].scale.setScalar(1 + Math.sin(t * 4) * 0.06); }

  // particles
  let pi = 0, di = 0;
  for (const p of run.particles) {
    const gh = w.groundH(p.x, p.y);
    if (p.kind === 'dust') {
      if (di >= 200) continue;
      const k = 1.6 - p.life / p.max;
      m4.compose(tmpV.set(-p.x, gh + 3 + p.z, p.y), q4.identity(), s3.setScalar(p.r * 0.9 * k));
      A.dust.setMatrixAt(di++, m4); continue;
    }
    if (pi >= 500) continue;
    if (p.kind === 'monkey') { A.flyMonkey.visible = true; A.flyMonkey.position.set(-p.x, gh + p.z, p.y); A.flyMonkey.rotation.z = p.life * 6; continue; }
    const sc = p.kind === 'egg' ? [2.2, 2.9, 2.2] : p.kind === 'cake' ? [6, 3, 5] : p.kind === 'feather' ? [0.8, 3, 1.6] : p.kind === 'sparkle' ? [p.r * 0.5, p.r * 0.5, p.r * 0.5] : p.kind === 'mud' ? [p.r, p.r, p.r] : [0.9, 0.6, 0.9];
    q4.setFromAxisAngle(_up, p.rot || 0);
    m4.compose(tmpV.set(-p.x, gh + 2 + p.z, p.y), q4, s3.set(...sc));
    A.parts.setMatrixAt(pi, m4);
    A.parts.setColorAt(pi, tmpC.setHex(p.col ? new THREE.Color(p.col).getHex() : PCOL[p.kind] || 0xffffff));
    pi++;
  }
  if (!run.particles.some(p => p.kind === 'monkey')) A.flyMonkey.visible = false;
  A.parts.count = pi; A.parts.instanceMatrix.needsUpdate = true; if (A.parts.instanceColor) A.parts.instanceColor.needsUpdate = true;
  A.dust.count = di; A.dust.instanceMatrix.needsUpdate = true;
  let ci = 0;
  for (const d of run.decals) {
    if (ci >= 700) break;
    const r = d.kind === 'skid' ? 1.6 : d.kind === 'rice' ? 0.8 : d.r || 4;
    // skid marks are streaks along the direction of travel
    if (d.rot != null) q4.setFromAxisAngle(_up, -d.rot); else q4.identity();
    m4.compose(tmpV.set(-d.x, w.surfH(d.x, d.y) + 0.4, d.y), q4, d.rot != null ? s3.set(1.5, 1, 7) : s3.set(r, 1, r * (d.kind === 'yolk' ? 0.8 : 1)));
    A.decals.setMatrixAt(ci, m4);
    A.decals.setColorAt(ci, tmpC.setHex(d.kind === 'flower' ? FLOWERS[d.i % 4] : DCOL[d.kind] || 0xffffff));
    ci++;
  }
  A.decals.count = ci; A.decals.instanceMatrix.needsUpdate = true; if (A.decals.instanceColor) A.decals.instanceColor.needsUpdate = true;

  updateCamera(run, realDt, t);
  weather(run, realDt);
  // keep the sun's shadow box around the action
  sun.target.position.copy(camState.look);
  sun.position.copy(camState.look).add(tmpV.set(-380, 700, -260));
  sky.position.copy(camera.position);
  renderer.render(scene, camera);
}


function flap(ch, t, on) {
  const a = on ? Math.sin(t * 40) * 0.9 : 0;
  for (const c of ch.children) { if (c.name === 'wL') c.rotation.z = a; if (c.name === 'wR') c.rotation.z = -a; }
}

// rider on the bike, in bike-local coordinates (forward +z, up +y); shared with the ragdoll in game.js
const RP = {};
function poseRiding(fig, b) {
  riderPose(b, RP);
  for (const k of JOINTS) fig.J[k].fromArray(RP[k]);
}
const _fa = new THREE.Vector3(), _fs = new THREE.Vector3();
function poseRagdoll(fig, rd, w, facing) {
  const J = fig.J, P = rd.pts;
  for (let i = 0; i < P.length; i++) { const p = P[i]; V(p.x, p.y, w.surfH(p.x, p.y) + p.z, J[JOINTS[i]]); }
  // chest forward = shoulder line x spine
  _fa.subVectors(J.shL, J.shR); _fs.subVectors(J.chest, J.pelvis);
  facing.crossVectors(_fa, _fs);
  if (facing.lengthSq() < 1e-6) facing.set(0, 0, 1); else facing.normalize();
  fig.apply(facing);
}
function poseSitting(fig, run, w, t, snap) {
  const cr = run.crash, J = fig.J;
  const base = V(cr.sitX, cr.sitY, w.surfH(cr.sitX, cr.sitY));
  // face the camera
  const toCam = tmpV2.subVectors(camera.position, base).setY(0).normalize();
  const yaw = Math.atan2(toCam.x, toCam.z);
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const L = (x, y, z, out) => out.set(base.x + x * cs + z * sn, base.y + y, base.z - x * sn + z * cs);
  const wave = Math.min(1, cr.sitT * 2);
  L(0, 7, 0, J.pelvis); L(0, 21, 1, J.chest); L(0, 25, 1.5, J.neck); L(0, 30.5, 2, J.head);
  L(5, 20, 1, J.shL); L(-5, 20, 1, J.shR);
  L(8, 12, 6, J.elL); L(6, 8, 10, J.haL);
  L(-9, 20, 4, J.elR); L(-10, 22 + 8 * wave, 8, J.haR);
  L(3.4, 6, 0, J.hiL); L(-3.4, 6, 0, J.hiR);
  L(4, 12, 12, J.knL); L(-4, 12, 12, J.knR);
  L(5, 2, 20, J.ftL); L(-5, 2, 20, J.ftR);
  // get up smoothly from wherever the ragdoll came to rest
  if (snap) {
    const k = smooth(0, 0.8, cr.sitT);
    if (k < 1) {
      for (const j of JOINTS) J[j].lerpVectors(snap.J[j], J[j], k);
      toCam.lerpVectors(snap.f, toCam, k).normalize();
    }
  }
  fig.apply(toCam);
}
function poseCustomer(fig, stars, t, open) {
  const J = fig.J;
  const jump = stars === 3 ? Math.abs(Math.sin(t * 7)) * 6 : 0;
  J.pelvis.set(0, 23 + jump, 0); J.chest.set(0, 36 + jump, 0); J.neck.set(0, 40 + jump, 0.4); J.head.set(0, 45.5 + jump, 0.8);
  J.shL.set(6, 36 + jump, 0); J.shR.set(-6, 36 + jump, 0);
  J.hiL.set(3.4, 22 + jump, 0); J.hiR.set(-3.4, 22 + jump, 0);
  J.knL.set(4, 12 + jump * 0.6, 1); J.knR.set(-4, 12 + jump * 0.6, 1);
  J.ftL.set(4.5, 1.5 + jump * 0.3, 1.5); J.ftR.set(-4.5, 1.5 + jump * 0.3, 1.5);
  if (stars === 3) { J.elL.set(10, 44 + jump, 1); J.haL.set(11, 54 + jump, 2); J.elR.set(-10, 44 + jump, 1); J.haR.set(-11, 54 + jump, 2); }
  else if (stars === 2) { const wv = Math.sin(t * 8) * 3; J.elL.set(8, 28, 2); J.haL.set(7.5, 21, 2); J.elR.set(-11, 38, 2); J.haR.set(-12 + wv, 48, 3); }
  else if (stars === 1) { J.elL.set(11, 30, 3); J.haL.set(14, 34, 8); J.elR.set(-11, 30, 3); J.haR.set(-14, 34, 8); }
  else { J.elL.set(8, 29, 4); J.haL.set(-4, 31, 6); J.elR.set(-8, 29, 4); J.haR.set(4, 31.5, 6.5); }
}

const cPos = new THREE.Vector3(), cLook = new THREE.Vector3(), cF = new THREE.Vector3();
function updateCamera(run, dt, t) {
  const b = run.bike, w = actors.w;
  const pos = cPos, look = cLook;
  const crashed = run.phase === 'crash' && run.crash;
  if (run.phase === 'arrive' || run.phase === 'done') {
    const H = run.del.house.obj;
    if (H && !run.demo) {
      const door = H.group.localToWorld(H.doorPos.clone());
      const out = new THREE.Vector3(0, 0, 1).applyQuaternion(H.group.quaternion);
      const side = new THREE.Vector3(out.z, 0, -out.x);
      pos.copy(door).addScaledVector(out, 150).addScaledVector(side, -40).add(new THREE.Vector3(0, 52, 0));
      look.copy(door).add(new THREE.Vector3(0, 30, 0));
      blendCam(pos, look, dt, 2.2);
      return;
    }
  }
  if (crashed) {
    const cr = run.crash;
    const p = cr.sit ? { x: cr.sitX, y: cr.sitY } : cr.rd.pts[0];
    camState.orbit += dt * 0.35;
    const c = V(p.x, p.y, w.surfH(p.x, p.y) + 16);
    const yaw = camState.yaw + 0.4 + camState.orbit;
    pos.set(c.x + Math.sin(yaw) * 175, c.y + 62, c.z - Math.cos(yaw) * 175);
    const gy = w.groundH(-pos.x, pos.z) + 30; if (pos.y < gy) pos.y = gy;
    look.copy(c);
    blendCam(pos, look, dt, 3);
    return;
  }
  // third-person chase: follow the direction of travel, not the handlebars, so it stays steady
  const moving = Math.hypot(b.vx, b.vy) > 20;
  const want = moving ? Math.atan2(b.vx, b.vy) : b.phi;
  let dy = want - camState.yaw; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU;
  camState.yaw += dy * Math.min(1, dt * 3.2);
  const f = cF.set(-Math.sin(camState.yaw), 0, Math.cos(camState.yaw));
  const base = V(b.x, b.y, (b.onRoad === false ? w.groundH(b.x, b.y) : w.eAt(b.s)) + b.z);
  const speed = Math.min(1, b.v / run.route.top);
  const back = 300 + speed * 70, up = 225 + speed * 40, ahead = 240 + speed * 90;
  pos.copy(base).addScaledVector(f, -back); pos.y += up;
  const minY = w.groundH(-pos.x, pos.z) + 40; if (pos.y < minY) pos.y = minY;
  look.copy(base).addScaledVector(f, ahead); look.y = w.eAt(b.s + ahead) + 8 + b.z * 0.5;
  if (!camState.init) { camState.pos.copy(pos); camState.look.copy(look); camState.init = true; camState.yaw = want; camState.orbit = 0; camState.roll = 0; }
  camState.pos.lerp(pos, Math.min(1, dt * 8));
  camState.look.lerp(look, Math.min(1, dt * 8));
  camera.position.copy(camState.pos);
  // a little buzz at full tilt, a hard jolt on impacts
  const buzz = Math.max(0, speed - 0.75) * 1.6;
  if (run.shake > 0 || buzz > 0) {
    const k = run.shake * 14 + buzz;
    camera.position.x += (Math.random() - 0.5) * k; camera.position.y += (Math.random() - 0.5) * k;
  }
  camera.lookAt(camState.look);
  // bank with the rider's lean
  camState.roll += (-(b.lean || 0) * 0.16 - camState.roll) * Math.min(1, dt * 5);
  camera.rotateZ(camState.roll);
  camera.fov += ((camera.aspect < 1 ? 72 : 60) + speed * 11 - camera.fov) * Math.min(1, dt * 2);
  camera.updateProjectionMatrix();
  camState.orbit = 0;
  windStreaks(speed, dt, f);
}
const WIND_N = 70;
function windStreaks(speed, dt, f) {
  const A = actors, k = smooth(0.62, 1, speed);
  A.wind.material.opacity = k * 0.14;
  A.wind.visible = k > 0.01;
  if (!A.wind.visible) return;
  const arr = A.wind.geometry.attributes.position.array, c = camera.position;
  const rx = f.z, rz = -f.x, len = 14 + 46 * k, v = (0.9 + speed) * A.run.route.top;
  for (let i = 0; i < WIND_N; i++) {
    const p = A.windP[i];
    p[2] -= v * dt;
    if (p[2] < -30) { p[2] += 570; p[0] = (Math.random() - 0.5) * 600; p[1] = -200 + Math.random() * 150; }
    const x = c.x + rx * p[0] + f.x * p[2], y = c.y + p[1], z = c.z + rz * p[0] + f.z * p[2];
    arr[i * 6] = x; arr[i * 6 + 1] = y; arr[i * 6 + 2] = z;
    arr[i * 6 + 3] = x + f.x * len; arr[i * 6 + 4] = y; arr[i * 6 + 5] = z + f.z * len;
  }
  A.wind.geometry.attributes.position.needsUpdate = true;
}
function blendCam(pos, look, dt, k) {
  if (!camState.init) { camState.pos.copy(pos); camState.look.copy(look); camState.init = true; }
  camState.pos.lerp(pos, Math.min(1, dt * k));
  camState.look.lerp(look, Math.min(1, dt * k * 1.5));
  camera.position.copy(camState.pos); camera.lookAt(camState.look);
  camState.roll = 0;
  if (actors) actors.wind.visible = false;
}

function weather(run, dt) {
  const A = actors;
  // chaos fog closes in; rain darkens the light
  const fogNear = run.fog > 0 ? 60 : 1200, fogFar = run.fog > 0 ? 650 : (run.rain ? 2800 : 4600);
  scene.fog.near += (fogNear - scene.fog.near) * Math.min(1, dt * 1.5);
  scene.fog.far += (fogFar - scene.fog.far) * Math.min(1, dt * 1.5);
  const dim = run.rain ? 0.55 : 1;
  sun.intensity += (2.8 * dim - sun.intensity) * Math.min(1, dt * 2);
  A.rain.visible = !!run.rain;
  if (run.rain) {
    const arr = A.rain.geometry.attributes.position.array, c = camera.position;
    for (let i = 0; i < A.rainDrops.length; i++) {
      const d = A.rainDrops[i]; d[1] -= dt * 900; if (d[1] < -120) d[1] += 520;
      const x = c.x + d[0], y = c.y + d[1], z = c.z + d[2];
      arr.set([x, y, z, x + 2, y - 16, z], i * 6);
    }
    A.rain.geometry.attributes.position.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- shop previews
let pv = null;
export function preview(kind, item, w = 240, h = 180) {
  if (!pv) {
    const c = document.createElement('canvas');
    const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
    const s = new THREE.Scene();
    s.add(new THREE.HemisphereLight(0xe6f0fa, 0x6b5f50, 1.6));
    const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(-60, 100, 80); s.add(d);
    const cam = new THREE.PerspectiveCamera(32, 4 / 3, 1, 2000);
    pv = { c, r, s, cam };
  }
  pv.r.setSize(w, h, false);
  pv.cam.aspect = w / h; pv.cam.updateProjectionMatrix();
  const root = new THREE.Group(); pv.s.add(root);
  mats();
  if (kind === 'bike') {
    const bk = makeBike(item); root.add(bk.group);
    const fig = makeFigure({ ...LOOK_RIDER, hat: 'helmet' }); bk.riderMount.add(fig.group); poseRiding(fig, { pedal: 0.7 }); fig.apply();
    root.rotation.y = -Math.PI / 2 + 0.35;
    pv.cam.position.set(0, 44, 140); pv.cam.lookAt(0, 24, 0);
  } else if (kind === 'helmet') {
    const head = new THREE.Group(); root.add(head);
    const skin = new THREE.MeshStandardMaterial({ color: LOOK_RIDER.skin, roughness: 0.8 });
    const sk = mesh(unitSph(), skin); sk.scale.set(5.2, 6, 5.6); head.add(sk);
    addHeadwear(head, { hat: item || 'helmet' });
    head.rotation.y = 0.6;
    pv.cam.position.set(0, 6, 46); pv.cam.lookAt(0, 3, 0);
  } else if (kind === 'cargo') {
    root.add(makeCargo(item).group);
    root.rotation.y = 0.7;
    pv.cam.position.set(0, 34, 50); pv.cam.lookAt(0, 7, 0);
  }
  pv.r.setClearColor(0x000000, 0);
  pv.r.render(pv.s, pv.cam);
  pv.s.remove(root);
  return pv.c;
}
