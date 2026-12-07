// One mountain road per route: a seeded centreline of straights and switchback arcs,
// plus the fixed hazards, signs, scenery and the 6 pickup/drop-off pairs along it.
export const STEP = 6;          // px between centreline samples
export const A_LAT = 1000;      // max sideways grip (px/s²) on dry road
export const GRADE = 0.24;      // the road drops 24 units per 100 travelled

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function safeSpeed(radius, grip = 1) { return Math.sqrt(A_LAT * grip * radius) * 0.9; }

export function buildRoad(route) {
  const R = mulberry32(route.seed);
  const rand = (a, b) => a + (b - a) * R();
  const halfW = route.width / 2;

  // Six deliveries, easiest (shortest) first, each starting a bit further down the road.
  const avg = route.top * 0.68;
  const deliveries = [];
  for (let k = 0; k < 6; k++) {
    const t = route.target[0] + (route.target[1] - route.target[0]) * (k / 5);
    const len = Math.round(t * avg);
    const s0 = 200 + k * 650;
    deliveries.push({ s0, s1: s0 + len, len, target: Math.round(len / (route.top * 0.62)) });
  }
  const total = Math.max(...deliveries.map(d => d.s1)) + 900;

  const X = [], Y = [], A = [];
  const corners = [];
  let x = 0, y = 0, a = 0;
  const push = () => { X.push(x); Y.push(y); A.push(a); };
  push();
  const straight = L => { const n = Math.max(1, Math.round(L / STEP)); for (let i = 0; i < n; i++) { x += Math.sin(a) * STEP; y += Math.cos(a) * STEP; push(); } };
  const arc = (target, radius) => {
    const turn = target - a;
    const n = Math.max(2, Math.round(Math.abs(turn) * radius / STEP));
    const da = turn / n;
    const s0 = (X.length - 1) * STEP;
    for (let i = 0; i < n; i++) { a += da; x += Math.sin(a) * STEP; y += Math.cos(a) * STEP; push(); }
    corners.push({ s0, s1: (X.length - 1) * STEP, radius, dir: Math.sign(turn), turn: Math.abs(turn), vsafe: safeSpeed(radius, route.grip) });
  };

  let side = R() < 0.5 ? 1 : -1;
  straight(420);
  while ((X.length - 1) * STEP < total) {
    const target = side * rand(route.swing[0], route.swing[1]);
    side = -side;
    arc(target, rand(route.radius[0], route.radius[1]));
    straight(rand(route.straight[0], route.straight[1]));
  }
  const n = X.length;
  const road = {
    route, halfW, n, X: Float32Array.from(X), Y: Float32Array.from(Y), A: Float32Array.from(A),
    corners, deliveries, total: (n - 1) * STEP, hazards: [], signs: [], decor: [], landmarks: [],
  };
  road.at = s => at(road, s);
  road.offset = (s, lat) => offset(road, s, lat);

  // spatial grid of samples, for "how far is this point from any road" checks
  const CELL = 120;
  const grid = new Map();
  for (let i = 0; i < n; i += 2) {
    const k = `${Math.floor(X[i] / CELL)},${Math.floor(Y[i] / CELL)}`;
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(i);
  }
  road.roadDist = (px, py) => {
    const cx = Math.floor(px / CELL), cy = Math.floor(py / CELL);
    let best = 1e9;
    for (let gx = cx - 3; gx <= cx + 3; gx++) for (let gy = cy - 3; gy <= cy + 3; gy++) {
      const c = grid.get(`${gx},${gy}`); if (!c) continue;
      for (const i of c) { const d = Math.hypot(px - road.X[i], py - road.Y[i]); if (d < best) best = d; }
    }
    return best;
  };

  // ----- landmarks: a shop at each pickup, a house at each drop-off -----
  const houseColors = ['#F2E3C6', '#F7C8A8', '#CFE3F2', '#F4D9E4', '#E6F0C8', '#FFF0B8'];
  const roofColors = ['#2F6FD6', '#E2412E', '#3BA55C', '#8E5BC9', '#D9822B', '#2F6FD6'];
  deliveries.forEach((d, k) => {
    const shop = placeBeside(road, d.s0 + 30, 1, halfW + 62);
    road.landmarks.push({ kind: 'shop', x: shop.x, y: shop.y, k });
    const sideH = k % 2 ? 1 : -1;
    const h = placeBeside(road, d.s1, sideH, halfW + 70);
    d.house = { kind: 'house', x: h.x, y: h.y, k, wall: houseColors[k], roof: roofColors[k], face: -sideH };
    road.landmarks.push(d.house);
  });
  const nearLandmark = (px, py, r) => road.landmarks.some(l => Math.hypot(l.x - px, l.y - py) < r);

  // ----- hazards (fixed per road, so players can learn them) -----
  const weights = Object.entries(route.hazards);
  const wsum = weights.reduce((t, [, w]) => t + w, 0);
  const pickType = () => { let r = R() * wsum; for (const [t, w] of weights) { if ((r -= w) <= 0) return t; } return weights[0][0]; };
  const inCorner = s => corners.some(c => s > c.s0 - 40 && s < c.s1 + 40);
  const clearOfStops = s => deliveries.every(d => (s < d.s0 - 60 || s > d.s0 + 700) && Math.abs(s - d.s1) > 220);
  let s = 650;
  while (s < total - 400) {
    if (clearOfStops(s)) {
      let type = pickType();
      if ((type === 'bump' || type === 'rubble' || type === 'goats') && inCorner(s)) type = 'pothole';
      const p = road.at(s);
      if (type === 'pothole') {
        const c = 1 + Math.floor(R() * 3);
        for (let j = 0; j < c; j++) {
          const ss = s + j * rand(30, 70), lat = rand(-0.65, 0.65) * halfW;
          road.hazards.push({ type, s: ss, lat, r: rand(13, 19), ...road.offset(ss, lat) });
        }
      } else if (type === 'bump') {
        road.hazards.push({ type, s, lat: 0, ...p });
      } else if (type === 'mud') {
        const lat = rand(-0.35, 0.35) * halfW;
        road.hazards.push({ type, s, lat, r: rand(44, 66), ...road.offset(s, lat), seed: R() });
      } else if (type === 'rubble') {
        const sd = R() < 0.5 ? -1 : 1;
        road.hazards.push({ type, s, lat: sd * halfW * 0.5, side: sd, ...road.offset(s, sd * halfW * 0.5), seed: R() });
        road.signs.push({ kind: 'rocks', s: s - 280, ...road.offset(s - 280, halfW + 26) });
      } else if (type === 'goats') {
        road.hazards.push({ type, s, lat: 0, ...p, goats: [0, 1, 2].map(g => ({ ph: R() * 6.28, sp: rand(0.45, 0.75), off: g * 26 - 26, hit: 0, hx: 0, hy: 0 })) });
        road.signs.push({ kind: 'goat', s: s - 320, ...road.offset(s - 320, halfW + 26) });
      } else if (type === 'dog') {
        const sd = R() < 0.5 ? -1 : 1;
        road.hazards.push({ type, s, lat: sd * (halfW + 30), ...road.offset(s, sd * (halfW + 30)), state: 'sleep', t: 0, side: sd });
      }
    }
    s += rand(route.hazardGap[0], route.hazardGap[1]);
  }

  // ----- corner signs with the safe speed, only where braking is needed -----
  for (const c of corners) {
    if (c.vsafe > route.top * 0.97) continue;
    const ss = Math.max(0, c.s0 - Math.max(260, route.top));
    road.signs.push({ kind: 'corner', s: ss, dir: c.dir, vsafe: c.vsafe, ...road.offset(ss, (halfW + 24) * -c.dir) });
  }

  // ----- scenery -----
  for (let ss = 0; ss < total; ss += 34) {
    for (const sd of [-1, 1]) {
      if (R() > 0.55) continue;
      const lat = sd * (halfW + rand(34, 420));
      const p = road.offset(ss + rand(-15, 15), lat);
      const dist = road.roadDist(p.x, p.y);
      const r = R();
      const kind = r < 0.36 ? 'pine' : r < 0.58 ? 'tree' : r < 0.74 ? 'bush' : r < 0.86 ? 'rock' : r < 0.93 ? 'flags' : r < 0.97 ? 'hut' : 'stupa';
      const need = kind === 'hut' || kind === 'stupa' ? halfW + 70 : kind === 'flags' ? halfW + 40 : halfW + 24;
      if (dist < need || nearLandmark(p.x, p.y, kind === 'hut' ? 120 : 70)) continue;
      road.decor.push({ kind, x: p.x, y: p.y, size: rand(0.8, 1.25), seed: R(), flip: R() < 0.5 });
    }
  }
  for (const sg of road.signs) sg.kind2 = 'sign';
  return road;
}

// position/heading on the centreline at arc length s
function at(road, s) {
  const f = Math.max(0, Math.min(road.n - 1.001, s / STEP));
  const i = Math.floor(f), t = f - i;
  return {
    x: road.X[i] + (road.X[i + 1] - road.X[i]) * t,
    y: road.Y[i] + (road.Y[i + 1] - road.Y[i]) * t,
    a: road.A[i] + (road.A[i + 1] - road.A[i]) * t,
  };
}
function placeBeside(road, s, side, dist) { return offset(road, s, side * dist); }
// point at arc length s, shifted sideways by lat (positive = the road's right-hand normal)
function offset(road, s, lat) {
  const p = at(road, s);
  return { x: p.x + Math.cos(p.a) * lat, y: p.y - Math.sin(p.a) * lat, a: p.a };
}

// nearest centreline sample to (x,y), searching around a hint index
export function project(road, x, y, hint = 0, span = 40) {
  let best = 1e18, bi = hint;
  const lo = Math.max(0, hint - span), hi = Math.min(road.n - 1, hint + span * 2);
  for (let i = lo; i <= hi; i++) {
    const dx = x - road.X[i], dy = y - road.Y[i];
    const d = dx * dx + dy * dy;
    if (d < best) { best = d; bi = i; }
  }
  const a = road.A[bi];
  const dx = x - road.X[bi], dy = y - road.Y[bi];
  const along = dx * Math.sin(a) + dy * Math.cos(a);
  const lat = dx * Math.cos(a) - dy * Math.sin(a);
  return { i: bi, s: bi * STEP + along, lat, a };
}

// index range of samples whose y lies within [y0, y1] (y grows monotonically along the road)
export function rangeY(road, y0, y1) {
  const find = v => { let lo = 0, hi = road.n - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (road.Y[m] < v) lo = m + 1; else hi = m; } return lo; };
  return [Math.max(0, find(y0) - 2), Math.min(road.n - 1, find(y1) + 2)];
}

