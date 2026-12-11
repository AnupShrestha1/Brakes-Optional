// Terrain: one analytic height function shared by physics and the low-poly mesh.
// The trail runs downhill along -z; its centre line is x = pathX(s) with s = -z.

import * as THREE from '../vendor/three.module.min.js';
import { ROUTE } from './route.js';

export const BERM_IN = 1.2;   // the berm starts curving up this far inside the trail edge, m
const BERM_K = 0.11;          // berm steepness: rise = K·e² (about 1.3 m up at 2.2 m past the edge)

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ---------- noise ----------
function hash(i, j) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- the summit ----------
// A flat plain on the hilltop just above the start of every route on the mountain, looking down it,
// ringed by one gate per route (see hub.js). r = rideable radius; the flat top reaches a little further,
// under the rim rocks. Every route starts at x = 0, height 0, heading straight down the fall line.
export const HUB = { x: 0, z: 120, y: 30, r: 24, top: 26.5 };
export const LOG_R = 0.3;

// ---------- one route's world ----------
// Everything below depends on the route. loadRoute() builds it and swaps the exported functions and
// tables, so modules that import them always see the current route.
export let W, pathX, pathSlope, pathKappa, pathHeading, footS, trailY, trailBase, hwAt, splitAt, cliffAt, gapAt, lateral, baseH, structures, structTop, groundH, groundN, gardenLine, surfaceAt, logs, obstacles, obstaclesNear;

function build(ROUTE) {
  const W = ROUTE.trailHalf;
  const L = ROUTE.length;
  const DS = 0.25, S0 = -80, S1 = L + 180;
  const N = Math.ceil((S1 - S0) / DS) + 2;
  const TY = new Float32Array(N); // trail height (grade + drops)
  const TO = new Float32Array(N); // on-trail features (kickers, rollers)
  // ---------- path ----------
  // The centre line comes from ROUTE.turns: the heading is eased from turn to turn, then integrated.
  const PX = new Float32Array(N), PS = new Float32Array(N);
  // stretches where the trail must run straight: jump run-ins and landings, drops, logs,
  // the bridge, platform lines, checkpoints and the start
  const CALM = [[-100, 22]];
  for (const f of ROUTE.features) {
    if (f.type === 'kicker') CALM.push([f.s - f.len - 10, f.s + 22]);
    if (f.type === 'drop') CALM.push([f.s - 12, f.s + 18]);
    if (f.type === 'log') CALM.push([f.s - 12, f.s + 8]);
  }
  for (const p of ROUTE.platforms) CALM.push([p.s - 15, p.s + p.ramp + p.decks.reduce((a, [l, g]) => a + l + g, 0) + 24]); // + the ramp down off the last deck
  for (const b of ROUTE.bridges) CALM.push([b.s - 18, b.s + b.len + 10]);
  for (const c of ROUTE.checkpoints) CALM.push([c - 12, c + 12]);
  function calm(s) {
    let k = 0;
    for (const [a, b] of CALM) k = Math.max(k, Math.min(smooth((s - a + 8) / 8), smooth((b + 8 - s) / 8)));
    return k;
  }
  function headingDeg(s) {
    let h = 0;
    for (const t of ROUTE.turns) {
      if (s <= t.s) break;
      h += (t.to - h) * smooth((s - t.s) / t.len);
    }
    // each kind of trail snakes its own way (or not at all): wiggle zones blend in and out over 20 m
    let wig = 0;
    for (const z of ROUTE.wiggles) {
      const k = Math.min(smooth((s - z.s + 20) / 20), smooth((z.s + z.len + 20 - s) / 20));
      if (k > 0) wig += z.amp * k * Math.sin((2 * Math.PI * s) / z.period);
    }
    h += wig * (1 - calm(s));
    return clamp(h, -65, 65); // the trail never runs more than 65° across the slope
  }
  (function buildPath() {
    let x = 0;
    for (let i = 0; i < N; i++) {
      const s = S0 + i * DS, sl = Math.tan((headingDeg(s) * Math.PI) / 180);
      PX[i] = x; PS[i] = sl;
      x += sl * DS;
    }
  })();
  function pathX(s) { return sample(PX, s); }
  function pathSlope(s) { return sample(PS, s); }
  // signed curvature of the centre line, 1/m (+ = bending toward +x)
  function pathKappa(s) {
    const sl = pathSlope(s), d2 = (pathSlope(s + 1) - pathSlope(s - 1)) / 2;
    return d2 / Math.pow(1 + sl * sl, 1.5);
  }
  function pathHeading(s) { return Math.atan(pathSlope(s)); }
  // where a point d metres to the side of the trail at s sits along the trail: the horizontal
  // slice at s = -z meets the trail at an angle in a bend, so the true cross-section is skewed
  function footS(s, d) { const sl = pathSlope(s); return s + (d * sl) / Math.sqrt(1 + sl * sl); }
  // corner banking, smoothed over about 10 m so linked bends roll over gently instead of twisting
  const BK = new Float32Array(N), KA = new Float32Array(N); // bank, and smoothed |curvature|
  (function buildBank() {
    const raw = new Float32Array(N);
    for (let i = 0; i < N; i++) raw[i] = pathKappa(S0 + i * DS);
    const R = Math.round(5 / DS);
    for (let i = 0; i < N; i++) {
      let a = 0, n = 0;
      for (let j = Math.max(0, i - R); j <= Math.min(N - 1, i + R); j++) { a += raw[j]; n++; }
      BK[i] = 0.22 * Math.tanh((a / n) * 4 / 0.22); // soft limit: a hard clamp leaves a kink to launch off
      KA[i] = Math.abs(a / n);
    }
  })();

  function grade(s) {
    if (s < 0) return 0;
    // a proper mountain descent, steeper and gentler in waves
    const G0 = ROUTE.grade;
    let g = G0.base + G0.wave1 * Math.sin(s / 115) + G0.wave2 * Math.sin(s / 37 + 1);
    g *= smooth(s / 35);
    for (const f of ROUTE.features) {
      if (f.type !== 'climb' && f.type !== 'steep') continue; // a flatter breather, or a steeper chute
      const t = Math.min(smooth((s - f.s) / 8), smooth((f.s + f.len - s) / 8));
      g += (f.grade - g) * t;
    }
    const cps = ROUTE.checkpoints;
    for (let i = 1; i < cps.length - 1; i++) {
      const t = smooth(1 - Math.abs(s - cps[i]) / 14);
      g += (G0.checkpoint - g) * t;
    }
    // tight bends are built flatter, like a real trail: otherwise the inside line, which drops
    // the same height in a much shorter distance, turns into a steep chute that throws the bike
    g *= 1 - 0.55 * smooth(sample(KA, s) / 0.06);
    if (s > L - 10) g += (0.02 - g) * smooth((s - L + 10) / 30);
    return g;
  }

  function trailOffset(s) {
    let o = 0;
    for (const f of ROUTE.features) {
      if (f.type === 'kicker') {
        if (s >= f.s - f.len && s <= f.s) { const t = (s - (f.s - f.len)) / f.len; o += f.h * t * t; }
        else if (s > f.s && s < f.s + 0.5) o += f.h * (1 - (s - f.s) / 0.5);
      } else if (f.type === 'rollers') {
        if (s >= f.s && s <= f.s + f.len) { const k = Math.sin(Math.PI * f.n * (s - f.s) / f.len); o += f.h * k * k; }
      }
    }
    return o;
  }

  (function buildProfile() {
    // average the grade over about 16 m so flatter bends ease back into the steep bits
    // (a sudden steepening is a crest that throws the bike at speed)
    const raw = new Float32Array(N), GR = new Float32Array(N), R = Math.round(8 / DS);
    for (let i = 0; i < N; i++) raw[i] = grade(S0 + i * DS);
    for (let i = 0; i < N; i++) {
      let a = 0, n = 0;
      for (let j = Math.max(0, i - R); j <= Math.min(N - 1, i + R); j++) { a += raw[j]; n++; }
      GR[i] = a / n;
    }
    let y = 0;
    for (let i = 0; i < N; i++) {
      const s = S0 + i * DS;
      TY[i] = y;
      TO[i] = trailOffset(s);
      // grade is per metre ridden, so the trail stays just as steep while it runs across the slope
      y -= GR[i] * DS * Math.sqrt(1 + PS[i] * PS[i]);
      for (const f of ROUTE.features) if (f.type === 'drop' && s >= f.s && s < f.s + 0.5) y -= f.h * DS / 0.5;
    }
  })();

  function sample(tab, s) {
    let f = (s - S0) / DS;
    if (f < 0) f = 0; else if (f > N - 2) f = N - 2;
    const i = f | 0, t = f - i;
    return tab[i] + (tab[i + 1] - tab[i]) * t;
  }
  function trailY(s) { return sample(TY, s) + sample(TO, s); }
  function trailBase(s) { return sample(TY, s); }

  // ---------- sections: trail width, splits, ridges and cliffs ----------
  const HW = new Float32Array(N);   // half-width of the trail
  const SPL = new Float32Array(N);  // 0..1 how much of a split section this is
  const SPN = new Float32Array(N);  // 0..1 height of the spine between the two lines
  const CLL = new Float32Array(N), CLR = new Float32Array(N); // 0..1 cliff on the left / right
  const DEP = new Float32Array(N);  // cliff depth
  const GAP = new Float32Array(N);  // 0..1 the whole cross-section falls away (under a bridge)
  const BLEND = 15;
  (function buildSections() {
    for (let i = 0; i < N; i++) {
      const s = S0 + i * DS;
      let hw = W, spl = 0, spn = 0, cl = 0, cr = 0, dep = 0, gap = 0;
      for (const c of ROUTE.sections) {
        const t = Math.min(smooth((s - c.s + BLEND) / BLEND), smooth((c.s + c.len + BLEND - s) / BLEND));
        if (t <= 0) continue;
        hw += (c.hw - W) * t;
        if (c.type === 'split') {
          spl = Math.max(spl, t);
          // the spine is gone 15 m before the split ends, so riders can merge back without jumping it
          spn = Math.max(spn, Math.min(t, smooth((c.s + c.len - 15 - s) / 25)));
        }
        if (c.type === 'ridge') {
          if (c.sides !== 'right') cl = Math.max(cl, t);
          if (c.sides !== 'left') cr = Math.max(cr, t);
          dep = Math.max(dep, c.depth);
        }
      }
      for (const b of ROUTE.bridges) gap = Math.max(gap, Math.min(smooth((s - b.s + 0.6) / 1.2), smooth((b.s + b.len + 0.6 - s) / 1.2)));
      // the trail (and its cliff-edge lip) funnels down to the bridge width on the way in and out
      for (const b of ROUTE.bridges) {
        const k = Math.min(smooth((s - b.s + 14) / 12), smooth((b.s + b.len + 14 - s) / 12));
        if (k > 0) hw += (Math.min(hw, b.width / 2 + 0.3) - hw) * k;
      }
      HW[i] = hw; SPL[i] = spl; SPN[i] = spn; CLL[i] = cl; CLR[i] = cr; DEP[i] = dep || 26; GAP[i] = gap;
    }
  })();
  const hwAt = (s) => sample(HW, s);
  const splitAt = (s) => sample(SPL, s);
  const cliffAt = (s, side) => sample(side > 0 ? CLR : CLL, s);
  const gapAt = (s) => sample(GAP, s);
  const SPINE_H = 0.9; // the low mound between the two lines of a split

  // ---------- height field ----------
  function lateral(x, z) {
    const s = -z, sl = pathSlope(s);
    return (x - pathX(s)) / Math.sqrt(1 + sl * sl);
  }

  // the canyon walls are this share of their full height at the very top, and reach it by HEAD_S1
  const HEAD_LOW = 0.05, HEAD_S0 = -40, HEAD_S1 = 150;

  // the ground itself, without platforms and bridges (the terrain mesh is built from this)
  function baseH(x, z) {
    const s = -z;
    const sl = pathSlope(s);
    const d = (x - pathX(s)) / Math.sqrt(1 + sl * sl);
    const ad = Math.abs(d);
    const hw = sample(HW, s), spl = sample(SPL, s), cliff = sample(d > 0 ? CLR : CLL, s), gap = sample(GAP, s);
    const sf = footS(s, clamp(d, -hw - 8, hw + 8)); // flat cross-sections through bends
    let y = sample(TY, sf);
    const m = ad < hw + 0.6 ? 1 : ad < hw + 3 ? 1 - smooth((ad - hw - 0.6) / 2.4) : 0;
    if (m > 0) {
      y += sample(TO, sf) * m;
      // corners are banked: the outside rises like a real berm, more for tighter turns
      // the bank tilts the whole width and eases off smoothly at the edges (no kink to launch off)
      const bank = sample(BK, sf), dc = hw * Math.tanh(d / hw);
      y += (-dc * bank - 0.004 * dc * dc) * m;
    }
    const spn = sample(SPN, s);
    if (spn > 0) y += SPINE_H * spn * smooth(1 - ad / 2.2);
    // berms: the trail edge curves up into the mountainside, so a slight understeer
    // rides up the bank and gets turned back onto the trail (see bike.js)
    let side = 0;
    if (ad > hw - BERM_IN) { const e = ad - (hw - BERM_IN); side += BERM_K * e * e; }
    if (ad > hw) {
      const e = ad - hw;
      let far = 0.014 * e * e;
      // the berm itself stays smooth; lumpy mountainside starts above it
      const rough = Math.max(0, Math.min(1, (e - 4.5) / 6));
      far += (vnoise(x * 0.09, z * 0.09) - 0.5) * 3.0 * rough;
      far += (vnoise(x * 0.31 + 7, z * 0.31) - 0.5) * 0.6 * rough;
      if (ad > 42) { const k = ad - 42; far += k * k * 0.09; }
      // at the top of the mountain the trail starts on an open hilltop: the canyon walls grow as it descends
      const open = HEAD_LOW + (1 - HEAD_LOW) * smooth((s - HEAD_S0) / (HEAD_S1 - HEAD_S0));
      side += far * (1 - (1 - open) * smooth((e - 3) / 6));
    }
    // ridges and cliff edges: no berm on that side, the ground drops away instead
    if (cliff > 0) {
      const e = ad - hw;
      let cy = 0;
      if (e > 0) {
        cy = -sample(DEP, s) * smooth((e - 0.2) / 4.5);
        const rough = Math.max(0, Math.min(1, (e - 6) / 6));
        cy += (vnoise(x * 0.07 + 3, z * 0.07) - 0.5) * 6 * rough;
        if (e > 32) cy += (e - 32) * (e - 32) * 0.08;
      }
      side = side * (1 - cliff) + cy * cliff;
    }
    y += side;
    if (gap > 0) y -= sample(DEP, s) * gap;
    return y;
  }

  // ---------- structures: platform decks, ramps and bridges ----------
  // each: s0..s1 along the trail, d0..d1 across it, rel(s) = top height above the trail base
  const structures = [];
  const LIP = 0.3, LIP_LEN = 2.5; // the kick at the end of each deck
  const RAMP_DOWN = 14; // length of the ramp off the last deck, m
  for (const p of ROUTE.platforms) {
    const d0 = p.d - p.width / 2, d1 = p.d + p.width / 2;
    structures.push({ kind: 'ramp', s0: p.s, s1: p.s + p.ramp, d0, d1, rel: (s) => p.h * smooth((s - p.s) / p.ramp), line: p });
    let s = p.s + p.ramp;
    p.decks.forEach(([len, gapLen], k) => {
      const top = p.h - k * p.step, s0 = s, s1 = s + len, last = k === p.decks.length - 1;
      structures.push({
        kind: 'deck', s0, s1, d0, d1, line: p, top,
        // a small kick at the end of every deck but the last pops you over the next gap
        rel: (q) => top + (!last && q > s1 - LIP_LEN ? LIP * ((q - (s1 - LIP_LEN)) / LIP_LEN) ** 2 : 0),
      });
      // the gap to the next deck is a smooth step down, not a pit: pop off the kick and land on it at speed,
      // or just roll down it slowly (no deck face to run into). It carries on from the kick's slope.
      if (!last && gapLen > 0) {
        const a = top + LIP, b = top - p.step, g0 = s1, sa = (2 * LIP / LIP_LEN) * gapLen;
        const herm = (u) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * sa + (3 * u2 - 2 * u3) * b; };
        structures.push({ kind: 'step', s0: g0, s1: g0 + gapLen, d0, d1, line: p, rel: (q) => herm(clamp((q - g0) / gapLen, 0, 1)) });
      }
      // the last deck rolls down a ramp back to the trail instead of ending in a drop
      if (last) {
        structures.push({ kind: 'rampDown', s0: s1, s1: s1 + RAMP_DOWN, d0, d1, line: p, rel: (q) => top * (1 - smooth((q - s1) / RAMP_DOWN)) });
      }
      s = s1 + gapLen;
    });
  }
  for (const b of ROUTE.bridges) structures.push({ kind: 'bridge', s0: b.s - 1.5, s1: b.s + b.len + 1.5, d0: -b.width / 2, d1: b.width / 2, rel: () => 0 });

  function structTop(x, z) {
    const s = -z;
    let best = -Infinity;
    for (const st of structures) {
      if (s < st.s0 || s > st.s1) continue;
      const d = lateral(x, z);
      if (d < st.d0 || d > st.d1) continue;
      best = Math.max(best, structY(st, s, d, x, z));
    }
    return best;
  }
  // a structure's top at (s, d). A ramp starts flush with the ground it sits on (no step at its foot)
  // and blends up to its deck height.
  function structY(st, s, d, x, z) {
    const top = sample(TY, footS(s, d)) + st.rel(s);
    if (st.kind !== 'ramp' && st.kind !== 'rampDown') return top;
    // ramps meet the ground flush: at their foot (s0 going up, s1 coming down) they sit on the terrain
    const g = baseH(x, z), t = smooth((s - st.s0) / (st.s1 - st.s0));
    return top + (g - sample(TY, footS(s, d))) * (st.kind === 'ramp' ? 1 - t : t);
  }


  // the ground the bike rides on: terrain, or a deck / ramp / bridge where there is one
  function groundH(x, z) {
    const hx = x - HUB.x, hz = z - HUB.z;
    if (hx * hx + hz * hz < HUB.top * HUB.top) return HUB.y;
    const y = baseH(x, z);
    const t = structTop(x, z);
    return t > y ? t : y;
  }

  function groundN(x, z, out, e = 0.08) {
    const hx = groundH(x + e, z) - groundH(x - e, z);
    const hz = groundH(x, z + e) - groundH(x, z - e);
    return out.set(-hx, 2 * e, -hz).normalize();
  }

  // ---------- trail surfaces ----------
  const SURF = ROUTE.features.filter((f) => f.type === 'sand' || f.type === 'garden');
  // the clean line through a rock garden, as a lateral offset from the trail centre
  function gardenLine(f, s) { return (f.line || 0) + 1.7 * Math.sin(((s - f.s) / f.len) * Math.PI * 1.6 + f.s * 0.37); }
  const GARDEN_CLEAR = 0.75; // half-width of the clean line
  const inPatch = (f, s, d) => s >= f.s && s <= f.s + f.len && Math.abs(d) <= hwAt(s) + 0.3
    && (f.d0 === undefined || (d >= f.d0 && d <= f.d1));
  // grip: 1 = normal, lower = loose. rough: 1 = rattling over a rock garden.
  function surfaceAt(x, z, out) {
    out.grip = 1; out.rough = 0;
    const s = -z;
    for (const f of SURF) {
      if (s < f.s || s > f.s + f.len) continue;
      const d = lateral(x, z);
      if (!inPatch(f, s, d)) continue;
      if (f.type === 'sand') out.grip = 0.3; // still slides wide even with grippy tyres
      else if (Math.abs(d - gardenLine(f, s)) > GARDEN_CLEAR) out.rough = 1;
    }
    return out;
  }
  function surfaceKind(s, d) {
    for (const f of SURF) {
      if (!inPatch(f, s, d)) continue;
      if (f.type === 'sand') return 'sand';
      return Math.abs(d - gardenLine(f, s)) > GARDEN_CLEAR ? 'garden' : null;
    }
    return null;
  }

  // logs across the trail: lateral span [d0, d1], radius r
  const logs = ROUTE.features.filter((f) => f.type === 'log').map((f) => ({
    s: f.s,
    // a part-width log blocks about 60% of the trail where it lies
    d0: f.full ? -hwAt(f.s) - 1 : f.side > 0 ? -0.2 * hwAt(f.s) : -hwAt(f.s) - 1,
    d1: f.full ? hwAt(f.s) + 1 : f.side > 0 ? hwAt(f.s) + 1 : 0.2 * hwAt(f.s),
  }));

  // ---------- obstacles ----------
  const obstacles = []; // { x, z, s, r, top }, sorted by s
  function obstaclesNear(s, range, out) {
    out.length = 0;
    let lo = 0, hi = obstacles.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (obstacles[mid].s < s - range) lo = mid + 1; else hi = mid; }
    for (let i = lo; i < obstacles.length && obstacles[i].s <= s + range; i++) out.push(obstacles[i]);
    return out;
  }

  // ---------- palette ----------
  const C = (h) => new THREE.Color(h);
  const PAL = {
    sand: [C('#EBAA70'), C('#E8A56B'), C('#EEB079')],
    loose: [C('#F6D79E'), C('#F3CF90'), C('#F8DDA8')],
    gravel: [C('#C98A5E'), C('#BF8056'), C('#CF9468')],
    sandEdge: [C('#D9955E'), C('#D38E58')],
    ramp: [C('#F2BC85'), C('#F0B67E')],
    lip: C('#B8743F'),
    rock: [C('#D58552'), C('#CB7A47'), C('#DA8C57'), C('#C47342'), C('#CF7F4B'), C('#C97644')],
    cliff: [C('#A9562C'), C('#8E4524'), C('#9C4D28'), C('#B4663A'), C('#9E4F27')],
    green: [C('#7E9B52'), C('#6F8F45'), C('#86A85A')],
  };

  function faceColor(cx, cy, cz, ny, out) {
    const s = -cz;
    const ad = Math.abs(lateral(cx, cz)), hw = hwAt(s);
    const r = hash(Math.floor(cx * 3.1), Math.floor(cz * 2.7));
    const pick = (arr) => arr[Math.floor(r * arr.length) % arr.length];
    if (sample(SPN, s) > 0.4 && ad < 1.8) return out.copy(pick(PAL.green)); // the spine between the two lines
    if (ad < hw - 0.15) {
      const off = sample(TO, s);
      if (ny < 0.8 && off > 0.05) return out.copy(PAL.lip);
      const k = surfaceKind(s, lateral(cx, cz));
      if (k === 'sand') return out.copy(pick(PAL.loose));
      if (k === 'garden') return out.copy(pick(PAL.gravel));
      return out.copy(off > 0.05 ? pick(PAL.ramp) : pick(PAL.sand));
    }
    if (ad < hw + 0.7 && ny > 0.62) return out.copy(pick(PAL.sandEdge));
    if (ny < 0.62) return out.copy(pick(PAL.cliff));
    const g = vnoise(cx * 0.05 + 3, cz * 0.05);
    if (g > 0.6 && ny > 0.8 && ad < 40) return out.copy(pick(PAL.green));
    return out.copy(pick(PAL.rock));
  }

  // ---------- mesh ----------
  function buildTerrainMesh(scene) {
    // columns follow the trail width: `u` columns spread across the flat part of the trail,
    // `e` columns sit at fixed distances past it (dense over the berm or cliff lip, wider further out)
    const half = [];
    const INNER = 11;
    for (let k = 0; k < INNER; k++) half.push({ u: k / INNER });
    for (const e of [0, 0.6, 1.2, 1.9, 2.7, 3.7, 4.9, 6.4, 8.5, 11, 14, 17.5, 21, 25, 29, 33.5, 38, 43, 48.5, 55, 62]) half.push({ e });
    const cols = [];
    for (let i = half.length - 1; i > 0; i--) cols.push({ sign: -1, ...half[i] });
    for (const h of half) cols.push({ sign: 1, ...h });
    const colD = (c, s) => { const iw = hwAt(s) - BERM_IN; return c.sign * (c.u !== undefined ? c.u * iw : iw + c.e); };

    const rowSet = [];
    // about one row every 1.8 m ridden (closer in s where the trail runs across the slope)
    for (let s = -60; s <= L + 140; s += 1.8 / Math.sqrt(1 + pathSlope(s) ** 2)) rowSet.push(s);
    for (const f of ROUTE.features) {
      if (f.type === 'kicker') rowSet.push(f.s - f.len, f.s - f.len * 0.5, f.s - f.len * 0.2, f.s, f.s + 0.5);
      if (f.type === 'drop') rowSet.push(f.s, f.s + 0.5);
      if (f.type === 'rollers') for (let k = 0; k <= f.n * 4; k++) rowSet.push(f.s + (f.len * k) / (f.n * 4));
      if (f.type === 'sand' || f.type === 'garden') for (let s = f.s; s <= f.s + f.len; s += 1.25) rowSet.push(s);
    }
    // crisp edges where a bridge gap opens
    for (const b of ROUTE.bridges) for (const s of [b.s - 0.6, b.s, b.s + 0.6, b.s + b.len - 0.6, b.s + b.len, b.s + b.len + 0.6]) rowSet.push(s);
    rowSet.sort((a, b) => a - b);
    const rows = [];
    for (const s of rowSet) if (!rows.length || s - rows[rows.length - 1] > 0.3) rows.push(s);

    const R = rows.length, Cn = cols.length;
    const P = new Float32Array(R * Cn * 3);
    const jit = rng(7);
    for (let i = 0; i < R; i++) {
      const s = rows[i], px = pathX(s), sl = pathSlope(s), k = Math.sqrt(1 + sl * sl);
      for (let j = 0; j < Cn; j++) {
        const d = colD(cols[j], s);
        const far = cols[j].e !== undefined && cols[j].e > 6;
        const dj = far ? (jit() - 0.5) * 1.2 : 0;
        const x = px + (d + dj) * k, z = -s;
        const o = (i * Cn + j) * 3;
        P[o] = x; P[o + 1] = baseH(x, z); P[o + 2] = z;
      }
    }

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const CHUNK = 40;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    const col = new THREE.Color();
    for (let r0 = 0; r0 < R - 1; r0 += CHUNK) {
      const r1 = Math.min(R - 1, r0 + CHUNK);
      const pos = [], nor = [], clr = [];
      const tri = (ia, ib, ic) => {
        a.fromArray(P, ia * 3); b.fromArray(P, ib * 3); c.fromArray(P, ic * 3);
        e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(e1, e2).normalize();
        if (n.y < 0) n.negate();
        faceColor((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3, n.y, col);
        for (const v of [a, b, c]) { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); clr.push(col.r, col.g, col.b); }
      };
      for (let i = r0; i < r1; i++) {
        for (let j = 0; j < Cn - 1; j++) {
          const p00 = i * Cn + j, p01 = i * Cn + j + 1, p10 = (i + 1) * Cn + j, p11 = (i + 1) * Cn + j + 1;
          // rows go toward -z; keep counter-clockwise winding seen from above
          if ((i + j) & 1) { tri(p00, p01, p10); tri(p01, p11, p10); }
          else { tri(p00, p11, p10); tri(p00, p01, p11); }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat);
      m.receiveShadow = true;
      scene.add(m);
    }
  }

  // ---------- props ----------
  function buildProps(scene) {
    const rand = rng(1234);
    const rockGeo = new THREE.IcosahedronGeometry(1, 0);
    const rockMat = new THREE.MeshLambertMaterial({ flatShading: true });
    const rockCols = ['#C06733', '#A9562C', '#D27540', '#9A4B24', '#B4663A', '#8C4421'].map(C);
    const rocks = [];
    const keepClear = (s) => ROUTE.features.some((f) => s > (f.type === 'kicker' ? f.s - f.len - 4 : f.s - 4)
        && s < (f.type === 'sand' || f.type === 'garden' ? f.s + f.len + 4 : f.s + 22))
      || ROUTE.checkpoints.some((c) => Math.abs(s - c) < 10);

    for (let i = 0; i < 520; i++) {
      const s = -40 + rand() * (L + 160);
      const side = rand() < 0.5 ? -1 : 1;
      // no rocks on the trail edge or the berm: the berm is there to catch you, not crash you
      const edge = rand() < 0.22;
      if (edge) continue;
      const d = side * (hwAt(s) + 6 + Math.pow(rand(), 1.4) * 38);
      const r = edge ? 0.45 + rand() * 0.45 : 0.6 + rand() * (rand() < 0.15 ? 2.6 : 1.2);
      const sl = pathSlope(s), x = pathX(s) + d * Math.sqrt(1 + sl * sl), z = -s;
      const y = groundH(x, z);
      rocks.push({ x, y, z, s, r, sx: 0.8 + rand() * 0.5, sy: 0.55 + rand() * 0.45, sz: 0.8 + rand() * 0.5, rot: rand() * 6.28, c: rockCols[(rand() * rockCols.length) | 0] });
    }
    const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rocks.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
    rocks.forEach((k, i) => {
      e.set(rand() * 0.4, k.rot, rand() * 0.4); q.setFromEuler(e);
      sc.set(k.r * k.sx, k.r * k.sy, k.r * k.sz);
      p.set(k.x, k.y + k.r * k.sy * 0.35, k.z);
      m4.compose(p, q, sc); rockMesh.setMatrixAt(i, m4); rockMesh.setColorAt(i, k.c);
      obstacles.push({ x: k.x, z: k.z, s: k.s, r: k.r * Math.max(k.sx, k.sz) * 0.85, top: k.y + k.r * k.sy * 1.2 });
    });
    rockMesh.castShadow = true; rockMesh.receiveShadow = true;
    scene.add(rockMesh);

    // faceted trees: trunk + two crowns
    const trees = [];
    for (let i = 0; i < 260; i++) {
      const s = -40 + rand() * (L + 160);
      const side = rand() < 0.5 ? -1 : 1;
      const d = side * (hwAt(s) + 6 + Math.pow(rand(), 1.2) * 34);
      const sl = pathSlope(s), x = pathX(s) + d * Math.sqrt(1 + sl * sl), z = -s;
      const n = new THREE.Vector3(); groundN(x, z, n);
      if (n.y < 0.75) continue;
      trees.push({ x, z, s, y: groundH(x, z), h: 2.2 + rand() * 2.2, rot: rand() * 6.28 });
    }
    const trunkGeo = new THREE.CylinderGeometry(0.12, 0.18, 1, 5);
    const crownGeo = new THREE.IcosahedronGeometry(1, 0);
    const trunk = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: '#6B5A4C', flatShading: true }), trees.length);
    const crown = new THREE.InstancedMesh(crownGeo, new THREE.MeshLambertMaterial({ flatShading: true }), trees.length * 2);
    const greens = ['#6FA33F', '#8BBF4E', '#557F2E', '#4E7A2A'].map(C);
    trees.forEach((t, i) => {
      q.setFromEuler(e.set(0, t.rot, 0));
      m4.compose(p.set(t.x, t.y + t.h * 0.3, t.z), q, sc.set(1, t.h * 0.6, 1)); trunk.setMatrixAt(i, m4);
      m4.compose(p.set(t.x, t.y + t.h * 0.62, t.z), q, sc.set(t.h * 0.38, t.h * 0.34, t.h * 0.38)); crown.setMatrixAt(i * 2, m4);
      m4.compose(p.set(t.x + 0.15, t.y + t.h * 0.92, t.z), q, sc.set(t.h * 0.26, t.h * 0.26, t.h * 0.26)); crown.setMatrixAt(i * 2 + 1, m4);
      crown.setColorAt(i * 2, greens[i % 4]); crown.setColorAt(i * 2 + 1, greens[(i + 1) % 4]);
      obstacles.push({ x: t.x, z: t.z, s: t.s, r: 0.35, top: t.y + t.h });
    });
    for (const m of [trunk, crown]) { m.castShadow = true; scene.add(m); }
  }

  // point on the ground at trail distance s, lateral offset d
  function trailPoint(s, d, out) {
    const sl = pathSlope(s), x = pathX(s) + d * Math.sqrt(1 + sl * sl), z = -s;
    return out.set(x, groundH(x, z), z);
  }

  // boulders, logs and rock gardens on the trail itself
  function buildTrailObstacles(scene) {
    const rand = rng(99);
    const p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), sc = new THREE.Vector3();
    const q = new THREE.Quaternion(), e = new THREE.Euler(), m4 = new THREE.Matrix4();
    const rockMat = new THREE.MeshLambertMaterial({ flatShading: true });

    // boulders
    const bouldersF = ROUTE.features.filter((f) => f.type === 'boulder');
    const bGeo = new THREE.IcosahedronGeometry(1, 0);
    const bMesh = new THREE.InstancedMesh(bGeo, rockMat, bouldersF.length);
    bouldersF.forEach((f, i) => {
      trailPoint(f.s, f.d, p);
      q.setFromEuler(e.set(rand() * 0.3, rand() * 6.28, rand() * 0.3));
      m4.compose(a.set(p.x, p.y + f.r * 0.45, p.z), q, sc.set(f.r * 1.05, f.r * 0.9, f.r));
      bMesh.setMatrixAt(i, m4); bMesh.setColorAt(i, C(['#B4663A', '#A9562C', '#C06733'][i % 3]));
      obstacles.push({ x: p.x, z: p.z, s: f.s, r: f.r * 0.95, top: p.y + f.r * 1.3 });
    });
    bMesh.castShadow = true; bMesh.receiveShadow = true; scene.add(bMesh);

    // logs
    const logMat = new THREE.MeshLambertMaterial({ color: '#7A4A2B', flatShading: true });
    const endMat = new THREE.MeshLambertMaterial({ color: '#D9A46C', flatShading: true });
    for (const L of logs) {
      trailPoint(L.s, L.d0, a); trailPoint(L.s, L.d1, b);
      const len = a.distanceTo(b);
      const g = new THREE.CylinderGeometry(LOG_R, LOG_R * 1.08, len, 7, 1);
      const mesh = new THREE.Mesh(g, [logMat, endMat, endMat]);
      mesh.position.copy(a).add(b).multiplyScalar(0.5); mesh.position.y += LOG_R * 0.85;
      mesh.quaternion.setFromUnitVectors(p.set(0, 1, 0), sc.subVectors(b, a).normalize());
      mesh.rotateY(rand() * 6.28);
      mesh.castShadow = true; mesh.receiveShadow = true;
      scene.add(mesh);
    }

    // rock gardens: lots of small rocks, none on the clean line
    const gardens = ROUTE.features.filter((f) => f.type === 'garden');
    const small = [];
    for (const f of gardens) {
      const n = Math.round(f.len * 9);
      for (let i = 0; i < n; i++) {
        const s = f.s + rand() * f.len;
        const lo = f.d0 ?? -(hwAt(s) - 0.1), hi = f.d1 ?? hwAt(s) - 0.1, d = lo + rand() * (hi - lo);
        if (Math.abs(d - gardenLine(f, s)) < GARDEN_CLEAR + 0.15) continue;
        small.push({ s, d, r: 0.1 + rand() * 0.16 });
      }
    }
    const sMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), rockMat, small.length);
    const cols = ['#9A4B24', '#B4663A', '#8C4421', '#C06733'].map(C);
    small.forEach((k, i) => {
      trailPoint(k.s, k.d, p);
      q.setFromEuler(e.set(rand() * 3, rand() * 6.28, rand() * 3));
      m4.compose(p.setY(p.y + k.r * 0.3), q, sc.set(k.r * 1.2, k.r * 0.8, k.r));
      sMesh.setMatrixAt(i, m4); sMesh.setColorAt(i, cols[i % cols.length]);
    });
    sMesh.castShadow = true; scene.add(sMesh);
  }

  function buildGates(scene) {
    const post = new THREE.MeshLambertMaterial({ color: '#3A2418', flatShading: true });
    const flag = new THREE.MeshLambertMaterial({ color: '#F08A3C', flatShading: true, side: THREE.DoubleSide });
    const bone = new THREE.MeshLambertMaterial({ color: '#F6EBDD', flatShading: true, side: THREE.DoubleSide });
    const GS = 1.85; // gate scale: posts, flags and banner are drawn big so checkpoints read from far off
    const flagGeo = new THREE.BufferGeometry();
    flagGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, -0.55 * GS, 0, 0.9 * GS, -0.27 * GS, 0], 3));
    flagGeo.computeVertexNormals();
    ROUTE.checkpoints.forEach((s, idx) => {
      const finish = idx === ROUTE.checkpoints.length - 1;
      const sl = pathSlope(s), k = Math.sqrt(1 + sl * sl), heading = Math.atan(sl);
      // the finish banner sits well above the chase camera (about 7 m up) so it never fills the screen
      const postH = (finish ? 5.4 : 3.2) * GS, spread = hwAt(s) + 1.4;
      for (const side of [-1, 1]) {
        // on a cliff side the post stands right at the edge and reaches down the drop to the ground
        const cliff = cliffAt(s, side) > 0.5;
        const d = side * (cliff ? hwAt(s) + 0.6 : spread);
        const x = pathX(s) + d * k, z = -s, y = groundH(x, z);
        const top = Math.max(y, trailY(s)) + postH, len = top - y + (cliff ? 1 : 0);
        const pm = new THREE.Mesh(new THREE.BoxGeometry(0.16 * GS, len, 0.16 * GS), post);
        pm.position.set(x, top - len / 2, z); pm.castShadow = true; scene.add(pm);
        if (!finish) {
          const f = new THREE.Mesh(flagGeo, flag);
          f.position.set(x, top - 0.05, z); f.rotation.y = -heading + (side > 0 ? 0 : Math.PI); scene.add(f);
        }
      }
      if (finish) {
        const x = pathX(s), z = -s, y = trailY(s);
        const beam = new THREE.Mesh(new THREE.BoxGeometry(spread * 2 * k, 0.6 * GS, 0.2 * GS), bone);
        beam.position.set(x, y + postH - 0.3 * GS, z); beam.rotation.y = -heading; beam.castShadow = true; scene.add(beam);
      }
      // painted line across the trail
      const pts = [], segs = 8;
      for (let i = 0; i <= segs; i++) {
        const hw = hwAt(s), d = -hw + (2 * hw * i) / segs;
        for (const ds of [-0.3 * GS, 0.3 * GS]) {
          const ss = s + ds, sl2 = pathSlope(ss);
          const x = pathX(ss) + d * Math.sqrt(1 + sl2 * sl2), z = -ss;
          pts.push(x, groundH(x, z) + 0.03, z);
        }
      }
      const idxs = [];
      for (let i = 0; i < segs; i++) { const a = i * 2; idxs.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(idxs); g.computeVertexNormals();
      const line = new THREE.Mesh(g, finish ? bone : flag); line.receiveShadow = true; scene.add(line);
    });
  }

  // orange-and-white chevron boards on the outside of tight corners, pointing the way
  function chevronTexture(right) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#F08A3C'; g.fillRect(0, 0, 128, 64);
    g.fillStyle = '#F6EBDD';
    for (let i = 0; i < 3; i++) {
      const x0 = 16 + i * 34;
      g.beginPath();
      if (right) { g.moveTo(x0, 8); g.lineTo(x0 + 14, 8); g.lineTo(x0 + 34, 32); g.lineTo(x0 + 14, 56); g.lineTo(x0, 56); g.lineTo(x0 + 20, 32); }
      else { g.moveTo(x0 + 34, 8); g.lineTo(x0 + 20, 8); g.lineTo(x0, 32); g.lineTo(x0 + 20, 56); g.lineTo(x0 + 34, 56); g.lineTo(x0 + 14, 32); }
      g.closePath(); g.fill();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  function buildCornerSigns(scene) {
    const tex = { r: chevronTexture(true), l: chevronTexture(false) };
    const mats = { r: new THREE.MeshLambertMaterial({ map: tex.r, side: THREE.DoubleSide }), l: new THREE.MeshLambertMaterial({ map: tex.l, side: THREE.DoubleSide }) };
    const postMat = new THREE.MeshLambertMaterial({ color: '#3A2418', flatShading: true });
    const board = new THREE.PlaneGeometry(1.6, 0.8), post = new THREE.BoxGeometry(0.12, 1.6, 0.12);
    for (const t of ROUTE.turns) {
      if (!t.tight) continue;
      const right = t.to > headingDeg(t.s);
      const side = right ? -1 : 1; // boards stand on the outside of the bend
      for (const f of [-0.15, 0.3, 0.75]) {
        const s = t.s + t.len * f, sl = pathSlope(s), k = Math.sqrt(1 + sl * sl);
        const x = pathX(s) + side * (hwAt(s) + 1.6) * k, z = -s, y = groundH(x, z);
        const p = new THREE.Mesh(post, postMat); p.position.set(x, y + 0.8, z); p.castShadow = true; scene.add(p);
        const b = new THREE.Mesh(board, right ? mats.r : mats.l);
        b.position.set(x, y + 1.75, z); b.rotation.y = -Math.atan(sl); b.castShadow = true; scene.add(b);
      }
    }
  }

  // ---------- wooden platforms, the bridge and rock arches ----------
  function buildStructures(scene) {
    const pos = [], nor = [], clr = [];
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();
    const tri = (a, b, c, col) => {
      e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(e1, e2).normalize();
      for (const v of [a, b, c]) { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); clr.push(col.r, col.g, col.b); }
    };
    // a quad as two triangles, wound so it faces `out` (any point on the side it should face)
    const quad = (a, b, c, d, col) => { tri(a, b, c, col); tri(a, c, d, col); };
    const pt = (s, d, y) => { const sl = pathSlope(s); return new THREE.Vector3(pathX(s) + d * Math.sqrt(1 + sl * sl), y, -s); };
    const plank = [C('#C98A52'), C('#B97C47')], side = C('#7A4A2B'), dark = C('#5E3A22');

    // a solid wooden block along the trail: top follows topY(s), sides drop to the ground (or `depth` below the top)
    const block = (s0, s1, d0, d1, topY, depth) => {
      const rows = [];
      for (let s = s0; s < s1; s += 0.5) rows.push(s);
      rows.push(s1);
      const bottom = (s, d, top) => (depth ? top - depth : Math.min(top - 0.3, baseH(pt(s, d, 0).x, -s) - 0.2));
      for (let i = 0; i < rows.length - 1; i++) {
        const sa = rows[i], sb = rows[i + 1];
        const a0 = topY(sa, d0), a1 = topY(sa, d1), b0 = topY(sb, d0), b1 = topY(sb, d1);
        const col = plank[i & 1];
        // top (seen from above: rows run toward -z)
        quad(pt(sa, d0, a0), pt(sa, d1, a1), pt(sb, d1, b1), pt(sb, d0, b0), col);
        // sides
        quad(pt(sa, d0, bottom(sa, d0, a0)), pt(sa, d0, a0), pt(sb, d0, b0), pt(sb, d0, bottom(sb, d0, b0)), side);
        quad(pt(sa, d1, a1), pt(sa, d1, bottom(sa, d1, a1)), pt(sb, d1, bottom(sb, d1, b1)), pt(sb, d1, b1), side);
      }
      // end caps
      const a0 = topY(s0, d0), a1 = topY(s0, d1), b0 = topY(s1, d0), b1 = topY(s1, d1);
      quad(pt(s0, d0, bottom(s0, d0, a0)), pt(s0, d1, bottom(s0, d1, a1)), pt(s0, d1, a1), pt(s0, d0, a0), dark);
      quad(pt(s1, d1, bottom(s1, d1, b1)), pt(s1, d0, bottom(s1, d0, b0)), pt(s1, d0, b0), pt(s1, d1, b1), dark);
    };

    for (const st of structures) {
      if (st.kind === 'bridge') continue;
      block(st.s0, st.s1, st.d0, st.d1, (s, d) => {
        const sl = pathSlope(s);
        return structY(st, s, d, pathX(s) + d * Math.sqrt(1 + sl * sl), -s);
      }, 0);
    }

    // bridges: a thin deck, rails both sides and a trestle down into the gap
    const posts = [];
    for (const st of structures) {
      if (st.kind !== 'bridge') continue;
      block(st.s0, st.s1, st.d0, st.d1, (s, d) => sample(TY, footS(s, d)), 0.4);
      for (let s = st.s0 + 0.3; s <= st.s1; s += 2) for (const d of [st.d0 + 0.08, st.d1 - 0.08]) posts.push({ s, d, h: 1.05, w: 0.14 });
      for (const sm of [st.s0 + (st.s1 - st.s0) * 0.35, st.s0 + (st.s1 - st.s0) * 0.68]) {
        for (const d of [st.d0 + 0.3, st.d1 - 0.3]) {
          const top = sample(TY, footS(sm, d)) - 0.4, p = pt(sm, d, 0), base = baseH(p.x, p.z);
          posts.push({ s: sm, d, y0: base - 1, h: top - base + 1, w: 0.45 });
        }
      }
      // rails
      for (const d of [st.d0 + 0.08, st.d1 - 0.08]) {
        for (let s = st.s0; s < st.s1 - 0.01; s += 1) {
          const sb = Math.min(st.s1, s + 1), ya = sample(TY, footS(s, d)) + 0.95, yb = sample(TY, footS(sb, d)) + 0.95;
          quad(pt(s, d, ya - 0.12), pt(sb, d, yb - 0.12), pt(sb, d, yb), pt(s, d, ya), side);
          quad(pt(sb, d, yb - 0.12), pt(s, d, ya - 0.12), pt(s, d, ya), pt(sb, d, yb), side);
        }
      }
    }
    // posts under the platforms' far ends, for the look of a built line
    for (const st of structures) {
      if (st.kind !== 'deck') continue;
      for (const s of [st.s0 + 0.4, st.s1 - 0.4]) for (const d of [st.d0 + 0.2, st.d1 - 0.2]) {
        const p = pt(s, d, 0), base = baseH(p.x, p.z), top = sample(TY, footS(s, d)) + st.top;
        posts.push({ s, d, y0: base - 0.3, h: top - base + 0.3 - 0.05, w: 0.22 });
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3));
    const wood = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
    wood.castShadow = true; wood.receiveShadow = true;
    scene.add(wood);

    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
    const postMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#5E3A22', flatShading: true }), posts.length);
    posts.forEach((p, i) => {
      const c = pt(p.s, p.d, 0), y0 = p.y0 ?? sample(TY, footS(p.s, p.d));
      q.setFromEuler(e.set(0, -pathHeading(p.s), 0));
      m4.compose(c.setY(y0 + p.h / 2), q, sc.set(p.w, p.h, p.w));
      postMesh.setMatrixAt(i, m4);
    });
    postMesh.castShadow = true; scene.add(postMesh);

    // rock arches: two stacked pillars beside the trail and a span over it
    const blobs = [];
    const rand = rng(555);
    for (const a of ROUTE.arches) {
      const s = a.s, hw = hwAt(s), top = trailY(s) + 8.5, off = hw + 2.4;
      const ends = [];
      for (const sgn of [-1, 1]) {
        const p = pt(s, sgn * off, 0), base = Math.min(baseH(p.x, p.z), trailY(s)) - 1;
        for (let y = base; y < top; y += 1.5) {
          const r = 1.5 + rand() * 0.5;
          blobs.push({ p: pt(s + (rand() - 0.5) * 0.6, sgn * (off + (rand() - 0.5) * 0.5), y), r });
          if (y > trailY(s) - 2 && y < trailY(s) + 3) obstacles.push({ x: p.x, z: p.z, s, r: 1.6, top });
        }
        ends.push(sgn * off);
      }
      const n = 9;
      for (let k = 0; k <= n; k++) {
        const t = k / n, d = ends[0] + (ends[1] - ends[0]) * t;
        blobs.push({ p: pt(s, d, top + Math.sin(Math.PI * t) * 1.6 + 0.3), r: 1.5 + rand() * 0.4 });
      }
    }
    // the low rock lip along every cliff edge (see bike.js: it catches you unless you hit it far too fast)
    for (let s = -40; s < L + 60; s += 0.5) {
      for (const sgn of [-1, 1]) {
        if (cliffAt(s, sgn) < 0.5 || sample(GAP, s) > 0.01) continue;
        if (hash(Math.floor(s * 2), sgn + 5) < 0.45) continue;
        const r = 0.32 + rand() * 0.25, d = sgn * (hwAt(s) + 0.15 + rand() * 0.2);
        const p = pt(s, d, 0); p.y = baseH(p.x, p.z) + r * 0.25;
        blobs.push({ p, r });
      }
    }
    const archCols = ['#B4663A', '#A9562C', '#C06733', '#9A4B24'].map(C);
    const archMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), blobs.length);
    blobs.forEach((b, i) => {
      q.setFromEuler(e.set(rand() * 3, rand() * 6.28, rand() * 3));
      m4.compose(b.p, q, sc.set(b.r * 1.1, b.r * 0.85, b.r));
      archMesh.setMatrixAt(i, m4); archMesh.setColorAt(i, archCols[i % archCols.length]);
    });
    archMesh.castShadow = true; archMesh.receiveShadow = true;
    scene.add(archMesh);
  }

  function buildWorld(scene) {
    buildTerrainMesh(scene);
    buildProps(scene);
    buildTrailObstacles(scene);
    buildStructures(scene);
    obstacles.sort((a, b) => a.s - b.s);
    buildGates(scene);
    buildCornerSigns(scene);
  }

  return { W, pathX, pathSlope, pathKappa, pathHeading, footS, trailY, trailBase, hwAt, splitAt, cliffAt, gapAt, lateral, baseH, structures, structTop, groundH, groundN, gardenLine, surfaceAt, logs, obstacles, obstaclesNear, buildWorld: buildWorld };
}

let worldGroup = null;
export function loadRoute(route) {
  ({ W, pathX, pathSlope, pathKappa, pathHeading, footS, trailY, trailBase, hwAt, splitAt, cliffAt, gapAt, lateral, baseH, structures, structTop, groundH, groundN, gardenLine, surfaceAt, logs, obstacles, obstaclesNear, buildWorld: buildRouteWorld } = build(route));
}
// the meshes of the loaded route, replacing the previous route's
export function buildWorld(scene) {
  if (worldGroup) {
    scene.remove(worldGroup);
    worldGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  }
  worldGroup = new THREE.Group();
  scene.add(worldGroup);
  buildRouteWorld(worldGroup);
}
let buildRouteWorld;
loadRoute(ROUTE);

export function buildSky(scene) {
  const g = new THREE.SphereGeometry(800, 16, 10);
  const top = new THREE.Color('#F2D7B6'), hor = new THREE.Color('#EBC29C');
  const cols = [];
  const pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    const t = clamp(pa.getY(i) / 800, 0, 1);
    const c = hor.clone().lerp(top, Math.pow(t, 0.6));
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -1;
  scene.add(m);
  return m;
}
