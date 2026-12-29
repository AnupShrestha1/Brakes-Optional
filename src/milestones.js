// Milestones: career totals with a few steps each. Reaching a step pays once; save.miles holds how many
// steps of each have been paid. New ones can go anywhere, but a step's place in its list is what's saved.

import { medalCount } from './medals.js';

const M = 1e6;
export const MILESTONES = [
  { id: 'damage', name: 'Expensive to insure', text: 'total damage', steps: [10000, 100000, 500000, 2 * M], pays: [300, 1500, 6000, 20000] },
  { id: 'bones', name: 'Loose fittings', text: 'bones broken', steps: [10, 100, 500, 2000], pays: [200, 1200, 5000, 15000] },
  { id: 'runs', name: 'Frequent claimant', text: 'crashes', steps: [10, 50, 200, 1000], pays: [200, 1000, 4000, 15000] },
  { id: 'bestHit', name: 'Felt that one', text: 'in a single hit', steps: [1000, 2500, 5000], pays: [400, 2000, 6000] },
  { id: 'tnt', name: 'Unlicensed demolition', text: 'TNT crates set off', steps: [5, 50, 200], pays: [500, 2500, 8000] },
  { id: 'air', name: 'No parachute', text: 'seconds in the air', steps: [30, 300, 1500], pays: [300, 2000, 8000] },
  { id: 'flips', name: 'Head over heels', text: 'flips', steps: [5, 50, 200], pays: [300, 2000, 8000] },
  { id: 'bulls', name: 'On target', text: 'bullseyes', steps: [3, 25, 100], pays: [400, 4000, 15000] },
  { id: 'rides', name: 'Any vehicle, any driver', text: 'rides owned', steps: [4, 8, 12, 15], pays: [500, 2500, 8000, 10000] },
  { id: 'maps', name: 'Banned from', text: 'maps owned', steps: [3, 6, 10, 14, 15], pays: [500, 3000, 10000, 15000, 20000] },
  { id: 'gold', name: 'Midas touch', text: 'rides gold-plated', steps: [1, 5, 15], pays: [10000, 40000, 100000] },
  { id: 'medals', name: 'Decorated', text: 'medals', steps: [5, 15, 30, 45, 56, 60], pays: [600, 4000, 15000, 30000, 60000, 80000] },
  { id: 'goals', name: 'Small print', text: 'map goals done', steps: [10, 30, 60, 85], pays: [800, 5000, 20000, 30000] },
];
// how far along each one is
export function career(save) {
  const s = save.stats;
  return {
    damage: s.damage, bones: s.bones, runs: s.runs, bestHit: s.bestHit, tnt: s.tnt || 0, air: Math.floor(s.air || 0), flips: s.flips || 0, bulls: s.bulls || 0,
    gold: (save.gold || []).length, medals: medalCount(save), rides: save.own.vehicles.length, maps: save.own.maps.length, goals: Object.values(save.goals).reduce((a, g) => a + (g || []).filter(Boolean).length, 0),
  };
}
// marks newly reached steps as paid and returns them: [{ text, pay }]
export function collect(save) {
  const c = career(save), out = [];
  for (const m of MILESTONES) {
    let k = save.miles[m.id] || 0;
    for (; k < m.steps.length && c[m.id] >= m.steps[k]; k++) out.push({ text: `${m.name}: ${m.steps[k].toLocaleString('en-US')} ${m.text}`, pay: m.pays[k] });
    save.miles[m.id] = k;
  }
  return out;
}
