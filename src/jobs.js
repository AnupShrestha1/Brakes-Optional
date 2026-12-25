// Jobs: three slips on the go at any time, each for a ride, a map or a feat, and a new one as soon as one is done.
// They only ask for what the player owns, so they never run out and always get something out of the garage.
// A job is { t, n, ride?, map?, sum?, got?, pay }: t is one of the run's results (as for map goals), sum means it
// adds up over runs, got is how far along it is.
import { MAPS, mapById } from './maps.js';
import { VEHICLES, vehicleById } from './vehicles.js';
import { medalTargets } from './medals.js';

const pickOf = (l) => l[Math.floor(Math.random() * l.length)];
const nice = (n) => { const s = n >= 20000 ? 1000 : n >= 2000 ? 500 : 50; return Math.max(s, Math.round(n / s) * s); };
export function makeJob(save, others = []) {
  const p = save.upg.power, own = MAPS.filter((m) => save.own.maps.includes(m.id)), rides = VEHICLES.filter((v) => save.own.vehicles.includes(v.id));
  const free = (l, k) => { const f = l.filter((x) => !others.some((o) => o[k] === x.id)); return pickOf(f.length ? f : l); };
  const ride = () => free(rides, 'ride').id, map = () => free(own, 'map').id;
  // hard: what the pay is multiplied by
  const kinds = [
    () => { const m = map(), [b, s] = medalTargets(m); return { t: 'dmg', n: nice(b + (s - b) * (p / 4) * (0.5 + Math.random() * 0.6)), map: m, hard: 1.2 }; },
    () => ({ t: 'dmg', n: nice(2500 + p * 1100 + Math.random() * 1500), ride: ride(), hard: 1.1 }),
    () => ({ t: 'bones', n: p > 1 ? 4 : 3, ride: ride(), hard: 1 }),
    () => ({ t: 'hit', n: nice(700 + p * 350 + Math.random() * 500), ride: ride(), hard: 1.1 }),
    () => ({ t: 'head', n: nice(600 + p * 300 + Math.random() * 400), map: map(), hard: 1.1 }),
    () => ({ t: 'flip', n: p > 2 ? 2 : 1, ride: ride(), hard: 1.3 }),
    () => ({ t: 'air', n: 2 + Math.floor(Math.random() * 3) * 0.5, ride: ride(), hard: 1.1 }),
    () => ({ t: 'chain', n: 4 + Math.floor(Math.random() * 2), hard: 1.4 }),
    () => ({ t: 'dmg', n: nice(9000 + p * 6000), sum: true, hard: 1.3 }),
    () => ({ t: 'bones', n: 10 + p * 2, sum: true, hard: 1.2 }),
    () => ({ t: 'bags', n: 4 + save.upg.bags * 3, sum: true, hard: 1.1 }),
    () => ({ t: 'bull', n: 2, sum: true, hard: 1.5 }),
    () => ({ t: 'plain', n: nice(2000 + p * 900), hard: 1.4 }),
  ];
  let j; for (let k = 0; k < 12; k++) { j = pickOf(kinds)(); if (!others.some((o) => o.t === j.t && !!o.sum === !!j.sum)) break; }
  const { hard, ...job } = j, best = Math.max(...own.map((m) => m.pay));
  return { ...job, got: 0, pay: Math.round((250 + 230 * (best - 1)) * hard / 50) * 50 };
}
export function fillJobs(save) { while (save.jobs.length < 3) save.jobs.push(makeJob(save, save.jobs)); return save.jobs; }
export function jobText(j) {
  const n = j.n.toLocaleString('en-US'), where = j.map ? `, ${mapById(j.map).name}` : j.ride ? `, ${vehicleById(j.ride).name}` : '';
  const what = { dmg: j.sum ? `Add up ${n} damage` : `${n} damage`, bones: j.sum ? `Break ${n} bones in all` : j.n === 4 ? 'Break every limb' : `Break ${n} bones`, hit: `One hit of ${n}`, head: `${n} to the head`, flip: j.n > 1 ? `${n} flips in one jump` : 'Do a flip', air: `${n}s in the air`, chain: `A ${n}-hit pile-up`, bags: `Fire ${n} airbags`, bull: `Hit ${n} bullseyes`, plain: `${n} damage without an airbag` }[j.t];
  return what + where;
}
// after a run: moves the jobs along, replaces the finished ones, and returns those as [{ text, pay }]
export function workJobs(save, got, at) {
  const out = [];
  save.jobs = save.jobs.filter((j) => {
    if ((j.map && j.map !== at.map) || (j.ride && j.ride !== at.ride)) return true;
    const v = j.t === 'plain' ? (got.bags ? 0 : got.dmg) : got[j.t] || 0;
    j.got = j.sum ? j.got + v : Math.max(j.got, v);
    if (j.got < j.n) return true;
    out.push({ text: `Job done: ${jobText(j)}`, pay: j.pay });
    return false;
  });
  fillJobs(save);
  return out;
}
