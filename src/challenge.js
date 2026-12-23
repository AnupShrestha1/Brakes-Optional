// Challenge a friend: a run's map, ride, launch speed and props packed into a link, with its damage to beat.
// It all travels after the # in the address, so nothing is stored or sent anywhere, and there's nobody's name in it.
// Links can be edited by hand, so everything read back is looked up or clamped.
import { MAPS } from './maps.js';
import { VEHICLES } from './vehicles.js';
import { PROPS } from './props.js';

const MAX_PROPS = 18;
const num = (v, lo, hi, d = 0) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);

export function pack({ map, vehicle, kmh, damage, props }) {
  const d = [1, map, vehicle, Math.round(kmh), Math.round(damage), props.map((p) => [p.id, p.x, p.y, p.z, p.yaw || 0, p.tilt || 0])];
  return btoa(JSON.stringify(d)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function unpack(code) {
  try {
    if (!code || code.length > 4000) return null;
    const d = JSON.parse(atob(code.replace(/-/g, '+').replace(/_/g, '/')));
    if (!Array.isArray(d) || d[0] !== 1) return null;
    const map = MAPS.find((m) => m.id === d[1]), v = VEHICLES.find((x) => x.id === d[2]);
    if (!map || !v) return null;
    const props = (Array.isArray(d[5]) ? d[5] : []).slice(0, MAX_PROPS)
      .filter((p) => Array.isArray(p) && PROPS.some((q) => q.id === p[0] && !q.hidden))
      .map((p) => ({ id: p[0], x: num(p[1], -60, 260), y: num(p[2], -10, 80), z: num(p[3], -60, 60), yaw: num(p[4], -360, 360), tilt: num(p[5], -60, 60) }));
    return { friend: true, map: map.id, vehicle: v.id, mapName: map.name, vehicleName: v.name, kmh: Math.round(num(d[3], 10, 150, 40)), target: Math.round(num(d[4], 1, 200000, 1000)), st: { vehicle: v.id, power: 1, props } };
  } catch { return null; }
}
export const fromAddress = () => unpack((/[#&]c=([\w-]+)/.exec(location.hash) || [])[1]);
