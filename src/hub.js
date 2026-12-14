// The summit: a flat plain on top of the mountain, ringed by one gate per route.
// Ride through an open gate to drop in at the start of that route; locked gates are boarded up.

import * as THREE from '../vendor/three.module.min.js';
import { HUB, rng } from './terrain.js';
import { ROUTES } from './route.js';

const GATE_W = 7;        // opening between the posts, m
const GATE_H = 4.4;      // height of the crossbeam, m
const BOARD_W = GATE_W + 1.2, BOARD_H = 3.1; // the name board on top of the beam, m
const SPREAD = 1.45;     // angle between neighbouring gates, rad (the open one faces down the mountain)
const MEDAL = { gold: '#FFC83D', silver: '#C7CDD3', bronze: '#D0814A' };

export class Hub {
  constructor(scene, mountain, theme) {
    Object.assign(this, { x: HUB.x, y: HUB.y, z: HUB.z, r: HUB.r });
    this.setMountain(scene, mountain, theme);
  }

  // (re)build the summit for a mountain: its gates, and ground and rocks in its theme's colours
  setMountain(scene, mountain, theme) {
    if (this.group) {
      scene.remove(this.group);
      this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) o.material.map.dispose(); });
    }
    this.group = new THREE.Group();
    scene.add(this.group);
    scene = this.group;
    this.theme = theme.hub;
    // the first route's gate faces straight down the mountain (angle 0 = toward -z),
    // the rest fan out to either side of it
    this.gates = mountain.routes.map((id, i) => ({
      id, route: ROUTES[id], open: i === 0, best: [], half: GATE_W / 2,
      need: ROUTES[id].bonus ? `${ROUTES[id].bonus.medals} silver or gold on ${mountain.name}` : i > 0 ? `Finish ${ROUTES[mountain.routes[i - 1]].name}` : '',
      a: i === 0 ? 0 : (i % 2 ? -1 : 1) * SPREAD * Math.ceil(i / 2),
    }));
    this.banners = [];
    this.buildGround(scene);
    this.buildRim(scene);
    if (theme.hub.trees) this.buildTrees(scene, theme);
    for (const g of this.gates) this.buildGate(scene, g);
  }

  // where the bike starts: the back of the plain, looking at the newest open gate
  spawnPoint() {
    const g = [...this.gates].reverse().find((q) => q.open) || this.gates[0];
    const k = this.r * 0.45;
    return { x: this.x - Math.sin(g.a) * k, z: this.z + Math.cos(g.a) * k, psi: g.a };
  }

  // which gates are open, and the best medals to show on each: [{ open, best }] in route order
  setProgress(list) {
    list.forEach((p, i) => {
      const g = this.gates[i];
      g.open = p.open; g.best = p.best; g.run = p.run;
      for (const o of g.openParts) o.visible = g.open;
      for (const o of g.lockedParts) o.visible = !g.open;
    });
    for (const b of this.banners) this.draw(b);
  }

  // rings from the middle out: a dead flat top, then the mountain falling away below it.
  // Each ring gets as many points as its size needs, and neighbouring rings are zipped together.
  buildGround(scene) {
    const rand = rng(99), T = HUB.top;
    const rings = [[0, 0], [3.5, 0], [7.5, 0], [11.5, 0], [15.5, 0], [19.5, 0], [23, 0], [T, 0],
      [T + 3, -4], [T + 9, -12], [T + 18, -26], [T + 32, -46], [T + 52, -78], [T + 80, -125], [T + 120, -190], [T + 170, -280], [T + 230, -400], [T + 300, -520]];
    const pts = rings.map(([r, y], k) => {
      const n = r === 0 ? 1 : Math.min(84, Math.max(8, Math.round((Math.PI * 2 * r) / 4.2)));
      const off = rand();
      return Array.from({ length: n }, (_, j) => {
        const flat = y === 0, edge = r === T;
        const nom = ((j + off) / n) * Math.PI * 2;
        const a = nom + (edge || r === 0 ? 0 : ((rand() - 0.5) * 0.5 * Math.PI * 2) / n);
        const rr = r === 0 ? 0 : r + (flat ? (edge ? 0 : (rand() - 0.5) * 1.4) : (rand() - 0.5) * r * 0.12);
        const yy = flat ? 0 : y + (rand() - 0.5) * Math.min(30, -y * 0.3);
        const v = new THREE.Vector3(this.x + Math.sin(a) * rr, this.y + yy, this.z - Math.cos(a) * rr);
        v.nom = nom;
        return v;
      });
    });
    const pos = [], col = [], c = new THREE.Color(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    const top = this.theme.top.map((h) => new THREE.Color(h)), face = this.theme.face.map((h) => new THREE.Color(h));
    const tri = (a, b, d) => {
      e1.subVectors(b, a); e2.subVectors(d, a); n.crossVectors(e1, e2).normalize();
      if (n.y < 0) { const t = b; b = d; d = t; n.negate(); }
      const yAvg = (a.y + b.y + d.y) / 3 - this.y;
      if (yAvg > -0.01) c.copy(top[Math.floor(rand() * 3)]);
      else {
        // rock faces: darker and redder the steeper and lower they are
        const steep = 1 - n.y, low = Math.min(1, -yAvg / 70);
        c.copy(face[0]).lerp(face[1], Math.min(1, steep * 0.9 + low * 0.3));
        c.offsetHSL(0, 0, (rand() - 0.5) * 0.05);
      }
      for (const v of [a, b, d]) { pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
    };
    // zip ring k to ring k+1: always step along whichever ring's next point comes first round the circle
    for (let k = 0; k < rings.length - 1; k++) {
      const A = pts[k], B = pts[k + 1];
      // start both walks at the same place round the circle
      let j0 = 0; while (j0 + 1 < B.length && B[j0 + 1].nom <= A[0].nom) j0++;
      const Bs = [...B.slice(j0), ...B.slice(0, j0).map((v) => Object.assign(v.clone(), { nom: v.nom + Math.PI * 2 }))];
      const As = A.length === 1 ? [A[0]] : A;
      let i = 0, j = 0;
      const na = As.length, nb = Bs.length;
      while (i < na || j < nb) {
        const ai = As[i % na], bj = Bs[j % nb];
        const nextA = i < na ? (i + 1 < na ? As[i + 1].nom : As[0].nom + Math.PI * 2) : Infinity;
        const nextB = j < nb ? (j + 1 < nb ? Bs[j + 1].nom : Bs[0].nom + Math.PI * 2) : Infinity;
        if (na > 1 && nextA <= nextB) { tri(ai, bj, As[(i + 1) % na]); i++; }
        else { tri(ai, bj, Bs[(j + 1) % nb]); j++; if (na === 1 && j >= nb) i = na; }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    m.receiveShadow = true;
    scene.add(m);
  }

  // a ring of boulders round the edge, with gaps where the gates stand
  buildRim(scene) {
    const rand = rng(31), list = [];
    for (let a = 0; a < Math.PI * 2; a += 0.075 + rand() * 0.05) {
      const inGate = this.gates.some((g) => Math.abs(Math.atan2(Math.sin(a - g.a), Math.cos(a - g.a))) * this.r < g.half + 0.9);
      if (inGate) continue;
      const s = 0.8 + rand() * 0.7;
      list.push({ a, r: this.r + 1.1 + rand() * 0.8, s });
      if (rand() < 0.35) list.push({ a: a + 0.03, r: this.r + 2.2, s: s * 1.3 });
    }
    const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), list.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
    const cols = this.theme.rim.map((h) => new THREE.Color(h));
    list.forEach((b, i) => {
      p.set(this.x + Math.sin(b.a) * b.r, this.y + b.s * 0.25, this.z - Math.cos(b.a) * b.r);
      q.setFromEuler(e.set(rand() * 3, rand() * 6, rand() * 3));
      m4.compose(p, q, sc.set(b.s * 1.2, b.s * 0.85, b.s));
      mesh.setMatrixAt(i, m4); mesh.setColorAt(i, cols[i % cols.length]);
    });
    mesh.castShadow = true; mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // a ring of trees just below the rim, so the summit sits in a clearing (canopy trees or pines, as on the mountain)
  buildTrees(scene, theme) {
    const rand = rng(57), T = HUB.top, list = [], tr = theme.trees, pine = tr.style === 'pine', round = tr.style === 'round';
    // the slope just below the plain (matches the first rings in buildGround)
    const yAt = (r) => (r < T + 3 ? -4 * (r - T) / 3 : r < T + 9 ? -4 - 8 * (r - T - 3) / 6 : -12 - 14 * Math.min(1, (r - T - 9) / 9));
    for (let i = 0; i < 70; i++) {
      const a = rand() * Math.PI * 2;
      // keep the view through each gate open
      if (this.gates.some((g) => Math.abs(Math.atan2(Math.sin(a - g.a), Math.cos(a - g.a))) < 0.3)) continue;
      const r = T + 1.5 + rand() * 14;
      list.push({ a, r, y: yAt(r), h: round ? 2.6 + rand() * 2.4 : pine ? 5 + rand() * 5 : 9 + rand() * 8 });
    }
    const green = tr.crowns.map((h) => new THREE.Color(h));
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.34, 1, 5), new THREE.MeshLambertMaterial({ color: tr.trunk, flatShading: true }), list.length);
    const crown = new THREE.InstancedMesh(pine ? new THREE.ConeGeometry(1, 1, 6) : new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), list.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
    list.forEach((t, i) => {
      const x = this.x + Math.sin(t.a) * t.r, z = this.z - Math.cos(t.a) * t.r, y = this.y + t.y;
      q.setFromEuler(e.set(0, rand() * 6, 0));
      m4.compose(p.set(x, y + t.h * 0.45, z), q, sc.set(1, t.h * 0.9, 1)); trunk.setMatrixAt(i, m4);
      const w = t.h * (0.33 + rand() * 0.1);
      if (pine) m4.compose(p.set(x, y + t.h * 0.6, z), q, sc.set(t.h * 0.3, t.h * 0.75, t.h * 0.3));
      else if (round) m4.compose(p.set(x, y + t.h * 0.7, z), q, sc.set(t.h * 0.4, t.h * 0.36, t.h * 0.4));
      else m4.compose(p.set(x, y + t.h * 0.92, z), q, sc.set(w, t.h * 0.16, w));
      crown.setMatrixAt(i, m4);
      crown.setColorAt(i, green[i % green.length]);
    });
    trunk.castShadow = true; crown.castShadow = true;
    scene.add(trunk, crown);
  }

  buildGate(scene, g) {
    const grp = new THREE.Group();
    grp.position.set(this.x + Math.sin(g.a) * this.r, this.y, this.z - Math.cos(g.a) * this.r);
    grp.rotation.y = -g.a; // local +z points back into the plain, local x runs along the rim
    const wood = new THREE.MeshLambertMaterial({ color: '#5E3A22', flatShading: true });
    const dark = new THREE.MeshLambertMaterial({ color: '#3A2418', flatShading: true });
    const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; grp.add(m); return m; };
    // the name board stands on the crossbeam, as wide as the gate, so it reads from across the plain
    const boardY = GATE_H + 0.2 + BOARD_H / 2;
    const postH = boardY + BOARD_H / 2 + 0.3;
    // an open gate has flags and a start line; a locked one is boarded up (setProgress switches them)
    g.openParts = []; g.lockedParts = [];
    for (const sx of [-1, 1]) {
      box(0.5, postH, 0.5, dark, sx * (g.half + 0.25), postH / 2, 0);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9), new THREE.MeshLambertMaterial({ color: '#F08A3C', side: THREE.DoubleSide }));
      flag.position.set(sx * (g.half + 0.25) + sx * 0.75, postH - 0.45, 0); grp.add(flag);
      g.openParts.push(flag);
    }
    box(GATE_W + 1.6, 0.4, 0.5, wood, 0, GATE_H, 0);
    // facing the plain; its back is plain wood
    const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * BOARD_H / BOARD_W);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W, BOARD_H), new THREE.MeshLambertMaterial({ map: tex }));
    board.position.set(0, boardY, 0.3); grp.add(board);
    const back = box(BOARD_W + 0.15, BOARD_H + 0.15, 0.1, wood, 0, boardY, 0.22); back.castShadow = false;
    this.banners.push({ g, c, tex });
    const line = new THREE.Mesh(new THREE.PlaneGeometry(GATE_W, 0.6), new THREE.MeshLambertMaterial({ color: '#F6EBDD' }));
    line.rotation.x = -Math.PI / 2; line.position.set(0, 0.03, 0); line.receiveShadow = true; grp.add(line);
    g.openParts.push(line);
    for (const [y, tilt] of [[0.75, 0.05], [1.5, -0.06]]) { const p = box(GATE_W + 0.6, 0.32, 0.12, wood, 0, y, 0.15); p.rotation.z = tilt; g.lockedParts.push(p); }
    for (const o of g.openParts) o.visible = g.open;
    for (const o of g.lockedParts) o.visible = !g.open;
    scene.add(grp);
    this.draw(this.banners[this.banners.length - 1]);
  }

  // repaint the name boards: open gates show the best medal on each stretch
  draw({ g, c, tex }) {
    const best = g.best, R = g.route;
    // drawn on a 512-wide layout, at twice the resolution
    const x = c.getContext('2d'), k = c.width / 512, W = 512, H = c.height / k;
    x.setTransform(k, 0, 0, k, 0, 0);
    x.fillStyle = g.open ? '#F08A3C' : '#4A372B'; x.fillRect(0, 0, W, H);
    x.fillStyle = g.open ? '#2B1A12' : '#3A2A20'; x.fillRect(9, 9, W - 18, H - 18);
    x.textBaseline = 'alphabetic';
    x.fillStyle = g.open ? '#F6EBDD' : '#C9B29A';
    x.font = 'italic 800 92px "Barlow Condensed", "Arial Narrow", sans-serif';
    x.fillText(g.route.name.toUpperCase(), 32, 94);
    x.font = '700 30px "Barlow Condensed", "Arial Narrow", sans-serif';
    x.fillStyle = g.open ? '#F8B37A' : '#A8927E';
    const km = (R.length / 1000).toFixed(1);
    const fmtT = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
    x.fillText((g.open ? `Ride through to start · ${km} km${g.run ? ` · best ${fmtT(g.run)}` : ''}` : `Locked · ${g.need}`).toUpperCase(), 34, g.open ? 132 : 150);
    if (g.open) {
      // a row of hexagons under the text, one per stretch, coloured by its best medal
      const n = R.medals.length, hw = 28, gap = 8, x0 = 34;
      for (let i = 0; i < n; i++) {
        const b = best[i], cx = x0 + i * (hw + gap) + hw / 2, cy = 162;
        x.fillStyle = b && b.medal ? MEDAL[b.medal] : '#5A4638';
        x.beginPath();
        for (let j = 0; j < 6; j++) { const a = (j / 6) * Math.PI * 2; x.lineTo(cx + Math.cos(a) * hw / 2, cy + Math.sin(a) * hw / 2 * 0.9); }
        x.fill();
      }
    } else {
      // a padlock
      x.fillStyle = '#A8927E'; x.fillRect(W - 104, 60, 64, 52);
      x.strokeStyle = '#A8927E'; x.lineWidth = 10; x.beginPath(); x.arc(W - 72, 60, 20, Math.PI, 0); x.stroke();
    }
    tex.needsUpdate = true;
  }
}

// the boards use the game's condensed font: repaint once it has loaded
export function whenFontsReady(fn) { if (document.fonts) document.fonts.ready.then(fn); }
