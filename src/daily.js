// The daily challenge: one map, one ride (lent for the day, owned or not) and a damage target, the same for
// everyone on the same date. Beating it pays once a day, more for days in a row.
import { MAPS, mapById } from './maps.js';
import { VEHICLES } from './vehicles.js';

// damage each ride does on each map with the starting launch power when nobody touches the controls
// (measured); the target sits a third above it, so it takes a good bail, some steering or a few props
const PASSIVE = {
  stairs: { cart: 1498, bin: 1647, bike: 1683, chair: 3504, hopper: 2351, kart: 1297, sofa: 1657, tub: 5701, ejector: 2278, glider: 3060, rocket: 5757, dodgem: 1027, cannon: 1950 },
  megaramp: { cart: 3218, bin: 4327, bike: 4427, chair: 3710, hopper: 3034, kart: 4011, sofa: 3629, tub: 2460, ejector: 3476, glider: 9631, rocket: 9195, dodgem: 3785, cannon: 6792 },
  quarry: { cart: 4563, bin: 4939, bike: 4853, chair: 5219, hopper: 6882, kart: 4312, sofa: 2800, tub: 3991, ejector: 5344, glider: 12643, rocket: 9395, dodgem: 3694, cannon: 6127 },
  rush: { cart: 3050, bin: 5468, bike: 7156, chair: 5308, hopper: 3629, kart: 6439, sofa: 6899, tub: 8221, ejector: 4900, glider: 6718, rocket: 9248, dodgem: 5505, cannon: 5740 },
  site: { cart: 4084, bin: 9083, bike: 7883, chair: 1790, hopper: 7891, kart: 13272, sofa: 5659, tub: 3857, ejector: 7922, glider: 3859, rocket: 2990, dodgem: 5299, cannon: 2287 },
  pinball: { cart: 4193, bin: 8542, bike: 11486, chair: 8709, hopper: 5560, kart: 7304, sofa: 7474, tub: 11227, ejector: 11821, glider: 5399, rocket: 12821, dodgem: 8272, cannon: 7768 },
  kitchen: { cart: 5034, bin: 5926, bike: 5242, chair: 3076, hopper: 4239, kart: 5002, sofa: 5880, tub: 5545, ejector: 5652, glider: 12087, rocket: 15220, dodgem: 5775, cannon: 3077 },
  coaster: { cart: 5946, bin: 5065, bike: 5787, chair: 6544, hopper: 2781, kart: 5499, sofa: 5817, tub: 5262, ejector: 5690, glider: 4273, rocket: 13844, dodgem: 6219, cannon: 8970 },
  airport: { cart: 5259, bin: 6180, bike: 4633, chair: 5207, hopper: 4192, kart: 4223, sofa: 4470, tub: 4522, ejector: 6920, glider: 8581, rocket: 8716, dodgem: 5668, cannon: 6274 },
  moon: { cart: 7764, bin: 10321, bike: 9255, chair: 8637, hopper: 8960, kart: 10918, sofa: 8352, tub: 6596, ejector: 7486, glider: 3212, rocket: 8237, dodgem: 6660, cannon: 3268 },
  tower: { cart: 22369, bin: 21262, bike: 10616, chair: 15934, hopper: 15802, kart: 19330, sofa: 16823, tub: 12235, ejector: 17701, glider: 20118, rocket: 20903, dodgem: 9981, cannon: 17192 },
  ski: { cart: 8634, bin: 1745, bike: 10066, chair: 4616, hopper: 6547, kart: 8376, sofa: 9291, tub: 8938, ejector: 9299, glider: 2846, rocket: 7202, dodgem: 8465, cannon: 4080 },
};
export function dayKey(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; }

export function dailyFor(day) {
  const h = hash('brakes ' + day), map = MAPS[h % MAPS.length], v = VEHICLES[(h >>> 8) % VEHICLES.length];
  const passive = PASSIVE[map.id]?.[v.id] ?? 2000;
  return { day, map: map.id, vehicle: v.id, mapName: map.name, vehicleName: v.name, target: Math.ceil(Math.max(1500, Math.min(map.id === 'tower' ? 28000 : 16000, passive * 1.35)) / 100) * 100 };
}
// days in a row including today if it is done, else up to yesterday
export function streak(sv, today) {
  if (!sv || !sv.day) return 0;
  if (sv.day === today) return sv.streak;
  const y = new Date(today + 'T12:00:00'); y.setDate(y.getDate() - 1);
  return sv.day === dayKey(y) ? sv.streak : 0;
}
export function dailyPay(d, st) { return Math.round(400 * mapById(d.map).pay) + 100 * Math.min(6, st); }
