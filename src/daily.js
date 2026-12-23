// The daily challenge: one map, one ride (lent for the day, owned or not) and a damage target, the same for
// everyone on the same date. Beating it pays once a day, more for days in a row.
import { MAPS, mapById } from './maps.js';
import { VEHICLES } from './vehicles.js';

// damage each ride does on each map with the starting launch power when nobody touches the controls
// (measured); the target sits a little above it, so it takes a good bail, some steering or a few props
const PASSIVE = {
  stairs: { cart: 1758, bin: 1587, bike: 1784, chair: 1384, kart: 2080, sofa: 1064, tub: 1561, rocket: 8481, cannon: 2115 },
  megaramp: { cart: 3209, bin: 2841, bike: 3364, chair: 2027, kart: 4169, sofa: 3072, tub: 3677, rocket: 12000, cannon: 6596 },
  quarry: { cart: 5705, bin: 6357, bike: 6852, chair: 5907, kart: 4513, sofa: 7816, tub: 5891, rocket: 7282, cannon: 6362 },
  rush: { cart: 6097, bin: 6874, bike: 6115, chair: 5529, kart: 9847, sofa: 6119, tub: 4073, rocket: 12000, cannon: 1441 },
  site: { cart: 3666, bin: 4025, bike: 3825, chair: 3243, kart: 3489, sofa: 2359, tub: 2201, rocket: 12000, cannon: 3178 },
  pinball: { cart: 8000, bin: 8000, bike: 5000, chair: 8000, kart: 6500, sofa: 7000, tub: 5000, rocket: 8000, cannon: 9500 },
  ski: { cart: 4062, bin: 6000, bike: 3500, chair: 3000, kart: 5000, sofa: 7000, tub: 4500, rocket: 12000, cannon: 5500 },
};
export function dayKey(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; }

export function dailyFor(day) {
  const h = hash('brakes ' + day), map = MAPS[h % MAPS.length], v = VEHICLES[(h >>> 8) % VEHICLES.length];
  const passive = PASSIVE[map.id]?.[v.id] ?? 2000;
  return { day, map: map.id, vehicle: v.id, mapName: map.name, vehicleName: v.name, target: Math.ceil(Math.min(12000, passive * 1.15) / 100) * 100 };
}
// days in a row including today if it is done, else up to yesterday
export function streak(sv, today) {
  if (!sv || !sv.day) return 0;
  if (sv.day === today) return sv.streak;
  const y = new Date(today + 'T12:00:00'); y.setDate(y.getDate() - 1);
  return sv.day === dayKey(y) ? sv.streak : 0;
}
export function dailyPay(d, st) { return Math.round(400 * mapById(d.map).pay) + 100 * Math.min(6, st); }
