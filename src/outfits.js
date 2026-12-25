// What Buckle wears. Looks only: an outfit never changes the damage, so scores stay comparable.
// Colours per body part, plus wear(head, body, lam), which adds pieces to the head and chest groups
// (both face +x, y up; the head is a ball of radius 0.15 at the origin).
import * as THREE from '../vendor/three.module.min.js';

const put = (g, geo, m, x, y, z, rz = 0, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; g.add(o); return o; };
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
const cone = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n);

export const OUTFITS = [
  { id: 'jumpsuit', name: 'Test Jumpsuit', price: 0, blurb: 'Standard issue. Washed twice.', suit: '#F28A2E', head: '#F4F1EA', dark: '#2A2A33',
    wear(h, b, lam) { put(h, box(0.31, 0.04, 0.05), lam('#F2C230'), 0, 0.11, 0); } },
  { id: 'office', name: 'Business Casual', price: 800, blurb: 'He has a nine o\'clock. He will not make it.', suit: '#2F4468', legs: '#2F4468', head: '#E8B48C', dark: '#1E1E26',
    wear(h, b, lam) {
      const k = lam('#26262E');
      put(h, cyl(0.21, 0.21, 0.025, 14), k, 0, 0.09, 0); put(h, cyl(0.125, 0.14, 0.13, 12), k, 0, 0.16, 0); put(h, cyl(0.142, 0.142, 0.03, 12), lam('#C8372B'), 0, 0.115, 0);
      put(b, box(0.03, 0.2, 0.13), lam('#F7FAFC'), 0.165, 0.04, 0); put(b, box(0.03, 0.22, 0.05), lam('#C8372B'), 0.185, 0.02, 0);
    } },
  { id: 'cone', name: 'Traffic Cone', price: 1500, blurb: 'Highly visible. Hit anyway.', suit: '#F26B21', limbs: '#2A2A33', head: '#F26B21', dark: '#2A2A33',
    wear(h, b, lam) {
      const o = lam('#F26B21'), w = lam('#F7F7F2');
      put(h, cyl(0.21, 0.21, 0.03, 4), o, -0.01, 0.09, 0); put(h, cyl(0.1, 0.15, 0.13, 10), o, -0.01, 0.17, 0); put(h, cyl(0.065, 0.1, 0.1, 10), w, -0.01, 0.285, 0); put(h, cyl(0.03, 0.065, 0.12, 10), o, -0.01, 0.395, 0);
      put(b, box(0.03, 0.07, 0.3), w, 0.165, 0.06, 0); put(b, box(0.03, 0.07, 0.3), w, 0.165, -0.08, 0);
    } },
  { id: 'chicken', name: 'Chicken Suit', price: 2500, blurb: 'Cannot fly. Will be made to.', suit: '#F7F3E4', legs: '#F2A02E', head: '#F7F3E4', dark: '#F2A02E',
    wear(h, b, lam) {
      const red = lam('#D6202C'), w = lam('#F7F3E4');
      for (const [x, s] of [[0.07, 0.05], [0, 0.065], [-0.07, 0.05]]) put(h, new THREE.IcosahedronGeometry(s, 0), red, x, 0.17, 0);
      put(h, cone(0.05, 0.13, 5), lam('#F2A02E'), 0.2, -0.02, 0, -Math.PI / 2); put(h, new THREE.IcosahedronGeometry(0.035, 0), red, 0.15, -0.11, 0);
      for (const [y, r] of [[-0.12, 0.5], [-0.05, 0.9], [-0.19, 0.2]]) put(b, cone(0.07, 0.3, 4), w, -0.25, y, 0, Math.PI / 2 - r);
    } },
  { id: 'santa', name: 'Santa', price: 3000, blurb: 'Knows a quicker way down than the chimney.', suit: '#D6202C', legs: '#D6202C', head: '#E8B48C', dark: '#1E1E26',
    wear(h, b, lam) {
      const r = lam('#D6202C'), w = lam('#F7FAFC'), k = lam('#1E1E26');
      put(h, cyl(0.165, 0.165, 0.06, 12), w, -0.01, 0.08, 0); put(h, cone(0.145, 0.24, 10), r, -0.04, 0.21, 0, 0.35); put(h, new THREE.IcosahedronGeometry(0.045, 1), w, -0.1, 0.32, 0);
      put(h, new THREE.IcosahedronGeometry(0.11, 1), w, 0.08, -0.1, 0); put(h, box(0.05, 0.035, 0.16), w, 0.145, -0.03, 0); put(h, new THREE.IcosahedronGeometry(0.03, 0), r, 0.165, 0.005, 0);
      put(b, box(0.03, 0.44, 0.07), w, 0.165, 0, 0); put(b, box(0.3, 0.06, 0.36), k, 0.01, -0.16, 0); put(b, box(0.03, 0.08, 0.1), lam('#FFD21F'), 0.175, -0.16, 0);
      put(b, new THREE.IcosahedronGeometry(0.19, 1), lam('#8A5A2E'), -0.26, 0.06, 0); put(b, cyl(0.05, 0.08, 0.1, 8), lam('#8A5A2E'), -0.24, 0.27, 0);
    } },
  { id: 'banana', name: 'Banana', price: 4000, blurb: 'Slips on himself.', suit: '#FFD93B', head: '#FFD93B', dark: '#6B4A2A',
    wear(h, b, lam) {
      const y = lam('#FFD93B');
      put(h, cyl(0.09, 0.15, 0.2, 7), y, -0.02, 0.17, 0, 0.12); put(h, cyl(0.035, 0.09, 0.14, 7), y, -0.065, 0.32, 0, 0.35); put(h, cyl(0.03, 0.035, 0.07, 6), lam('#6B4A2A'), -0.105, 0.42, 0, 0.4);
    } },
  { id: 'mummy', name: 'Pre-Bandaged', price: 5500, blurb: 'Saves the hospital a step.', suit: '#E9DFC6', head: '#E9DFC6', dark: '#8C7B58',
    wear(h, b, lam) {
      const w = lam('#F8F2E0'), d = lam('#CDBE98');
      for (const [y, r, tilt] of [[0.1, 0.125, 0.18], [0.045, 0.155, -0.12], [-0.075, 0.145, 0.15]]) put(h, cyl(r, r, 0.035, 10), w, 0, y, 0, tilt * 0.4, tilt);
      for (const [y, t] of [[0.14, 0.2], [0.05, -0.16], [-0.04, 0.14], [-0.13, -0.2]]) put(b, box(0.03, 0.035, 0.31), t > 0 ? w : d, 0.165, y, 0, 0, t);
      put(h, box(0.02, 0.2, 0.05), w, -0.17, -0.1, 0.04, -0.35); put(h, box(0.02, 0.14, 0.04), d, -0.16, -0.07, -0.05, -0.5);
    } },
  { id: 'clown', name: 'Clown', price: 6500, blurb: 'The car, the pie and the ambulance are all part of the act.', suit: '#FFD21F', limbs: '#3FA7E0', legs: '#E0387A', head: '#F7FAFC', dark: '#D6202C',
    wear(h, b, lam) {
      const r = lam('#D6202C'), o = lam('#F28A2E');
      for (const z of [-0.15, 0.15]) { put(h, new THREE.IcosahedronGeometry(0.095, 1), o, -0.03, 0.06, z); put(h, new THREE.IcosahedronGeometry(0.07, 1), o, -0.07, -0.03, z); }
      put(h, new THREE.IcosahedronGeometry(0.045, 1), r, 0.165, -0.01, 0); put(h, box(0.02, 0.03, 0.13), r, 0.135, -0.08, 0);
      put(h, cyl(0.1, 0.1, 0.015, 10), lam('#2E9C5A'), 0, 0.15, 0.02); put(h, cyl(0.055, 0.06, 0.09, 10), lam('#2E9C5A'), 0, 0.2, 0.02);
      put(b, cyl(0.2, 0.24, 0.05, 12), lam('#F7FAFC'), 0.01, 0.23, 0);
      for (const [y, c] of [[0.1, '#D6202C'], [-0.02, '#2E9C5A'], [-0.14, '#D6202C']]) put(b, new THREE.IcosahedronGeometry(0.04, 1), lam(c), 0.17, y, 0);
    } },
  { id: 'skeleton', name: 'Skeleton', price: 7500, blurb: 'Saves the X-ray department some time.', suit: '#23232B', limbs: '#F4F1EA', head: '#F4F1EA', dark: '#23232B',
    wear(h, b, lam) {
      const w = lam('#F4F1EA');
      for (const [y, z] of [[0.12, 0.26], [0.05, 0.24], [-0.02, 0.2], [-0.09, 0.15]]) put(b, box(0.03, 0.035, z), w, 0.165, y, 0);
      put(b, box(0.035, 0.32, 0.035), w, 0.17, -0.03, 0); put(h, box(0.06, 0.06, 0.14), w, 0.1, -0.13, 0);
    } },
  { id: 'pin', name: 'Number Ten Pin', price: 8500, blurb: 'Always the last one standing. Not for long.', suit: '#F7FAFC', head: '#F7FAFC', dark: '#D6202C',
    wear(h, b, lam) {
      const w = lam('#F7FAFC'), r = lam('#D6202C');
      put(h, cyl(0.1, 0.17, 0.2, 12), w, -0.02, 0.12, 0); put(h, new THREE.IcosahedronGeometry(0.105, 1), w, -0.02, 0.23, 0);
      put(b, cyl(0.17, 0.17, 0.035, 12), r, 0, 0.21, 0); put(b, cyl(0.185, 0.185, 0.035, 12), r, 0, 0.14, 0);
      put(b, cyl(0.2, 0.27, 0.2, 12), w, 0, 0.0, 0); put(b, cyl(0.27, 0.23, 0.16, 12), w, 0, -0.18, 0);
    } },
  { id: 'shark', name: 'Loan Shark', price: 9500, blurb: 'Swims in debt. Falls in everything else.', suit: '#5F7F96', head: '#5F7F96', dark: '#2B3A48',
    wear(h, b, lam) {
      const g = lam('#5F7F96'), w = lam('#F7FAFC'), k = lam('#1B2333');
      put(h, cone(0.17, 0.3, 8), g, 0.06, 0.17, 0, -0.75); put(h, cone(0.07, 0.17, 4), g, -0.13, 0.17, 0, 0.6);
      for (const z of [-0.1, 0.1]) put(h, new THREE.IcosahedronGeometry(0.028, 0), k, 0.1, 0.15, z);
      for (let i = -2; i <= 2; i++) put(h, cone(0.022, 0.055, 4), w, 0.16 - Math.abs(i) * 0.02, 0.065, i * 0.045, Math.PI);
      put(b, box(0.03, 0.36, 0.2), w, 0.165, -0.02, 0); put(b, cone(0.13, 0.3, 4), g, -0.24, 0.04, 0, 0.9);
    } },
  { id: 'knight', name: 'Sir Dents-a-Lot', price: 12000, blurb: 'Full plate armour. It does not help.', suit: '#9AA6B4', head: '#B8C4CE', dark: '#4A5462',
    wear(h, b, lam) {
      const r = lam('#C8372B');
      put(h, box(0.34, 0.03, 0.04), lam('#D8A93A'), 0, 0.12, 0);
      for (const [x, y, s] of [[-0.02, 0.21, 0.07], [-0.1, 0.23, 0.08], [-0.19, 0.18, 0.075], [-0.25, 0.09, 0.06]]) put(h, new THREE.IcosahedronGeometry(s, 0), r, x, y, 0);
      put(b, box(0.03, 0.24, 0.06), r, 0.17, 0.02, 0); put(b, box(0.031, 0.06, 0.2), r, 0.17, 0.06, 0);
    } },
  { id: 'astronaut', name: 'Astronaut', price: 20000, blurb: 'One small step. Forty large ones.', suit: '#EEF2F6', head: '#EEF2F6', dark: '#5A6470', visor: false,
    wear(h, b, lam) {
      put(h, new THREE.IcosahedronGeometry(0.2, 1), lam('#EEF2F6'), -0.02, 0.01, 0); put(h, new THREE.IcosahedronGeometry(0.155, 1), lam('#F2A93A'), 0.07, 0.01, 0);
      put(b, box(0.16, 0.42, 0.34), lam('#C6CED6'), -0.24, 0, 0); put(b, box(0.05, 0.12, 0.18), lam('#5A6470'), 0.18, 0, 0);
      put(b, box(0.06, 0.03, 0.04), lam('#D6202C'), 0.19, 0.03, -0.04); put(b, box(0.06, 0.03, 0.04), lam('#2F6FD8'), 0.19, 0.03, 0.04);
    } },
  // these come with the driving licence and can't be bought
  { id: 'learner', name: 'Learner', price: 0, rank: 3, blurb: 'Two L plates. One would not have covered it.', suit: '#F7FAFC', legs: '#2F6FD8', head: '#F4F1EA', dark: '#D6202C',
    wear(h, b, lam) {
      const w = lam('#FFFFFF'), r = lam('#D6202C');
      for (const s of [1, -1]) { put(b, box(0.03, 0.3, 0.3), w, 0.175 * s, 0, 0); put(b, box(0.03, 0.2, 0.05), r, 0.185 * s, 0.01, -0.06 * s); put(b, box(0.03, 0.05, 0.15), r, 0.185 * s, -0.08, 0); }
      put(h, box(0.03, 0.2, 0.2), w, 0, 0.22, 0); for (const s of [1, -1]) { put(h, box(0.02, 0.14, 0.035), r, 0.012 * s, 0.225, -0.04 * s); put(h, box(0.02, 0.035, 0.1), r, 0.012 * s, 0.17, 0); }
    } },
  { id: 'pinata', name: 'Piñata', price: 0, rank: 7, blurb: 'Hit it hard enough and coins fall out. Works both ways.', suit: '#E0387A', limbs: '#3FA7E0', legs: '#2E9C5A', head: '#FFD21F', dark: '#F28A2E',
    wear(h, b, lam) {
      for (const [y, c] of [[0.17, '#FFD21F'], [0.08, '#3FA7E0'], [-0.01, '#E0387A'], [-0.1, '#2E9C5A'], [-0.19, '#F28A2E']]) put(b, cyl(0.21, 0.25, 0.075, 9), lam(c), 0, y, 0);
      for (const z of [-0.09, 0.09]) put(h, cone(0.05, 0.2, 5), lam('#E0387A'), -0.02, 0.2, z);
      for (const [y, c] of [[0.1, '#3FA7E0'], [-0.09, '#E0387A']]) put(h, cyl(0.15, 0.17, 0.05, 9), lam(c), -0.01, y, 0);
      put(h, box(0.16, 0.1, 0.11), lam('#F28A2E'), 0.17, -0.05, 0);
    } },
  { id: 'lights', name: 'Traffic Light', price: 0, rank: 12, blurb: 'Amber means nothing to Buckle. Nor does red.', suit: '#2A2A33', head: '#2A2A33', dark: '#FFD21F',
    wear(h, b, lam) {
      const k = lam('#1B2333'), lights = [['#D6202C', 0.36], ['#FFB020', 0.2], ['#2FBF69', 0.04]];
      put(h, box(0.2, 0.54, 0.24), k, -0.06, 0.2, 0);
      for (const [c, y] of lights) { put(h, cyl(0.075, 0.075, 0.03, 12), lam(c), 0.055, y, 0, Math.PI / 2); put(h, box(0.1, 0.02, 0.17), k, 0.09, y + 0.085, 0); }
      for (const [y, c] of [[0.1, '#FFD21F'], [-0.06, '#FFD21F']]) put(b, box(0.03, 0.06, 0.3), lam(c), 0.165, y, 0);
    } },
  { id: 'devil', name: 'Small Print', price: 0, rank: 17, blurb: 'You did read what you signed, did you not?', suit: '#8E0F19', head: '#D6202C', dark: '#1B2333',
    wear(h, b, lam) {
      const k = lam('#1B2333'), w = lam('#F7FAFC');
      for (const z of [-0.1, 0.1]) { put(h, cone(0.045, 0.17, 6), w, 0.02, 0.18, z, 0.2, z * 3); put(b, cone(0.16, 0.4, 3), k, -0.24, 0.12, z * 2.2, 0.7, z * 9); }
      put(h, cone(0.04, 0.12, 5), k, 0.13, -0.16, 0, Math.PI); put(b, box(0.03, 0.26, 0.12), w, 0.165, 0.03, 0); put(b, box(0.035, 0.2, 0.04), k, 0.175, 0.02, 0);
    } },
  { id: 'gold', name: 'Solid Gold Buckle', price: 50000, blurb: 'What the insurance money was for.', suit: '#F2B92E', head: '#FFD75A', dark: '#A87412',
    wear(h, b, lam) {
      const g = lam('#FFD75A'); put(h, cyl(0.14, 0.13, 0.06, 10), g, 0, 0.14, 0);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; put(h, cone(0.035, 0.1, 4), g, Math.cos(a) * 0.115, 0.21, Math.sin(a) * 0.115); }
      put(h, new THREE.IcosahedronGeometry(0.03, 0), lam('#D6202C'), 0.14, 0.14, 0);
    } },
];
export const outfitById = (id) => OUTFITS.find((o) => o.id === id) || OUTFITS[0];
