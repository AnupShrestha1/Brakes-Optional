// The daily challenge: one map, one ride (lent for the day, owned or not) and a damage target, the same for
// everyone on the same date. Beating it pays once a day, more for days in a row.
import { MAPS, mapById } from './maps.js';
import { VEHICLES } from './vehicles.js';

// damage each ride does on each map with the starting launch power when nobody touches the controls
// (measured); the target sits a third above it, so it takes a good bail, some steering or a few props
const PASSIVE = {
  stairs: { cart: 2521, bin: 1201, bike: 2259, chair: 1150, kart: 1905, sofa: 1975, tub: 2261, rocket: 6709, cannon: 1950, hopper: 2997, ejector: 2530, glider: 11176 },
  megaramp: { cart: 2656, bin: 3238, bike: 3198, chair: 2107, kart: 3681, sofa: 2971, tub: 2532, rocket: 5849, cannon: 6596, hopper: 4044, ejector: 3098, glider: 9978 },
  quarry: { cart: 5690, bin: 6809, bike: 6234, chair: 5792, kart: 2677, sofa: 7702, tub: 5664, rocket: 9235, cannon: 6362, hopper: 5754, ejector: 6896, glider: 1045 },
  rush: { cart: 7865, bin: 6296, bike: 5579, chair: 5603, kart: 6357, sofa: 7520, tub: 5535, rocket: 11689, cannon: 5740, hopper: 5160, ejector: 5894, glider: 6145 },
  site: { cart: 3727, bin: 8412, bike: 4740, chair: 7442, hopper: 11314, kart: 6413, sofa: 3128, tub: 4611, ejector: 3788, glider: 2069, rocket: 5793, cannon: 4447 },
  pinball: { cart: 9517, bin: 1608, bike: 6938, chair: 9564, kart: 7277, sofa: 9154, tub: 8512, rocket: 4222, cannon: 10509, hopper: 6090, ejector: 5802, glider: 3762 },
  kitchen: { cart: 3675, bin: 6324, bike: 6154, chair: 5382, hopper: 7413, kart: 3925, sofa: 5700, tub: 5838, ejector: 5549, glider: 7538, rocket: 9974, cannon: 3077 },
  coaster: { cart: 7627, bin: 3585, bike: 5484, chair: 5197, kart: 6670, sofa: 5910, tub: 4180, rocket: 8721, cannon: 7723, hopper: 6260, ejector: 6366, glider: 10311 },
  moon: { cart: 7445, bin: 8659, bike: 9001, chair: 10636, hopper: 3957, kart: 8596, sofa: 10613, tub: 8183, ejector: 7207, glider: 9907, rocket: 7642, cannon: 2762 },
  tower: { cart: 21584, bin: 21001, bike: 12361, chair: 19003, hopper: 19248, kart: 21732, sofa: 13142, tub: 22794, ejector: 17611, glider: 17398, rocket: 18125, cannon: 17192 },
  ski: { cart: 3588, bin: 6992, bike: 5397, chair: 2942, kart: 4679, sofa: 3455, tub: 5517, rocket: 9140, cannon: 8826, hopper: 4934, ejector: 4881, glider: 2364 },
};
export function dayKey(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; }

export function dailyFor(day) {
  const h = hash('brakes ' + day), map = MAPS[h % MAPS.length], v = VEHICLES[(h >>> 8) % VEHICLES.length];
  const passive = PASSIVE[map.id]?.[v.id] ?? 2000;
  return { day, map: map.id, vehicle: v.id, mapName: map.name, vehicleName: v.name, target: Math.ceil(Math.max(1500, Math.min(map.id === 'tower' ? 26000 : 12000, passive * 1.35)) / 100) * 100 };
}
// days in a row including today if it is done, else up to yesterday
export function streak(sv, today) {
  if (!sv || !sv.day) return 0;
  if (sv.day === today) return sv.streak;
  const y = new Date(today + 'T12:00:00'); y.setDate(y.getDate() - 1);
  return sv.day === dayKey(y) ? sv.streak : 0;
}
export function dailyPay(d, st) { return Math.round(400 * mapById(d.map).pay) + 100 * Math.min(6, st); }
