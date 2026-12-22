// Maps: fixed geometry (oriented boxes), where the run starts, colours and scenery.
// Every map runs along +x: the vehicle starts near x = 0 facing +x. y is up.
// A static: { p: centre [x,y,z], s: full size [w,h,d], r: rotation degrees [rx,ry,rz], c: colour, fr, bounce, place }
// "place: true" marks surfaces props can be put on.

const S = (p, s, c, o = {}) => ({ p, s, c, r: o.r || [0, 0, 0], fr: o.fr ?? 0.6, bounce: o.bounce ?? 0.05, place: o.place ?? false });
// a slab from (x0, y0) to (x1, y1) along x (its top surface passes through both), width w, centred on z
function slab(x0, y0, x1, y1, w, c, o = {}) {
  const t = o.t ?? 0.4, len = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
  const cx = (x0 + x1) / 2 + Math.sin(a) * t / 2, cy = (y0 + y1) / 2 - Math.cos(a) * t / 2;
  return S([cx, cy, o.z ?? 0], [len, t, w], c, { ...o, r: [0, 0, a * 180 / Math.PI] });
}
// a smooth run of slabs: start at (x0, y0) heading at angle a0 (degrees, 0 = flat, negative = down),
// then each segment [length, turn in degrees] bends gradually over its length
function path(x0, y0, a0, segs, w, c, o = {}) {
  const out = [];
  let x = x0, y = y0, a = a0 * Math.PI / 180;
  for (const [len, turn] of segs) {
    const n = Math.max(1, Math.ceil(Math.abs(turn) / 6)), dl = len / n, da = (turn * Math.PI / 180) / n;
    for (let k = 0; k < n; k++) {
      const am = a + da / 2, nx = x + Math.cos(am) * dl, ny = y + Math.sin(am) * dl;
      // overlap a little so wheels never catch on a seam
      const ex = Math.cos(am) * 0.04, ey = Math.sin(am) * 0.04;
      out.push(slab(x - ex, y - ey, nx + ex, ny + ey, w, c, o));
      x = nx; y = ny; a += da;
    }
  }
  out.end = [x, y];
  return out;
}
// steel posts holding up a path, every few metres
function withPosts(slabs, c) {
  const out = [...slabs];
  let last = -99;
  for (const sl of slabs) {
    if (sl.p[0] - last < 3.5) continue;
    last = sl.p[0];
    const top = sl.p[1] - 0.3;
    if (top > 0.5) for (const z of [-2.6, 2.6]) out.push(S([sl.p[0], top / 2, z], [0.3, top, 0.3], c));
  }
  return out;
}
// solid stairs going down along +x from (x0, top)
function stairs(x0, top, n, run, rise, w, c, c2) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const t = top - (k + 1) * rise, h = t + 2;
    out.push(S([x0 + (k + 0.5) * run, t - h / 2, 0], [run, h, w], k % 2 ? c : c2, { place: true }));
  }
  return out;
}

export const MAPS = [
  {
    id: 'stairs', name: 'Grand Stairs', price: 0, blurb: 'Forty steps of civic architecture.',
    sky: ['#7EC0EE', '#D8ECF8'], fog: ['#CFE6F4', 40, 140], ground: '#8FBF5A',
    start: [-6, 12, 0], tilt: 0, focus: [8, 5, 0], view: [6, 19, 34],
    statics: [
      S([-7, 6, 0], [14, 12, 10], '#C9C3B8', { place: true }),                              // the top terrace
      ...stairs(0, 12, 24, 0.75, 0.42, 10, '#D8D2C6', '#CFC8BB'),                           // 24 steps down to y = 1.9
      S([32, 0.9, 0], [28, 2, 16], '#B9B3A8', { place: true }),                             // the plaza
      S([47, 2.6, 0], [2, 3.4, 16], '#A39C90'),                                             // the wall at the end
      S([20, -0.5, 0], [140, 1, 80], '#8FBF5A', { place: true }),                           // grass
      S([9, 8, -5.6], [20, 0.5, 0.4], '#9C958A', { r: [0, 0, -29] }),                       // balustrades
      S([9, 8, 5.6], [20, 0.5, 0.4], '#9C958A', { r: [0, 0, -29] }),
    ],
    decor: 'city',
  },
  {
    id: 'megaramp', name: 'Mega Ramp', price: 1500, blurb: 'A forty-metre drop-in, a kicker and a very wide gap.',
    sky: ['#F2A65A', '#FBE3B8'], fog: ['#F6D7A8', 50, 170], ground: '#C9A66B',
    start: [-4, 30, 0], tilt: 0, focus: [36, 6, 0], view: [30, 26, 52],
    statics: [
      S([-4.5, 15, 0], [13, 30, 8], '#7A8794', { place: true }),                         // the tower, flat on top
      // drop-in: 45 degrees down, a long curve to flat, a run-out, then a kicker that bends up to 30 degrees
      ...withPosts(path(2, 30, 0, [[3, -45], [22, 0], [14, 45], [5, 0], [6, 30]], 6, '#E8E4DC', { fr: 0.3 }), '#5E6873'),
      S([62, 2, 0], [16, 4, 10], '#8A6A4A', { place: true }),                             // landing deck across the gap
      slab(70, 4, 79, 0, 10, '#8A6A4A', { place: true }),
      S([45, -0.5, 0], [200, 1, 90], '#C9A66B', { place: true }),                         // desert floor
      S([100, 3, 0], [3, 7, 20], '#7A4A30'),                                              // a barn wall to end it
    ],
    decor: 'desert',
  },
];
export const mapById = (id) => MAPS.find((m) => m.id === id) || MAPS[0];
