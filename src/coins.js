// Coins: faceted gold hexagons laid in short lines along the trail.
// They only spawn from 25% of the way into each stretch (ROUTE.coinStart), come back whenever a ride
// starts from a checkpoint, and are banked the moment you grab one, so a crash never costs coins.

import * as THREE from '../vendor/three.module.min.js';
import { ROUTE } from './route.js';
import { pathX, pathSlope, groundH, gardenLine, hwAt, splitAt, structures, trailBase, trailY } from './terrain.js';

const GROUP = 5;      // coins per line
const GAP = 2.6;      // metres between coins in a line
const EVERY = 42;     // metres between the starts of two lines
const HEIGHT = 1.0;   // how high a coin floats above the ground
const REACH = 1.4;    // pickup radius, metres

export const COIN_SVG = (w = 20) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,1 21.5,6.5 21.5,17.5 12,23 2.5,17.5 2.5,6.5" fill="#FFC83D"/><polygon points="12,1 21.5,6.5 12,12 2.5,6.5" fill="#FFE08A"/><polygon points="12,12 21.5,17.5 12,23" fill="#E0A21F"/></svg>`;

// lateral offset for a coin at s: a wandering line that follows the clean line through rock gardens
// and steers around boulders and part-width logs
function coinLine(s, stretch) {
  let d = 1.6 * Math.sin(s / 23 + stretch * 2.1);
  for (const f of ROUTE.features) {
    if (f.type === 'garden' && s >= f.s && s <= f.s + f.len) d = gardenLine(f, s);
    if (f.type === 'boulder' && Math.abs(s - f.s) < f.r + 5) {
      const side = f.d > 0 ? -1 : 1;
      if (Math.abs(d - f.d) < f.r + 1.2) d = f.d + side * (f.r + 1.3);
    }
    if (f.type === 'log' && !f.full && Math.abs(s - f.s) < 6) d = f.side > 0 ? -hwAt(s) + 1.3 : hwAt(s) - 1.3;
  }
  // in a split the regular coins stay on the main (left) line; the platform line has its own
  const spl = splitAt(s);
  if (spl > 0) d = d * (1 - spl) + (-hwAt(s) * 0.5 + d * 0.5) * spl;
  let lim = hwAt(s) - 0.8;
  for (const b of structures) if (b.kind === 'bridge' && s > b.s0 - 3 && s < b.s1 + 3) lim = Math.min(lim, b.d1 - 0.6);
  return Math.max(-lim, Math.min(lim, d));
}

export class Coins {
  constructor(scene) {
    this.scene = scene;
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.p = new THREE.Vector3();
    this.one = new THREE.Vector3(1, 1, 1); this.zero = new THREE.Vector3(0, 0, 0); this.up = new THREE.Vector3(0, 1, 0);
    this.spin = 0;
    this.build();
  }

  // lay out the coins of the current route (again, after switching routes)
  build() {
    if (this.mesh) { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); }
    this.list = [];
    const cps = ROUTE.checkpoints;
    for (let i = 0; i < cps.length - 1; i++) {
      const a = cps[i] + (cps[i + 1] - cps[i]) * ROUTE.coinStart, b = cps[i + 1] - 12;
      for (let s = a + 4; s + GROUP * GAP < b; s += EVERY) {
        // GAP metres apart along the trail (closer in s where it runs across the slope)
        for (let k = 0, ss = s; k < GROUP; k++) {
          const d = coinLine(ss, i);
          const sl = pathSlope(ss), x = pathX(ss) + d * Math.sqrt(1 + sl * sl), z = -ss;
          this.list.push({ x, y: groundH(x, z) + HEIGHT, z, s: ss, stretch: i, taken: false });
          ss += GAP / Math.sqrt(1 + sl * sl);
        }
      }
    }
    // every platform deck always carries a line of gold, with one coin hanging over each gap
    const stretchOf = (s) => { let i = 0; while (i < cps.length - 2 && s >= cps[i + 1]) i++; return i; };
    const decks = structures.filter((st) => st.kind === 'deck');
    decks.forEach((st, k) => {
      const d = st.line.d;
      const put = (ss, h) => {
        const sl = pathSlope(ss), x = pathX(ss) + d * Math.sqrt(1 + sl * sl), z = -ss;
        this.list.push({ x, y: trailBase(ss) + h, z, s: ss, stretch: stretchOf(ss), taken: false });
      };
      for (let ss = st.s0 + 1.2; ss < st.s1 - 2.6; ss += 2) put(ss, st.top + HEIGHT);
      const next = decks[k + 1];
      if (next && next.line === st.line) put((st.s1 + next.s0) / 2, st.top + HEIGHT + 0.5);
    });
    // a short arc of coins off every kicker, along the flight of a rider who hits it at a good speed:
    // jump it well and you fly straight through them (not in the first quarter of a stretch, as above)
    const ARC_V = 18, G_AIR = 17; // take-off speed, and the bike's in-air gravity (bike.js P.gAir)
    for (const f of ROUTE.features) {
      if (f.type !== 'kicker') continue;
      const i = stretchOf(f.s);
      if (f.s < cps[i] + (cps[i + 1] - cps[i]) * ROUTE.coinStart) continue;
      const grade = (trailBase(f.s - 2) - trailBase(f.s + 2)) / 4;
      const phi = Math.atan((2 * f.h) / f.len) - Math.atan(grade);
      // (a lane kicker's height isn't in trailY)
      const y0 = trailY(f.s) + (f.d0 !== undefined ? f.h : 0) + 0.9, vx = ARC_V * Math.cos(phi), vy = ARC_V * Math.sin(phi);
      for (const t of [0.16, 0.32, 0.48, 0.64]) {
        const ss = f.s + vx * t, y = y0 + vy * t - 0.5 * G_AIR * t * t;
        const dl = f.d0 !== undefined ? (f.d0 + f.d1) / 2 : 0, sl = pathSlope(ss);
        const x = pathX(ss) + dl * Math.sqrt(1 + sl * sl), z = -ss;
        if (y < groundH(x, z) + 0.6) break; // the arc is back on the ground
        this.list.push({ x, y, z, s: ss, stretch: i, taken: false });
      }
    }
    const geo = new THREE.CylinderGeometry(0.36, 0.36, 0.1, 6);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshLambertMaterial({ color: '#FFC83D', emissive: '#6A4300', flatShading: true });
    this.mesh = new THREE.InstancedMesh(geo, mat, this.list.length);
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
    this.reset();
  }

  // bring every coin back (a new ride from any checkpoint)
  reset() { for (const c of this.list) c.taken = false; this.update(0); }

  // returns the coins picked up this step
  collect(bike) {
    const out = [];
    const by = bike.pos.y + 0.9;
    for (const c of this.list) {
      if (c.taken || Math.abs(c.s - bike.s) > 3) continue;
      if (Math.hypot(c.x - bike.pos.x, c.z - bike.pos.z) < REACH && Math.abs(c.y - by) < 1.7) { c.taken = true; out.push(c); }
    }
    return out;
  }

  update(dt) {
    this.spin += dt * 3;
    this.q.setFromAxisAngle(this.up, this.spin);
    this.list.forEach((c, i) => {
      this.m4.compose(this.p.set(c.x, c.y + Math.sin(this.spin * 0.8 + c.s) * 0.08, c.z), this.q, c.taken ? this.zero : this.one);
      this.mesh.setMatrixAt(i, this.m4);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
