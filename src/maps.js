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
    start: [-6, 12, 0], tilt: 0, focus: [14, 3, 0], view: [8, 17, 30],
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
      S([-5, 15, 0], [8, 30, 8], '#7A8794'),                                                // the tower
      slab(-1, 30, 2, 30, 6, '#E8E4DC'),
      slab(2, 30, 30, 4, 6, '#E8E4DC', { fr: 0.3 }),                                        // the drop-in
      slab(30, 4, 36, 4, 6, '#E8E4DC', { fr: 0.3, place: true }),
      slab(36, 4, 41, 7, 6, '#F2C230', { fr: 0.3 }),                                        // the kicker
      S([20, 1.5, 0], [44, 3, 6.4], '#5E6873'),                                             // scaffold under it
      S([64, 2, 0], [18, 4, 10], '#8A6A4A', { place: true }),                               // landing deck, far away
      slab(73, 4, 82, 0, 10, '#8A6A4A', { place: true }),
      S([45, -0.5, 0], [200, 1, 90], '#C9A66B', { place: true }),                           // desert floor
      S([100, 3, 0], [3, 7, 20], '#7A4A30'),                                                // a barn wall to end it
    ],
    decor: 'desert',
  },
];
export const mapById = (id) => MAPS.find((m) => m.id === id) || MAPS[0];
