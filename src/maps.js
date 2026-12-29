// Maps: fixed geometry (oriented boxes), where the run starts, colours and scenery.
// Every map runs along +x: the vehicle starts near x = 0 facing +x. y is up.
// A static: { p: centre [x,y,z], s: full size [w,h,d], r: rotation degrees [rx,ry,rz], c: colour, fr, bounce, place }
// "place: true" marks surfaces props can be put on.

const S = (p, s, c, o = {}) => ({ p, s, c, r: o.r || [0, 0, 0], fr: o.fr ?? 0.6, bounce: o.bounce ?? 0.05, place: o.place ?? false, kick: o.kick, belt: o.belt });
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
    out.push(S([x0 + (k + 0.5) * run, t - h / 2, 0], [run, h, w], k % 2 ? c : c2, { place: true, fr: 0.25 }));
  }
  return out;
}

// the condemned house: each storey's floor height and wallpaper, from the ground up
const HOUSE = [[0, '#F0E2C0'], [6, '#A8C4B4'], [12, '#E8B8B0'], [18, '#B8C8E0'], [24, '#C8A880']];

// the bowling alley: a ball-return ramp down onto a lane with somewhere to fall at the end of it
const LANE = path(0, 27, 0, [[3, -42], [16, 0], [12, 42], [26, 0]], 9, '#E0AC68', { t: 0.6, fr: 0.03, place: true }), FOUL = LANE.end;
// the ten pins, front one first
const RACK = [0, 1, 2, 3].flatMap((r) => Array.from({ length: r + 1 }, (_, k) => ({ id: 'bigpin', x: +(FOUL[0] + 3 + r * 2.15).toFixed(2), z: (k - r / 2) * 2.4, y: FOUL[1] })));

// the pinball table: a playfield sloping down along +x from (0, PT.y) at PT.a degrees; pin() puts a box on it,
// u metres down the slope, z across, turned by yaw, standing hgt tall
const PT = { y: 26, a: -15 };
function pin(u, z, w, hgt, d, yaw, c, o = {}) {
  const a = PT.a * Math.PI / 180, up = hgt / 2;
  return S([Math.cos(a) * u - Math.sin(a) * up, PT.y + Math.sin(a) * u + Math.cos(a) * up, z], [w, hgt, d], c, { ...o, r: [0, yaw, PT.a] });
}
// a bumper: a bouncy block with a lit cap
const bumper = (u, z, yaw, c) => [pin(u, z, 1.9, 1.3, 1.9, yaw, c, { kick: 15, bounce: 0.5, fr: 0.2 }), pin(u, z, 1.4, 1.42, 1.4, yaw, '#FFE27A', { kick: 15, bounce: 0.5, fr: 0.2 })];

// the giant kitchen: a chopping board leaning on the fridge runs down onto the worktop
const BOARD = path(0, 34, 0, [[3, -38], [18, 0], [10, 38]], 10, '#C98F55', { t: 0.8, fr: 0.12, place: true });
const TOP = BOARD.end;   // where the worktop starts
// jelly: wobbly to look at, and it flings whoever touches it
const jelly = (x, z, c, c2) => [S([x, TOP[1] + 0.9, z], [2.6, 1.8, 2.6], c, { kick: 14, bounce: 0.5, fr: 0.1, r: [0, 45, 0] }), S([x, TOP[1] + 2, z], [1.8, 0.5, 1.8], c2, { kick: 14, bounce: 0.5, fr: 0.1, r: [0, 45, 0] })];

// the broken coaster: a big drop, a climb, a gap where track should be, then the other half of the track
const DROP = path(0, 40, 0, [[5, -46], [24, 0], [16, 46], [8, 0], [9, 24]], 6, '#F7FAFC', { t: 0.5, fr: 0.05, place: true });
const REST = path(82, 19, -6, [[8, -18], [20, 0], [10, 24]], 9, '#F7FAFC', { t: 0.5, fr: 0.05, place: true });
// red rails along both edges of a track
const rails = (slabs, w) => slabs.flatMap((s) => [-1, 1].map((k) => { const a = s.r[2] * Math.PI / 180, up = 0.42; return S([s.p[0] - Math.sin(a) * up, s.p[1] + Math.cos(a) * up, k * (w / 2 - 0.15)], [s.s[0], 0.4, 0.3], '#D6202C', { r: s.r, fr: 0.05 }); }));
// an inflatable pod: throws back whoever hits it
const bumperPod = (x, z) => [S([x, 2, z], [4.4, 4, 4.4], '#F28A2E', { kick: 15, bounce: 0.5, fr: 0.2, r: [0, 45, 0] }), S([x, 4.6, z], [2.8, 1.2, 2.8], '#FFD21F', { kick: 15, bounce: 0.5, fr: 0.2, r: [0, 45, 0] })];
// a bouncy castle: a floor and turrets that throw whoever lands on them
const castle = (x) => [
  slab(x - 7, 2.6, x + 8, 0.9, 13, '#FFD21F', { t: 1.2, kick: 13, bounce: 0.6, fr: 0.3 }), S([x - 1, 0.4, 0], [12, 0.8, 12.6], '#3FA7E0'),
  ...[-5.6, 5.6].flatMap((z) => [-5.6, 5.6].flatMap((d) => [S([x + d, 3.4, z], [2, 4, 2], '#E0387A', { kick: 12, bounce: 0.6, fr: 0.3 }), S([x + d, 5.8, z], [1.3, 0.9, 1.3], '#FFD21F', { r: [0, 45, 0] })])),
];

// moon base: a launch rail
const RAIL = path(0, 24, 0, [[4, -28], [26, 0], [12, 28], [16, 0], [10, 24]], 7, '#E4E8F0', { t: 0.5, fr: 0.03, place: true });

// the skyscraper: things sticking out of two facing towers. side -1 is the near tower (its wall at x = 0), 1 the far one (x = ALLEY).
// each slopes down towards the alley, so nobody ever comes to rest on one
const ALLEY = 17;
const jut = (side, y, reach, w, z, tilt, t, c, o = {}) => { const a = tilt * Math.PI / 180, x = side < 0 ? Math.cos(a) * reach / 2 : ALLEY - Math.cos(a) * reach / 2; return S([x, y - Math.sin(a) * reach / 2, z], [reach, t, w], c, { fr: 0.12, ...o, r: [0, 0, side * tilt] }); };
// a striped awning: one bouncy sheet (seams between strips would throw him sideways); the stripes are only painted on
const AWN = 14, awning = (side, y) => jut(side, y, 5.4, AWN, 0, 28, 0.35, '#F7FAFC', { kick: 13, bounce: 0.5 });
const stripes = (side, y, c) => [-3, -2, -1, 0, 1, 2, 3].map((k) => jut(side, y, 5.44, 1, k * 2, 28, 0.41, c));
// a window cleaner's platform, hung badly, with its ropes
const cradle = (side, y, z) => [jut(side, y, 5, 12, z, 36, 0.4, '#F7B955', { fr: 0.01, bounce: 0.25 }), ...[-5.6, 5.6].map((d) => S([side < 0 ? 3.4 : ALLEY - 3.4, y + 9, z + d], [0.1, 20, 0.1], '#3A3A44'))];

// the factory: a chute onto three conveyor belts, one below the other and running to and fro. [from x, to x, top y, m/s]
const CHUTE = path(0, 34, 0, [[4, -38], [12, 0], [9, 38]], 5.4, '#8B95A1', { t: 0.5, fr: 0.05, place: true }), OUT = CHUTE.end;
const BELTS = [[OUT[0] - 0.2, 48, +(OUT[1] - 0.06).toFixed(3), 11], [33, 57.1, 12, -12], [22.4, 64, 4, 15]];
const belt = ([a, b, y, v]) => [S([(a + b) / 2, y - 0.3, 0], [b - a, 0.6, 6], '#2A2E3A', { place: true, belt: v, fr: 0.7 }), ...[-1, 1].map((k) => S([(a + b) / 2, y - 0.05, k * 3.2], [b - a, 0.9, 0.4], '#2F6FB8')),
  // legs behind the guards, clear of the belts below; none in front, where they'd stand between Buckle and the camera
  ...Array.from({ length: 3 }, (_, k) => a + 3 + (b - a - 6) * k / 2).map((x) => S([x, y / 2 - 0.2, -3.9], [0.4, y - 0.4, 0.4], '#5A6470'))];

// a shop's awning over the pavement
const jutSign = (x, y) => S([x, y, 0], [2.6, 0.3, 16], '#D6202C', { r: [0, 0, 24], kick: 10, bounce: 0.5, fr: 0.2 });

// goals: the first three not yet done are shown; new ones go at the end (what's done is saved by position)
export const MAPS = [
  {
    id: 'stairs', name: 'Grand Stairs', price: 0, pay: 1, blurb: 'Forty steps of civic architecture.',
    sky: ['#7EC0EE', '#D8ECF8'], fog: ['#CFE6F4', 40, 140], ground: '#8FBF5A',
    start: [-6, 12, 0], tilt: 0, focus: [17, 5, 0], view: [15, 22, 40],
    statics: [
      S([-7, 6, 0], [14, 12, 10], '#C9C3B8', { place: true }),                              // the top terrace
      ...stairs(0, 12, 24, 0.75, 0.42, 10, '#D8D2C6', '#CFC8BB'),                           // 24 steps down to y = 1.9
      S([32, 0.9, 0], [28, 2, 16], '#B9B3A8', { place: true }),                             // the plaza
      S([47, 2.6, 0], [2, 3.4, 16], '#A39C90'),                                             // the wall at the end
      S([62, 9, 0], [14, 18, 34], '#D8D2C6'), S([62, 18.6, 0], [16, 1.4, 36], '#B9B3A8'),   // the town hall behind it
      ...[-12, -7, 7, 12].map((z) => S([53.6, 8.5, z], [1.6, 17, 1.6], '#F1ECE0')), S([54.8, 3.2, 0], [0.5, 6.4, 4], '#7A4A30'),
      S([20, -0.5, 0], [140, 1, 80], '#8FBF5A', { place: true }),                           // grass
      S([9, 8, -5.6], [20, 0.5, 0.4], '#9C958A', { r: [0, 0, -29] }),                       // balustrades
      S([9, 8, 5.6], [20, 0.5, 0.4], '#9C958A', { r: [0, 0, -29] }),
    ],
    props: [{ id: 'spring', x: 18.9, z: 0 }, { id: 'glass', x: 27, z: 0 }, { id: 'tnt', x: 33, z: 0 }, { id: 'tnt', x: 33, z: 1.5 }, { id: 'barrel', x: 35, z: -1.5 }, { id: 'barrel', x: 31, z: -3 }, { id: 'pins', x: 39, z: 0 }],
    decor: 'city', dust: ['#C8C0B0', '#A8A090', '#E0D8C8'],
    goals: [{ t: 'dmg', n: 800, pay: 150 }, { t: 'bones', n: 2, pay: 200 }, { t: 'hit', n: 150, pay: 250 }, { t: 'flip', n: 1, pay: 300 }, { t: 'top', n: 80, pay: 400 }, { t: 'dmg', n: 5000, pay: 800 }],
  },
  {
    id: 'megaramp', name: 'Mega Ramp', price: 1500, pay: 1.25, blurb: 'A forty-metre drop-in, a kicker and a very wide gap.',
    sky: ['#F2A65A', '#FBE3B8'], fog: ['#F6D7A8', 50, 170], ground: '#C9A66B',
    start: [-4, 30, 0], tilt: 0, focus: [36, 6, 0], view: [30, 26, 52],
    statics: [
      S([-4.5, 15, 0], [13, 30, 8], '#7A8794', { place: true }),                         // the tower, flat on top
      // drop-in: 45 degrees down, a long curve to flat, a run-out, then a kicker that bends up to 30 degrees
      ...withPosts(path(2, 30, 0, [[3, -45], [22, 0], [14, 45], [5, 0], [6, 30]], 6, '#E8E4DC', { fr: 0.05 }), '#5E6873'),
      S([62, 2, 0], [16, 4, 10], '#8A6A4A', { place: true }),                             // landing deck across the gap
      slab(70, 4, 79, 0, 10, '#8A6A4A', { place: true }),
      // a billboard standing on the deck, right where a good jump comes down
      S([68, 10, 0], [0.6, 9, 9.6], '#F4F1E8'), S([67.65, 12.6, 0], [0.12, 2, 9], '#C8372B'), S([67.65, 8.2, 0], [0.12, 1.2, 7], '#2F6FB8'),
      S([68.2, 4.9, -4], [0.4, 1.8, 0.4], '#5E6873'), S([68.2, 4.9, 4], [0.4, 1.8, 0.4], '#5E6873'),
      S([45, -0.5, 0], [200, 1, 90], '#C9A66B', { place: true }),                         // desert floor
      S([100, 3, 0], [3, 7, 20], '#7A4A30'),                                              // a barn wall to end it
    ],
    props: [{ id: 'wall', x: 60, z: 0 }, { id: 'tyres', x: 57, z: 2.5 }, { id: 'car', x: 84, z: -1, yaw: 90 }, { id: 'van', x: 90, z: 1.5, yaw: 90 }],
    trail: [[5, 1.3], [18, -1.3]], decor: 'desert', dust: ['#D8B880', '#C09A60', '#E8D0A0'],
    goals: [{ t: 'dmg', n: 2500, pay: 400 }, { t: 'head', n: 500, pay: 400 }, { t: 'bones', n: 3, pay: 500 }, { t: 'air', n: 3, pay: 600 }, { t: 'hit', n: 2000, pay: 700 }, { t: 'dmg', n: 7000, pay: 900 }],
  },
  {
    id: 'quarry', name: 'Quarry Cliffs', price: 4000, pay: 1.5, blurb: 'A forty-metre rock face with ledges to bounce off.',
    sky: ['#9FC4D8', '#E4EEF2'], fog: ['#D8E2E6', 45, 160], ground: '#B8A890',
    start: [-6, 40, 0], tilt: 0, focus: [20, 18, 0], view: [18, 34, 58],
    statics: [
      S([-7, 20, 0], [18, 40, 16], '#9A8F80', { place: true }),                           // the clifftop
      ...path(2, 40, -10, [[2, -60], [7, 0], [3, 62], [5, 0], [2, -55], [8, 0], [3, 52], [5, 0], [2, -66], [10, 0], [4, 70], [16, 0]], 16, '#A89C8A', { t: 3, place: true }),
      S([4, 15, 0], [4, 30, 16], '#8E8374'), S([10, 14, 0], [8, 28, 16], '#968B7B'),        // rock behind the face
      S([17, 9.5, 0], [6, 19, 16], '#8E8374'), S([23.5, 8.5, 0], [7, 17, 16], '#968B7B'), S([29.5, 2.5, 0], [5, 5, 16], '#8E8374'),
      S([50, -0.5, 0], [180, 1, 90], '#B8A890', { place: true }),                         // the pit floor
      S([-7, 20, -11], [18, 40, 6], '#8E8374'), S([-7, 20, 11], [18, 40, 6], '#8E8374'),    // the cliff carries on either side
      S([94, 6, 0], [8, 12, 56], '#9A8F80'), S([101, 11, 0], [8, 22, 62], '#A89C8A'), S([109, 17, 0], [9, 36, 68], '#8E8374'),   // the far side of the pit
    ],
    props: [
      { id: 'rock', x: 11, z: -3 }, { id: 'rock', x: 23, z: 4 }, { id: 'rock', x: 40, z: -2 },
      { id: 'van', x: 58, z: 1, yaw: 70 }, { id: 'rock', x: 45, z: 5 },
    ],
    decor: 'quarry', dust: ['#B0A898', '#8A8478', '#D0C8B8'],
    goals: [{ t: 'dmg', n: 5000, pay: 700 }, { t: 'hit', n: 600, pay: 600 }, { t: 'bones', n: 4, pay: 800 }, { t: 'top', n: 110, pay: 900 }, { t: 'air', n: 3.5, pay: 900 }, { t: 'dmg', n: 9000, pay: 1400 }],
  },
  {
    id: 'rush', name: 'Rush Hour', price: 7000, pay: 1.75, blurb: 'A steep street into a busy road. The buses never stop.',
    sky: ['#F4B27A', '#FBE6CE'], fog: ['#F2D8BE', 50, 170], ground: '#6E7A5A',
    start: [-8, 25, 0], tilt: 0, focus: [48, 12, 0], view: [66, 58, 62],
    statics: [
      S([-8, 12.5, 0], [12, 25, 12], '#8A8F98', { place: true }),                         // the hilltop
      ...path(-2, 25, 0, [[4, -14], [66, 0], [6, 14], [40, 0]], 12, '#4A4A52', { t: 2, place: true, fr: 0.12 }),
      ...path(-2, 25.12, 0, [[4, -14], [66, 0], [6, 14], [40, 0]], 2, '#B9B4AA', { t: 2, z: 7, place: true }),   // pavements
      ...path(-2, 25.12, 0, [[4, -14], [66, 0], [6, 14], [40, 0]], 2, '#B9B4AA', { t: 2, z: -7, place: true }),
      S([86, 7.02, 0], [14, 1.6, 88], '#4A4A52', { place: true }),                        // the cross street, level with ours
      ...[-1, 1].flatMap((s) => [S([86, 14.4, s * 36], [18, 3, 16], '#8A8F98'), S([78, 10.4, s * 36], [2, 5.2, 16], '#8A8F98'), S([94, 10.4, s * 36], [2, 5.2, 16], '#8A8F98')]),   // a tunnel at each end
      S([97, 6.4, 0], [8, 2.9, 56], '#B9B4AA', { place: true }), S([101, 13.4, 0], [6, 12, 40], '#C98F6A'), jutSign(97.6, 13.2), // the far pavement and a shop
      S([92, 3.1, 0], [42, 6.2, 88], '#6A6A72'),                                          // what the streets stand on
      ...Array.from({ length: 11 }, (_, k) => {                                           // and the hill under the slope
        const x = 2 + k * 6, top = 24.51 - (x + 6 - 1.96) * 0.2493 - 2.3;
        return S([x + 3, top / 2, 0], [6, top, 16], '#6A6A72');
      }),
      S([50, -0.5, 0], [200, 1, 120], '#6E7A5A'),
    ],
    props: [
      { id: 'car', x: 12, z: 4.6 }, { id: 'car', x: 22, z: -4.6 }, { id: 'van', x: 34, z: 4.4 }, { id: 'car', x: 47, z: -4.6 },
      { id: 'car', x: 58, z: 4.6 }, { id: 'bus', x: 82.8, z: -20, y: 7.84, drive: 13, loop: [-40, 40] }, { id: 'car', x: 82.8, z: 7, y: 7.84, drive: 13, loop: [-40, 40] }, { id: 'van', x: 82.8, z: 34, y: 7.84, drive: 13, loop: [-40, 40] },
      { id: 'van', x: 89.2, z: 12, y: 7.84, drive: -14, loop: [-40, 40] }, { id: 'car', x: 89.2, z: -15, y: 7.84, drive: -14, loop: [-40, 40] }, { id: 'bus', x: 89.2, z: 38, y: 7.84, drive: -14, loop: [-40, 40] },
      { id: 'glass', x: 95.5, z: 0 }, { id: 'boost', x: 73, z: 0 },
      // roadworks on the way down: clear if you go straight, and ten coins for every cone you don't
      ...[[8, 1.4], [30, -1.4], [52, 1.4]].flatMap(([x, z]) => [0, 1, 2, 3, 4].map((k) => ({ id: 'cone', x: x + k * 2.2, z }))),
    ],
    decor: 'street', dust: ['#7A7A80', '#5A5A60', '#A0A0A8'],
    goals: [{ t: 'dmg', n: 5000, pay: 700 }, { t: 'hit', n: 2000, pay: 800 }, { t: 'head', n: 1500, pay: 700 }, { t: 'top', n: 85, pay: 900 }, { t: 'flip', n: 1, pay: 1000 }, { t: 'dmg', n: 10000, pay: 1500 }, { t: 'cones', n: 5, pay: 900 }],
  },
  {
    id: 'bowl', name: 'Bowling Alley', price: 9500, pay: 2, blurb: 'One lane, ten pins, no ball. Guess who.',
    sky: ['#16323E', '#2F7F8C'], fog: ['#1F4E5A', 70, 220], ground: '#3A2A4A',
    cam: 1.15, from: [-6, 3.4, 0.8], start: [-6, 27, 0], tilt: 0, focus: [38, 12, 0], view: [26, 30, 50],
    statics: [
      S([-6.5, 13.5, 0], [13, 27, 9], '#2A5A66', { place: true }),
      ...LANE, ...LANE.flatMap((s) => [-1, 1].map((k) => { const a = s.r[2] * Math.PI / 180; return S([s.p[0] - Math.sin(a) * 0.5, s.p[1] + Math.cos(a) * 0.5, k * 4.85], [s.s[0], 1, 0.7], '#E0387A', { r: s.r, fr: 0.03, bounce: 0.4 }); })),   // bumpers up: beginners' night
      S([FOUL[0] + 6, FOUL[1] - 0.8, 0], [12, 1.6, 11], '#C98F4E', { place: true, fr: 0.2 }),                          // the pin deck
      S([FOUL[0] + 6, FOUL[1] / 2 - 0.8, 0], [12, FOUL[1] - 1.6, 11], '#2A5A66'),
      S([FOUL[0] - 14, FOUL[1] / 2 - 0.4, 0], [28, FOUL[1] - 0.9, 8], '#2A5A66'),
      S([FOUL[0] + 13, 9, -7], [26, 18, 1], '#3B8896'), S([FOUL[0] + 13, 1.5, 7], [26, 3, 1], '#3B8896'),                                       // the machine the pins live in
      S([FOUL[0] + 26, 9, 0], [1, 18, 15], '#F7B955', { bounce: 0.4 }),                                                 // and the back of it
      S([50, -0.5, 0], [260, 1, 140], '#3A2A4A', { place: true }),
    ],
    props: [...RACK, { id: 'tnt', x: +(FOUL[0] + 17).toFixed(2), z: -2, y: 0 }, { id: 'tnt', x: +(FOUL[0] + 20).toFixed(2), z: 1.5, y: 0 }, { id: 'tyres', x: +(FOUL[0] + 22).toFixed(2), z: -3, y: 0 }, { id: 'boost', x: +(FOUL[0] - 18).toFixed(2), z: 0 }],
    trail: [[4, 1.8], [22, -1.8]], decor: 'bowl', dust: ['#F7FAFC', '#E0AC68', '#E0387A'],
    goals: [{ t: 'dmg', n: 5000, pay: 800 }, { t: 'pins', n: 7, pay: 800 }, { t: 'hit', n: 1500, pay: 900 }, { t: 'tnt', n: 1, pay: 900 }, { t: 'pins', n: 10, pay: 1500 }, { t: 'dmg', n: 11000, pay: 1800 }],
  },
  {
    id: 'site', name: 'Construction Site', price: 12000, pay: 2.5, blurb: 'Hard hats required. Not provided.',
    sky: ['#8FB8DE', '#DCEAF4'], fog: ['#D4E2EC', 45, 150], ground: '#A88A62',
    start: [-6, 14, 0], tilt: 0, focus: [27, 3, 0], view: [25, 25, 50], deep: 5,
    statics: [
      S([-7, 7, 0], [14, 14, 12], '#B9B4AA', { place: true }),                            // a half-built floor, open at the end
      S([-7, 3.5, 0], [13.6, 0.3, 11.6], '#A39C90'),
      ...[2.5, 6.5, 10.5].flatMap((x) => [S([x, 4.6, -2.6], [0.12, 9.2, 0.12], '#C8C8D0'), S([x, 4.6, 2.6], [0.12, 9.2, 0.12], '#C8C8D0')]), // scaffold poles
      slab(2.4, 5.6, 11, 3.8, 5.4, '#B8834A', { t: 0.16, fr: 0.08, place: true }),         // scaffold planks, not quite level
      slab(2.4, 10.2, 11, 8.2, 5.4, '#B8834A', { t: 0.16, fr: 0.08, place: true }),
      slab(14, 0, 22, 3, 5, '#8A6A4A', { fr: 0.08, place: true }),                        // a muddy ramp: slide back and the pad sends you up again
      ...[['#D6202C', 1.5, -7], ['#1F3FB5', 1.5, 0], ['#F7B955', 1.5, 7], ['#2E9C5A', 4.5, -4], ['#E8DCC4', 4.5, 4], ['#D6202C', 7.5, 0]].map(([c, y, z]) => S([58, y, z], [3, 2.9, 6.8], c)),   // stacked site offices
      S([24, 1.5, 0], [4, 3, 5], '#8A6A4A', { place: true }),
      S([34, -4.5, 0], [12, 1, 12], '#5E4A36', { place: true }),                          // the foundation pit, 4 m deep
      S([34, -2.5, 9.5], [12, 5, 7], '#A88A62', { place: true }), S([34, -2.5, -9.5], [12, 5, 7], '#A88A62', { place: true }),
      S([4, -2.5, 0], [48, 5, 26], '#A88A62', { place: true }), S([70, -2.5, 0], [60, 5, 26], '#A88A62', { place: true }),
      S([40, -2.5, 213], [500, 5, 400], '#A88A62'), S([40, -2.5, -213], [500, 5, 400], '#A88A62'), S([195, -2.5, 0], [190, 5, 26], '#A88A62'), S([-115, -2.5, 0], [190, 5, 26], '#A88A62'),
    ],
    props: [
      { id: 'girder', x: 5, z: -1.6, y: 5.1, tilt: -11.8 }, { id: 'boost', x: 16.4, z: 0 }, { id: 'boost', x: 19.4, z: 0 }, { id: 'boost', x: 23.7, z: 0, y: 3 }, { id: 'wall', x: 25.6, z: 0, y: 3 },
      { id: 'ball', x: 31, z: 0, yaw: 0 }, { id: 'barrel', x: 44, z: 2 }, { id: 'barrel', x: 44, z: -1 }, { id: 'tnt', x: 34, z: 0, y: -4 }, { id: 'tnt', x: 37.6, z: 1.2, y: -4 }, { id: 'tnt', x: 37.6, z: -1.2, y: -4 },
    ],
    decor: 'site', dust: ['#A07850', '#806040', '#C09870'],
    goals: [{ t: 'tnt', n: 1, pay: 500 }, { t: 'dmg', n: 5000, pay: 900 }, { t: 'bones', n: 4, pay: 1000 }, { t: 'hit', n: 2200, pay: 1200 }, { t: 'tnt', n: 3, pay: 1400 }, { t: 'dmg', n: 12000, pay: 1800 }],
  },
  {
    id: 'ski', name: 'Ski Jump', price: 24000, pay: 3.5, blurb: 'Sixty metres of in-run. Nobody said anything about skis.',
    sky: ['#3F8FE0', '#CFE4F8'], fog: ['#D6E6F4', 90, 300], ground: '#C8D6E2',
    start: [-6, 62.5, 0], tilt: 0, focus: [68, 26, 0], view: [60, 72, 122],
    statics: [
      S([-8, 31.25, 0], [12, 62.5, 10], '#8A8F98', { place: true }),                     // the start hut's deck
      ...withPosts(path(-2, 62.5, 0, [[5, -36], [40, 0], [12, 30], [3, 0]], 6, '#F4F8FC', { t: 1.2, fr: 0.08, place: true }), '#5A6470'),
      ...path(51, 32.1, -8, [[8, -26], [44, 0], [16, 34], [60, 0]], 30, '#F4F8FC', { t: 16, fr: 0.08, place: true }),  // landing hill
      // sponsor boards, staggered so there is no clean line through
      ...[[114, 0, '#C8372B'], [126, -4.5, '#2F6FD8'], [126, 4.5, '#2F6FD8']].flatMap(([x, z, c]) => [S([x, 1.1, z], [0.6, 2.2, 6], c), S([x - 0.32, 1.3, z], [0.08, 0.7, 5], '#F4F8FC')]),
      S([80, -0.5, 0], [300, 1, 160], '#C8D6E2', { place: true }),                          // the valley floor
      S([166, 4, 0], [8, 8, 26], '#7A5230'), S([166, 8.6, 0], [9.5, 1.2, 27], '#5A3A22'),   // the lodge at the bottom
    ],
    props: [
      { id: 'barrel', x: 104, z: -2 }, { id: 'barrel', x: 104, z: 1 }, { id: 'tyres', x: 122, z: 0 },
      { id: 'wall', x: 138, z: 0 }, { id: 'car', x: 150, z: -2, yaw: 90 }, { id: 'barrel', x: 157, z: 3 }, { id: 'van', x: 158, z: -6, yaw: 0 },
    ],
    trail: [[6, 1.3], [20, -1.3], [34, 1.3]], decor: 'snow', dust: ['#FFFFFF', '#E4ECF4', '#CAD6E2'],
    goals: [{ t: 'dmg', n: 8000, pay: 1200 }, { t: 'hit', n: 1000, pay: 1000 }, { t: 'head', n: 1500, pay: 1000 }, { t: 'top', n: 125, pay: 1600 }, { t: 'air', n: 3, pay: 1600 }, { t: 'dmg', n: 13000, pay: 2500 }],
  },
  {
    id: 'pinball', name: 'Pinball Table', price: 45000, pay: 3.75, blurb: 'You are the ball. Steer for the bumpers.',
    sky: ['#1B1238', '#6A2C78'], fog: ['#4A2460', 70, 240], ground: '#2A1C44',
    cam: 1.4, from: [-3.6, 5, 3.8], start: [-6, 26, 0], tilt: 0, focus: [30, 12, 0], view: [22, 46, 50],
    statics: [
      S([-6, 13, 0], [12, 26, 16], '#3A2A5E', { place: true }),                            // the plunger lane
      ...path(0, 26, PT.a, [[60, 0]], 16, '#2F6FB8', { t: 1.5, fr: 0.04, place: true }),
      pin(30, 8.4, 60, 1.6, 0.8, 0, '#C8372B', { kick: 8, bounce: 0.5, fr: 0.04 }), pin(30, -8.4, 60, 1.6, 0.8, 0, '#C8372B', { kick: 8, bounce: 0.5, fr: 0.04 }), // rails
      ...bumper(16, 0.7, 45, '#E0387A'), ...bumper(23, -4, 45, '#38B8E0'), ...bumper(23, 4, 45, '#38B8E0'),
      ...bumper(30, -0.5, 45, '#E0387A'), ...bumper(37, -4.5, 45, '#38B8E0'), ...bumper(37, 4.5, 45, '#38B8E0'), ...bumper(43, 0.4, 45, '#E0387A'),
      pin(52, 5.6, 6.5, 1.1, 0.7, 28, '#F2C230', { kick: 18, bounce: 0.5, fr: 0.04 }), pin(52, -5.6, 6.5, 1.1, 0.7, -28, '#F2C230', { kick: 18, bounce: 0.5, fr: 0.04 }), // flippers
      S([80, -0.5, 0], [240, 1, 120], '#2A1C44', { place: true }),                         // the arcade floor
      S([84, 3, 0], [2, 6, 24], '#4A3A78'),                                                 // the cabinet's back wall
    ],
    props: [
      { id: 'pins', x: 66, z: 0 }, { id: 'tnt', x: 72, z: -2.5 }, { id: 'tnt', x: 72, z: 2.5 }, { id: 'glass', x: 77, z: 0 },
    ],
    decor: 'arcade', dust: ['#FFE27A', '#E0387A', '#38B8E0'],
    goals: [{ t: 'dmg', n: 8000, pay: 2000 }, { t: 'tnt', n: 2, pay: 1500 }, { t: 'bones', n: 4, pay: 1500 }, { t: 'head', n: 2500, pay: 2200 }, { t: 'top', n: 100, pay: 2200 }, { t: 'dmg', n: 14000, pay: 3500 }],
  },
  {
    id: 'kitchen', name: 'Giant Kitchen', price: 65000, pay: 5.5, blurb: 'Buckle is the size of a teaspoon. The floor is a long way down.',
    sky: ['#F6E3B4', '#FFF6DC'], fog: ['#FBEBC4', 90, 280], ground: '#E9DFC8',
    cam: 1.3, start: [-6, 34, 0], tilt: 0, focus: [42, 14, 0], view: [36, 46, 74],
    statics: [
      S([-7, 17, 0], [14, 34, 16], '#DDE6EA', { place: true }), S([-7, 23, 8.1], [13.4, 0.3, 0.3], '#9AA8B0'), S([-1.6, 27, 8.4], [0.5, 5, 0.5], '#7E8B94'), // the fridge
      ...BOARD, S([8, 9, 0], [4, 18, 7], '#E0533A'), S([8, 12, 3.55], [3, 5, 0.12], '#FFD93B'),                    // a cereal box props the board up
      slab(TOP[0] - 0.1, TOP[1], 68, TOP[1], 18, '#F4F0E6', { t: 1, fr: 0.12, place: true }),                      // the worktop
      S([(TOP[0] + 67) / 2, (TOP[1] - 1) / 2, 0], [67 - TOP[0], TOP[1] - 1, 16.4], '#5FA8A0'),                     // and the units under it
      S([33, TOP[1] - 0.09, 0], [8, 0.24, 6], '#FFE98A', { fr: 0.01, place: true }),                               // melted butter
      ...jelly(41, 3.4, '#D6203C', '#FF5A6E'), ...jelly(46, -3.6, '#3FA84A', '#7ADB6A'), ...jelly(52, 3.8, '#E88A1E', '#FFC04A'),
      S([56, TOP[1] + 2, -5], [6, 4, 3.4], '#C6CED6'), S([56, TOP[1] + 4.05, -5], [4.6, 0.12, 0.6], '#2A2A33'),    // the toaster
      slab(63, TOP[1], 68, TOP[1] + 1.7, 5, '#8A93A0', { t: 0.3, fr: 0.05, place: true }),                         // a spatula to fly off
      S([92, 5, -5], [2.4, 10, 7], '#3F6FD8'), S([90.75, 6, -5], [0.12, 4, 5.4], '#F7FAFC'),                       // more cereal, on the floor
      S([92, 5, 5], [2.4, 10, 7], '#E0533A'), S([90.75, 6, 5], [0.12, 4, 5.4], '#FFD93B'),
      S([141, 30, 0], [3, 60, 60], '#F7F3E4'), S([139.3, 23, 0], [0.6, 46, 24], '#7CC0B6'), S([138.8, 22, 9], [0.8, 1.6, 1.6], '#E0B040'),   // the kitchen door, shut
      S([104, 1.1, 0], [7, 2.2, 7], '#D6426A', { place: true }), S([104, 2.25, 0], [5.8, 0.12, 5.8], '#8A5A2E'),   // the cat's dinner
    ],
    props: [
      { id: 'boost', x: 57.5, z: 0 }, { id: 'mug', x: 60, z: 4 }, { id: 'can', x: 76, z: -1.5 }, { id: 'can', x: 76, z: 1.5 }, { id: 'can', x: 80, z: 0 }, { id: 'can', x: 80, z: -3.5 }, { id: 'can', x: 80, z: 3.5 },
      { id: 'glass', x: 86, z: 0 }, { id: 'mug', x: 97, z: 2 }, { id: 'mug', x: 97, z: -2 },
    ],
    trail: [[5, 2], [17, -2]], decor: 'kitchen', dust: ['#FFFFFF', '#FFE98A', '#D6203C'],
    goals: [{ t: 'dmg', n: 9000, pay: 2500 }, { t: 'head', n: 2500, pay: 2000 }, { t: 'bones', n: 4, pay: 2000 }, { t: 'air', n: 3.5, pay: 2800 }, { t: 'top', n: 95, pay: 2800 }, { t: 'dmg', n: 15000, pay: 4500 }],
  },
  {
    id: 'house', name: 'Condemned House', price: 130000, pay: 6.25, blurb: 'Four floors. None of them load-bearing.',
    sky: ['#8E9CC8', '#F6D9C0'], fog: ['#E8D4C8', 60, 200], ground: '#7C9A58',
    from: [-2.2, 0.8, 9.5], start: [-7, 32, 0], tilt: 0, focus: [11, 15, 0], view: [2, 27, 48],
    statics: [
      S([-7, 31.75, 0], [14, 0.5, 9], '#8A4A3A', { place: true }), S([-7, 15.75, 0], [13.4, 31.5, 8.4], '#C98A6A'),   // next door's roof
      ...path(0, 32, 0, [[3, -32], [3.2, 0]], 4, '#B8834A', { fr: 0.06, place: true, t: 0.2 }),                      // a plank across to the attic window
      ...HOUSE.flatMap(([y, wall], k) => [S([14.1, y + 3, -4.3], [20.4, 6, 0.4], wall), S([14.1, y + 0.25, -4.05], [20, 0.5, 0.12], '#F7F1E4'),
        ...(k ? [8.9, 13.8, 18.7].map((x) => S([x, y - 0.32, 0], [0.16, 0.3, 5], '#6E4A2C', { fr: 0.01, bounce: 0.3 })) : [])]),                   // wallpaper, skirting, and joists to hit on the way down
      S([4, 12, 0], [0.4, 24, 8.8], '#C9785A'), S([24.3, 15, 0], [0.5, 30, 8.8], '#C9785A'),
      S([14.1, 0.1, 0], [19.8, 0.2, 8.4], '#D8D2C4', { place: true }),                                                // kitchen tiles, on solid ground at last
      S([40, -0.5, 0], [320, 1, 200], '#7C9A58', { place: true }),
    ],
    props: [
      ...HOUSE.slice(1).flatMap(([y]) => Array.from({ length: 8 }, (_, k) => ({ id: 'board', x: +(5.5 + k * 2.44).toFixed(2), z: 0, y: y - 0.16 }))),
      { id: 'wardrobe', x: 17.5, z: -1.4, y: 24.02 }, { id: 'wardrobe', x: 20.5, z: -2, y: 18.02 }, { id: 'wardrobe', x: 8.5, z: -2.2, y: 12.02, yaw: 180 },
      { id: 'stove', x: 16, z: -2.4, y: 0.2 }, { id: 'stove', x: 12, z: 0.6, y: 6.02 }, { id: 'tnt', x: 10.5, z: 0.8, y: 0.2 }, { id: 'tnt', x: 18.5, z: 0, y: 0.2 }, { id: 'tnt', x: 21.5, z: -1, y: 0.2 },
    ],
    decor: 'house', dust: ['#D8D2C4', '#B98A54', '#F7F1E4'],
    goals: [{ t: 'dmg', n: 5000, pay: 2200 }, { t: 'bones', n: 4, pay: 2500 }, { t: 'tnt', n: 1, pay: 2500 }, { t: 'hit', n: 2000, pay: 3000 }, { t: 'flip', n: 2, pay: 3500 }, { t: 'dmg', n: 12000, pay: 6000 }],
  },
  {
    id: 'coaster', name: 'Broken Coaster', price: 200000, pay: 7, blurb: 'The middle bit is being repaired. Keep your arms inside.',
    sky: ['#4B8FD6', '#FCE3D2'], fog: ['#F6DCD0', 100, 300], ground: '#7DBB5E',
    cam: 1.3, start: [-6, 40, 0], tilt: 0, focus: [58, 16, 0], view: [54, 42, 88],
    statics: [
      S([-6.5, 39.5, 0], [13, 1, 9], '#C98F55', { place: true }),                          // the station
      ...[-11, -2].flatMap((x) => [-3.8, 3.8].map((z) => S([x, 19.5, z], [0.5, 39, 0.5], '#F7FAFC'))),
      ...withPosts(DROP, '#3F6FB8'), ...rails(DROP, 6), ...withPosts(REST, '#3F6FB8'), ...rails(REST, 9),
      ...castle(127),
      S([153, 1.2, -5], [3, 2.4, 5], '#C98F55'), S([153, 1.2, 5], [3, 2.4, 5], '#C98F55'),   // stalls behind
      S([168, 3, 0], [1.4, 6, 26], '#8A5AE0'),                                              // the fairground wall
    ],
    props: [
      { id: 'boost', x: 45, z: 0 }, { id: 'tnt', x: 141, z: 0 }, { id: 'tnt', x: 144, z: -1.4 }, { id: 'tnt', x: 144, z: 1.4 }, { id: 'pins', x: 158, z: 0 },
      { id: 'cactus', x: 163, z: -2.5 }, { id: 'cactus', x: 163, z: 2.5 }, { id: 'glass', x: 153, z: 0 },
    ],
    trail: [[6, 1.6], [22, -1.6]], decor: 'fair', dust: ['#FFD21F', '#E0387A', '#3FA7E0'],
    goals: [{ t: 'dmg', n: 9000, pay: 3000 }, { t: 'air', n: 3, pay: 2500 }, { t: 'tnt', n: 1, pay: 2500 }, { t: 'top', n: 120, pay: 3200 }, { t: 'flip', n: 2, pay: 3500 }, { t: 'dmg', n: 16000, pay: 5500 }],
  },
  {
    id: 'airport', name: 'Baggage Claim', price: 300000, pay: 8, blurb: 'Fragile. This way up. Neither applies.',
    sky: ['#6FB4E8', '#E4F1FA'], fog: ['#D8E8F2', 60, 190], ground: '#7FA85A',
    start: [-7, 36, 0], tilt: 0, focus: [40, 13, 0], view: [36, 38, 70],
    statics: [
      S([-5, 35.75, 0], [14, 0.5, 14], '#D9DEE4', { place: true }), S([-5, 17.7, 0], [13.6, 35.6, 13.6], '#B9C4CE'),   // the check-in hall floor
      S([-12.2, 38, 0], [0.4, 4, 14], '#F7FAFC'),
      // the luggage chute: down, level out through the sorting hall, and a kick at the loading door
      ...withPosts(path(2, 36, 0, [[4, -42], [24, 0], [8, 42], [9, 0], [5, 24], [1.5, 0]], 5, '#3A4452', { fr: 0.05, place: true }), '#7C8794'),
      ...[-1, 1].flatMap((s) => path(2, 36.5, 0, [[4, -42], [24, 0], [8, 42], [9, 0], [5, 24], [1.5, 0]], 0.3, '#F7B955', { fr: 0.05, z: s * 2.65, t: 0.8 })),
      S([40, -0.5, 0], [220, 1, 130], '#8B939C', { place: true }),                        // the tarmac
      // a parked plane, side on: body, windows, stripe, wing and tail
      S([84, 9.4, 0], [6, 10.4, 46], '#F7FAFC'), S([84, 15.1, 0], [4.4, 1, 44], '#F7FAFC'), ...Array.from({ length: 15 }, (_, k) => S([80.95, 11.4, -19.6 + k * 2.8], [0.12, 1.1, 1.2], '#1B2333')), S([80.95, 8, 0], [0.12, 1.6, 46], '#D6202C'),
      slab(66, 4.4, 81.5, 8.2, 11, '#C6CED6', { t: 0.5, place: true, fr: 0.01 }), S([73.5, 3.9, 0], [4.4, 1.9, 1.9], '#5A6470', { r: [0, 0, 14] }),
      S([84, 20, -20], [1, 10, 6], '#D6202C'), ...[-14, 14].map((z) => S([84, 2.1, z], [1, 4.2, 1], '#5A6470')),
      ...[-1, 1].flatMap((s) => [S([58, 6.2, s * 44], [16, 1.4, 14], '#D9DEE4'), S([50.8, 2.75, s * 44], [1.6, 5.5, 14], '#D9DEE4'), S([65.2, 2.75, s * 44], [1.6, 5.5, 14], '#D9DEE4')]),   // sheds the trains run through
      S([106, 11, 0], [6, 22, 70], '#B9C4CE'),
    ],
    props: [
      ...[[33.6, -0.8], [34.2, 0.8], [35.2, -1.4], [35.9, 0.1], [36.8, 1.4], [37.4, -0.6]].map(([x, z], k) => ({ id: 'case', x, z, yaw: k * 25 })),
      { id: 'tug', x: 53.6, z: -14, drive: 14, loop: [-46, 46] }, { id: 'tug', x: 53.6, z: 20, drive: 14, loop: [-46, 46] }, { id: 'tug', x: 59.4, z: 4, drive: -15, loop: [-46, 46] }, { id: 'tug', x: 59.4, z: -30, drive: -15, loop: [-46, 46] },
      { id: 'tnt', x: 64.2, z: 1.6, y: 0 }, { id: 'tnt', x: 64.2, z: -1.6, y: 0 }, { id: 'tnt', x: 79.6, z: 0.4 }, { id: 'barrel', x: 64.4, z: 3.6, y: 0 }, { id: 'barrel', x: 64.4, z: -3.6, y: 0 },
    ],
    decor: 'airport', dust: ['#8B939C', '#C6CED6', '#5A6470'],
    goals: [{ t: 'dmg', n: 6000, pay: 3000 }, { t: 'air', n: 4, pay: 3500 }, { t: 'hit', n: 2500, pay: 4000 }, { t: 'tnt', n: 1, pay: 4000 }, { t: 'top', n: 110, pay: 5000 }, { t: 'dmg', n: 14000, pay: 8000 }],
  },
  {
    id: 'moon', name: 'Moon Base', price: 420000, pay: 9, blurb: 'Half the gravity. All of the momentum.',
    sky: ['#0B1026', '#2B3358'], fog: ['#2B3358', 120, 380], ground: '#A4A8B6', g: -4.6,
    cam: 1.5, start: [-6, 24, 0], tilt: 0, focus: [62, 12, 0], view: [58, 40, 86],
    statics: [
      S([-6.5, 23.5, 0], [13, 1, 10], '#C6CCD8', { place: true }), S([-7, 11.5, 0], [10, 23, 8], '#E4E8F0'), S([-7, 18, 4.1], [7, 3, 0.3], '#D6202C'),
      ...withPosts(RAIL, '#5A6470'), ...rails(RAIL, 7),
      S([60, -0.4, 0], [320, 1, 160], '#A4A8B6', { place: true }),                          // the surface
      ...bumperPod(90, 0), ...bumperPod(101, -6), ...bumperPod(101, 6),                     // inflatable pods
      S([118, 5, 0], [5, 10, 5], '#E0B040'), S([118, 11.5, 0], [3.4, 3, 3.4], '#C6CCD8'),   // the lander
      ...[-3.4, 3.4].flatMap((z) => [-3.4, 3.4].map((x) => S([118 + x, 1.5, z], [0.5, 3, 0.5], '#5A6470'))),
      S([140, 14, 0], [7, 28, 9], '#F7FAFC'), S([140, 26, 0], [7.2, 3, 9.2], '#D6202C'), S([140, 31, 0], [4, 6, 5], '#D6202C'),   // tomorrow's rocket
      S([140, 4, 7], [5, 8, 5], '#D6202C'), S([140, 4, -7], [5, 8, 5], '#D6202C'),
    ],
    props: [
      { id: 'boost', x: 46, z: 0 }, { id: 'boost', x: 53, z: 0 }, { id: 'glass', x: 110, z: 0 }, { id: 'tnt', x: 113, z: 0 }, { id: 'tnt', x: 113, z: 2 }, { id: 'tnt', x: 113, z: -2 },
      { id: 'tnt', x: 133, z: -2 }, { id: 'tnt', x: 133, z: 2 }, { id: 'barrel', x: 131, z: 0 }, { id: 'spring', x: 126, z: 0 },
      { id: 'tnt', x: 78.5, z: -0.6 }, { id: 'tnt', x: 78.5, z: 0.6 },   // where the first pod throws people back to
    ],
    trail: [[6, 1.5], [21, -1.5]], decor: 'moon', dust: ['#C6CCD8', '#A4A8B6', '#FFFFFF'],
    goals: [{ t: 'dmg', n: 8000, pay: 3500 }, { t: 'air', n: 6, pay: 3000 }, { t: 'tnt', n: 2, pay: 3500 }, { t: 'flip', n: 3, pay: 4000 }, { t: 'hit', n: 3000, pay: 4000 }, { t: 'dmg', n: 16000, pay: 7000 }],
  },
  {
    id: 'factory', name: 'Quality Control', price: 500000, pay: 9, blurb: 'Everything gets stamped. Rejects leave through the roof.',
    sky: ['#7FA9C4', '#F6E3C0'], fog: ['#E8DCC4', 90, 260], ground: '#8A8F98', time: 21,
    from: [-3.4, 2.7, 6.4], start: [-6, 34, 0], tilt: 0, focus: [44, 15, 0], view: [40, 33, 76],
    statics: [
      S([-5, 33.75, 0], [13, 0.5, 9], '#D9DEE4', { place: true }), S([-7, 16.7, 0], [8, 33.4, 7], '#B5593F'), S([-11.3, 36, 0], [0.4, 4, 9], '#F7FAFC'),   // the office
      ...withPosts(CHUTE, '#5A6470'), ...rails(CHUTE, 5.7),
      ...BELTS.flatMap(belt),
      S([60.5, 20.5, 0], [7, 19, 9], '#2E9C5A'), S([60.5, 30.4, 0], [5, 1, 7], '#C6CED6'), S([56.9, 25, 0], [0.2, 3, 6], '#F7FAFC'),   // a mixing vat: the end of the top belt
      S([20.6, 8.5, 0], [4, 8, 7], '#F2C230'), S([22.65, 10, 0], [0.12, 2, 5], '#1B2333'),                                    // the foreman's cabin: the end of the middle one
      S([40, -0.5, 0], [230, 1, 110], '#8A8F98', { place: true }),
      // the yard: a skip for the rejects, and what's parked round it
      S([97, 1.6, 0], [0.4, 3.2, 9], '#D6202C'), S([109, 2.4, 0], [0.4, 4.8, 9], '#D6202C'), S([103, 1.6, -4.5], [12, 3.2, 0.4], '#D6202C'), S([103, 0.7, 4.5], [12, 1.4, 0.4], '#D6202C'),
      S([117, 6, 0], [5, 12, 14], '#B9C4CE'), S([114.4, 8, 0], [0.2, 4, 10], '#2F6FB8'),
    ],
    // the top row keeps strict time (beat: where in it each one starts); the rest have a sensor and wait for him
    press: { w: 3.6, d: 5, lift: 4.4, gap: 0.2, every: 1.6 },
    presses: [{ x: OUT[0] + 8, y: OUT[1], beat: 0 }, { x: OUT[0] + 18, y: OUT[1], beat: 0.9 }, { x: 43, y: 12 }, { x: 38, y: 4 }, { x: 53, y: 4 }],
    ejector: { x: 66.1, y: 4, w: 3.6, d: 6, push: [12.4, 15, 0] },
    props: [
      { id: 'tnt', x: 100, z: -1.4 }, { id: 'tnt', x: 103, z: 0.2 }, { id: 'tnt', x: 106, z: -1 }, { id: 'barrel', x: 101.5, z: 2.5 }, { id: 'barrel', x: 105, z: -3 },
      { id: 'glass', x: 112, z: 0 }, { id: 'cone', x: 84, z: 2 }, { id: 'cone', x: 84, z: -2 }, { id: 'cone', x: 88, z: 0 },
    ],
    trail: [[4, 1.4]], decor: 'factory', dust: ['#C6CED6', '#F2C230', '#8B95A1'],
    goals: [{ t: 'stamp', n: 2, pay: 3200 }, { t: 'dmg', n: 9000, pay: 3500 }, { t: 'reject', n: 1, pay: 4000 }, { t: 'tnt', n: 2, pay: 4500 }, { t: 'stamp', n: 4, pay: 6000 }, { t: 'dmg', n: 20000, pay: 8500 }],
  },
  {
    id: 'tower', name: 'Skyscraper', price: 600000, pay: 10, blurb: 'Ninety metres, straight down, with plenty to hit on the way.',
    sky: ['#3E7CC4', '#FBD9B0'], fog: ['#F0D4B8', 130, 380], ground: '#4A4A52',
    cam: 1.15, from: [-1.2, 2.6, 6.6], lane: { below: 90.5, x: [3, ALLEY - 3], z: 11 }, start: [-10, 90, 0], tilt: 0, focus: [9, 50, 0], view: [-40, 82, 92],
    statics: [
      S([-9, 45, 0], [18, 90, 13], '#C9785A', { place: true }),                            // the near tower
      S([ALLEY + 9, 58, 0], [18, 116, 19], '#5F87A8'),                                     // the far one, taller
      awning(1, 77), ...cradle(-1, 65, 0), awning(1, 52), jut(-1, 39, 5, 13, 0, 34, 0.6, '#E8DCC4', { fr: 0.01, bounce: 0.25 }), ...cradle(1, 27, 0), awning(-1, 14),
      S([ALLEY / 2, 44.5, -16], [ALLEY, 79, 14], '#D8C3A0'), ...[1.5, ALLEY - 1.5].map((x) => S([x, 2.5, -16], [3, 5, 14], '#D8C3A0')),   // a building closes off the back, with the road through it
      S([8, -0.5, 0], [150, 1, 90], '#4A4A52', { place: true }),                            // the street
      S([1.5, 0.1, 0], [3, 0.3, 40], '#B9B4AA'), S([ALLEY - 1.5, 0.1, 0], [3, 0.3, 40], '#B9B4AA'),
    ],
    props: [
      { id: 'tnt', x: 1.5, z: 2, y: 0.25 }, { id: 'tnt', x: 15.5, z: -3, y: 0.25 }, { id: 'barrel', x: 15.5, z: 4, y: 0.25 },
      { id: 'bus', x: 5.7, z: -10, y: 0.02, drive: 13, loop: [-30, 44] }, { id: 'car', x: 5.7, z: 27, y: 0.02, drive: 13, loop: [-30, 44] },
      { id: 'van', x: 11.3, z: 20, y: 0.02, drive: -14, loop: [-30, 44] }, { id: 'car', x: 11.3, z: -17, y: 0.02, drive: -14, loop: [-30, 44] },
    ],
    paint: [...stripes(1, 77, '#D6202C'), ...stripes(1, 52, '#1F3FB5'), ...stripes(-1, 14, '#2E9C5A')],
    decor: 'tower', dust: ['#D8C8B8', '#9AA6B4', '#F7FAFC'],
    goals: [{ t: 'dmg', n: 18000, pay: 4500 }, { t: 'air', n: 3.5, pay: 4000 }, { t: 'top', n: 130, pay: 4500 }, { t: 'flip', n: 2, pay: 5000 }, { t: 'head', n: 5000, pay: 5000 }, { t: 'dmg', n: 28000, pay: 9000 }],
  },
];
// what each goal asks for, for the screens
export function goalText(g) {
  const n = g.n.toLocaleString('en-US');
  return { dmg: `Deal ${n} damage in one run`, bones: g.n >= 4 ? 'Break every bone' : `Break ${n} bones in one run`, hit: `Land a single hit of ${n}`,
    head: `${n} damage to the head`, tnt: g.n > 1 ? `Set off ${n} TNT crates in one run` : 'Set off a TNT crate',
    air: `Stay in the air for ${n} seconds`, flip: g.n > 1 ? `Flip ${n} times in one jump` : 'Do a flip', top: `Reach ${n} km/h`, cones: `Hit ${n} cones in one run`, stamp: `Get stamped ${n} times in one run`, reject: 'Reach the end of the line and get rejected', pins: g.n > 9 ? 'Bowl a strike' : `Knock down ${n} pins` }[g.t];
}
export const mapById = (id) => MAPS.find((m) => m.id === id) || MAPS[0];
