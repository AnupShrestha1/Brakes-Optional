// The daily challenge: one map, one ride (lent for the day, owned or not) and a damage target, the same for
// everyone on the same date. Beating it pays once a day, more for days in a row.
import { MAPS, mapById } from './maps.js';
import { VEHICLES } from './vehicles.js';

// damage each ride does on each map with the starting launch power when nobody touches the controls
// (measured); the target sits a third above it, so it takes a good bail, some steering or a few props
const PASSIVE = {
  stairs: { cart: 1498, bin: 1647, bike: 1683, chair: 3504, hopper: 2351, kart: 1297, sofa: 1657, tub: 5694, ejector: 2278, glider: 3060, rocket: 5757, dodgem: 1027, loo: 4451, cannon: 1950, lawn: 2482 },
  megaramp: { cart: 3218, bin: 4327, bike: 4427, chair: 3710, hopper: 3034, kart: 4011, sofa: 3629, tub: 2460, ejector: 3476, glider: 9631, rocket: 9195, dodgem: 3785, loo: 4672, cannon: 6792, lawn: 4050 },
  quarry: { cart: 4563, bin: 4939, bike: 4853, chair: 5215, hopper: 6882, kart: 4312, sofa: 2800, tub: 3991, ejector: 5344, glider: 12643, rocket: 9395, dodgem: 3730, loo: 2615, cannon: 6127, lawn: 4245 },
  rush: { cart: 3050, bin: 5468, bike: 7156, chair: 5308, hopper: 3629, kart: 6439, sofa: 6899, tub: 8221, ejector: 4900, glider: 6718, rocket: 9248, dodgem: 5505, loo: 8879, cannon: 5740, lawn: 4209 },
  bowl: { cart: 5852, bin: 6647, bike: 4559, chair: 5367, hopper: 3193, kart: 4377, sofa: 4069, tub: 9153, ejector: 6713, glider: 4238, rocket: 9648, dodgem: 7325, loo: 8025, cannon: 7372, lawn: 6328 },
  site: { cart: 4084, bin: 4927, bike: 10680, chair: 1790, hopper: 7891, kart: 13272, sofa: 4142, tub: 3857, ejector: 4826, glider: 7065, rocket: 6386, dodgem: 5284, loo: 7659, cannon: 2855, lawn: 4487 },
  pinball: { cart: 4193, bin: 8542, bike: 11486, chair: 8709, hopper: 5560, kart: 7304, sofa: 7474, tub: 11227, ejector: 11821, glider: 5399, rocket: 12821, dodgem: 8272, loo: 13122, cannon: 7768, lawn: 8234 },
  kitchen: { cart: 5034, bin: 5926, bike: 5242, chair: 3076, hopper: 4239, kart: 5002, sofa: 5880, tub: 5545, ejector: 5652, glider: 12087, rocket: 15220, dodgem: 5745, loo: 2963, cannon: 3077, lawn: 2763 },
  house: { cart: 5001, bin: 4991, bike: 4637, chair: 8440, hopper: 5085, kart: 5152, sofa: 7567, tub: 6033, ejector: 6431, glider: 5784, rocket: 9315, dodgem: 6276, loo: 11650, cannon: 5573, lawn: 5547 },
  coaster: { cart: 5946, bin: 5065, bike: 5787, chair: 6544, hopper: 2781, kart: 5499, sofa: 5817, tub: 5262, ejector: 5690, glider: 4273, rocket: 13844, dodgem: 6219, loo: 8840, cannon: 8970, lawn: 6093 },
  airport: { cart: 7787, bin: 7259, bike: 4063, chair: 6911, hopper: 4192, kart: 7784, sofa: 6057, tub: 7158, ejector: 7897, glider: 7070, rocket: 8716, dodgem: 3682, loo: 4445, cannon: 6136, lawn: 6971 },
  moon: { cart: 7764, bin: 10321, bike: 9255, chair: 8637, hopper: 8960, kart: 10918, sofa: 8352, tub: 6596, ejector: 7486, glider: 3212, rocket: 8237, dodgem: 6660, loo: 14626, cannon: 3268, lawn: 8753 },
  factory: { cart: 12895, bin: 15634, bike: 15027, chair: 13386, hopper: 12807, kart: 13922, sofa: 13245, tub: 10487, ejector: 12058, glider: 14667, rocket: 15636, dodgem: 10836, loo: 19621, cannon: 12052, lawn: 14547 },
  tower: { cart: 22369, bin: 21262, bike: 10616, chair: 15934, hopper: 15802, kart: 19330, sofa: 16823, tub: 12235, ejector: 17701, glider: 20118, rocket: 20903, dodgem: 9981, loo: 15262, cannon: 17192, lawn: 14806 },
  ski: { cart: 8634, bin: 1745, bike: 10066, chair: 4616, hopper: 6614, kart: 8376, sofa: 9291, tub: 8938, ejector: 9299, glider: 2846, rocket: 7202, dodgem: 8465, loo: 13395, cannon: 4080, lawn: 5568 },
};
export function dayKey(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; }

export function dailyFor(day) {
  // a map joins the draw a day or so after it comes out, so nobody's challenge changes halfway through the day
  const h = hash('brakes ' + day), pool = day < '2026-12-31' ? MAPS.filter((m) => m.id !== 'factory') : MAPS, map = pool[h % pool.length], v = VEHICLES[(h >>> 8) % VEHICLES.length];
  const passive = PASSIVE[map.id]?.[v.id] ?? 2000;
  return { day, map: map.id, vehicle: v.id, mapName: map.name, vehicleName: v.name, target: Math.ceil(Math.max(1500, Math.min({ tower: 28000, factory: 21000 }[map.id] || 16000, passive * 1.35)) / 100) * 100 };
}
// days in a row including today if it is done, else up to yesterday
export function streak(sv, today) {
  if (!sv || !sv.day) return 0;
  if (sv.day === today) return sv.streak;
  const y = new Date(today + 'T12:00:00'); y.setDate(y.getDate() - 1);
  return sv.day === dayKey(y) ? sv.streak : 0;
}
export function dailyPay(d, st) { return Math.round(400 * mapById(d.map).pay) + 100 * Math.min(6, st); }
