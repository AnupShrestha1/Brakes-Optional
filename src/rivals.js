// Rivals: three riders who race you down the route, driven by the same bot that tunes the medals.
// Each has a skill level (Pip careful, Rex steady, Juno quick) and a jersey colour. They don't collide with you.
// They ride while you ride (frozen on the crash screen), and one who crashes is back at its last checkpoint
// after a moment, just like you.

import * as THREE from '../vendor/three.module.min.js';
import { Bike } from './bike.js';
import { bikeMatrix } from './bikeModel.js';
import { ROUTE } from './route.js';

export const RIVALS = [
  { name: 'Pip', color: '#5FA83A', helmet: '#FFC83D', cfg: { corner: 1, top: 13, max: 22, alt: false, lane: -1.3 } },
  { name: 'Rex', color: '#C8372B', helmet: '#F6EBDD', cfg: { corner: 1.8, top: 16, max: 26, alt: true, lane: 1.3 } },
  { name: 'Juno', color: '#8A4FD8', helmet: '#2B1A12', cfg: { corner: 2.6, top: 20, max: 32, alt: false } },
];

const STEP = 1 / 120;

function riderMesh(color, helmet) {
  const g = new THREE.Group();
  g.matrixAutoUpdate = false;
  const m = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
  const dark = m('#1A100B'), jersey = m(color), skin = m('#E0A27A'), hat = m(helmet), frame = m('#5A4638');
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; };
  const wheel = new THREE.TorusGeometry(0.3, 0.055, 4, 12);
  add(wheel, dark, 0, 0.34, -0.55, 0, Math.PI / 2, 0);
  add(wheel, dark, 0, 0.34, 0.56, 0, Math.PI / 2, 0);
  add(new THREE.BoxGeometry(0.08, 0.08, 0.95), frame, 0, 0.62, 0, -0.35, 0, 0);
  add(new THREE.BoxGeometry(0.66, 0.05, 0.05), dark, 0, 1.0, 0.36);
  add(new THREE.CapsuleGeometry(0.2, 0.46, 3, 6), jersey, 0, 1.28, -0.02, 0.55, 0, 0);
  add(new THREE.SphereGeometry(0.14, 8, 6), skin, 0, 1.66, 0.2);
  add(new THREE.SphereGeometry(0.16, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), hat, 0, 1.7, 0.2);
  add(new THREE.CapsuleGeometry(0.07, 0.52, 2, 5), dark, 0.14, 0.7, -0.1, -0.3, 0, 0);
  add(new THREE.CapsuleGeometry(0.07, 0.52, 2, 5), dark, -0.14, 0.7, -0.1, -0.3, 0, 0);
  return g;
}

// a little name board that floats over a rival
function nameTag(name, color) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 40;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(43, 26, 18, 0.8)'; x.fillRect(0, 0, 128, 40);
  x.fillStyle = color; x.fillRect(0, 34, 128, 6);
  x.fillStyle = '#F6EBDD'; x.font = 'italic 800 26px "Barlow Condensed", "Arial Narrow", sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name.toUpperCase(), 64, 18);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  sp.scale.set(1.3, 0.4, 1);
  return sp;
}

export class Rivals {
  // input(bike, cfg) gives the bot's controls for a bike
  constructor(scene, input) {
    this.input = input;
    this.list = RIVALS.map((r) => ({ ...r, base: r.cfg, bike: new Bike(), mesh: riderMesh(r.color, r.helmet), cp: 0, down: 0, done: null }));
    for (const r of this.list) { r.mesh.visible = false; scene.add(r.mesh); r.tag = nameTag(r.name, r.color); r.tag.visible = false; scene.add(r.tag); }
    this.active = false;
    this._m = new THREE.Matrix4();
  }

  // a race starts at the start gate of the route with checkpoints cps; offsets keep the start line tidy
  // skill: 0.8 on the first mountain up to 1 on the last; it scales how hard each rival corners and how fast they pedal
  start(cps, skill = 1) {
    this.cps = cps; this.active = true; this.t = 0;
    for (const r of this.list) { r.cfg = { ...r.base, corner: r.base.corner * skill, top: r.base.top * skill, max: r.base.max * skill }; r.fails = 0; }
    // stretches where everyone keeps to the racing line: around obstacles, part-width features and narrow ground
    const OB = ['log', 'boulder', 'garden', 'roots', 'river', 'drop'];
    this.tight = ROUTE.features.filter((f) => OB.includes(f.type) || f.d0 !== undefined).map((f) => [f.s - 30, f.s + (f.len || 0) + 12])
      .concat(ROUTE.sections.filter((q) => q.type !== 'wide').map((q) => [q.s - 20, q.s + q.len + 10]))
      .concat(ROUTE.platforms.map((q) => [q.s - 30, q.s + 160]));
    this.list.forEach((r, i) => {
      r.bike.spawn(cps[0] + 1.5 + (3 - i) * 4); // lined up ahead of you, the slowest furthest ahead: someone to chase
      r.cp = 0; r.down = 0; r.done = null; r.mesh.visible = true;
    });
  }
  stop() { this.active = false; for (const r of this.list) { r.mesh.visible = false; r.tag.visible = false; } }

  // one physics step of the race (t = race clock)
  step(t) {
    if (!this.active) return;
    this.t = t;
    const last = this.cps.length - 1;
    for (const r of this.list) {
      if (r.done !== null) continue;
      const b = r.bike;
      if (b.crashed) {
        r.down += STEP;
        if (r.down > 1.5) {
          b.spawn(this.cps[r.cp] + 1.5); r.down = 0;
          // a rival who keeps going down rides more carefully from then on
          if (++r.fails >= 2) { r.cfg.corner = Math.max(0.8, r.cfg.corner * 0.8); r.cfg.top = Math.max(11, r.cfg.top * 0.9); r.cfg.max = Math.max(18, r.cfg.max * 0.9); r.cfg.alt = false; r.fails = 0; }
        }
        continue;
      }
      const lane = r.base.lane || 0;
      if (lane) { const s = b.s + 15; r.cfg.lane = this.tight.some(([a, z]) => s > a && s < z) ? 0 : lane; }
      b.step(STEP, this.input(b, r.cfg));
      b.events.length = 0;
      while (r.cp < last && b.s >= this.cps[r.cp + 1]) r.cp++;
      if (r.cp >= last) r.done = t;
    }
  }

  // move the rider meshes to their bikes (every frame); a finished rival coasts to a stop and stays put
  update(cam) {
    if (!this.active) return;
    for (const r of this.list) {
      bikeMatrix(r.bike, this._m);
      r.mesh.matrix.copy(this._m);
      r.mesh.visible = !cam || cam.distanceToSquared(r.bike.pos) > 9; // never right in front of the camera
      r.tag.position.set(r.bike.pos.x, r.bike.pos.y + 2.3, r.bike.pos.z);
      r.tag.visible = !r.bike.crashed && (!cam || cam.distanceToSquared(r.tag.position) > 36); // not right in your face
    }
  }

  // your place (1 = first) by distance down the route, counting finished rivals ahead
  place(playerS, playerDone) {
    let p = 1;
    for (const r of this.list) {
      if (r.done !== null && (playerDone === null || r.done < playerDone)) p++;
      else if (r.done === null && playerDone === null && r.bike.s > playerS) p++;
    }
    return p;
  }
}
